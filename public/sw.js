// Drishti service worker. The worker registers on every production visit,
// installed app or not, so repeat visits are fast without any install.
//
// Caching buckets, by how often the content actually changes:
// - geo: boundary geojson (same-origin /geo/*). Changes only on deploy.
// - static: hashed Next assets and same-origin images. Immutable per build.
// - pages: page navigations, network-first with cache fallback, then /offline.
// - tiles: basemap raster tiles (Esri, OSM, OpenTopoMap). Cache-first, capped.
// - dem: terrain elevation tiles for the 3D map. Cache-first, small cap
//   because each tile is about 100 KB. The app's own 3x3 prefetch lands here.
// - data: slow-changing datasets (DataNepal snapshots, yonepse history,
//   World Bank and WHO series, BIPAD reference lists, Wikipedia/Wikidata
//   place lookups). Stale-while-revalidate: instant, refreshes behind.
// - live: hourly or faster feeds (DHM weather, Open-Meteo, USGS quakes, NRB
//   forex, BIPAD incidents and alerts, commodity prices). Network-first;
//   the cache copy is a temporary offline fallback only, overwritten on
//   every successful fetch.
//
// Never cached: non-GET requests, requests carrying Authorization, error
// responses, and opaque cross-origin responses (no CORS grant). Only OK
// responses are stored, so a 404 during a deploy never sticks.
//
// Bump VERSION to invalidate every cache on the next activation.
const VERSION = 'drishti-v3'
const STATIC_CACHE = VERSION + '-static'
const GEO_CACHE = VERSION + '-geo'
const PAGE_CACHE = VERSION + '-pages'
const TILE_CACHE = VERSION + '-tiles'
const DEM_CACHE = VERSION + '-dem'
const DATA_CACHE = VERSION + '-data'
const LIVE_CACHE = VERSION + '-live'
const PRECACHE_URLS = ['/offline', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']
const TILE_MAX_ENTRIES = 700
const DEM_MAX_ENTRIES = 250

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PAGE_CACHE)
    await Promise.allSettled(PRECACHE_URLS.map(url => cache.add(url)))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => !name.startsWith(VERSION)).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

function cacheable(res) {
  return res.ok && res.type !== 'opaque'
}

async function trim(cache, maxEntries) {
  const keys = await cache.keys()
  if (keys.length <= maxEntries) return
  await Promise.all(keys.slice(0, keys.length - maxEntries).map(key => cache.delete(key)))
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)
  const network = fetch(request)
    .then(res => {
      if (cacheable(res)) cache.put(request, res.clone())
      return res
    })
    .catch(() => cached)
  return cached ?? network
}

async function cacheFirst(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  let res
  try {
    // Raster tiles load as plain <img> (no-cors). When the tile server
    // grants CORS (Esri, OSM, OpenTopoMap and the DEM host all send
    // Access-Control-Allow-Origin: *), refetching as cors stores a compact
    // readable copy instead of a padded opaque one.
    res = await fetch(request.url, {
      mode: request.mode === 'no-cors' ? 'cors' : request.mode,
      credentials: 'omit',
    })
  } catch {
    res = await fetch(request)
  }
  if (cacheable(res)) {
    cache.put(request, res.clone())
    trim(cache, maxEntries)
  }
  return res
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const res = await fetch(request)
    if (cacheable(res)) cache.put(request, res.clone())
    return res
  } catch (err) {
    const hit = await cache.match(request)
    if (hit) return hit
    throw err
  }
}

function isDemTile(url) {
  return url.hostname === 's3.amazonaws.com' && url.pathname.startsWith('/elevation-tiles-prod/')
}

function isBasemapTile(url) {
  return url.hostname.includes('arcgis')
    || url.hostname.endsWith('tile.openstreetmap.org')
    || url.hostname.endsWith('opentopomap.org')
}

// Hourly or faster. Network first; cache is the offline fallback only.
function isLiveData(url) {
  const host = url.hostname
  if (host === 'dhm.gov.np' || host === 'nrb.org.np' || host === 'earthquake.usgs.gov') return true
  if (host.endsWith('open-meteo.com')) return true
  if (host === 'cdn.jsdelivr.net' || host === 'api.fenegosida.org' || host === 'capitals.nepsetrading.com') return true
  if (host === 'bipadportal.gov.np' && /\/(incident|alert|quake|loss|weather)/.test(url.pathname)) return true
  return false
}

// Changes daily or slower. Safe to serve stale while refreshing.
function isStaticData(url) {
  const host = url.hostname
  if (host === 'datanepal.org' && url.pathname.startsWith('/data/')) return true
  if (host === 'raw.githubusercontent.com') return true
  if (host === 'api.worldbank.org' || host === 'search.worldbank.org') return true
  if (host === 'ghoapi.azureedge.net') return true
  if (host === 'bipadportal.gov.np') return true
  if (host === 'en.wikipedia.org' || host === 'query.wikidata.org') return true
  if (host === 'www.imf.org') return true
  return false
}

const IMAGE_PATH = /\.(png|jpe?g|svg|webp|avif|ico|gif)$/i

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  if (request.headers.has('authorization')) return
  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin

  if (sameOrigin && url.pathname.startsWith('/geo/')) {
    event.respondWith(staleWhileRevalidate(request, GEO_CACHE))
    return
  }
  if (sameOrigin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE))
    return
  }
  if (sameOrigin && IMAGE_PATH.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE))
    return
  }
  if (isDemTile(url)) {
    event.respondWith(cacheFirst(request, DEM_CACHE, DEM_MAX_ENTRIES))
    return
  }
  if (isBasemapTile(url)) {
    event.respondWith(cacheFirst(request, TILE_CACHE, TILE_MAX_ENTRIES))
    return
  }
  if (sameOrigin && request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(request)
        if (res.ok) {
          const cache = await caches.open(PAGE_CACHE)
          cache.put(request, res.clone())
        }
        return res
      } catch {
        const cache = await caches.open(PAGE_CACHE)
        return (await cache.match(request))
          ?? (await cache.match('/offline'))
          ?? (await cache.match('/'))
          ?? new Response('<h1>You are offline</h1><p>Reconnect to load Drishti.</p>', {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
      }
    })())
    return
  }
  if (!sameOrigin && isLiveData(url)) {
    event.respondWith(networkFirst(request, LIVE_CACHE))
    return
  }
  if (!sameOrigin && isStaticData(url)) {
    event.respondWith(staleWhileRevalidate(request, DATA_CACHE))
    return
  }
  // Everything else passes through to the network untouched.
})
