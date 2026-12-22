import { it, expect } from 'vitest'
import { parseRange, move } from '../src/lib/pageSelection'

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
