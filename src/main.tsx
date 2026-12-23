import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Check,
  Download,
  FileText,
  FolderPlus,
  Plus,
  ShieldCheck,
  FlaskConical,
  X,
  ArrowRight,
  Trash2,
} from 'lucide-react'
import { demo } from './demo'
import { defaults, nativeEligible, resolveFilters } from './lib/imageFilters'
import { arrange, defaultLayout, sides } from './lib/imposition'
import { exportPdf } from './lib/pdfExporter'
import { rasterize } from './lib/raster'
import { aspect, read, release, type Item } from './lib/source'
import { move, parseRange, resetOverrides } from './lib/pageSelection'
import { Preview, Thumb } from './Preview'
import { presetName, Settings } from './Settings'
import './style.css'

function App() {
  const [offline, ready] = useState(false)
  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => ready(true))
        .catch((e) => console.warn('Offline cache unavailable', e))
    }
  }, [])
  const [en, language] = useState(false)
  const t = (cn: string, enText: string) => (en ? enText : cn)
  const [items, setItems] = useState<Item[]>([])
  const [id, focus] = useState(0)
  const [sample, setSample] = useState(true)
  const [message, error] = useState('')
  const [range, setRange] = useState('')
  const [print, tab] = useState(false),
    [sheet, setSheet] = useState(false)
  const [f, filters] = useState(defaults),
    [l, layout] = useState(defaultLayout),
    [dpi, setDpi] = useState(180),
    [native, setNative] = useState(true)
  const [busy, lock] = useState(false),
    [progress, report] = useState<number | null>(null)
  const cancel = useRef<AbortController | null>(null),
    picker = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null)
  const [dragging, drag] = useState(false)
  const selected = items.filter((p) => p.enabled)
  const eligible = selected.filter(
    (p) => p.doc && nativeEligible(resolveFilters(f, p.preset)),
  ).length
  const vectorCount = native ? eligible : 0
  const quality = [
    vectorCount > 0 && t('矢量', 'Vector'),
    (!vectorCount || vectorCount < selected.length) && `${dpi} DPI`,
  ]
    .filter(Boolean)
    .join(' + ')
  const g = arrange(selected.map(aspect), l)
  const orientation = !g
    ? t('边距过大', 'Reduce margins')
    : g.width > g.height
      ? t('横向', 'Landscape')
      : t('纵向', 'Portrait')
  const nup = l.order === 'booklet' ? 2 : l.nup
  const sideCount = sides(selected.length, l).length
  const pos = Math.max(
      0,
      items.findIndex((p) => p.id === id),
    ),
    item = items[pos]
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
  }, [en])
  useEffect(() => {
    const root = list.current,
      active = root?.querySelector<HTMLElement>('.current')
    if (root && active) {
      const bounds = root.getBoundingClientRect(),
        box = active.getBoundingClientRect()
      if (box.top < bounds.top || box.bottom > bounds.bottom)
        root.scrollTop += box.top - bounds.top - 5
      if (box.left < bounds.left || box.right > bounds.right)
        root.scrollLeft += box.left - bounds.left - 5
    }
  }, [id, pos])
  useEffect(() => {
    void load()
  }, [])
  async function load(files?: File[]) {
    if (busy || files?.length === 0) return
    lock(true)
    error('')
    const incoming: Item[] = [],
      failed: string[] = []
    try {
      const queue = files
        ? files.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
        : [await demo()]
      for (const file of queue) {
        try {
          incoming.push(...(await read(file)))
        } catch (e) {
          console.error(e)
          failed.push(file.name)
        }
      }
      if (incoming.length) {
        const replace = sample || !files
        if (replace) release(items)
        setItems(replace ? incoming : [...items, ...incoming])
        setSample(!files)
        focus(incoming[0].id)
        setRange('')
        setSheet(false)
        tab(false)
      }
      if (failed.length)
        error(
          t('无法读取，请检查格式或加密状态 · ', 'Unsupported, encrypted or invalid · ') +
            failed.join(', '),
        )
    } catch (e) {
      console.error(e)
      error(t('加载失败', 'Loading failed'))
    } finally {
      lock(false)
    }
  }
  function edit(n: number, patch: Partial<Item>) {
    setItems(items.map((p, i) => (i === n ? { ...p, ...patch } : p)))
  }
  function select(value?: boolean) {
    try {
      const ids = value === undefined ? parseRange(range, items.length) : null
      setItems(items.map((p, i) => ({ ...p, enabled: value ?? ids!.has(i + 1) })))
      if (ids) focus(items[Math.min(...ids) - 1].id)
      error('')
      setRange('')
    } catch {
      error(
        t(
          '页码无效，请输入范围内的页码，例如 1-3, 5',
          'Invalid range. Use positions within the queue, e.g. 1-3, 5',
        ),
      )
    }
  }
  function remove() {
    const next = items.filter((p) => p.id !== id)
    if (!next.some((n) => n.doc === item.doc)) release([item])
    setItems(next)
    focus(next[Math.min(pos, next.length - 1)]?.id ?? 0)
    setRange('')
  }
  async function download() {
    const controller = new AbortController()
    cancel.current = controller
    lock(true)
    report(0)
    error('')
    try {
      const bytes = await exportPdf(
        selected,
        l,
        { native, filters: f },
        rasterize(dpi, controller.signal),
        controller.signal,
        report,
      )
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
      a.download =
        'SlidePrintLab-' +
        l.paper +
        '-' +
        (l.order === 'booklet' ? 'booklet' : l.nup + 'up') +
        '.pdf'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch (e) {
      if (!controller.signal.aborted) {
        console.error(e)
        error(
          t(
            '导出失败，请检查源文件，尝试降低 DPI 或关闭矢量模式。',
            'Export failed. Check files, reduce DPI or turn off vector mode.',
          ),
        )
      }
    } finally {
      lock(false)
      report(null)
      cancel.current = null
    }
  }
  const upload = () => picker.current?.click()
  const example = (
    <button className="demo" onClick={() => load()}>
      <FlaskConical />
      {t('试用示例课件', 'Try Demo Lecture Deck')}
    </button>
  )
  return (
    <div
      className="app"
      onDragOver={(e) => {
        e.preventDefault()
        if (e.dataTransfer.types.includes('Files') && !busy) drag(true)
      }}
      onDrop={(e) => {
        e.preventDefault()
        drag(false)
        if (!busy && e.dataTransfer.files.length) void load([...e.dataTransfer.files])
      }}
    >
      <header inert={busy}>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          Slide Print <span>Lab</span>
        </div>
        <div className="private" data-offline={offline}>
          <ShieldCheck />
          {offline
            ? t('已支持离线 · 零上传', 'Offline ready · No uploads')
            : t('本地处理 · 零上传', 'Local only · No uploads')}
        </div>
        <button className="lang" onClick={() => language(!en)}>
          <b className={!en ? 'chosen' : ''}>中文</b> / <b className={en ? 'chosen' : ''}>EN</b>
        </button>
        <button className="primary" disabled={!selected.length || !g || busy} onClick={download}>
          <Download />
          {t('导出 PDF', 'Export PDF')}
        </button>
      </header>
      <div className="workspace" inert={busy}>
        <aside className="queue">
          <input
            hidden
            multiple
            ref={picker}
            type="file"
            accept=".pdf,.jpg,.jpeg,.webp,.png"
            onChange={(e) => {
              void load([...e.target.files!])
              e.target.value = ''
            }}
          />
          <div className="queueTop">
            <h3>
              {t('页面管理', 'Pages')}
              <em>{items.length}</em>
              {items.length > 0 && (
                <button
                  className="clear"
                  title={t('清空列表', 'Clear queue')}
                  onClick={() => {
                    if (sample || confirm(t('清空当前页面列表？', 'Clear all pages?'))) {
                      release(items)
                      setItems([])
                      setRange('')
                    }
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </h3>
            <button className="upload" onClick={upload}>
              <Plus />
              {t('添加文件', 'Add files')}
            </button>
            <small>{t('支持拖放', 'Drop')} PDF / JPG / PNG / WebP</small>
            {(!items.length || sample) && example}
          </div>
          {items.length > 0 && (
            <>
              <div className="selection">
                <span>
                  {t('已选', 'Selected')} <b>{selected.length}</b> / {items.length}
                </span>
                <button className="text" onClick={() => select(selected.length !== items.length)}>
                  {selected.length === items.length ? t('取消全选', 'None') : t('全选', 'All')}
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  select()
                }}
              >
                <input
                  aria-label={t('页码范围', 'Page range')}
                  placeholder={t('页码范围，如 1-3, 5', 'Range e.g. 1-3, 5')}
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                />
                <button title={t('应用范围', 'Apply range')}>
                  <ArrowRight />
                </button>
              </form>
              <div className="thumbs" ref={list}>
                {items.map((p, i) => (
                  <div
                    className={
                      'tile ' + (p.id === id ? 'current ' : '') + (p.enabled ? '' : 'excluded')
                    }
                    key={p.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const data = e.dataTransfer.getData('text/plain')
                      if (/^\d+$/.test(data) && items[+data]) {
                        setItems(move(items, +data, i))
                        focus(items[+data]?.id ?? id)
                        setRange('')
                      }
                    }}
                  >
                    <button
                      className="choose"
                      title={p.file.name + ' · ' + (p.index + 1)}
                      onClick={() => {
                        focus(p.id)
                        setSheet(false)
                      }}
                    >
                      <Thumb item={p} />
                      <span>
                        {String(i + 1).padStart(2, '0')}
                        {p.preset && (
                          <i
                            className="presetDot"
                            role="img"
                            aria-label={
                              t('单页预设 · ', 'Preset override · ') + presetName(p.preset, t)
                            }
                            title={presetName(p.preset, t)}
                          />
                        )}
                      </span>
                    </button>
                    <button
                      className="check"
                      role="checkbox"
                      aria-checked={p.enabled}
                      aria-label={t('选择', 'Select') + ' ' + (i + 1)}
                      onClick={() => edit(i, { enabled: !p.enabled })}
                    >
                      {p.enabled && <Check />}
                    </button>
                  </div>
                ))}
              </div>
              <div className="filename">
                <FileText />
                <span>{item.file.name}</span>
              </div>
            </>
          )}
        </aside>
        {item ? (
          <Preview
            {...{ t, item, selected, sheet, setSheet }}
            layout={l}
            filters={f}
            position={pos}
            count={items.length}
            go={(n) => focus(items[n].id)}
            reorder={(d) => {
              setItems(move(items, pos, pos + d))
              setRange('')
            }}
            rotate={(d) => edit(pos, { turn: (item.turn + d + 360) % 360 })}
            remove={remove}
          />
        ) : (
          <main className="empty">
            <button onClick={upload}>
              <FolderPlus />
              {t('选择或拖入文件', 'Click or drop files')}
            </button>
            {example}
          </main>
        )}
        <Settings
          {...{ t, print, f, filters, l, layout, dpi, setDpi, native, setNative }}
          items={items}
          position={pos}
          setPreset={(preset) => edit(pos, { preset })}
          resetOverrides={() => setItems(resetOverrides(items))}
          canNative={eligible > 0}
          tab={(v) => {
            tab(v)
            setSheet(v)
          }}
        />
      </div>
      <footer>
        <span>
          <i />
          {sample && item ? t('示例课件', 'Demo lecture') : t('离线工作台', 'Local workspace')}
        </span>
        <span>
          {[
            `${l.paper} · ${orientation}`,
            t(`${nup} 合 1`, `${nup}-up`),
            `${sideCount} ${t('个印面', sideCount === 1 ? 'side' : 'sides')}`,
            quality,
          ].join(' / ')}
        </span>
      </footer>
      {dragging && (
        <div className="overlay drop" onDragLeave={() => drag(false)}>
          {t('松开以导入文件', 'Drop to import')}
        </div>
      )}
      {busy && (
        <div className="overlay">
          <div className="dialog">
            {progress === null ? (
              <>
                <div className="spinner" />
                {t('正在载入页面…', 'Loading pages…')}
              </>
            ) : (
              <>
                <strong>
                  {t('正在生成 PDF', 'Preparing PDF')}　{progress} / {selected.length}
                </strong>
                <progress value={progress} max={selected.length} />
                <button onClick={() => cancel.current?.abort()}>{t('取消', 'Cancel')}</button>
              </>
            )}
          </div>
        </div>
      )}
      {(message || !g) && (
        <div className="toast" role="alert">
          {message || t('边距或间距过大，请调小', 'Reduce margins or gap')}
          {message && (
            <button onClick={() => error('')}>
              <X />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
