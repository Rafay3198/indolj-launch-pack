// Keeps the installed app working offline. Pages come from the network first, so updates show up at once.
const CACHE = 'launchpack-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const hashed = url.pathname.includes('/assets/')
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const saved = await cache.match(e.request)
    if (hashed && saved) return saved
    try {
      const fresh = await fetch(e.request)
      if (fresh.ok) cache.put(e.request, fresh.clone())
      return fresh
    } catch (err) {
      if (saved) return saved
      throw err
    }
  })())
})
