import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, FileText, FlaskConical, Plus, Trash2 } from 'lucide-react'
import { presetName, type Translate } from '../lib/presets'
import { dispose, render, type Item } from '../lib/source'

// Serialise thumbnail decoding so scrolling past large photos cannot start a
// full-resolution bitmap decode for every visible tile at the same time.
let thumbQueue = Promise.resolve()

function Thumb({ item }: { item: Item }) {
  const ref = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState('')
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
            if (live) setSrc(canvas.toDataURL('image/jpeg', 0.84))
          } finally {
            dispose(canvas)
          }
        })
        .catch(() => {
          if (live) setSrc('error')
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

type Props = {
  t: Translate
  items: Item[]
  selectedCount: number
  currentId: number
  position: number
  activeItem?: Item
  sample: boolean
  range: string
  setRange: (value: string) => void
  onUpload: () => void
  onFiles: (files: File[]) => void
  onDemo: () => void
  onClear: () => void
  onSelectRange: (value?: boolean) => void
  onFocus: (id: number) => void
  onToggleEnabled: (index: number, enabled: boolean) => void
  onMove: (from: number, to: number) => void
  pickerRef: React.RefObject<HTMLInputElement | null>
}

export function PageQueue({
  t,
  items,
  selectedCount,
  currentId,
  position,
  activeItem,
  sample,
  range,
  setRange,
  onUpload,
  onFiles,
  onDemo,
  onClear,
  onSelectRange,
  onFocus,
  onToggleEnabled,
  onMove,
  pickerRef,
}: Props) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = listRef.current
    const active = root?.querySelector<HTMLElement>('.current')
    if (root && active) {
      const bounds = root.getBoundingClientRect()
      const box = active.getBoundingClientRect()
      if (box.top < bounds.top || box.bottom > bounds.bottom)
        root.scrollTop += box.top - bounds.top - 5
      if (box.left < bounds.left || box.right > bounds.right)
        root.scrollLeft += box.left - bounds.left - 5
    }
  }, [currentId, position])

  return (
    <aside className="queue">
      <input
        hidden
        multiple
        ref={pickerRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.webp,.png"
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files])
          e.target.value = ''
        }}
      />
      <div className="queueTop">
        <h3>
          <span className="stepBadge">1</span>
          {t('导入选页', 'Import & select')}
          <em>{items.length}</em>
          {items.length > 0 && (
            <button
              type="button"
              className="clear"
              title={t('清空列表', 'Clear queue')}
              aria-label={t('清空列表', 'Clear queue')}
              onClick={onClear}
            >
              <Trash2 />
            </button>
          )}
        </h3>
        <button className="upload" onClick={onUpload}>
          <Plus />
          {t('添加文件 / 拖入 PDF', 'Add or drop files')}
        </button>
        <small>
          PDF / JPG / PNG / WebP
          <br />
          {t('PPT 请先另存为 PDF', 'Save PPT as PDF first')}
        </small>
        {(!items.length || sample) && (
          <button className="demo" onClick={onDemo}>
            <FlaskConical />
            {t('试用示例课件', 'Try Demo Lecture Deck')}
          </button>
        )}
      </div>
      {items.length > 0 && (
        <>
          <div className="selection">
            <span>
              {t('已选', 'Selected')} <b>{selectedCount}</b> / {items.length}
            </span>
            <button
              className="text"
              onClick={() => onSelectRange(selectedCount !== items.length)}
            >
              {selectedCount === items.length ? t('取消全选', 'None') : t('全选', 'All')}
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              onSelectRange()
            }}
          >
            <input
              aria-label={t('页码范围', 'Page range')}
              placeholder={t('页码范围，如 1-3, 5', 'Range e.g. 1-3, 5')}
              value={range}
              onChange={(e) => setRange(e.target.value)}
            />
            <button
              type="submit"
              title={t('应用范围', 'Apply range')}
              aria-label={t('应用范围', 'Apply range')}
            >
              <ArrowRight />
            </button>
          </form>
          <div className="thumbs" ref={listRef}>
            {items.map((p, i) => (
              <div
                className={
                  'tile ' + (p.id === currentId ? 'current ' : '') + (p.enabled ? '' : 'excluded')
                }
                key={p.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const data = e.dataTransfer.getData('text/plain')
                  if (/^\d+$/.test(data) && items[+data]) {
                    e.stopPropagation()
                    onMove(+data, i)
                  }
                }}
              >
                <button
                  className="choose"
                  title={p.file.name + ' · ' + (p.index + 1)}
                  onClick={() => onFocus(p.id)}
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
                  onClick={() => onToggleEnabled(i, !p.enabled)}
                >
                  {p.enabled && <Check />}
                </button>
              </div>
            ))}
          </div>
          {activeItem && (
            <div className="filename">
              <FileText />
              <span>{activeItem.file.name}</span>
            </div>
          )}
        </>
      )}
    </aside>
  )
}
