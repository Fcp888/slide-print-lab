import {
  Aperture,
  BookOpen,
  Check,
  Contrast,
  Crop,
  FileImage,
  Layers,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Sun,
  SwatchBook,
} from 'lucide-react'
import { defaults, type Filters, type Mode } from './lib/imageFilters'
import { defaultLayout, papers, type Layout, type Nup } from './lib/imposition'
import type { Item } from './lib/source'
import type { Translate } from './Preview'
import type { CSSProperties } from 'react'

export function presetName(mode: Mode, t: Translate) {
  return {
    original: t('保留原稿', 'Original'),
    bleach: t('智能省墨', 'Smart bleach'),
    gray: t('高对比灰度', 'High contrast'),
    scan: t('扫描去阴影', 'Remove shadows'),
    threshold: t('黑白二值化', 'Black & white'),
  }[mode]
}

function Slider({
  label,
  value,
  min,
  max,
  change,
  unit = '',
}: {
  label: string
  value: number
  min: number
  max: number
  change: (v: number) => void
  unit?: string
}) {
  return (
    <label className="slider">
      {label}
      <input
        type="range"
        style={{ '--fill': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties}
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
      <output>
        {value}
        {unit}
      </output>
    </label>
  )
}
function Toggle({
  label,
  on,
  change,
  disabled = false,
}: {
  label: string
  on: boolean
  change: () => void
  disabled?: boolean
}) {
  return (
    <button className="toggle" role="switch" aria-checked={on} disabled={disabled} onClick={change}>
      {label}
      <span />
    </button>
  )
}
type Props = {
  t: Translate
  print: boolean
  tab: (v: boolean) => void
  f: Filters
  filters: (v: Filters) => void
  l: Layout
  layout: (v: Layout) => void
  dpi: number
  setDpi: (n: number) => void
  native: boolean
  setNative: (v: boolean) => void
  canNative: boolean
  items: Item[]
  position: number
  setPreset: (preset?: Mode) => void
  resetOverrides: () => void
}
export function Settings({
  t,
  print,
  tab,
  f,
  filters,
  l,
  layout,
  dpi,
  setDpi,
  native,
  setNative,
  canNative,
  items,
  position,
  setPreset,
  resetOverrides,
}: Props) {
  const page = items[position]
  const modes = [
    ['original', FileImage, t('保留原始色彩', 'Keep source colors')],
    ['bleach', Sun, t('深底转白，保留彩色重点', 'Lighten dark backgrounds')],
    ['gray', SwatchBook, t('增强文字与图表对比', 'Grayscale for text and charts')],
    ['scan', ScanLine, t('均衡纸张亮度', 'Even out scanned paper')],
    ['threshold', Contrast, t('纯黑文字，纯白背景', 'Hard threshold for line art')],
  ] as const
  function slider(
    k: 'brightness' | 'contrast' | 'clip' | 'shadow' | 'sensitivity' | 'padding',
    label: string,
    min: number,
    max: number,
    unit = '',
  ) {
    return (
      <Slider
        label={label}
        value={f[k]}
        min={min}
        max={max}
        unit={unit}
        change={(v) => filters({ ...f, [k]: v })}
      />
    )
  }
  const book = l.order === 'booklet'
  return (
    <aside className="settings">
      <div className="tabs">
        <button className={!print ? 'active' : ''} onClick={() => tab(false)}>
          <SlidersHorizontal />
          {t('图像处理', 'Filters')}
        </button>
        <button className={print ? 'active' : ''} onClick={() => tab(true)}>
          <Layers />
          {t('打印排版', 'Layout')}
        </button>
      </div>
      <div className="options" key={String(print)}>
        {!print ? (
          <>
            <section>
              <h3>
                {t('全局预设', 'Global preset')}
                <button className="text" onClick={() => filters(defaults)}>
                  <RotateCcw />
                  {t('重置', 'Reset')}
                </button>
              </h3>
              <div className="modes">
                {modes.map(([mode, Icon, sub]) => (
                  <button
                    key={mode}
                    aria-pressed={f.mode === mode}
                    className={mode}
                    onClick={() => filters({ ...f, mode })}
                  >
                    <span>
                      <Icon />
                    </span>
                    <div>
                      {presetName(mode, t)}
                      <small>{sub}</small>
                    </div>
                    {mode === f.mode ? <Check className="tick" /> : <b />}
                  </button>
                ))}
              </div>
              {page && (
                <>
                  <h3 className="pagePreset">
                    <label htmlFor="page-preset">
                      {t(`第 ${position + 1} 页预设`, `Page ${position + 1} preset`)}
                    </label>
                    {items.some((p) => p.preset) && (
                      <button className="text" onClick={resetOverrides}>
                        {t('重置所有单页预设', 'Reset overrides')}
                      </button>
                    )}
                  </h3>
                  <select
                    id="page-preset"
                    value={page.preset ?? ''}
                    onChange={(e) => setPreset((e.target.value || undefined) as Mode | undefined)}
                  >
                    <option value="">
                      {t('跟随全局', 'Use global')} · {presetName(f.mode, t)}
                    </option>
                    {modes.map(([mode]) => (
                      <option key={mode} value={mode}>
                        {presetName(mode, t)}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </section>
            <section>
              <h3>
                <Aperture />
                {t('精细调整', 'Fine tuning')}
              </h3>
              {slider('brightness', t('亮度', 'Brightness'), -80, 80)}
              {slider('contrast', t('对比度', 'Contrast'), -80, 80)}
              {slider('clip', t('纸白阈值', 'White clip'), 150, 255)}
              {(f.mode === 'scan' || items.some((p) => p.preset === 'scan')) &&
                slider('shadow', t('去阴影', 'Shadow strength'), 0, 100, '%')}
            </section>
            <section>
              <h3>
                <Crop />
                <Toggle
                  label={t('自动裁边', 'Auto crop')}
                  on={f.crop}
                  change={() => filters({ ...f, crop: !f.crop })}
                />
              </h3>
              {f.crop ? (
                <>
                  {slider('sensitivity', t('灵敏度', 'Sensitivity'), 0, 100)}
                  {slider('padding', t('安全留白', 'Padding'), 0, 10, '%')}
                  <p>
                    {t(
                      '逐页检测。请在拼版预览中检查浅色细节。',
                      'Check pale details in the sheet preview.',
                    )}
                  </p>
                </>
              ) : (
                <p>{t('按每页内容识别并移除多余边距', 'Detect excess margins on each page.')}</p>
              )}
            </section>
          </>
        ) : (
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
              <p>
                {book
                  ? t(
                      '横向双拼，空白补齐。短边翻转，沿中线折叠。',
                      'Landscape pairs, blank padding. Flip short edge and fold.',
                    )
                  : l.order === 'normal'
                    ? t('装订线在奇数面靠左，偶数面靠右。', 'Gutter alternates left and right.')
                    : t(
                        '奇数面先印，偶数面倒序。若总面数为奇数，回放纸张前取出最后一张。',
                        'Print odds first. If the side count is odd, set the last sheet aside before refeeding.',
                      )}
              </p>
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
        )}
      </div>
    </aside>
  )
}
