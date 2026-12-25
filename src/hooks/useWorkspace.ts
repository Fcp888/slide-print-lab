import { useEffect, useRef, useState } from 'react'
import { demo } from '../demo'
import { classifyReadError, formatExportError, formatReadFailures, type ReadFailure } from '../lib/errors'
import { defaults, nativeEligible, resolveFilters, type Mode } from '../lib/imageFilters'
import { arrange, defaultLayout, sides } from '../lib/imposition'
import { move, parseRange, resetOverrides } from '../lib/pageSelection'
import { exportPdf } from '../lib/pdfExporter'
import type { QuickPreset, Translate } from '../lib/presets'
import { rasterize } from '../lib/raster'
import { aspect, read, release, type Item } from '../lib/source'

export type Notice = {
  kind: 'error' | 'info' | 'success'
  text: string
  action?: { label: string; run: () => void }
}

export function useWorkspace() {
  const [offline, setOffline] = useState(false)
  const [en, setEn] = useState(false)
  const t: Translate = (cn, enText) => (en ? enText : cn)
  const [items, setItems] = useState<Item[]>([])
  const [id, setFocusId] = useState(0)
  const [sample, setSample] = useState(true)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [range, setRange] = useState('')
  const [printTab, setPrintTab] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [filters, setFilters] = useState(defaults)
  const [layout, setLayout] = useState(defaultLayout)
  const [dpi, setDpi] = useState(180)
  const [native, setNative] = useState(true)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const cancelRef = useRef<AbortController | null>(null)
  const noticeTimer = useRef<number | null>(null)

  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => setOffline(true))
        .catch((e) => console.warn('Offline cache unavailable', e))
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    document.title = en
      ? 'Slide Print Lab · Local slide printing studio'
      : 'Slide Print Lab · 课件打印工作台'
  }, [en])

  useEffect(() => {
    const end = () => setDragging(false)
    window.addEventListener('dragend', end)
    window.addEventListener('drop', end)
    return () => {
      window.removeEventListener('dragend', end)
      window.removeEventListener('drop', end)
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [])

  function showNotice(next: Notice | null, autoDismissMs = 0) {
    if (noticeTimer.current) {
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = null
    }
    setNotice(next)
    if (next && autoDismissMs > 0) {
      noticeTimer.current = window.setTimeout(() => setNotice(null), autoDismissMs)
    }
  }

  const selected = items.filter((p) => p.enabled)
  const eligible = selected.filter(
    (p) => p.doc && nativeEligible(resolveFilters(filters, p.preset)),
  ).length
  const vectorCount = native ? eligible : 0
  const quality = [
    vectorCount > 0 && t('矢量', 'Vector'),
    (!vectorCount || vectorCount < selected.length) && `${dpi} DPI`,
  ]
    .filter(Boolean)
    .join(' + ')
  const geometry = arrange(selected.map(aspect), layout)
  const orientation = !geometry
    ? t('边距过大', 'Reduce margins')
    : geometry.width > geometry.height
      ? t('横向', 'Landscape')
      : t('纵向', 'Portrait')
  const nup = layout.order === 'booklet' ? 2 : layout.nup
  const sideCount = sides(selected.length, layout).length
  const pos = Math.max(
    0,
    items.findIndex((p) => p.id === id),
  )
  const item = items[pos]

  async function load(files?: File[]) {
    if (busy || files?.length === 0) return
    setBusy(true)
    showNotice(null)
    const incoming: Item[] = []
    const failures: ReadFailure[] = []
    try {
      const queue = files
        ? [...files].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
        : [await demo()]
      for (const file of queue) {
        try {
          incoming.push(...(await read(file)))
        } catch (e) {
          console.error(e)
          failures.push({ name: file.name, kind: classifyReadError(file, e) })
        }
      }
      if (incoming.length) {
        const replace = sample || !files
        if (replace) release(items)
        setItems(replace ? incoming : [...items, ...incoming])
        setSample(!files)
        setFocusId(incoming[0].id)
        setRange('')
        setSheet(false)
        setPrintTab(false)
      }
      if (failures.length) {
        showNotice({ kind: 'error', text: formatReadFailures(failures, t) })
      }
    } catch (e) {
      console.error(e)
      showNotice({
        kind: 'error',
        text: t('加载失败，请刷新页面后重试。', 'Loading failed. Reload the page and try again.'),
      })
    } finally {
      setBusy(false)
    }
  }

  function editItem(index: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }

  function applySelection(value?: boolean) {
    try {
      const ids = value === undefined ? parseRange(range, items.length) : null
      setItems((prev) => prev.map((p, i) => ({ ...p, enabled: value ?? ids!.has(i + 1) })))
      if (ids) setFocusId(items[Math.min(...ids) - 1].id)
      showNotice(null)
      setRange('')
    } catch {
      showNotice({
        kind: 'error',
        text: t(
          `页码无效：请输入 1–${items.length} 范围内的数字，例如 1-3, 5`,
          `Invalid range. Enter positions from 1 to ${items.length}, e.g. 1-3, 5`,
        ),
      })
    }
  }

  function removeCurrent() {
    if (!item) return
    const next = items.filter((p) => p.id !== id)
    if (!next.some((n) => n.doc === item.doc)) release([item])
    setItems(next)
    setFocusId(next[Math.min(pos, next.length - 1)]?.id ?? 0)
    setRange('')
  }

  function clearQueue() {
    if (sample || confirm(t('清空当前页面列表？', 'Clear all pages?'))) {
      release(items)
      setItems([])
      setFocusId(0)
      setRange('')
      showNotice(null)
    }
  }

  function reorderItems(from: number, to: number) {
    const moved = items[from]
    if (!moved) return
    setItems((prev) => move(prev, from, to))
    setFocusId(moved.id)
    setRange('')
  }

  function setSheetView(nextSheet: boolean) {
    setSheet(nextSheet)
    if (nextSheet && notice?.kind === 'info' && notice.action) {
      showNotice(null)
    }
  }

  function switchTab(nextPrint: boolean) {
    setPrintTab(nextPrint)
    setSheetView(nextPrint)
  }

  function applyQuickPreset(preset: QuickPreset) {
    setFilters(preset.filters)
    setLayout(preset.layout)
    setDpi(preset.dpi)
    setNative(preset.native)
    const overrideCount = items.filter((p) => p.preset).length
    showNotice(
      {
        kind: 'info',
        text: overrideCount
          ? t(
              `已套用「${preset.label(t)}」（仍保留 ${overrideCount} 页单页覆盖）`,
              `Applied "${preset.label(t)}" (${overrideCount} ${overrideCount === 1 ? 'page override' : 'page overrides'} kept)`,
            )
          : t(
              `已套用「${preset.label(t)}」`,
              `Applied "${preset.label(t)}"`,
            ),
        action: !sheet && items.length
          ? {
              label: t('查看拼版', 'View sheets'),
              run: () => {
                switchTab(true)
                showNotice(null)
              },
            }
          : undefined,
      },
      3800,
    )
  }

  async function download() {
    if (!selected.length || !geometry || busy) return
    const controller = new AbortController()
    cancelRef.current = controller
    setBusy(true)
    setProgress(0)
    showNotice(null)
    const filename =
      'SlidePrintLab-' +
      layout.paper +
      '-' +
      (layout.order === 'booklet' ? 'booklet' : layout.nup + 'up') +
      '.pdf'
    try {
      const bytes = await exportPdf(
        selected,
        layout,
        { native, filters },
        rasterize(dpi, controller.signal),
        controller.signal,
        setProgress,
      )
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      showNotice(
        {
          kind: 'success',
          text: t(
            `已导出 ${filename}（共 ${sideCount} 个印面，打印时请选 100% 实际大小）`,
            `Exported ${filename} (${sideCount} ${sideCount === 1 ? 'side' : 'sides'} — print at 100% actual size)`,
          ),
        },
        5000,
      )
    } catch (e) {
      if (!controller.signal.aborted) {
        console.error(e)
        showNotice({ kind: 'error', text: formatExportError(t) })
      }
    } finally {
      setBusy(false)
      setProgress(null)
      cancelRef.current = null
    }
  }

  return {
    offline,
    en,
    setEn,
    t,
    items,
    selected,
    item,
    pos,
    id,
    setFocusId,
    sample,
    notice,
    dismissNotice: () => showNotice(null),
    range,
    setRange,
    printTab,
    sheet,
    setSheet: setSheetView,
    switchTab,
    filters,
    setFilters,
    layout,
    setLayout,
    dpi,
    setDpi,
    native,
    setNative,
    eligible,
    quality,
    geometry,
    orientation,
    nup,
    sideCount,
    busy,
    progress,
    cancelExport: () => cancelRef.current?.abort(),
    dragging,
    setDragging,
    load,
    editItem,
    setPreset: (preset?: Mode) => editItem(pos, { preset }),
    resetAllOverrides: () => setItems((prev) => resetOverrides(prev)),
    applySelection,
    removeCurrent,
    clearQueue,
    reorderItems,
    applyQuickPreset,
    download,
  }
}
