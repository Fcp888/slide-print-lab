import { BookOpen, RotateCcw } from 'lucide-react'
import { defaultLayout, papers, type Layout, type Nup } from '../lib/imposition'
import type { Translate } from '../lib/presets'
import { Toggle } from './Controls'

function DuplexHint({
  order,
  sideCount,
  selectedCount,
  t,
}: {
  order: Layout['order']
  sideCount: number
  selectedCount: number
  t: Translate
}) {
  const oddCount = Math.ceil(sideCount / 2)
  const evenCount = Math.floor(sideCount / 2)
  const padTotal = Math.ceil(selectedCount / 4) * 4

  if (order === 'booklet') {
    return (
      <div className="duplexHint" data-order={order}>
        <svg viewBox="0 0 180 60" aria-hidden="true">
          <rect x="18" y="8" width="144" height="44" rx="4" fill="#fff" stroke="#7771ef" strokeWidth="1.5" />
          <line x1="90" y1="6" x2="90" y2="54" stroke="#5146dc" strokeWidth="1.5" strokeDasharray="3 2.5" />
          <text x="54" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4b5563">
            {t('封底', 'Back')}
          </text>
          <text x="126" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#5146dc">
            {t('封面', 'Front')}
          </text>
          <path d="M90 3 L86 8 L94 8 Z" fill="#5146dc" />
          <text x="16" y="57" fontSize="7.5" fill="#68758b">
            {t('短边翻转', 'Short edge')}
          </text>
        </svg>
        <div>
          <strong>{t('短边翻转 · 沿中线对折', 'Flip on short edge · Fold center')}</strong>
          <p>
            {selectedCount > 0
              ? t(
                  `${selectedCount} 页自动补齐至 ${padTotal} 页（${padTotal / 4} 张纸），请关闭打印机自带小册子。`,
                  `${selectedCount} pages padded to ${padTotal} (${padTotal / 4} sheets). Disable printer booklet mode.`,
                )
              : t(
                  '横向双拼并自动补白至 4 的倍数，印完沿中线对折。',
                  'Landscape pairs padded to a multiple of 4. Fold at the center.',
                )}
          </p>
        </div>
      </div>
    )
  }

  if (order === 'duplex-even-reversed') {
    return (
      <div className="duplexHint" data-order={order}>
        <svg viewBox="0 0 180 60" aria-hidden="true">
          <rect x="14" y="10" width="46" height="40" rx="3" fill="#fff" stroke="#5146dc" strokeWidth="1.5" />
          <rect x="14" y="10" width="8" height="40" rx="2" fill="#e8e6ff" />
          <text x="41" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5146dc">
            1,3…
          </text>
          <path d="M67 23 C80 11, 100 11, 113 23" fill="none" stroke="#118267" strokeWidth="1.8" />
          <path d="M113 23 L107 21 L111 17 Z" fill="#118267" />
          <text x="90" y="44" textAnchor="middle" fontSize="8" fill="#118267" fontWeight="600">
            {t('翻面回放', 'Flip & refeed')}
          </text>
          <rect x="120" y="10" width="46" height="40" rx="3" fill="#fff" stroke="#7c8aa5" strokeWidth="1.5" />
          <rect x="158" y="10" width="8" height="40" rx="2" fill="#eef1f6" />
          <text x="139" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4b5563">
            …4,2
          </text>
        </svg>
        <div>
          <strong>{t('手动双面 · 先奇数后倒序偶数', 'Manual duplex · Odds then reversed evens')}</strong>
          <p>
            {sideCount <= 1
              ? t('当前仅 1 个印面，直接单面打印即可。', 'Only 1 side — print single-sided.')
              : sideCount % 2 === 1
                ? t(
                    `共 ${sideCount} 面：先印前 ${oddCount} 面，抽走末张纸，再将余纸放回印后 ${evenCount} 面。`,
                    `${sideCount} sides: print first ${oddCount}, remove the last sheet, then refeed to print ${evenCount}.`,
                  )
                : t(
                    `共 ${sideCount} 面：先印前 ${oddCount} 面，整叠翻面放回再印后 ${evenCount} 面。`,
                    `${sideCount} sides: print first ${oddCount}, flip stack, then refeed for the remaining ${evenCount}.`,
                  )}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="duplexHint" data-order={order}>
      <svg viewBox="0 0 180 60" aria-hidden="true">
        <rect x="20" y="9" width="46" height="42" rx="3" fill="#fff" stroke="#5146dc" strokeWidth="1.5" />
        <rect x="20" y="9" width="9" height="42" rx="2" fill="#e8e6ff" />
        <text x="47" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5146dc">
          1
        </text>
        <line x1="90" y1="8" x2="90" y2="52" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 2" />
        <rect x="114" y="9" width="46" height="42" rx="3" fill="#fff" stroke="#7c8aa5" strokeWidth="1.5" />
        <rect x="151" y="9" width="9" height="42" rx="2" fill="#eef1f6" />
        <text x="133" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4b5563">
          2
        </text>
      </svg>
      <div>
        <strong>{t('装订边自动左右交替', 'Alternating left / right gutter')}</strong>
        <p>
          {t(
            '双面打印默认选「长边翻转」（像翻书一样），避免背面上下颠倒。',
            'Use long-edge duplex (book flip) so back pages stay upright.',
          )}
        </p>
      </div>
    </div>
  )
}

type Props = {
  t: Translate
  l: Layout
  layout: (v: Layout) => void
  dpi: number
  setDpi: (n: number) => void
  native: boolean
  setNative: (v: boolean) => void
  canNative: boolean
  sideCount: number
  selectedCount: number
}

export function LayoutSettings({
  t,
  l,
  layout,
  dpi,
  setDpi,
  native,
  setNative,
  canNative,
  sideCount,
  selectedCount,
}: Props) {
  const book = l.order === 'booklet'
  return (
    <>
      <section>
        <h3>
          {t('纸张与方向', 'Paper and orientation')}
          <button
            className="text"
            onClick={() => {
              layout(defaultLayout)
              setDpi(180)
              setNative(true)
            }}
          >
            <RotateCcw />
            {t('重置', 'Reset')}
          </button>
        </h3>
        <div className="choices">
          {(Object.keys(papers) as Array<Layout['paper']>).map((p) => (
            <button
              key={p}
              aria-pressed={l.paper === p}
              onClick={() => layout({ ...l, paper: p })}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="choices">
          {(['auto', 'portrait', 'landscape'] as const).map((v, i) => (
            <button
              key={v}
              disabled={book}
              aria-pressed={book ? i === 2 : l.orientation === v}
              onClick={() => layout({ ...l, orientation: v })}
            >
              {[t('自动', 'Auto'), t('纵向', 'Portrait'), t('横向', 'Landscape')][i]}
            </button>
          ))}
        </div>
        <h3>{t('每面页数', 'Pages per side')}</h3>
        <div className="choices">
          {([1, 2, 4, 6, 9] as Nup[]).map((n) => (
            <button
              disabled={book}
              key={n}
              aria-pressed={(book ? 2 : l.nup) === n}
              onClick={() => layout({ ...l, nup: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>
          <BookOpen />
          {t('装订与顺序', 'Binding and order')}
        </h3>
        <select
          aria-label={t('印面顺序', 'Side order')}
          value={l.order}
          onChange={(e) => layout({ ...l, order: e.target.value as Layout['order'] })}
        >
          <option value="normal">{t('正常顺序', 'Normal')}</option>
          <option value="duplex-even-reversed">
            {t('手动双面 · 偶数面倒序', 'Odd sides, then reversed evens')}
          </option>
          <option value="booklet">{t('骑马钉 · 小册子', 'Saddle stitch / booklet')}</option>
        </select>
        <DuplexHint order={l.order} sideCount={sideCount} selectedCount={selectedCount} t={t} />
        {(['margin', 'gutter', 'gap'] as const).map((k, i) => (
          <label className="number" key={k}>
            {
              [
                t('外边距', 'Margin'),
                book ? t('折缝留白', 'Fold space') : t('装订留白', 'Gutter'),
                t('页面间距', 'Gap'),
              ][i]
            }
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={l[k]}
              onChange={(e) =>
                layout({ ...l, [k]: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })
              }
            />{' '}
            mm
          </label>
        ))}
      </section>
      <section>
        {(['guides', 'frame', 'numbers'] as const).map((k, i) => (
          <Toggle
            key={k}
            label={
              [
                book ? t('折叠虚线', 'Fold guide') : t('裁切虚线', 'Cut guides'),
                t('细边框', 'Thin frame'),
                t('页码', 'Page numbers'),
              ][i]
            }
            on={l[k]}
            change={() => layout({ ...l, [k]: !l[k] })}
          />
        ))}
      </section>
      <section>
        <h3>{t('导出质量', 'Export quality')}</h3>
        <select aria-label="DPI" value={dpi} onChange={(e) => setDpi(+e.target.value)}>
          {[120, 180, 240].map((n, i) => (
            <option key={n} value={n}>
              {[t('草稿', 'Draft'), t('打印', 'Print'), t('精细', 'Crisp')][i]} · {n} DPI
            </option>
          ))}
        </select>
        <Toggle
          label={t('保留 PDF 矢量', 'Keep PDF vectors')}
          on={canNative && native}
          disabled={!canNative}
          change={() => setNative(!native)}
        />
        <p>
          {t(
            '仅对使用「保留原稿」且未裁边、未调色的 PDF 页面生效。其余页面按所选 DPI 输出。',
            'Applies to Original PDF pages without adjustments or crop. Other pages use the selected DPI.',
          )}
        </p>
      </section>
    </>
  )
}
