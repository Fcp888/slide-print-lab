import {
  Aperture,
  Check,
  Contrast,
  Crop,
  FileImage,
  RotateCcw,
  ScanLine,
  Sun,
  SwatchBook,
} from 'lucide-react'
import { defaults, type Filters, type Mode } from '../lib/imageFilters'
import { presetName, type Translate } from '../lib/presets'
import type { Item } from '../lib/source'
import { Slider, Toggle } from './Controls'

type Props = {
  t: Translate
  f: Filters
  filters: (v: Filters) => void
  items: Item[]
  position: number
  setPreset: (preset?: Mode) => void
  resetOverrides: () => void
}

export function FilterSettings({
  t,
  f,
  filters,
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

  const slider = (
    k: 'brightness' | 'contrast' | 'clip' | 'shadow' | 'sensitivity' | 'padding',
    label: string,
    min: number,
    max: number,
    unit = '',
  ) => (
    <Slider
      label={label}
      value={f[k]}
      min={min}
      max={max}
      unit={unit}
      change={(v) => filters({ ...f, [k]: v })}
    />
  )

  return (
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
  )
}
