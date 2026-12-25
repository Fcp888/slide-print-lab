import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  LayoutGrid,
  Leaf,
  Maximize,
  RotateCcw,
  RotateCw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { resolveFilters, savings, type Filters } from '../lib/imageFilters'
import { arrange, sides, type Layout } from '../lib/imposition'
import type { Translate } from '../lib/presets'
import { aspect, dispose, processImage, render, type Item } from '../lib/source'
import { CompareView, SheetView, type RenderedView } from './PreviewViews'

const pad = (i: number) => String(i).padStart(2, '0')

async function renderPreview(p: Item, f: Filters, compare: boolean): Promise<RenderedView> {
  const canvas = await render(p, compare ? 1500 : 780)
  try {
    const result = processImage(canvas, resolveFilters(f, p.preset), compare)
    const src = compare ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88)
    return { ...result, id: p.id, src }
  } finally {
    dispose(canvas)
  }
}

type Props = {
  t: Translate
  selected: Item[]
  item: Item
  count: number
  position: number
  layout: Layout
  filters: Filters
  sheet: boolean
  setSheet: (v: boolean) => void
  go: (i: number) => void
  reorder: (d: number) => void
  rotate: (d: number) => void
  remove: () => void
}

export function Preview({
  t,
  selected,
  item,
  count,
  position,
  layout,
  filters,
  sheet,
  setSheet,
  go,
  reorder,
  rotate,
  remove,
}: Props) {
  const [view, setView] = useState<RenderedView>()
  const [images, setImages] = useState<RenderedView[]>([])
  const [fail, setFail] = useState(false)
  const [split, setSplit] = useState(50)
  const [zoom, setZoom] = useState(1)
  const [sideIndex, setSide] = useState(0)

  const geometry = arrange(selected.map(aspect), layout)
  const pages = sides(selected.length, layout)
  const maxSide = Math.max(0, pages.length - 1)
  const index = Math.min(sideIndex, maxSide)
  useEffect(() => {
    if (sideIndex > maxSide) setSide(maxSide)
  }, [maxSide, sideIndex])
  const side = pages[index]
  const current = side?.slots.flatMap((i) => (i === null ? [] : [selected[i]])) ?? []
  const key = (sheet ? current : [item]).map((p) => [p.id, p.turn, p.preset].join('-')).join(',')

  useEffect(() => {
    let live = true
    const timer = setTimeout(async () => {
      try {
        setFail(false)
        if (sheet) {
          const views: RenderedView[] = []
          for (const p of current) {
            views.push(await renderPreview(p, filters, false))
            if (!live) return
          }
          if (live) setImages(views)
        } else {
          const next = await renderPreview(item, filters, true)
          if (live) setView(next)
        }
      } catch {
        if (live) setFail(true)
      }
    }, 65)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [key, sheet, filters])

  const compare = view?.id === item.id ? view : undefined
  const saving = compare ? savings(compare.before, compare.after) : null
  const i = sheet ? index : position
  const total = sheet ? pages.length : count
  const pageNav = (n: number) => (sheet ? setSide(n) : go(n))
  const changeZoom = (n: number) => setZoom(Math.max(0.5, Math.min(3, n)))
  const ratio =
    sheet && geometry
      ? geometry.width / geometry.height
      : compare
        ? compare.box.width / compare.box.height
        : aspect(item)

  const flipHint =
    layout.order === 'booklet'
      ? t('短边翻转 · 沿中线折', 'Short-edge flip · Fold center')
      : layout.order === 'duplex-even-reversed'
        ? t('先奇后偶倒序', 'Odds then reversed evens')
        : t('长边翻转双面', 'Long-edge duplex')

  const button = (label: string, fn: () => void, icon: ReactNode, disabled = false) => (
    <button title={label} aria-label={label} disabled={disabled} onClick={fn}>
      {icon}
    </button>
  )

  return (
    <main>
      <div className="viewbar">
        <div className="seg">
          <button className={!sheet ? 'on' : ''} onClick={() => setSheet(false)}>
            <ImageIcon />
            {t('对比预览', 'Compare')}
          </button>
          <button className={sheet ? 'on' : ''} onClick={() => setSheet(true)}>
            <LayoutGrid />
            {t('拼版预览', 'Sheets')}
          </button>
        </div>
        <div className="zoom">
          {button(t('缩小', 'Zoom out'), () => changeZoom(zoom - 0.25), <ZoomOut />, zoom <= 0.5)}
          <span>{Math.round(zoom * 100)}%</span>
          {button(t('放大', 'Zoom in'), () => changeZoom(zoom + 0.25), <ZoomIn />, zoom >= 3)}
          <i className="sep" />
          {button(t('适应窗口', 'Fit'), () => changeZoom(1), <Maximize />)}
        </div>
      </div>
      <div className="viewport">
        <div className="surface" style={{ '--ratio': ratio, '--zoom': zoom } as CSSProperties}>
          {fail ? (
            <p>{t('预览失败，请检查文件是否损坏或加密', 'Preview failed. Check that the file is valid and unlocked.')}</p>
          ) : sheet ? (
            <SheetView {...{ t, geometry, side, selected, images, layout }} />
          ) : compare ? (
            <CompareView
              t={t}
              compare={compare}
              split={split}
              setSplit={setSplit}
              crop={filters.crop}
            />
          ) : (
            <div className="spinner" />
          )}
        </div>
      </div>
      <div className="transport">
        {button(t('上一页', 'Previous'), () => pageNav(i - 1), <ChevronLeft />, i <= 0)}
        <strong>
          {pad(total ? i + 1 : 0)} <span>/ {pad(total)}</span>
        </strong>
        {button(t('下一页', 'Next'), () => pageNav(i + 1), <ChevronRight />, i >= total - 1)}
        {sheet ? (
          <>
            <i className="sep" />
            <span className="sheetMeta">
              {geometry
                ? `${layout.paper} · ${geometry.width} × ${geometry.height} mm`
                : layout.paper}
            </span>
          </>
        ) : (
          <>
            <i className="sep" />
            {button(t('向左旋转', 'Rotate left'), () => rotate(-90), <RotateCcw />)}
            {button(t('向右旋转', 'Rotate right'), () => rotate(90), <RotateCw />)}
            <i className="sep" />
            {button(t('前移', 'Move earlier'), () => reorder(-1), <ArrowLeft />, i === 0)}
            {button(t('后移', 'Move later'), () => reorder(1), <ArrowRight />, i === total - 1)}
            <i className="sep" />
            {button(t('删除页面', 'Delete page'), remove, <Trash2 />)}
          </>
        )}
      </div>
      {!sheet && compare ? (
        <div className="stats">
          <div
            className="saving"
            title={t(
              '按整页亮度估算，不计裁切与拼版',
              'Estimated from luminance before cropping or layout',
            )}
          >
            <span>
              <Leaf />
            </span>
            <div>
              {t('本页预计省墨', 'Est. ink saved')}
              <strong>{saving === null ? '—' : Math.round(saving) + '%'}</strong>
            </div>
          </div>
          <div className="bars">
            {[compare.before, compare.after].map((n, idx) => (
              <div key={idx}>
                {idx ? t('处理后', 'After') : t('原稿', 'Before')}
                <div>
                  <div style={{ width: n + '%' }} />
                </div>
                <b>{n.toFixed(1)}%</b>
              </div>
            ))}
          </div>
        </div>
      ) : sheet ? (
        <div className="summary">
          <span>
            {selected.length} {t('页', 'pages')} → {pages.length} {t('个印面', 'sides')}
          </span>
          {geometry && (
            <span>
              {geometry.cols} × {geometry.rows}
            </span>
          )}
          <span className="flipChip">{flipHint}</span>
          <span>{t('打印时选 100% 实际大小', 'Print at 100% actual size')}</span>
        </div>
      ) : (
        <div className="stats" />
      )}
    </main>
  )
}
