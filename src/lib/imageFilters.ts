export type Mode = 'original' | 'bleach' | 'gray' | 'scan' | 'threshold'
export type Filters = {
  mode: Mode
  brightness: number
  contrast: number
  clip: number
  shadow: number
  crop: boolean
  sensitivity: number
  padding: number
}
export const defaults: Filters = {
  mode: 'bleach',
  brightness: 0,
  contrast: 0,
  clip: 255,
  shadow: 85,
  crop: false,
  sensitivity: 75,
  padding: 2,
}
export function resolveFilters(global: Filters, preset?: Mode): Filters {
  return preset === undefined ? global : { ...global, mode: preset }
}
export type Pixels = Pick<ImageData, 'width' | 'height' | 'data'>
export type Bounds = { x: number; y: number; width: number; height: number }
const luma = (d: Uint8ClampedArray, i: number) => (54 * d[i] + 183 * d[i + 1] + 19 * d[i + 2]) / 256
export function histogram({ data }: Pixels) {
  const bins = new Uint32Array(256)
  for (let i = 0; i < data.length; i += 4) bins[Math.round(luma(data, i))]++
  return bins
}
function percentile(bins: Uint32Array, count: number) {
  for (let i = 0; i < 256; i++) if ((count -= bins[i]) <= 0) return i
  return 255
}
export function isDark(p: Pixels) {
  return percentile(histogram(p), p.width * p.height * 0.55) < 115
}
export function coverage({ data }: Pixels) {
  let ink = 0
  for (let i = 0; i < data.length; i += 4) ink += ((255 - luma(data, i)) * data[i + 3]) / 255
  return (ink * 400) / (255 * data.length)
}
export function savings(before: number, after: number) {
  return before > 0 ? (100 * (before - after)) / before : null
}
export function nativeEligible(f: Filters) {
  return f.mode === 'original' && !f.crop && !f.brightness && !f.contrast && f.clip === 255
}

// Estimate the paper surface from bright local quantiles. Interpolate tile centers
// to avoid seams and keep the auxiliary storage independent of the image DPI.
function paper({ width: w, height: h, data: d }: Pixels) {
  const tile = Math.max(8, Math.ceil(Math.min(w, h) / 24)),
    nx = Math.ceil(w / tile),
    ny = Math.ceil(h / tile)
  const grid = new Float32Array(nx * ny),
    bins = new Uint32Array(256)
  for (let row = 0; row < ny; row++)
    for (let col = 0; col < nx; col++) {
      bins.fill(0)
      let n = 0
      for (let y = row * tile; y < Math.min(h, (row + 1) * tile); y++)
        for (let x = col * tile; x < Math.min(w, (col + 1) * tile); x++) {
          bins[Math.round(luma(d, 4 * (y * w + x)))]++
          n++
        }
      grid[row * nx + col] = Math.max(75, percentile(bins, n * 0.88))
    }
  return (x: number, y: number) => {
    const u = Math.max(0, x / tile - 0.5),
      v = Math.max(0, y / tile - 0.5)
    const a = Math.floor(u),
      b = Math.floor(v),
      right = Math.min(nx - 1, a + 1)
    const sample = (r: number) => grid[r * nx + a] * (1 - u + a) + grid[r * nx + right] * (u - a)
    return sample(b) * (1 - v + b) + sample(Math.min(ny - 1, b + 1)) * (v - b)
  }
}

/** In-place on caller-owned, white-composited pixels. No DOM dependency. */
export function applyFilters<T extends Pixels>(p: T, f: Filters): T {
  const { width: w, data: d } = p
  const bg = f.mode === 'scan' ? paper(p) : null
  const base = f.mode === 'bleach' ? percentile(histogram(p), w * p.height * 0.55) : 255
  // Estimate the dominant background color at the histogram peak level.
  const color = [0, 0, 0]
  if (base < 115) {
    let hits = 0
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(luma(d, i) - base) > 4) continue
      hits++
      for (let c = 0; c < 3; c++) color[c] += d[i + c]
    }
    for (let c = 0; c < 3; c++) color[c] /= hits
  }
  const slope = 2 ** (f.contrast / 60)
  for (let i = 0; i < d.length; i += 4) {
    const y = luma(d, i)
    if (base < 115) {
      const hi = Math.max(d[i], d[i + 1], d[i + 2]),
        lo = Math.min(d[i], d[i + 1], d[i + 2])
      const t = Math.min(1, Math.abs(y - base) / (255 - base))
      // Keep the hue of saturated marks, but give pale highlights enough contrast on paper.
      const distance = Math.max(
        Math.abs(d[i] - color[0]),
        Math.abs(d[i + 1] - color[1]),
        Math.abs(d[i + 2] - color[2]),
      )
      const saturation =
        Math.min(1, (hi - lo) / 85) * Math.min(1, Math.max(0, (distance - 30) / 75))
      const neutral = 255 - 230 * t
      for (let c = i; c < i + 3; c++)
        d[c] = neutral * (1 - saturation) + (18 + (125 * (d[c] - lo)) / (hi - lo || 1)) * saturation
    } else if (f.mode === 'gray' || f.mode === 'threshold') {
      d[i] = d[i + 1] = d[i + 2] = 128 + (y - 128) * (f.mode === 'gray' ? 1.45 : 1)
    } else if (bg) {
      const k = 1 + ((255 / bg((i / 4) % w, Math.floor(i / 4 / w)) - 1) * f.shadow) / 100
      for (let c = i; c < i + 3; c++) d[c] *= k
    }
    for (let c = i; c < i + 3; c++) {
      const value = (((d[c] - 128) * slope + 128 + f.brightness) * 255) / f.clip
      d[c] = f.mode === 'threshold' ? (value < 150 ? 0 : 255) : value
    }
  }
  return p
}

// Compare to the median perimeter color, retaining even thin lines.
// Padding is a percentage of the shorter edge, so preview and export agree.
export function detectContentBounds(
  { width: w, height: h, data: d }: Pixels,
  sensitivity = 75,
  padding = 2,
): Bounds {
  const full = { x: 0, y: 0, width: w, height: h }
  const edge: number[] = []
  for (let x = 0; x < w; x++) edge.push(x * 4, ((h - 1) * w + x) * 4)
  for (let y = 0; y < h; y++) edge.push(y * w * 4, ((y + 1) * w - 1) * 4)
  const [r, g, b] = [0, 1, 2].map(
    (c) => edge.map((i) => d[i + c]).sort((a, b) => a - b)[Math.floor(edge.length / 2)],
  )
  const threshold = 5 + (100 - sensitivity) * 0.75
  let l = w,
    t = h,
    right = -1,
    bottom = -1
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      if (Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - g), Math.abs(d[i + 2] - b)) <= threshold)
        continue
      l = Math.min(l, x)
      t = Math.min(t, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  if (right < 0) return full
  const pad = Math.ceil((Math.min(w, h) * padding) / 100)
  const x = Math.max(l - pad, 0),
    y = Math.max(t - pad, 0)
  return {
    x,
    y,
    width: Math.min(w, right + 1 + pad) - x,
    height: Math.min(h, bottom + 1 + pad) - y,
  }
}
