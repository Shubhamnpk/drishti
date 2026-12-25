import inventory from './prebuilt-highways.json'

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
