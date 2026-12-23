import { expect, it, vi } from 'vitest'
import { createCanvas } from '@napi-rs/canvas'
import { PDFDocument, degrees } from 'pdf-lib'
import { exportPdf } from '../src/lib/pdfExporter'
import { defaults } from '../src/lib/imageFilters'
import { defaultLayout, pt } from '../src/lib/imposition'
import type { Item } from '../src/lib/source'

const original = { native: true, filters: { ...defaults, mode: 'original' as const } }

async function fixture() {
  const doc = await PDFDocument.create()
  const p = doc.addPage([640, 360])
  p.drawText('Selectable wave', { x: 50, y: 150 })
  p.setCropBox(20, 30, 600, 300)
  p.setRotation(degrees(90))
  doc.addPage()
  const file = new File([new Uint8Array(await doc.save())], 'test.pdf')
  return { id: 1, index: 0, file, doc: {} as Item['doc'], enabled: true, turn: 270, aspect: 0.5 }
}
it('embeds a rotated cropped page and a blank without rasterization', async () => {
  const p = await fixture(),
    progress = vi.fn(),
    raster = vi.fn()
  const bytes = await exportPdf(
    [p, { ...p, index: 1 }],
    { ...defaultLayout, nup: 1, guides: true, frame: true },
    original,
    raster,
    new AbortController().signal,
    progress,
  )
  const doc = await PDFDocument.load(bytes)
  expect(doc.getPageCount()).toBe(2)
  expect(doc.getPage(0).getWidth()).toBeCloseTo(pt(297))
  expect(doc.getPage(0).getHeight()).toBeCloseTo(pt(210))
  expect(doc.getPage(0).node.Resources()!.toString()).toContain('EmbeddedPdfPage')
  expect(raster).not.toHaveBeenCalled()
  expect(progress.mock.calls).toEqual([[1], [2]])
})
it.each([
  { native: false, filters: defaults },
  { native: true, filters: { ...defaults, crop: true } },
  { native: true, filters: { ...defaults, contrast: 12 } },
])('rasterizes an Original override when vector output is unavailable (%#)', async (options) => {
  const item: Item = { ...(await fixture()), preset: 'original' }
  const jpg = new Uint8Array(createCanvas(8, 8).toBuffer('image/jpeg')).buffer
  const raster = vi.fn(async () => ({ jpg, aspect: 1 }))
  await exportPdf([item], defaultLayout, options, raster, new AbortController().signal, vi.fn())
  expect(raster).toHaveBeenCalledWith(item, expect.anything(), {
    ...options.filters,
    mode: 'original',
  })
})
it('stops before rendering the next item', async () => {
  const p = await fixture(),
    controller = new AbortController(),
    raster = vi.fn()
  await expect(
    exportPdf([p, p], defaultLayout, original, raster, controller.signal, () => controller.abort()),
  ).rejects.toMatchObject({ name: 'AbortError' })
})
it('rejects an empty selection', async () => {
  await expect(
    exportPdf([], defaultLayout, original, vi.fn(), new AbortController().signal, vi.fn()),
  ).rejects.toThrow('layout')
})
it('lays out 100 native inputs in 12 nine-up sides', async () => {
  const p = await fixture()
  const bytes = await exportPdf(
    Array(100).fill(p),
    { ...defaultLayout, nup: 9 },
    original,
    vi.fn(),
    new AbortController().signal,
    vi.fn(),
  )
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(12)
})
