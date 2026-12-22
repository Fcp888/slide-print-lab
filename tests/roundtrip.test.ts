import { it, vi, expect } from 'vitest'
import { createCanvas } from '@napi-rs/canvas'
import { resolve } from 'node:path'
import { demo } from '../src/demo'
import { exportPdf } from '../src/lib/pdfExporter'
import { defaultLayout } from '../src/lib/imposition'
import { defaults } from '../src/lib/imageFilters'
import { processImage, type Item } from '../src/lib/source'
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

// Exercise PDF.js and the real exporter in Node. The browser suite checks
// the separate production module worker and service worker URLs.
vi.mock('pdfjs-dist', async () => await import('pdfjs-dist/legacy/build/pdf.mjs'))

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
        items,
        { ...defaultLayout, guides: true, frame: true, gutter: 5 },
        native,
        async (item) => {
          const page = await doc.getPage(item.index + 1)
          const canvas = createCanvas(960, 540)
          const surface = canvas as unknown as HTMLCanvasElement
          await page.render({ canvas: surface, viewport: page.getViewport({ scale: 1 }) }).promise
          const result = processImage(
            surface,
            { ...defaults, mode: item.index === 2 ? 'scan' : 'bleach', crop: item.index === 5 },
            true,
          )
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
