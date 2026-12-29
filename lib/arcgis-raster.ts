/** ArcGIS advertises a global tile matrix through z23, but actual local coverage
 * varies. In Nepal the tested highest real tiles are z17–19. Let each renderer
 * overzoom beyond z19, and fill missing native tiles using the nearest available
 * ancestor from the same map style/release, with the proper geographic crop. */
export const ARCGIS_NATIVE_MAX_ZOOM = 19
export const ARCGIS_RASTER_SCHEME = 'drishti-raster'
const ROOT = 'https://server.arcgisonline.com/ArcGIS/rest/services'
const WAYBACK = 'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer'
type Provider = 'topo' | 'satellite' | `wayback-${number}`
export type RasterTile = { provider: Provider; z: number; x: number; y: number }
export type RasterCrop = { x: number; y: number; size: number }
export type ResolvedRasterTile = { blob: Blob; crop: RasterCrop; nativeZoom: number }

export function arcgisRasterTemplate(provider: 'topo' | 'satellite', historyRelease?: number | null): string {
  const key = provider === 'satellite' && historyRelease != null ? `wayback-${historyRelease}` : provider
  return `${ARCGIS_RASTER_SCHEME}://${key}/{z}/{x}/{y}`
}

export function isArcgisRasterTemplate(url: string): boolean {
  return url.startsWith(`${ARCGIS_RASTER_SCHEME}://`)
}

export function parseArcgisRasterTile(url: string): RasterTile {
  const match = /^drishti-raster:\/\/(topo|satellite|wayback-\d+)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)
  if (!match) throw new Error('Invalid atlas raster tile URL')
  const [, provider, lz, lx, ly] = match
  const z = Number(lz), x = Number(lx), y = Number(ly)
  if (z > ARCGIS_NATIVE_MAX_ZOOM || x >= 2 ** z || y >= 2 ** z) throw new Error('Invalid atlas raster tile coordinates')
  return { provider: provider as Provider, z, x, y }
}

/** Tile indices and crop fractions for rendering exactly the requested tile,
 * not stretching a whole larger parent over the wrong geographic area. */
export function rasterAncestor(tile: RasterTile, zoom: number): { tile: RasterTile; crop: RasterCrop } {
  if (!Number.isInteger(zoom) || zoom < 0 || zoom > tile.z) throw new Error('Invalid ancestor zoom')
  const scale = 2 ** (tile.z - zoom)
  return {
    tile: { provider: tile.provider, z: zoom, x: Math.floor(tile.x / scale), y: Math.floor(tile.y / scale) },
    crop: { x: (tile.x % scale) / scale, y: (tile.y % scale) / scale, size: 1 / scale },
  }
}

function endpoints(provider: Provider) {
  if (provider.startsWith('wayback-')) {
    const release = provider.slice(8)
    return { tiles: `${WAYBACK}/tile/${release}`, coverage: `${WAYBACK}/tilemap/${release}` }
  }
  const url = `${ROOT}/${provider === 'topo' ? 'World_Topo_Map' : 'World_Imagery'}/MapServer`
  return { tiles: `${url}/tile`, coverage: `${url}/tilemap` }
}

