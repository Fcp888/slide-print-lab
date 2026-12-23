import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeftRight,
  Leaf,
  RotateCcw,
  RotateCw,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  Maximize,
  Image as ImageIcon,
  LayoutGrid,
  ScanLine,
} from 'lucide-react'
import { dispose, render, processImage, aspect, type Item } from './lib/source'
import { resolveFilters, savings, type Filters } from './lib/imageFilters'
import { fit, arrange, sides, type Layout } from './lib/imposition'

export type Translate = (cn: string, en: string) => string
const pad = (i: number) => String(i).padStart(2, '0')
// Serialise thumbnail decoding so scrolling past large photos cannot start a
// full-resolution bitmap decode for every visible tile at the same time.
let thumbQueue = Promise.resolve()
export function Thumb({ item }: { item: Item }) {
  const ref = useRef<HTMLDivElement>(null)
  const [src, set] = useState('')
  const { id, turn } = item
  useEffect(() => {
    let live = true
    const obs = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      obs.disconnect()
      thumbQueue = thumbQueue
        .then(async () => {
          if (!live) return
          const canvas = await render(item, 260)
          try {
            if (live) set(canvas.toDataURL('image/jpeg', 0.84))
          } finally {
            dispose(canvas)
          }
        })
        .catch(() => {
          if (live) set('error')
        })
    })
    obs.observe(ref.current!)
    return () => {
      live = false
      obs.disconnect()
    }
  }, [id, turn])
  return (
    <div className="thumb" ref={ref}>
      {src && src !== 'error' ? <img src={src} alt="" /> : src === 'error' ? '!' : null}
    </div>
  )
}
type View = ReturnType<typeof processImage> & { src: string; id: number }
async function preview(p: Item, f: Filters, compare: boolean) {
  const canvas = await render(p, compare ? 1500 : 780)
  try {
    const result = processImage(canvas, resolveFilters(f, p.preset), compare)
    const src = compare
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.88)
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
  const [view, setView] = useState<View>()
  const [images, setImages] = useState<View[]>([])
  const [fail, setFail] = useState(false)
  const [split, setSplit] = useState(50)
  const [zoom, setZoom] = useState(1)
  const [sideIndex, setSide] = useState(0)
  const g = arrange(selected.map(aspect), layout),
    pages = sides(selected.length, layout)
  const index = Math.min(sideIndex, Math.max(0, pages.length - 1)),
    side = pages[index]
  const current = side?.slots.flatMap((i) => (i === null ? [] : [selected[i]])) ?? []
  const key = (sheet ? current : [item]).map((p) => [p.id, p.turn, p.preset].join('-')).join(',')
  useEffect(() => {
    let live = true
    const timer = setTimeout(async () => {
      try {
        setFail(false)
        if (sheet) {
          const views: View[] = []
          for (const p of current) {
            views.push(await preview(p, filters, false))
            if (!live) return
          }
          if (live) setImages(views)
        } else {
          const next = await preview(item, filters, true)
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
  const i = sheet ? index : position,
    total = sheet ? pages.length : count
  const button = (label: string, fn: () => void, icon: React.ReactNode, disabled = false) => (
    <button title={label} aria-label={label} disabled={disabled} onClick={fn}>
      {icon}
    </button>
  )
  const pageNav = (n: number) => (sheet ? setSide(n) : go(n))
  const changeZoom = (n: number) => setZoom(Math.max(0.5, Math.min(3, n)))
  const ratio =
    sheet && g
      ? g.width / g.height
      : compare
        ? compare.box.width / compare.box.height
        : aspect(item)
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
          <i />
          {button(t('适应窗口', 'Fit'), () => changeZoom(1), <Maximize />)}
        </div>
      </div>
      <div className="viewport">
        <div className="surface" style={{ '--ratio': ratio, '--zoom': zoom } as CSSProperties}>
          {fail ? (
            <p>{t('预览失败，请检查文件', 'Preview failed. Check the file.')}</p>
          ) : sheet ? (
            !g || !side ? (
              <p>{t('请选择页面或减小边距', 'Select pages or reduce margins')}</p>
            ) : (
              <svg className="paper" viewBox={`0 0 ${g.width} ${g.height}`}>
                {g.cells(side.number).map((cell, k) => {
                  const n = side.slots[k]
                  if (n === null) return null
                  const img = images.find((v) => v.id === selected[n].id)
                  return (
                    <g key={k}>
                      {img && (
                        <image href={img.src} {...fit(cell, img.box.width / img.box.height)} />
                      )}
                      {layout.frame && (
                        <rect {...cell} fill="none" stroke="#aaa" strokeWidth=".16" />
                      )}
                      {layout.numbers && (
                        <text
                          x={cell.x + cell.width / 2}
                          y={cell.y + cell.height + 3}
                          fontSize="2.82"
                          fill="#666"
                          textAnchor="middle"
                        >
                          {n + 1}
                        </text>
                      )}
                    </g>
                  )
                })}
                {layout.guides &&
                  g
                    .guides(side.number)
                    .map((l, k) => (
                      <line
                        key={k}
                        x1={l.x}
                        x2={l.x2}
                        y1={l.y}
                        y2={l.y2}
                        stroke="#888"
                        strokeWidth=".18"
                        strokeDasharray="1.41 1.06"
                      />
                    ))}
              </svg>
            )
          ) : compare ? (
            <div className="paper compare" style={{ '--split': split + '%' } as CSSProperties}>
              <div className="labels">
                <span>{t('原稿', 'Before')}</span>
                <span>{t('处理后', 'After')}</span>
              </div>
              <img className="after" src={compare.src} alt="" />
              <div className="before">
                <img
                  src={compare.original}
                  alt=""
                  style={{
                    width: (compare.width / compare.box.width) * 100 + '%',
                    left: (-compare.box.x / compare.box.width) * 100 + '%',
                    top: (-compare.box.y / compare.box.height) * 100 + '%',
                  }}
                />
              </div>
              <div className="divider">
                <b>
                  <ChevronsLeftRight />
                </b>
              </div>
              <input
                type="range"
                aria-label={t('拖动对比', 'Compare split')}
                min="0"
                max="100"
                value={split}
                onChange={(e) => setSplit(+e.target.value)}
              />
              {filters.crop && (
                <small>
                  <ScanLine />
                  {Math.round((compare.box.width / compare.width) * 100)}% ×{' '}
                  {Math.round((compare.box.height / compare.height) * 100)}%
                </small>
              )}
            </div>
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
            <i />
            <span>
              {layout.paper} · {g?.width} × {g?.height} mm
            </span>
          </>
        ) : (
          <>
            <i />
            {button(t('向左旋转', 'Rotate left'), () => rotate(-90), <RotateCcw />)}
            {button(t('向右旋转', 'Rotate right'), () => rotate(90), <RotateCw />)}
            <i />
            {button(t('前移', 'Move earlier'), () => reorder(-1), <ArrowLeft />, i === 0)}
            {button(t('后移', 'Move later'), () => reorder(1), <ArrowRight />, i === total - 1)}
            <i />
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
            {[compare.before, compare.after].map((n, i) => (
              <div key={i}>
                {i ? t('处理后', 'After') : t('原稿', 'Before')}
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
          {selected.length} {t('页', 'pages')}　→　{pages.length} {t('个印面', 'sides')}　·　
          {g?.cols} × {g?.rows}　·　{t('打印时选择实际大小', 'Print at actual size')}
        </div>
      ) : (
        <div className="stats" />
      )}
    </main>
  )
}
