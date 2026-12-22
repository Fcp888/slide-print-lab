// The build supplies paths and version. Only the known app files enter Cache Storage.
const scope = self.registration.scope
const prefix = 'slide-print-lab:' + scope + ':'
const cacheName = prefix + version
const assets = new Set(paths.map((path) => new URL(path, scope).href))
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      const urls = [...assets]
      for (let i = 0; i < urls.length; i += 12) {
        await cache.addAll(
          urls.slice(i, i + 12).map((url) => new Request(url, { cache: 'reload' })),
        )
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (event.request.mode === 'navigate') url.search = ''
  const key = url.href === scope ? scope + 'index.html' : url.href
  if (assets.has(key))
    event.respondWith(
      caches
        .open(cacheName)
        .then(async (cache) => (await cache.match(key)) ?? fetch(event.request)),
    )
})