const TTL = 5 * 60_000
const MAX_CACHED = 128
const BLOCK = 8
const MAX_ANCESTORS = 5
type Coverage = { valid?: boolean; location?: { left: number; top: number; width: number; height: number }; data?: number[] }
function ensureActive(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException('Tile request cancelled', 'AbortError')
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>
export function createArcgisRasterLoader(fetcher: Fetcher = (url, init) => fetch(url, init)) {
  const coverage = new Map<string, { expires: number; value: Promise<Coverage | null>; resolved?: Coverage | null }>()
  const missingTopoTiles = new Map<string, number>()
  const topoProbeCooldown = new Map<string, number>()
  const tiles = new Map<string, { expires: number; value: Blob }>()
  const inFlight = new Map<string, { controller: AbortController; value: Promise<Blob | null>; users: number }>()
  function remember<T>(cache: Map<string, T>, key: string, value: T) {
    cache.delete(key); cache.set(key, value)
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value!)
  }
  function coverageUrl(tile: RasterTile) {
    const left = Math.floor(tile.x / BLOCK) * BLOCK, top = Math.floor(tile.y / BLOCK) * BLOCK
    return `${endpoints(tile.provider).coverage}/${tile.z}/${top}/${left}/${BLOCK}/${BLOCK}?f=json`
  }
  function coverageStatus(tile: RasterTile, result?: Coverage | null): boolean | null {
    if (!result?.location || !result.data) return null
    const { left: x, top: y, width, height } = result.location
    if (tile.x < x || tile.x >= x + width || tile.y < y || tile.y >= y + height) return null
    const value = result.data[(tile.y - y) * width + tile.x - x]
    return value === 0 ? false : value === 1 ? true : null
  }
  async function tileExists(tile: RasterTile, timeoutMs = 3000): Promise<boolean | null> {
    // Lower zoom levels normally have broad coverage.
    if (tile.z < 17) return null
    const url = coverageUrl(tile)
    let cached = coverage.get(url)
    if (!cached || cached.expires < Date.now()) {
      const value = (async () => {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), timeoutMs)
        try {
          const response = await fetcher(url, { signal: controller.signal })
          if (!response.ok) return null
          const result = await response.json() as Coverage
          return result.valid && result.location && Array.isArray(result.data) ? result : null
        } catch { return null }
        finally { clearTimeout(timeout) }
      })()
      cached = { expires: Date.now() + TTL, value }
      remember(coverage, url, cached)
      void value.then(result => {
        const entry = coverage.get(url)
        if (entry?.value !== value) return
        if (!result) coverage.delete(url)
        else entry.resolved = result
      })
    }
    return coverageStatus(tile, await cached.value)
  }

  // A confirmed Topo miss warrants one non-blocking shared metadata probe per
  // block. It is slower than a single image request, so never delay first paint
  // for it; later pans benefit from skips to known available ancestor tiles.
  function learnTopoCoverage(tile: RasterTile) {
    if (tile.provider !== 'topo' || tile.z < 18) return
    const url = coverageUrl(tile)
    if ((coverage.get(url)?.expires ?? 0) > Date.now() || (topoProbeCooldown.get(url) ?? 0) > Date.now()) return
    remember(topoProbeCooldown, url, Date.now() + 30_000)
    void tileExists(tile, 4500)
  }

  async function imageTile(tile: RasterTile, signal: AbortSignal, preferDirect: boolean): Promise<Blob | null> {
    ensureActive(signal)
    const url = `${endpoints(tile.provider).tiles}/${tile.z}/${tile.y}/${tile.x}?blankTile=false`
    const cached = tiles.get(url)
    if (cached && cached.expires >= Date.now()) return cached.value
    // 3D travel requests visible imagery directly, avoiding a serial coverage
    // metadata round trip. Missing tiles still use the same ancestor fallback.
    if (!preferDirect && await tileExists(tile) === false) return null
    const learnMissing = preferDirect && tile.provider === 'topo' && tile.z >= 18
    if (learnMissing) {
      const knownCoverage = coverage.get(coverageUrl(tile))
      if ((missingTopoTiles.get(url) ?? 0) > Date.now() || (knownCoverage && knownCoverage.expires > Date.now() && coverageStatus(tile, knownCoverage.resolved) === false)) return null
    }
    ensureActive(signal)
    let pending = inFlight.get(url)
    if (pending?.controller.signal.aborted) { inFlight.delete(url); pending = undefined }
    if (!pending) {
      const controller = new AbortController()
      const value = (async () => {
        let response: Response
        try { response = await fetcher(url, { signal: controller.signal }) }
        catch { ensureActive(controller.signal); if (learnMissing) learnTopoCoverage(tile); return null } // Some missing tiles omit CORS headers.
        if (response.status === 404 || response.status === 204 || response.headers.get('blank-tile') === 'true') {
          if (learnMissing) { remember(missingTopoTiles, url, Date.now() + TTL); learnTopoCoverage(tile) }
          return null
        }
        if (!response.ok) throw new Error(`Basemap tile request failed (${response.status})`)
        const blob = await response.blob()
        ensureActive(controller.signal)
        if (!blob.size || !blob.type.startsWith('image/')) return null
        remember(tiles, url, { expires: Date.now() + TTL, value: blob })
        return blob
      })()
      pending = { controller, value, users: 0 }
      inFlight.set(url, pending)
      const clear = () => { if (inFlight.get(url)?.value === value) inFlight.delete(url) }
      void value.then(clear, clear)
    }
    const request = pending
    request.users++
    // Different missing children often share one ancestor. Share its fetch
    // without letting a single panned-away tile cancel its remaining siblings.
    return await new Promise<Blob | null>((resolve, reject) => {
      let settled = false
      const finish = () => {
        if (settled) return false
        settled = true
        signal.removeEventListener('abort', cancel)
        request.users--
        if (request.users === 0 && inFlight.get(url) === request) request.controller.abort()
        return true
      }
      const cancel = () => { if (finish()) reject(new DOMException('Tile request cancelled', 'AbortError')) }
      signal.addEventListener('abort', cancel, { once: true })
      request.value.then(value => { if (finish()) resolve(value) }, error => { if (finish()) reject(error) })
      if (signal.aborted) cancel()
    })
  }

  return async (url: string, signal: AbortSignal, preferDirect = false): Promise<ResolvedRasterTile> => {
    const requested = parseArcgisRasterTile(url)
    // Bound retry depth for network outages; normal Nepal gaps are only 1–2
    // levels, while this permits a further five levels of valid same-style data.
    for (let z = requested.z; z >= Math.max(0, requested.z - MAX_ANCESTORS); z--) {
      const { tile, crop } = rasterAncestor(requested, z)
      const blob = await imageTile(tile, signal, preferDirect)
      if (blob) return { blob, crop, nativeZoom: z }
    }
    throw new Error('No available basemap tile or nearby ancestor')
  }
}

