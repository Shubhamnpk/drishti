// Elevation lookup for the measure tool. The 2D MapLibre map has no terrain
// surface attached, so this reads the same terrarium DEM tiles used by the 3D
// terrain directly and caches decoded tiles across measurements.

import { edgePoint, measureEdge, type MeasurePoint as ElevPoint } from './measure-geometry'

export type ElevationSample = ElevPoint & { distanceM: number; elevation: number }
export type ElevationProfile = {
  available: boolean
  requestedSamples: number
  tileZoom: number | null
  samples: ElevationSample[]
  totalM: number
  startM: number
  endM: number
  minM: number
  maxM: number
  avgM: number
  gainM: number
  lossM: number
}

const TILE_URL = (z: number, x: number, y: number) =>
  `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`
const TILE_SIZE = 256
const MAX_TILES = 16
const MAX_SAMPLES = 48
const TILE_CACHE_LIMIT = 96

const tileCache = new Map<string, Promise<Float32Array | null>>()
const emptyProfile = (totalM = 0, requestedSamples = 0, tileZoom: number | null = null): ElevationProfile => ({
  available: false, requestedSamples, tileZoom, samples: [], totalM, startM: 0, endM: 0, minM: 0, maxM: 0, avgM: 0, gainM: 0, lossM: 0,
})

/** Continuous world-tile coordinates (fractional tile index) at a zoom. */
function worldTile(lng: number, lat: number, zoom: number): [number, number] {
  const n = 2 ** zoom
  const latRad = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180
  return [
    (lng + 180) / 360 * n,
    (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n,
  ]
}

async function decodeTile(z: number, x: number, y: number): Promise<Float32Array | null> {
  try {
    const response = await fetch(TILE_URL(z, x, y), { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    const blob = await response.blob()
    let source: ImageBitmap | HTMLImageElement
    if (typeof createImageBitmap === 'function') {
      try {
        source = await createImageBitmap(blob)
      } catch {
        return null
      }
    } else {
      const url = URL.createObjectURL(blob)
      try {
        source = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.onerror = () => reject(new Error('DEM tile decode failed'))
          img.src = url
        })
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    const canvas = document.createElement('canvas')
    canvas.width = TILE_SIZE
    canvas.height = TILE_SIZE
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(source, 0, 0, TILE_SIZE, TILE_SIZE)
    if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) source.close()
    const pixels = ctx.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data
    const out = new Float32Array(TILE_SIZE * TILE_SIZE)
    for (let i = 0; i < out.length; i++) {
      const j = i * 4
      out[i] = pixels[j] * 256 + pixels[j + 1] + pixels[j + 2] / 256 - 32768
    }
    return out
  } catch {
    return null
  }
}

function loadTile(z: number, x: number, y: number): Promise<Float32Array | null> {
  const key = `${z}/${x}/${y}`
  const cached = tileCache.get(key)
  if (cached) return cached
  const pending = decodeTile(z, x, y)
  tileCache.set(key, pending)
  if (tileCache.size > TILE_CACHE_LIMIT) {
    const oldest = tileCache.keys().next().value
    if (oldest !== undefined) tileCache.delete(oldest)
  }
  void pending.then(data => { if (!data) tileCache.delete(key) })
  return pending
}

/** Sample elevations along a path (or the ring of an enclosed area). Returns
 *  `available: false` when DEM tiles cannot be fetched (offline, blocked host). */
export async function sampleElevationPath(points: readonly ElevPoint[], closed: boolean): Promise<ElevationProfile> {
  if (!points.length) return emptyProfile()
  const path: ElevPoint[] = closed && points.length >= 3 ? [...points, points[0]] : [...points]
  const edges = path.slice(1).map((point, index) => measureEdge(path[index], point))
  const cumulative = [0]
  for (const edge of edges) cumulative.push(cumulative[cumulative.length - 1] + edge.s13)
  const totalM = cumulative[cumulative.length - 1]

  const count = totalM > 0 ? Math.max(2, Math.min(MAX_SAMPLES, Math.ceil(totalM / 25) + 1)) : 1
  const waiting: { point: ElevPoint; distanceM: number }[] = []
  if (count === 1) {
    waiting.push({ point: { lat: points[0].lat, lng: points[0].lng }, distanceM: 0 })
  } else {
    let segment = 0
    for (let i = 0; i < count; i++) {
      const distance = totalM * i / (count - 1)
      while (segment < path.length - 2 && cumulative[segment + 1] < distance) segment++
      const edge = edges[segment]
      waiting.push({
        point: edgePoint(edge, Math.max(0, Math.min(edge.s13, distance - cumulative[segment]))),
        distanceM: distance,
      })
    }
  }

  // Zoom 13 is ~17 m per pixel here; step down when a long route would span too many tiles.
  let zoom = 13
  let tiles = new Map<string, { x: number; y: number }>()
  for (;; zoom--) {
    tiles = new Map()
    for (const sample of waiting) {
      const [tx, ty] = worldTile(sample.point.lng, sample.point.lat, zoom)
      const x = Math.floor(tx)
      const y = Math.floor(ty)
      const key = `${zoom}/${x}/${y}`
      if (!tiles.has(key)) tiles.set(key, { x, y })
      if (tiles.size > MAX_TILES && zoom > 8) break
    }
    if (tiles.size <= MAX_TILES || zoom === 8) break
  }

  const decoded = new Map<string, Float32Array | null>()
  await Promise.all([...tiles.entries()].map(async ([key, tile]) => {
    decoded.set(key, await loadTile(zoom, tile.x, tile.y))
  }))

  const samples: ElevationSample[] = []
  for (const sample of waiting) {
    const [wx, wy] = worldTile(sample.point.lng, sample.point.lat, zoom)
    const tx = Math.floor(wx)
    const ty = Math.floor(wy)
    const grid = decoded.get(`${zoom}/${tx}/${ty}`)
    if (!grid) continue
    const px = Math.max(0, Math.min(TILE_SIZE - 1, Math.floor((wx - tx) * TILE_SIZE)))
    const py = Math.max(0, Math.min(TILE_SIZE - 1, Math.floor((wy - ty) * TILE_SIZE)))
    const elevation = grid[py * TILE_SIZE + px]
    if (Number.isFinite(elevation)) samples.push({ ...sample.point, distanceM: sample.distanceM, elevation })
  }
  if (!samples.length) return emptyProfile(totalM, waiting.length, zoom)
  let minM = Infinity
  let maxM = -Infinity
  let sum = 0
  let gainM = 0
  let lossM = 0
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i].elevation
    minM = Math.min(minM, value)
    maxM = Math.max(maxM, value)
    sum += value
    if (i > 0 && samples[i].distanceM - samples[i - 1].distanceM <= totalM / (count - 1) + 1e-6) {
      const delta = value - samples[i - 1].elevation
      if (delta > 0) gainM += delta
      else lossM -= delta
    }
  }
  return {
    available: true,
    requestedSamples: waiting.length,
    tileZoom: zoom,
    samples,
    totalM,
    startM: samples[0].elevation,
    endM: samples[samples.length - 1].elevation,
    minM,
    maxM,
    avgM: sum / samples.length,
    gainM,
    lossM,
  }
}
