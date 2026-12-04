const CACHE_VERSION = 'servigo-offline-v1'
const SHELL_CACHE = `${CACHE_VERSION}-shell`
const IMAGES_CACHE = `${CACHE_VERSION}-images`

function getBasePath() {
  return new URL(self.location).pathname.replace(/\/sw\.js$/, '')
}

function isImageRequest(request) {
  return request.destination === 'image'
    || new URL(request.url).pathname.match(/\.(?:avif|gif|jpe?g|png|svg|webp)(?:$|\?)/i)
    || new URL(request.url).pathname.includes('/uploads/')
    || new URL(request.url).pathname.includes('/images/')
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)

  if (cached) {
    return cached
  }

  const response = await fetch(request)
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone())
  }

  return response
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const basePath = getBasePath()
    const cache = await caches.open(SHELL_CACHE)
    await cache.addAll([
      `${basePath}/`,
      `${basePath}/uploads/servigo-icon.png`,
      `${basePath}/uploads/servigo-logo-new.png`,
    ].map((path) => new URL(path, self.location.origin).href))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cachePrefix = 'servigo-offline-'
    const names = await caches.keys()
    await Promise.all(
      names
        .filter((name) => name.startsWith(cachePrefix) && !name.startsWith(CACHE_VERSION))
        .map((name) => caches.delete(name)),
    )
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(SHELL_CACHE)
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        const shellUrl = new URL(`${getBasePath()}/`, self.location.origin).href
        const shell = await caches.match(shellUrl)
        return shell || Response.error()
      }
    })())
    return
  }

  if (isImageRequest(request)) {
    event.respondWith(cacheFirst(request, IMAGES_CACHE))
  }
})
