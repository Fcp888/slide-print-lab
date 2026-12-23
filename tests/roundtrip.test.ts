import { afterEach, it, vi, expect, onTestFinished } from 'vitest'
import { createCanvas } from '@napi-rs/canvas'
import { resolve } from 'node:path'
import { demo } from '../src/demo'
import { exportPdf } from '../src/lib/pdfExporter'
import { rasterize } from '../src/lib/raster'
import { defaultLayout } from '../src/lib/imposition'
import { defaults } from '../src/lib/imageFilters'
import { processImage, read, release, type Item } from '../src/lib/source'
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

// Exercise PDF.js and the real exporter in Node. The browser suite checks
// the separate production module worker and service worker URLs.
vi.mock('pdfjs-dist', async () => await import('pdfjs-dist/legacy/build/pdf.mjs'))

afterEach(() => {
  vi.unstubAllGlobals()
})

it('starts fresh when a cleared file is added again at the same position', async () => {
  vi.stubGlobal('createImageBitmap', async () => ({ width: 10, height: 10, close: vi.fn() }))
  const file = new File([], 'worksheet.png')
  const queue = await read(file)
  queue[0].preset = 'scan'
  release(queue)
  const [fresh] = await read(file)
  expect(fresh.id).not.toBe(queue[0].id)
  expect(fresh.preset).toBeUndefined()
})

it('renders the generated deck, imposes it, and extracts native text', async () => {
  vi.stubGlobal('document', { createElement: () => createCanvas(1, 1) })
  const file = await demo().finally(() => vi.unstubAllGlobals())
  GlobalWorkerOptions.workerSrc = './pdf.worker.mjs'
  const fonts = resolve('node_modules/pdfjs-dist/standard_fonts') + '/'
  const doc = await getDocument({ data: await file.arrayBuffer(), standardFontDataUrl: fonts })
    .promise
  try {
    expect(doc.numPages).toBe(12)
    const items: Item[] = Array.from({ length: doc.numPages }, (_, index) => ({
      file,
      index,
      id: index,
      enabled: true,
      aspect: 960 / 540,
      turn: 0,
      doc,
    }))
    for (const native of [false, true]) {
      const data = await exportPdf(
        items.map((p) => (!native && p.index === 2 ? { ...p, preset: 'scan' } : p)),
        { ...defaultLayout, guides: true, frame: true, gutter: 5 },
        { native, filters: native ? { ...defaults, mode: 'original' } : defaults },
        async (item, _, filters) => {
          const page = await doc.getPage(item.index + 1)
          const canvas = createCanvas(960, 540)
          const surface = canvas as unknown as HTMLCanvasElement
          await page.render({ canvas: surface, viewport: page.getViewport({ scale: 1 }) }).promise
          const result = processImage(surface, { ...filters, crop: item.index === 5 }, true)
          if (item.index === 0) expect(result.after).toBeLessThan(result.before * 0.25)
          if (item.index === 5) expect(result.box.width).toBeLessThan(700)
          page.cleanup()
          return {
            jpg: new Uint8Array(canvas.toBuffer('image/jpeg', 95)).buffer,
            aspect: canvas.width / canvas.height,
          }
        },
        new AbortController().signal,
        () => {},
      )
      const out = await getDocument({ data, standardFontDataUrl: fonts }).promise
      try {
        expect(out.numPages).toBe(3)
        const text = (await (await out.getPage(1)).getTextContent()).items
          .map((i) => ('str' in i ? i.str : ''))
          .join(' ')
        expect(text.includes('Wave Mechanics')).toBe(native)
      } finally {
        await out.loadingTask.destroy()
      }
    }
  } finally {
    await doc.loadingTask.destroy()
  }
}, 30000)

it('keeps a vector cover and rasterizes the slide and worksheet with their own presets', async () => {
  vi.stubGlobal('document', { createElement: () => createCanvas(1, 1) })
  const file = await demo()
  GlobalWorkerOptions.workerSrc = './pdf.worker.mjs'
  const standardFontDataUrl = resolve('node_modules/pdfjs-dist/standard_fonts') + '/'
  const doc = await getDocument({ data: await file.arrayBuffer(), standardFontDataUrl }).promise
  onTestFinished(() => doc.loadingTask.destroy())
  const base = { file, doc, enabled: true, aspect: 960 / 540, turn: 0 }
  const signal = new AbortController().signal
  const raster = vi.fn(rasterize(120, signal))
  const data = await exportPdf(
    [
      { ...base, id: 1, index: 0, preset: 'original' },
      { ...base, id: 2, index: 1 },
      { ...base, id: 3, index: 2, preset: 'scan' },
    ],
    defaultLayout,
    { native: true, filters: defaults },
    raster,
    signal,
    vi.fn(),
  )
  expect(raster.mock.calls.map(([p, , f]) => [p.id, f.mode])).toEqual([
    [2, 'bleach'],
    [3, 'scan'],
  ])
  const out = await getDocument({ data, standardFontDataUrl }).promise
  onTestFinished(() => out.loadingTask.destroy())
  expect(out.numPages).toBe(1)
  const text = (await (await out.getPage(1)).getTextContent()).items
    .map((i) => ('str' in i ? i.str : ''))
    .join(' ')
  expect(text).toContain('Wave Mechanics')
  expect(text).not.toContain('Simple Harmonic Motion')
}, 30000)
