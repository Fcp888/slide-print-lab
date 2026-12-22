import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js' && !entry.name.startsWith('LICENSE'))
  .map((entry) =>
    (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^dist\//, ''),
  )
  .sort()
const worker = readFileSync('scripts/sw.js', 'utf8')
const hash = createHash('sha256').update(worker)
for (const path of paths) hash.update(path).update(readFileSync('dist/' + path))
const version = hash.digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  `const version=${JSON.stringify(version)}, paths=${JSON.stringify(paths)};\n` + worker,
)
console.log('Offline manifest:', paths.length, 'static assets')
