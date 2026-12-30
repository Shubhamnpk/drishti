import { measurePath, traceMeasurePath, type MeasurePoint } from '@/lib/measure-geometry'
import { downloadBlob as downloadMeasureFile } from '@/lib/client-file-export'

export { downloadMeasureFile }

export type SavedMeasurePoint = MeasurePoint

export type SavedMeasureArea = {
  kind?: 'area' | 'line'
  id: string
  name: string
  createdAt: string
  areaM2: number
  perimeterM: number
  unit: string
  points: SavedMeasurePoint[]
}

const STORAGE_KEY = 'drishti:map:saved-areas:v1'

export function readSavedMeasureAreas(): SavedMeasureArea[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((item): item is SavedMeasureArea =>
      !!item && typeof item.id === 'string' && typeof item.name === 'string'
      && typeof item.createdAt === 'string' && Number.isFinite(item.areaM2)
      && Number.isFinite(item.perimeterM) && typeof item.unit === 'string'
      && (item.kind == null || item.kind === 'area' || item.kind === 'line')
      && Array.isArray(item.points) && item.points.length >= (item.kind === 'line' ? 2 : 3)
      && item.points.every((point: unknown) => !!point && Number.isFinite((point as SavedMeasurePoint).lat) && Number.isFinite((point as SavedMeasurePoint).lng)),
    ).map(area => {
      const { lengthM, signedAreaM2 } = measurePath(area.points, area.kind !== 'line')
      return { ...area, areaM2: area.kind === 'line' ? 0 : Math.abs(signedAreaM2), perimeterM: lengthM }
    })
  } catch {
    return []
  }
}

export function writeSavedMeasureAreas(areas: SavedMeasureArea[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(areas))
    return true
  } catch {
    return false
  }
}

export function areaFeature(area: SavedMeasureArea) {
  if (area.kind === 'line') return {
    type: 'Feature' as const,
    id: area.id,
    properties: { name: area.name, measured_at: area.createdAt, length_m: measurePath(area.points, false).lengthM },
    geometry: { type: 'LineString' as const, coordinates: traceMeasurePath(area.points, false).map(point => [point.lng, point.lat]) },
  }
  const clockwise = measurePath(area.points, true).signedAreaM2 < 0
  const points = clockwise ? [area.points[0], ...area.points.slice(1).reverse()] : area.points
  const ring = traceMeasurePath(points, true).map(point => [point.lng, point.lat])
  return {
    type: 'Feature' as const,
    id: area.id,
    properties: {
      name: area.name,
      measured_at: area.createdAt,
      area_m2: area.areaM2,
      perimeter_m: area.perimeterM,
      display_area: area.unit,
    },
    geometry: { type: 'Polygon' as const, coordinates: [ring] },
  }
}

export function downloadMeasureAreas(areas: SavedMeasureArea[]) {
  if (!areas.length) return
  const featureCollection = { type: 'FeatureCollection', features: areas.map(areaFeature) }
  const blob = new Blob([JSON.stringify(featureCollection, null, 2)], { type: 'application/geo+json' })
  downloadMeasureFile(blob, areas.length === 1
    ? `${measureFileStem(areas[0].name)}.geojson`
    : 'drishti-saved-areas.geojson')
}

export function measureFileStem(name: string) {
  return name.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 90) || 'measured-area'
}

export function downloadMeasureArea(area: SavedMeasureArea) {
  downloadMeasureAreas([area])
}