export const loadArcgisRasterTile = createArcgisRasterLoader()

export async function paintResolvedRasterTile(canvas: HTMLCanvasElement, tile: ResolvedRasterTile, signal: AbortSignal): Promise<void> {
  ensureActive(signal)
  let image: ImageBitmap | HTMLImageElement
  if (typeof createImageBitmap === 'function') image = await createImageBitmap(tile.blob)
  else {
    const url = URL.createObjectURL(tile.blob)
    try {
      image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image()
        element.onload = () => resolve(element)
        element.onerror = () => reject(new Error('Unable to decode basemap tile'))
        element.src = url
      })
    } finally { URL.revokeObjectURL(url) }
  }
  try {
    ensureActive(signal)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas not available for basemap')
    const { x, y, size } = tile.crop
    context.drawImage(image, image.width * x, image.height * y, image.width * size, image.height * size, 0, 0, canvas.width, canvas.height)
  } finally { if ('close' in image) image.close() }
}

/** MapLibre protocol output for a native tile or the geographically cropped
 * ancestor. Leaflet paints the same result directly onto an ordinary canvas. */
export async function arcgisRasterImage(url: string, signal: AbortSignal, preferDirect = false): Promise<ArrayBuffer> {
  const tile = await loadArcgisRasterTile(url, signal, preferDirect)
  if (tile.crop.size === 1) return tile.blob.arrayBuffer()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  await paintResolvedRasterTile(canvas, tile, signal)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('Unable to encode basemap tile')), 'image/png'))
  ensureActive(signal)
  return blob.arrayBuffer()
}
