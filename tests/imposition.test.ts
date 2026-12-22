import { it, expect } from 'vitest'
import {
  arrange,
  defaultLayout as base,
  fit,
  papers,
  sides,
  type Layout,
} from '../src/lib/imposition'

it.each([1, 2, 4, 6, 9] as const)('%i-up fits every paper and orientation', (nup) => {
  for (const paper of Object.keys(papers) as Layout['paper'][])
    for (const orientation of ['auto', 'landscape', 'portrait'] as const)
      for (const ratio of [0.6, 1.8]) {
        const g = arrange([ratio], { ...base, nup, paper, orientation, gutter: 8 })!
        for (const n of [1, 2]) {
          const cells = g.cells(n)
          expect(cells).toHaveLength(nup)
          for (const c of cells) {
            const r = fit(c, ratio)
            expect(r.width / r.height).toBeCloseTo(ratio)
            expect(r.x).toBeGreaterThanOrEqual(10 - 1e-6)
            expect(r.y).toBeGreaterThanOrEqual(10 - 1e-6)
            expect(r.x + r.width).toBeLessThanOrEqual(g.width - 10 + 1e-6)
            expect(r.y + r.height).toBeLessThanOrEqual(g.height - 10 + 1e-6)
          }
          expect(g.guides(n)).toHaveLength(g.cols + g.rows - 2)
        }
      }
})
it('uses the largest fitted area for single and two-up', () => {
  expect(arrange([1.7], { ...base, nup: 1 })!.width).toBe(297)
  expect(arrange([1.7], { ...base, nup: 2 })!.rows).toBe(2)
  expect(arrange([0.65], { ...base, nup: 2 })!.cols).toBe(2)
})
it('alternates gutter by logical side even when reordered', () => {
  const layout: Layout = { ...base, gutter: 9, order: 'duplex-even-reversed' }
  const g = arrange([1], layout)!
  const plan = sides(18, layout)
  expect(plan.map((s) => s.number)).toEqual([1, 3, 5, 4, 2])
  expect(plan.map((s) => g.cells(s.number)[0].x)).toEqual([19, 19, 19, 10, 10])
  expect(plan[2].slots).toEqual([16, 17, null, null])
})
it('booklet pads and orders outside-in with a centered fold', () => {
  const l: Layout = { ...base, order: 'booklet', gutter: 7 }
  expect(sides(5, l).map((s) => s.slots)).toEqual([
    [null, 0],
    [1, null],
    [null, 2],
    [3, 4],
  ])
  expect(arrange([1], l)!.guides(1)[0].x).toBe(148.5)
  for (let n = 1; n <= 100; n++) {
    const slots = sides(n, l).flatMap((s) => s.slots)
    expect(slots.length % 4).toBe(0)
    expect(slots.filter((s) => s !== null).sort((a, b) => a - b)).toEqual(
      Array.from({ length: n }, (_, i) => i),
    )
  }
})
it('rejects impossible dimensions', () =>
  expect(arrange([1], { ...base, margin: 110 })).toBeUndefined())
