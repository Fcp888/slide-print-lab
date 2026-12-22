export const papers = {
  A4: [210, 297],
  A3: [297, 420],
  B5: [176, 250],
  Letter: [215.9, 279.4],
} as const
export type Nup = 1 | 2 | 4 | 6 | 9
export type Layout = {
  paper: keyof typeof papers
  orientation: 'portrait' | 'landscape' | 'auto'
  nup: Nup
  margin: number
  gutter: number
  gap: number
  guides: boolean
  frame: boolean
  numbers: boolean
  order: 'normal' | 'duplex-even-reversed' | 'booklet'
}
export const defaultLayout: Layout = {
  paper: 'A4',
  orientation: 'auto',
  nup: 4,
  margin: 10,
  gutter: 0,
  gap: 4,
  guides: false,
  frame: false,
  numbers: true,
  order: 'normal',
}
export type Rect = { x: number; y: number; width: number; height: number }
export type Side = { number: number; slots: (number | null)[] }
export function fit(cell: Rect, aspect: number): Rect {
  const width = Math.min(cell.width, cell.height * aspect),
    height = width / aspect
  return {
    x: cell.x + (cell.width - width) / 2,
    y: cell.y + (cell.height - height) / 2,
    width,
    height,
  }
}
export function sides(count: number, l: Layout): Side[] {
  const out: Side[] = []
  if (l.order === 'booklet') {
    const total = Math.ceil(count / 4) * 4
    for (let i = 0; i < total / 2; i++) {
      const pair = i % 2 ? [i, total - 1 - i] : [total - 1 - i, i]
      out.push({ number: i + 1, slots: pair.map((n) => (n < count ? n : null)) })
    }
  } else {
    for (let i = 0; i < count; i += l.nup)
      out.push({
        number: out.length + 1,
        slots: Array.from({ length: l.nup }, (_, k) => (i + k < count ? i + k : null)),
      })
  }
  return l.order === 'duplex-even-reversed'
    ? [...out.filter((s) => s.number % 2), ...out.filter((s) => !(s.number % 2)).reverse()]
    : out
}

function gridOptions(n: Nup) {
  return n === 2
    ? [
        [2, 1],
        [1, 2],
      ]
    : n === 6
      ? [
          [3, 2],
          [2, 3],
        ]
      : [[Math.sqrt(n), Math.sqrt(n)]]
}
// Coordinates are millimetres from top left throughout, until the PDF boundary.
export function arrange(aspects: number[], l: Layout) {
  const book = l.order === 'booklet'
  const [short, long] = papers[l.paper]
  let best: ReturnType<typeof geometry> | undefined,
    score = -1
  for (const landscape of book
    ? [true]
    : l.orientation === 'auto'
      ? [false, true]
      : [l.orientation === 'landscape']) {
    for (const [cols, rows] of book ? [[2, 1]] : gridOptions(l.nup)) {
      const g = geometry(landscape ? long : short, landscape ? short : long, cols, rows, l)
      if (Math.min(g.cellWidth, g.contentHeight) < 5) continue
      const sum = (aspects.length ? aspects : [1]).reduce(
        (v, a) => v + Math.min(g.cellWidth ** 2 / a, g.contentHeight ** 2 * a),
        0,
      )
      if (sum > score) {
        score = sum
        best = g
      }
    }
  }
  return best
}
function geometry(width: number, height: number, cols: number, rows: number, l: Layout) {
  const book = l.order === 'booklet',
    gapX = l.gap + (book ? l.gutter : 0)
  const cellWidth = (width - 2 * l.margin - (book ? 0 : l.gutter) - (cols - 1) * gapX) / cols
  const cellHeight = (height - 2 * l.margin - (rows - 1) * l.gap) / rows
  const contentHeight = cellHeight - (l.numbers ? 4 : 0)
  function cells(number: number) {
    const left = l.margin + (number % 2 && !book ? l.gutter : 0)
    return Array.from({ length: cols * rows }, (_, i) => ({
      x: left + (i % cols) * (cellWidth + gapX),
      y: l.margin + Math.floor(i / cols) * (cellHeight + l.gap),
      width: cellWidth,
      height: contentHeight,
    }))
  }
  function guides(number: number) {
    const left = cells(number)[0].x
    const lines: { x: number; y: number; x2: number; y2: number }[] = []
    for (let i = 1; i < cols; i++) {
      const x = left + i * (cellWidth + gapX) - gapX / 2
      lines.push({ x, y: l.margin, x2: x, y2: height - l.margin })
    }
    for (let i = 1; i < rows; i++) {
      const y = l.margin + i * (cellHeight + l.gap) - l.gap / 2
      lines.push({ x: left, y, x2: left + width - l.margin * 2 - (book ? 0 : l.gutter), y2: y })
    }
    return lines
  }
  return { width, height, cols, rows, cellWidth, contentHeight, cells, guides }
}
export const pt = (mm: number) => (mm * 72) / 25.4
