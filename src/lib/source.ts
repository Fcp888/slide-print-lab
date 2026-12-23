import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { applyFilters, coverage, detectContentBounds, type Filters, type Mode } from './imageFilters'

GlobalWorkerOptions.workerSrc = worker
export type Item = {
  id: number
  file: File
  doc?: PDFDocumentProxy
  index: number
  aspect: number
  turn: number
  enabled: boolean
  preset?: Mode
}
let uid = 0
const resources = (name: string) =>
  new URL(import.meta.env.BASE_URL + 'pdfjs/' + name + '/', document.baseURI).href
export const aspect = (p: Item) => (p.turn % 180 ? 1 / p.aspect : p.aspect)

export async function read(file: File): Promise<Item[]> {
  const entry = (index: number, aspect: number, doc?: PDFDocumentProxy): Item => ({
    id: ++uid,
    file,
    doc,
    index,
    aspect,
    turn: 0,
    enabled: true,
  })
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    const task = getDocument({
      data: await file.arrayBuffer(),
      cMapUrl: resources('cmaps'),
      cMapPacked: true,
      standardFontDataUrl: resources('standard_fonts'),
      iccUrl: resources('iccs'),
      wasmUrl: resources('wasm'),
    })
    try {
      const doc = await task.promise,
        items: Item[] = []
      if (doc.numPages === 0) throw Error('empty-pdf')
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i),
          v = pg.getViewport({ scale: 1 })
        items.push(entry(i - 1, v.width / v.height, doc))
      }
      return items
    } catch (e) {
      await task.destroy()
      throw e
    }
  }
  if (!/\.(png|jpe?g|webp)$/i.test(file.name) && !/^image\/(png|jpeg|webp)$/i.test(file.type))
    throw Error('format')
  const img = await createImageBitmap(file)
  const item = entry(0, img.width / img.height)
  img.close()
  return [item]
}
export function release(items: Item[]) {
  for (const d of new Set(items.map((i) => i.doc))) void d?.loadingTask.destroy()
}
export function dispose(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = 0
}
export async function render(p: Item, longEdge: number) {
  const a = aspect(p)
  const edge = Math.min(8192, longEdge, Math.sqrt(16000000 * Math.max(a, 1 / a)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(edge * Math.min(a, 1)))
  canvas.height = Math.max(1, Math.round(edge * Math.min(1 / a, 1)))
  try {
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (p.doc) {
      const page = await p.doc.getPage(p.index + 1)
      const rotation = (page.rotate + p.turn) % 360
      const size = page.getViewport({ scale: 1, rotation })
      const viewport = page.getViewport({
        scale: edge / Math.max(size.width, size.height),
        rotation,
      })
      try {
        await page.render({ canvas, viewport }).promise
      } finally {
        page.cleanup()
      }
    } else {
      const bitmap = await createImageBitmap(p.file)
      try {
        ctx.translate(canvas.width / 2, canvas.height / 2)
        ctx.rotate((p.turn * Math.PI) / 180)
        const [w, h] = p.turn % 180 ? [canvas.height, canvas.width] : [canvas.width, canvas.height]
        ctx.drawImage(bitmap, -w / 2, -h / 2, w, h)
      } finally {
        bitmap.close()
      }
    }
    return canvas
  } catch (error) {
    dispose(canvas)
    throw error
  }
}

export function processImage(canvas: HTMLCanvasElement, f: Filters, compare = false) {
  const { width, height } = canvas,
    ctx = canvas.getContext('2d')!
  const pixels = ctx.getImageData(0, 0, width, height)
  const before = compare ? coverage(pixels) : 0
  const original = compare ? canvas.toDataURL('image/jpeg', 0.94) : ''
  const bounds =
    f.crop && f.mode !== 'scan' ? detectContentBounds(pixels, f.sensitivity, f.padding) : null
  applyFilters(pixels, f)
  const box =
    bounds ??
    (f.crop ? detectContentBounds(pixels, f.sensitivity, f.padding) : { x: 0, y: 0, width, height })
  const after = compare ? coverage(pixels) : 0
  canvas.width = box.width
  canvas.height = box.height
  ctx.putImageData(pixels, -box.x, -box.y)
  return { before, after, original, box, width, height }
}
