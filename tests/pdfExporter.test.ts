import { expect, it, vi } from 'vitest'
import { PDFDocument, degrees } from 'pdf-lib'
import { exportPdf } from '../src/lib/pdfExporter'
import { defaultLayout, pt } from '../src/lib/imposition'
import type { Item } from '../src/lib/source'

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
    true,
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
it('stops before rendering the next item', async () => {
  const p = await fixture(),
    controller = new AbortController(),
    raster = vi.fn()
  await expect(
    exportPdf([p, p], defaultLayout, true, raster, controller.signal, () => controller.abort()),
  ).rejects.toMatchObject({ name: 'AbortError' })
})
it('rejects an empty selection', async () => {
  await expect(
    exportPdf([], defaultLayout, false, vi.fn(), new AbortController().signal, vi.fn()),
  ).rejects.toThrow('layout')
})
it('lays out 100 native inputs in 12 nine-up sides', async () => {
  const p = await fixture()
  const bytes = await exportPdf(
    Array(100).fill(p),
    { ...defaultLayout, nup: 9 },
    true,
    vi.fn(),
    new AbortController().signal,
    vi.fn(),
  )
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(12)
})
