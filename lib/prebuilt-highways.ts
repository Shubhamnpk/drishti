import inventory from './prebuilt-highways.json'
import { measureDistanceM } from './measure-geometry'

export const prebuiltHighways: Record<string, { ref: string; name: string | null } | undefined> = inventory
prebuiltHighways.NH1 = { ref: 'NH01', name: 'East–West Highway (Mahendra Highway)' }

export const roadRefKey = (ref?: string | null) =>
  (ref ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^NH0*(\d+)$/, 'NH$1')

type RouteFeature = GeoJSON.Feature<GeoJSON.MultiLineString>
const routes = new Map<string, Promise<RouteFeature>>()

export function loadHighway(ref: string) {
  const cached = routes.get(ref)
  if (cached) return cached
  const request = fetch(`/geo/highways/${ref}.geojson`).then(async response => {
    if (!response.ok) throw new Error(`Route file returned ${response.status}`)
    return await response.json() as RouteFeature
  }).catch(error => {
    if (routes.get(ref) === request) routes.delete(ref)
    throw error
  })
  routes.set(ref, request)
  if (routes.size > 8) routes.delete(routes.keys().next().value!)
  return request
}

/** Length of mapped line segments only, not an official or necessarily complete road length. */
export function mappedHighwayLengthM(feature: Pick<RouteFeature, 'geometry'>): number | null {
  if (feature.geometry?.type !== 'MultiLineString') return null
  const seen = new Set<string>()
  let total = 0
  for (const line of feature.geometry.coordinates) for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i]
    if (![x1,y1,x2,y2].every(Number.isFinite) || Math.abs(y1) > 90 || Math.abs(y2) > 90 || Math.abs(x1) > 180 || Math.abs(x2) > 180) continue
    const a = x1 + ',' + y1, b = x2 + ',' + y2
    const key = a < b ? a + '|' + b : b + '|' + a
    if (seen.has(key) || a === b) continue
    seen.add(key)
    total += measureDistanceM({lat:y1,lng:x1}, {lat:y2,lng:x2})
  }
  return total > 0 ? total : null
}
