import { Layers, SlidersHorizontal, Sparkles } from 'lucide-react'
import type { Filters, Mode } from '../lib/imageFilters'
import type { Layout } from '../lib/imposition'
import { matchesQuickPreset, QUICK_PRESETS, type QuickPreset, type Translate } from '../lib/presets'
import type { Item } from '../lib/source'
import { FilterSettings } from './FilterSettings'
import { LayoutSettings } from './LayoutSettings'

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
  applyQuickPreset: (preset: QuickPreset) => void
  sideCount: number
  selectedCount: number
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
  applyQuickPreset,
  sideCount,
  selectedCount,
}: Props) {
  return (
    <aside className="settings">
      <div className="quickPresets">
        <div className="quickTitle">
          <span className="stepBadge">2</span>
          <Sparkles />
          <span>{t('一键打印方案', 'Quick print presets')}</span>
        </div>
        <div className="quickGrid">
          {QUICK_PRESETS.map((preset) => {
            const active = matchesQuickPreset(
              preset,
              f,
              l,
              dpi,
              native,
              items.some((p) => p.preset),
            )
            return (
              <button
                key={preset.id}
                type="button"
                className="quickCard"
                data-preset={preset.id}
                aria-pressed={active}
                onClick={() => applyQuickPreset(preset)}
              >
                <strong>{preset.label(t)}</strong>
                <small>{preset.hint(t)}</small>
              </button>
            )
          })}
        </div>
      </div>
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
          <FilterSettings {...{ t, f, filters, items, position, setPreset, resetOverrides }} />
        ) : (
          <LayoutSettings
            {...{ t, l, layout, dpi, setDpi, native, setNative, canNative, sideCount, selectedCount }}
          />
        )}
      </div>
    </aside>
  )
}
