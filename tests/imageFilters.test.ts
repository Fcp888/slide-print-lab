import { describe, it, expect } from 'vitest'
import {
  applyFilters,
  defaults,
  coverage,
  savings,
  detectContentBounds,
  isDark,
  nativeEligible,
  resolveFilters,
  type Pixels,
} from '../src/lib/imageFilters'

function sample(fn: (x: number, y: number) => number | number[], width = 120, height = 80): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < data.length; i += 4) {
    const color = fn((i / 4) % width, Math.floor(i / 4 / width))
    data.set(typeof color === 'number' ? [color, color, color, 255] : [...color, 255], i)
  }
  return { data, width, height }
}
it('inherits global changes unless a preset is pinned, including the current global mode', () => {
  const global = { ...defaults, crop: true, brightness: 12, shadow: 62 }
  const changed = { ...global, mode: 'gray' as const }
  expect(resolveFilters(changed)).toEqual(changed)
  expect(resolveFilters(changed, global.mode)).toEqual(global)
  expect(resolveFilters(changed, 'scan')).toEqual({ ...global, mode: 'scan' })
  expect(nativeEligible(resolveFilters(changed, 'original'))).toBe(false)
  expect(changed.mode).toBe('gray')
})

describe('luminance and bleach', () => {
  it('detects by percentile and leaves light pages intact', () => {
    const p = sample((x) => (x < 60 ? 0 : 230))
    expect(isDark(p)).toBe(false)
    const copy = p.data.slice()
    applyFilters(p, defaults)
    expect(p.data).toEqual(copy)
  })
  it('whitens navy, darkens white text and keeps teal accents', () => {
    const p = sample((x) => (x === 0 ? 255 : x === 1 ? [40, 210, 201] : [16, 31, 57]))
    expect(isDark(p)).toBe(true)
    const { data: d } = applyFilters(p, defaults)
    expect(d[0]).toBeLessThan(35)
    expect(d[5]).toBeGreaterThan(d[4] + 60)
    expect(d[6]).toBeGreaterThan(d[4] + 60)
    expect(d[8]).toBe(255)
  })
  it('removes a saturated blue background too', () => {
    const p = sample(() => [0, 0, 180])
    expect(coverage(applyFilters(p, defaults))).toBeLessThan(0.5)
  })
  it('measures coverage and handles blank sheets and increased ink', () => {
    expect(coverage(sample((x) => (x < 60 ? 0 : 255)))).toBe(50)
    expect(coverage(sample(() => 255))).toBe(0)
    expect(savings(0, 0)).toBeNull()
    expect(savings(80, 20)).toBe(75)
    expect(savings(20, 40)).toBe(-100)
  })
  it('only permits untouched original vector output', () => {
    const f = { ...defaults, mode: 'original' as const }
    expect(nativeEligible(f)).toBe(true)
    for (const change of [{ brightness: 1 }, { clip: 254 }, { contrast: 2 }, { crop: true }])
      expect(nativeEligible({ ...f, ...change })).toBe(false)
  })
  it('thresholds only after tonal adjustments', () => {
    const p = sample((x) => x + 80)
    applyFilters(p, { ...defaults, mode: 'threshold', brightness: 20 })
    expect(p.data[49 * 4]).toBe(0)
    expect(p.data[50 * 4]).toBe(255)
  })
})
it('reduces paper variance without erasing text', () => {
  const p = sample((x, y) => (y === 40 ? 20 : 120 + x))
  function variance() {
    const row = Array.from({ length: 120 }, (_, i) => p.data[i * 4])
    const mean = row.reduce((a, b) => a + b) / 120
    return row.reduce((a, b) => a + (b - mean) ** 2, 0) / 120
  }
  const before = variance()
  applyFilters(p, { ...defaults, mode: 'scan', shadow: 100 })
  expect(variance()).toBeLessThan(before * 0.05)
  expect(p.data[40 * 120 * 4]).toBeLessThan(50)
})
it.each([0, 255])('crops %i borders and pads in image units', (bg) => {
  const p = sample((x, y) => (x >= 10 && x < 80 && y >= 20 && y < 70 ? 255 - bg : bg))
  expect(detectContentBounds(p, 75, 0)).toEqual({ x: 10, y: 20, width: 70, height: 50 })
  expect(detectContentBounds(p, 75, 5)).toEqual({ x: 6, y: 16, width: 78, height: 58 })
})
it('retains blank pages, and clamps padding at the page edge', () => {
  expect(detectContentBounds(sample(() => 10))).toEqual({ x: 0, y: 0, width: 120, height: 80 })
  const faint = sample((x, y) => (x === 1 && y === 1 ? 240 : 255))
  expect(detectContentBounds(faint, 100, 5)).toEqual({ x: 0, y: 0, width: 6, height: 6 })
  expect(detectContentBounds(faint, 10).width).toBe(120)
})
