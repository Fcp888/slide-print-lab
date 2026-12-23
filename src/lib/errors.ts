import type { Translate } from './presets'

export type ReadFailureKind =
  | 'ppt'
  | 'format'
  | 'encrypted'
  | 'empty-pdf'
  | 'corrupt-pdf'
  | 'image'
  | 'unknown'

export type ReadFailure = {
  name: string
  kind: ReadFailureKind
}

export function classifyReadError(file: { name: string; type?: string }, error: unknown): ReadFailureKind {
  const err = error as { name?: string; message?: string } | undefined
  const name = err?.name ?? ''
  const msg = err?.message ?? ''
  if (msg === 'empty-pdf') return 'empty-pdf'
  if (name === 'PasswordException' || /password|encrypted/i.test(msg)) return 'encrypted'
  if (/\.pptx?$/i.test(file.name)) return 'ppt'
  if (msg === 'format') return 'format'
  if (
    name === 'InvalidPDFException' ||
    name === 'FormatError' ||
    name === 'MissingPDFException' ||
    /\.pdf$/i.test(file.name) ||
    file.type === 'application/pdf'
  ) {
    return 'corrupt-pdf'
  }
  if (/\.(png|jpe?g|webp)$/i.test(file.name) || /^image\//.test(file.type ?? '')) return 'image'
  return 'unknown'
}

export function formatReadFailures(failures: ReadFailure[], t: Translate) {
  if (!failures.length) return ''
  const describe = (kind: ReadFailureKind) =>
    ({
      ppt: t(
        '暂不支持 PPT/PPTX，请先在 PowerPoint 或 WPS 中「另存为 PDF」再导入',
        'PPT/PPTX is not supported directly — export as PDF first, then drop it here',
      ),
      format: t(
        '格式不支持，请改用 PDF、JPG、PNG 或 WebP 文件',
        'Unsupported format — use PDF, JPG, PNG or WebP',
      ),
      encrypted: t(
        'PDF 已加密，请先解除密码保护并另存后再导入',
        'PDF is password-protected — remove encryption and save a copy first',
      ),
      'empty-pdf': t(
        '该 PDF 为 0 页空白文件，请检查是否导出成功',
        'This PDF has zero pages — verify the exported file',
      ),
      'corrupt-pdf': t(
        'PDF 已损坏或无法解析，请尝试重新导出或用阅读器另存一份',
        'PDF looks corrupted or unreadable — re-export or re-save it first',
      ),
      image: t(
        '图片已损坏或浏览器无法解码，请重新保存为 JPG/PNG 后再试',
        'Image could not be decoded — re-save as JPG or PNG and try again',
      ),
      unknown: t(
        '无法读取，请检查文件是否完整或受保护',
        'Could not read file — check that it is valid and unlocked',
      ),
    })[kind]
  const uniqueKinds = [...new Set(failures.map((f) => f.kind))]
  const names = failures.map((f) => f.name).join('、')
  if (uniqueKinds.length === 1) return `${describe(uniqueKinds[0])}（${names}）`
  return failures.map((f) => `${f.name}：${describe(f.kind)}`).join('；')
}

export function formatExportError(t: Translate) {
  return t(
    '导出失败：请尝试降低 DPI（如 120）、关闭「保留 PDF 矢量」，或分批导出大文件。',
    'Export failed. Try lowering DPI to 120, turning off Keep PDF vectors, or splitting large decks.',
  )
}
