import { it, expect } from 'vitest'
import { parseRange, move, resetOverrides } from '../src/lib/pageSelection'
import type { Item } from '../src/lib/source'

it('parses one-based disjoint ranges and deduplicates', () => {
  expect([...parseRange('1-3, 5， 8-10, 2', 10)]).toEqual([1, 2, 3, 5, 8, 9, 10])
})
it.each(['', '1,', '2--3', '0', '3-1', '3-11', 'x', '2.5'])('rejects invalid edit %s', (v) =>
  expect(() => parseRange(v, 10)).toThrow(),
)
it('moves a page without mutating the original', () => {
  const a = ['x', 'y', 'z']
  expect(move(a, 0, 2)).toEqual(['y', 'z', 'x'])
  expect(move(a, 1, -1)).toEqual(['x', 'y', 'z'])
})
it('keeps overrides on their pages and clears them even on excluded pages', () => {
  const file = new File([], 'deck.pdf')
  const base = { file, aspect: 1, turn: 0, enabled: true }
  const queue: Item[] = [
    { ...base, id: 1, index: 0, preset: 'original' },
    { ...base, id: 2, index: 1, preset: 'scan', enabled: false, turn: 90 },
    { ...base, id: 3, index: 2 },
  ]
  const moved = move(queue, 0, 2)
  expect(moved.map((p) => [p.id, p.preset])).toEqual([
    [2, 'scan'],
    [3, undefined],
    [1, 'original'],
  ])
  const cleared = resetOverrides(moved)
  expect(cleared.map((p) => p.preset)).toEqual([undefined, undefined, undefined])
  expect(cleared[0]).toMatchObject({ id: 2, enabled: false, turn: 90 })
  expect(queue[0].preset).toBe('original')
})
