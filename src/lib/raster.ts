import { render, processImage, dispose, aspect } from './source'
import type { Filters } from './imageFilters'
import { fit } from './imposition'
import type { Raster } from './pdfExporter'

export function rasterize(f: Filters, dpi: number, signal: AbortSignal): Raster {
  return async (item, cell) => {
    let ratio = aspect(item),
      scale = 1
    if (f.crop) {
      const probe = await render(item, 900)
      try {
        const { box, width, height } = processImage(probe, f)
        ratio = box.width / box.height
        scale = Math.max(width, height) / Math.max(box.width, box.height)
      } finally {
        dispose(probe)
      }
      signal.throwIfAborted()
    }
    const rect = fit(cell, ratio)
    const canvas = await render(
      item,
      Math.ceil((Math.max(rect.width, rect.height) * dpi * scale) / 25.4),
    )
    try {
      signal.throwIfAborted()
      processImage(canvas, f)
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error('encode'))), 'image/jpeg', 0.95),
      )
      return { jpg: await blob.arrayBuffer(), aspect: canvas.width / canvas.height }
    } finally {
      dispose(canvas)
    }
  }
}
