import { defaults, type Filters, type Mode } from './imageFilters'
import { defaultLayout, type Layout } from './imposition'

export type Translate = (cn: string, en: string) => string

export function presetName(mode: Mode, t: Translate) {
  return {
    original: t('保留原稿', 'Original'),
    bleach: t('智能省墨', 'Smart bleach'),
    gray: t('高对比灰度', 'High contrast'),
    scan: t('扫描去阴影', 'Remove shadows'),
    threshold: t('黑白二值化', 'Black & white'),
  }[mode]
}

export type QuickPresetId = 'handout' | 'notes' | 'crisp' | 'color'

export type QuickPreset = {
  id: QuickPresetId
  label: (t: Translate) => string
  hint: (t: Translate) => string
  filters: Filters
  layout: Layout
  dpi: number
  native: boolean
}

export const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'handout',
    label: (t) => t('省纸讲义 2×2 双面', 'Eco 2×2 duplex'),
    hint: (t) => t('4 合 1 · 深底转白 · 省纸', '4-up · Bleach · Duplex'),
    filters: { ...defaults, mode: 'bleach' },
    layout: {
      ...defaultLayout,
      paper: 'A4',
      orientation: 'auto',
      nup: 4,
      margin: 10,
      gutter: 6,
      gap: 4,
      guides: false,
      frame: false,
      numbers: true,
      order: 'duplex-even-reversed',
    },
    dpi: 180,
    native: true,
  },
  {
    id: 'notes',
    label: (t) => t('复习笔记留白', 'Study notes'),
    hint: (t) => t('2 合 1 · 留白线框', '2-up · Wide margin · Frame'),
    filters: { ...defaults, mode: 'bleach' },
    layout: {
      ...defaultLayout,
      paper: 'A4',
      orientation: 'auto',
      nup: 2,
      margin: 14,
      gutter: 8,
      gap: 10,
      guides: true,
      frame: true,
      numbers: true,
      order: 'normal',
    },
    dpi: 180,
    native: true,
  },
  {
    id: 'crisp',
    label: (t) => t('大字清晰打印', 'Clear large print'),
    hint: (t) => t('单页灰度 · 240 DPI', '1-up · Grayscale · 240 DPI'),
    filters: { ...defaults, mode: 'gray' },
    layout: {
      ...defaultLayout,
      paper: 'A4',
      orientation: 'auto',
      nup: 1,
      margin: 10,
      gutter: 0,
      gap: 0,
      guides: false,
      frame: false,
      numbers: false,
      order: 'normal',
    },
    dpi: 240,
    native: true,
  },
  {
    id: 'color',
    label: (t) => t('彩印展示', 'Color presentation'),
    hint: (t) => t('单页原色 · 保留矢量', '1-up · Original · Vector'),
    filters: {
      ...defaults,
      mode: 'original',
      brightness: 0,
      contrast: 0,
      clip: 255,
      crop: false,
    },
    layout: {
      ...defaultLayout,
      paper: 'A4',
      orientation: 'auto',
      nup: 1,
      margin: 8,
      gutter: 0,
      gap: 0,
      guides: false,
      frame: false,
      numbers: false,
      order: 'normal',
    },
    dpi: 240,
    native: true,
  },
]

function shallowEqual<T extends Record<string, string | number | boolean>>(a: T, b: T) {
  return (Object.keys(a) as (keyof T)[]).every((k) => a[k] === b[k])
}

export function matchesQuickPreset(
  preset: QuickPreset,
  filters: Filters,
  layout: Layout,
  dpi: number,
  native: boolean,
  hasOverrides = false,
) {
  return (
    !hasOverrides &&
    dpi === preset.dpi &&
    native === preset.native &&
    shallowEqual(filters, preset.filters) &&
    shallowEqual(layout, preset.layout)
  )
}
