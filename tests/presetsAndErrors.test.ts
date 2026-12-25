import { describe, expect, it } from 'vitest'
import { classifyReadError, formatExportError, formatReadFailures } from '../src/lib/errors'
import { matchesQuickPreset, presetName, QUICK_PRESETS } from '../src/lib/presets'
import { defaults } from '../src/lib/imageFilters'
import { defaultLayout } from '../src/lib/imposition'

const cn = (a: string) => a
const en = (_: string, b: string) => b

describe('quick print presets', () => {
  it('defines four distinct plain-language presets that round-trip match', () => {
    expect(QUICK_PRESETS.map((p) => p.id)).toEqual(['handout', 'notes', 'crisp', 'color'])
    for (const p of QUICK_PRESETS) {
      expect(matchesQuickPreset(p, p.filters, p.layout, p.dpi, p.native)).toBe(true)
      expect(p.label(cn).length).toBeGreaterThan(2)
      expect(p.label(en).length).toBeGreaterThan(2)
    }
    expect(matchesQuickPreset(QUICK_PRESETS[0], defaults, defaultLayout, 180, true)).toBe(false)
    expect(
      matchesQuickPreset(
        QUICK_PRESETS[0],
        QUICK_PRESETS[0].filters,
        QUICK_PRESETS[0].layout,
        QUICK_PRESETS[0].dpi,
        QUICK_PRESETS[0].native,
        true,
      ),
    ).toBe(false)
    expect(presetName('bleach', cn)).toBe('智能省墨')
    expect(presetName('original', en)).toBe('Original')
  })
})

describe('friendly file and export errors', () => {
  it('classifies PPTX, unsupported format, encrypted, zero-page, corrupt PDF and image errors', () => {
    expect(classifyReadError({ name: 'slides.pptx' }, Error('format'))).toBe('ppt')
    expect(classifyReadError({ name: 'notes.docx' }, Error('format'))).toBe('format')
    expect(
      classifyReadError({ name: 'secret.pdf' }, { name: 'PasswordException', message: '' }),
    ).toBe('encrypted')
    expect(classifyReadError({ name: 'blank.pdf' }, Error('empty-pdf'))).toBe('empty-pdf')
    expect(
      classifyReadError({ name: 'bad.pdf' }, { name: 'InvalidPDFException', message: '' }),
    ).toBe('corrupt-pdf')
    expect(classifyReadError({ name: 'scan.png', type: 'image/png' }, Error('decode'))).toBe(
      'image',
    )
    expect(classifyReadError({ name: 'mystery.bin' }, Error('other'))).toBe('unknown')
  })

  it('formats actionable single- and multi-kind read failures and export failures', () => {
    const ppt = formatReadFailures([{ name: 'lecture.pptx', kind: 'ppt' }], cn)
    expect(ppt).toContain('另存为 PDF')
    expect(ppt).toContain('lecture.pptx')

    const mixed = formatReadFailures(
      [
        { name: 'a.pdf', kind: 'encrypted' },
        { name: 'b.pdf', kind: 'empty-pdf' },
      ],
      en,
    )
    expect(mixed).toContain('a.pdf')
    expect(mixed).toContain('password-protected')
    expect(mixed).toContain('b.pdf')
    expect(mixed).toContain('zero pages')
    expect(formatExportError(cn)).toContain('DPI')
  })
})
