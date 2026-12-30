import { areaFeature, downloadMeasureFile, measureFileStem, type SavedMeasureArea } from '@/components/map/saved-measures'

export type MapPointDetails = {
  lat: number
  lng: number
  place?: string
  district?: string
  province?: string
  elevationM?: number | null
}

export type SavedMapPoint = MapPointDetails & {
  id: string
  name: string
  createdAt: string
}

export const SAVED_MAP_POINTS_KEY = 'drishti:map:saved-points:v1'

function isSavedMapPoint(value: unknown): value is SavedMapPoint {
  if (!value || typeof value !== 'object') return false
  const point = value as Partial<SavedMapPoint>
  return typeof point.id === 'string' && point.id.length > 0
    && typeof point.name === 'string' && point.name.trim().length > 0
    && typeof point.createdAt === 'string' && Number.isFinite(Date.parse(point.createdAt))
    && typeof point.lat === 'number' && Number.isFinite(point.lat) && Math.abs(point.lat) <= 90
    && typeof point.lng === 'number' && Number.isFinite(point.lng) && Math.abs(point.lng) <= 180
    && (point.place === undefined || typeof point.place === 'string')
    && (point.district === undefined || typeof point.district === 'string')
    && (point.province === undefined || typeof point.province === 'string')
    && (point.elevationM == null || Number.isFinite(point.elevationM))
}

/** Points have their own versioned key so existing measured polygon libraries remain untouched. */
export function readSavedMapPoints(): SavedMapPoint[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SAVED_MAP_POINTS_KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(isSavedMapPoint)
  } catch { return [] }
}

export function writeSavedMapPoints(points: SavedMapPoint[]) {
  try {
    if (!points.every(isSavedMapPoint)) return false
    localStorage.setItem(SAVED_MAP_POINTS_KEY, JSON.stringify(points))
    return true
  } catch { return false }
}

export function formatMapPoint(point: Pick<MapPointDetails, 'lat' | 'lng'>, digits = 6) {
  return [point.lat.toFixed(digits), point.lng.toFixed(digits)].join(', ')
}

export function filterSavedMapPoints(points: SavedMapPoint[], search: string, sort: 'recent' | 'name' | 'largest') {
  const tokens = search.toLowerCase().trim().split(/[\s,]+/).filter(Boolean)
  return points.filter(point => {
    const text = [point.name, point.place, point.district, point.province, formatMapPoint(point), point.lat, point.lng].join(' ').toLowerCase()
    return tokens.every(token => text.includes(token))
  }).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function savedMapPointFeature(point: SavedMapPoint) {
  return {
    type: 'Feature' as const,
    id: point.id,
    properties: {
      name: point.name,
      saved_at: point.createdAt,
      ...(point.place && { place: point.place }),
      ...(point.district && { district: point.district }),
      ...(point.province && { province: point.province }),
      ...(point.elevationM != null && { elevation_m: point.elevationM }),
    },
    geometry: { type: 'Point' as const, coordinates: [point.lng, point.lat] },
  }
}

export function mapCollectionFeature(areas: SavedMeasureArea[], points: SavedMapPoint[]) {
  return { type: 'FeatureCollection' as const, features: [...areas.map(areaFeature), ...points.map(savedMapPointFeature)] }
}

export function downloadSavedMapPoint(point: SavedMapPoint) {
  downloadMeasureFile(new Blob([JSON.stringify(mapCollectionFeature([], [point]), null, 2)], { type: 'application/geo+json' }),
    measureFileStem(point.name) + '.geojson')
}

export function downloadMapCollection(areas: SavedMeasureArea[], points: SavedMapPoint[], filename = 'drishti-map-collection.geojson') {
  if (!areas.length && !points.length) return
  downloadMeasureFile(new Blob([JSON.stringify(mapCollectionFeature(areas, points), null, 2)], { type: 'application/geo+json' }),
    filename)
}
