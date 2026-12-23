import type { CSSProperties } from 'react'
import { ChevronsLeftRight, ScanLine } from 'lucide-react'
import { fit, type Layout, type Side, type arrange } from '../lib/imposition'
import type { Translate } from '../lib/presets'
import type { processImage, Item } from '../lib/source'

export type RenderedView = ReturnType<typeof processImage> & { src: string; id: number }

export function CompareView({
  t,
  compare,
  split,
  setSplit,
  crop,
}: {
  t: Translate
  compare: RenderedView
  split: number
  setSplit: (value: number) => void
  crop: boolean
}) {
  return (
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
      {crop && (
        <small>
          <ScanLine />
          {Math.round((compare.box.width / compare.width) * 100)}% ×{' '}
          {Math.round((compare.box.height / compare.height) * 100)}%
        </small>
      )}
    </div>
  )
}

export function SheetView({
  t,
  geometry,
  side,
  selected,
  images,
  layout,
}: {
  t: Translate
  geometry: ReturnType<typeof arrange>
  side?: Side
  selected: Item[]
  images: RenderedView[]
  layout: Layout
}) {
  if (!geometry || !side) {
    return <p>{t('请选择页面或减小边距', 'Select pages or reduce margins')}</p>
  }
  return (
    <svg className="paper" viewBox={`0 0 ${geometry.width} ${geometry.height}`}>
      {geometry.cells(side.number).map((cell, k) => {
        const n = side.slots[k]
        if (n === null) return null
        const img = images.find((v) => v.id === selected[n].id)
        return (
          <g key={k}>
            {img && <image href={img.src} {...fit(cell, img.box.width / img.box.height)} />}
            {layout.frame && <rect {...cell} fill="none" stroke="#aaa" strokeWidth=".16" />}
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
        geometry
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
}
