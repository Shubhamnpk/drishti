import { shiftCollection } from './district-geo'

export const WARD_VIEWPORT_MIN_ZOOM = 13

export type WardBoundary = {
  properties?: { palika?: string; ward?: number | string }
  geometry?: { type?: string; coordinates?: unknown }
}

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function pointInGeometry(lng: number, lat: number, geometry: any): boolean {
  if (!geometry) return false
  if (geometry.type === 'Polygon') {
    const [outer, ...holes] = geometry.coordinates as number[][][]
    return !!outer && pointInRing(lng, lat, outer) && !holes.some(ring => pointInRing(lng, lat, ring))
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as number[][][][]).some(polygon => pointInGeometry(lng, lat, { type: 'Polygon', coordinates: polygon }))
  }
  return false
}

/** Do not show a stale ward from an earlier district or a different palika. */
export function resolveViewportWard(
  shard: { district: string; features: WardBoundary[] } | null,
  district: string | null, palika: string | null, lng: number, lat: number, zoom: number,
): number | null {
  if (zoom < WARD_VIEWPORT_MIN_ZOOM || !district || !palika || shard?.district !== district) return null
  const match = shard.features.find(f => f.properties?.palika === palika && pointInGeometry(lng, lat, f.geometry))
  const ward = Number(match?.properties?.ward)
  return Number.isInteger(ward) && ward > 0 ? ward : null
}

// Both the selected ward layer and viewport share a bounded district cache.
// The map's boundary offset is applied exactly once per fetched shard.
const cache = new Map<string, Promise<WardBoundary[]>>()
export function fetchWardBoundaries(district: string): Promise<WardBoundary[]> {
  const existing = cache.get(district)
  if (existing) {
    cache.delete(district)
    cache.set(district, existing)
    return existing
  }
  const request = fetch('/geo/wards/' + district + '.geojson', { next: { revalidate: 86400 } })
    .then(async response => {
      if (!response.ok) throw new Error('Ward boundaries unavailable')
      const json = await response.json() as { features?: WardBoundary[] }
      if (!Array.isArray(json.features)) throw new Error('Invalid ward boundary collection')
      return shiftCollection(json)?.features ?? []
    })
    .catch(error => {
      if (cache.get(district) === request) cache.delete(district)
      throw error
    })
  cache.set(district, request)
  if (cache.size > 8) cache.delete(cache.keys().next().value!)
  return request
}
