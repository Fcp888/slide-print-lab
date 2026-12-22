// Run after npm run build. Uses an installed Chrome, never downloads a browser.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import assert from 'node:assert/strict'
import { PDFDocument } from 'pdf-lib'
const dir = resolve('dist')
const server = createServer(async (req, res) => {
  try {
    const file = resolve(dir, req.url.replace(/^\/slide-print-lab\//, '') || 'index.html')
    if (!file.startsWith(dir + sep)) throw Error()
    const data = await readFile(file)
    res.writeHead(200, {
      'Content-Type':
        {
          '.html': 'text/html',
          '.js': 'text/javascript',
          '.mjs': 'text/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
          '.wasm': 'application/wasm',
        }[extname(file)] || 'application/octet-stream',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await mkdir('.verification', { recursive: true })
server.listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
let browser
try {
  const origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(12000)
  const errors = [],
    workers = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  p.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) console.log(msg.text())
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  p.on('worker', (w) => workers.push(w.url()))
  await p.route('**/*', (r) => {
    if (new URL(r.request().url()).origin === origin || r.request().url().startsWith('data:'))
      return r.continue()
    errors.push(r.request().url())
    return r.abort()
  })
  await p.goto(origin + '/slide-print-lab/')
  await p.waitForSelector('.compare img')
  await p.waitForLoadState('networkidle')
  const shot = (name) => p.screenshot({ path: '.verification/' + name + '.png' })
  await p.waitForSelector('[data-offline=true]', { state: 'attached' })
  await p.context().setOffline(true)
  await p.reload()
  await p.waitForSelector('.compare img')
  await shot('studio')
  assert(workers.some((w) => w.includes('/slide-print-lab/assets/pdf.worker')))
  const click = (selector) => p.locator(selector).first().click()
  async function download(name, count) {
    const dl = p.waitForEvent('download', { timeout: 60000 })
    await click('.primary')
    const path = '.verification/' + name + '.pdf'
    await (await dl).saveAs(path)
    const data = await readFile(path)
    const pdf = await PDFDocument.load(data)
    assert.equal(pdf.getPageCount(), count)
    console.log(name, count, 'sides', data.length, 'bytes')
    return data
  }
  await click('.lang')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await p.setViewportSize({ width: 1366, height: 768 })
  await click('.tabs button:last-child')
  await p.waitForSelector('svg.paper image')
  await shot('layout')
  const processed = await download('filtered', 3)
  await click('.tabs button:first-child')
  await click('.original')
  await download('native', 3)
  const first = { name: '10.pdf', mimeType: 'application/pdf', buffer: processed }
  const photo = {
    name: '2.png',
    mimeType: 'image/png',
    buffer: await readFile('.verification/mobile.png'),
  }
  await p.locator('input[type=file]').setInputFiles([first, photo])
  await p.waitForSelector('.filename:has-text("2.png")')
  assert.equal(await p.locator('.tile').count(), 4)
  await click('[title="Rotate right"]')
  await click('[title="Move later"]')
  await click('.scan')
  await click('.settings [role=switch]')
  await click('.tabs button:last-child')
  await p.locator('select').first().selectOption('booklet')
  await download('mixed', 2)
  assert.deepEqual(errors, [])
  console.log('Nested path, worker, external request and browser checks passed')
} finally {
  await browser?.close()
  server.close()
}
