import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const color = (v: number) => rgb((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255)
const titles = [
  'Wave Mechanics',
  'Simple Harmonic Motion',
  'Wave Properties',
  'Superposition',
  'Standing Waves',
  'Energy Transfer',
  'Resonance',
  'Frequency Spectrum',
  'Wave Interference',
  'Phase Difference',
  'Practice Problems',
  'Summary',
]
const notes = [
  'An introduction to oscillations and traveling waves',
  'A periodic return to equilibrium',
  'Amplitude, frequency and wavelength',
  'Adding displacements at each point',
  'Nodes and antinodes',
  'Amplitude and the intensity of sound',
  'The response of a driven system',
  'From time to frequency',
  'Constructive and destructive interference',
  'Measuring the offset between signals',
  'Review the data and compare the peaks',
  'Key observations from the laboratory',
]

export async function demo() {
  const doc = await PDFDocument.create()
  const bold = await doc.embedFont(StandardFonts.HelveticaBold),
    regular = await doc.embedFont(StandardFonts.Helvetica)
  for (const [idx, title] of titles.entries()) {
    const page = doc.addPage([960, 540])
    const light = idx % 4 === 2 || idx === 5
    const bg = light ? 0xffffff : 0x101f39,
      fg = light ? 0x182643 : 0xf9fbff,
      muted = light ? 0x53637f : 0xb6c7e4
    const aqua = light ? 0x00888b : 0x45e1db,
      gold = light ? 0xd78a13 : 0xffbd56
    const label = (s: string, x: number, y: number, size: number, c = fg, strong = false) =>
      page.drawText(s, { x, y: 540 - y, font: strong ? bold : regular, size, color: color(c) })
    const box = (x: number, y: number, w: number, h: number, c: number) =>
      page.drawRectangle({ x, y: 540 - y - h, width: w, height: h, color: color(c) })
    if (idx === 2 || idx === 10) {
      const canvas = document.createElement('canvas')
      canvas.width = 1440
      canvas.height = 810
      const ctx = canvas.getContext('2d')!
      ctx.scale(1.5, 1.5)
      const shade = ctx.createLinearGradient(0, 0, 800, 150)
      shade.addColorStop(0, '#919296')
      shade.addColorStop(0.18, '#d3d2cf')
      shade.addColorStop(0.75, '#f3f2ef')
      shade.addColorStop(1, '#e0dedb')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 960, 540)
      ctx.fillStyle = '#333'
      ctx.font = 'bold 40px Georgia'
      ctx.fillText(title, 120, 105)
      ctx.font = '20px Georgia'
      ctx.fillText(
        'Laboratory worksheet     /     Chapter 04                                     PHY 101',
        120,
        145,
      )
      ctx.fillRect(120, 162, 710, 2)
      ;[
        'Measure the horizontal distance between consecutive crests.',
        'How does the period change when the frequency doubles?',
        'Draw the resulting displacement at time t = 0.5 s.',
      ].forEach((row, i) => {
        ctx.fillText(i + 1 + '.   ' + row, 120, 215 + 100 * i)
        ctx.fillRect(155, 262 + 100 * i, 675, 1)
      })
      page.drawImage(await doc.embedJpg(canvas.toDataURL('image/jpeg', 0.88)), {
        width: 960,
        height: 540,
        x: 0,
        y: 0,
      })
      canvas.width = 0
      continue
    }

    box(0, 0, 960, 540, bg)
    box(60, 49, 26, 5, gold)
    label('PHYSICS   /   LECTURE  04', 100, 58, 17, aqua, true)
    label('PHY 101', 820, 58, 18, muted, true)
    label(title, 58, 151, idx === 0 ? 72 : 57, fg, true)
    label(notes[idx], 62, 194, 25, muted)
    const kind = idx % 4
    if (kind === 1) {
      for (let j = 0; j < 3; j++) {
        const x = 60 + j * 290
        box(x, 254, 265, 195, light ? 0xf1f5fc : 0x1e324f)
        label(['01', '02', '03'][j], x + 22, 296, 22, gold, true)
        label(['Period', 'Frequency', 'Amplitude'][j], x + 22, 349, 31, fg, true)
        label(['T = 1 / f', 'f = v / L', 'A = x (max)'][j], x + 22, 403, 26, aqua)
      }
    } else if (kind === 3) {
      for (let j = 0; j < 24; j++) {
        const height = 30 + 158 * Math.sin((j + idx) * 0.22) ** 4
        box(62 + j * 35, 446 - height, 22, height, j % 6 === 0 ? gold : aqua)
      }
    } else {
      const grid = light ? 0xd5dfef : 0x293b59
      for (let j = 0; j <= 20; j++) box(60 + j * 42, 242, 1, 208, grid)
      for (let j = 0; j <= 8; j++)
        box(60, 242 + j * 26, 840, j === 4 ? 2 : 1, j === 4 ? muted : grid)
      for (const k of [1, 0]) {
        const wave = (x: number) =>
          346 - (k ? 58 : 90) * Math.sin((x / 840) * Math.PI * (k ? 6 : 4) + (k ? 0.65 : 0) + idx)
        let path = 'M 60 ' + wave(0)
        for (let j = 4; j <= 840; j += 4) path += ' L ' + (60 + j) + ' ' + wave(j)
        page.drawSvgPath(path, {
          x: 0,
          y: 540,
          borderWidth: k ? 4 : 5,
          borderColor: color(k ? gold : aqua),
        })
        for (let j = 105; j < 840; j += 210)
          page.drawCircle({ x: 60 + j, y: 540 - wave(j), size: 6, color: color(k ? gold : aqua) })
      }
    }
    label('DEPARTMENT OF PHYSICS', 60, 500, 14, muted, true)
    label(String(idx + 1).padStart(2, '0') + '   /   12', 825, 500, 16, muted)
    if (idx === 5 || idx === 9) {
      page.scaleContent(0.68, 0.68)
      page.translateContent(153.6, 86.4)
    }
  }
  return new File([new Uint8Array(await doc.save())], 'Wave Mechanics.pdf', {
    type: 'application/pdf',
  })
}
