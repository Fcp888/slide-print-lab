import type { Item } from './source'

export function resetOverrides(items: Item[]) {
  return items.map((item) => (item.preset ? { ...item, preset: undefined } : item))
}

/** One-based positions in the current queue. Reject the entire edit on error. */
export function parseRange(value: string, count: number) {
  const selected = new Set<number>()
  for (const part of value.replaceAll('，', ',').split(',')) {
    const m = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(part)
    if (!m) throw Error('range')
    const start = Number(m[1]),
      end = Number(m[2] ?? m[1])
    if (start < 1 || end < start || end > count) throw Error('range')
    for (let n = start; n <= end; n++) selected.add(n)
  }
  return selected
}
export function move<T>(items: T[], from: number, to: number) {
  if (Math.min(from, to) < 0 || Math.max(from, to) >= items.length) return items
  const result = items.slice()
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}
