import { PDFDocument, degrees, grayscale, StandardFonts } from 'pdf-lib'
import { nativeEligible, resolveFilters, type Filters } from './imageFilters'
import { arrange, fit, pt, sides, type Layout, type Rect } from './imposition'
import type { Item } from './source'

export type Raster = (
  item: Item,
  cell: Rect,
  filters: Filters,
) => Promise<{ jpg: ArrayBuffer; aspect: number }>
export async function exportPdf(
  items: Item[],
  layout: Layout,
  { native, filters }: { native: boolean; filters: Filters },
  raster: Raster,
  signal: AbortSignal,
  progress: (done: number) => void,
) {
  signal.throwIfAborted()
  const ratios = items.map((p) => (p.turn % 180 ? 1 / p.aspect : p.aspect))
  const g = arrange(ratios, layout)
  if (!g || !items.length) throw Error('layout')
  const out = await PDFDocument.create()
  const font = await out.embedFont(StandardFonts.Helvetica)
  const sources = new Map<File, PDFDocument>()
  let done = 0
  for (const side of sides(items.length, layout)) {
    const sheet = out.addPage([pt(g.width), pt(g.height)])
    const cells = g.cells(side.number)
    for (const [slot, index] of side.slots.entries()) {
      if (index === null) continue
      signal.throwIfAborted()
      const item = items[index],
        resolved = resolveFilters(filters, item.preset),
        cell = cells[slot]
      const coords = (r: Rect) => ({
        x: pt(r.x),
        y: pt(g.height - r.y - r.height),
        width: pt(r.width),
        height: pt(r.height),
      })
      if (native && item.doc && nativeEligible(resolved)) {
        let source = sources.get(item.file)
        if (!source) {
          source = await PDFDocument.load(await item.file.arrayBuffer())
          sources.set(item.file, source)
        }
        const page = source.getPage(item.index)
        if (page.node.Contents()) {
          const crop = page.getCropBox(),
            media = page.getMediaBox()
          const box = {
            left: Math.max(crop.x, media.x),
            bottom: Math.max(crop.y, media.y),
            right: Math.min(crop.x + crop.width, media.x + media.width),
            top: Math.min(crop.y + crop.height, media.y + media.height),
          }
          const embedded = await out.embedPage(page, box)
          const angle = (((page.getRotation().angle + item.turn) % 360) + 360) % 360
          const { x, y, width: w, height: h } = coords(fit(cell, ratios[index]))
          sheet.drawPage(embedded, {
            x: x + (angle === 180 || angle === 270 ? w : 0),
            y: y + (angle === 90 || angle === 180 ? h : 0),
            width: angle % 180 ? h : w,
            height: angle % 180 ? w : h,
            rotate: degrees(-angle),
          })
        }
      } else {
        const image = await raster(item, cell, resolved)
        signal.throwIfAborted()
        sheet.drawImage(await out.embedJpg(image.jpg), coords(fit(cell, image.aspect)))
      }
      if (layout.frame)
        sheet.drawRectangle({ ...coords(cell), borderWidth: 0.45, borderColor: grayscale(0.66) })
      if (layout.numbers) {
        const value = String(index + 1)
        sheet.drawText(value, {
          x: pt(cell.x + cell.width / 2) - font.widthOfTextAtSize(value, 8) / 2,
          y: pt(g.height - cell.y - cell.height - 3),
          size: 8,
          font,
          color: grayscale(0.4),
        })
      }
      progress(++done)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    if (layout.guides)
      for (const line of g.guides(side.number)) {
        sheet.drawLine({
          start: { x: pt(line.x), y: pt(g.height - line.y) },
          end: { x: pt(line.x2), y: pt(g.height - line.y2) },
          dashArray: [4, 3],
          thickness: 0.5,
          color: grayscale(0.55),
        })
      }
  }
  signal.throwIfAborted()
  const bytes = await out.save()
  signal.throwIfAborted()
  return bytes
}
