type Coverage = 'boundary' | 'park-and-buffer' | 'historical' | 'location'

type ProtectedFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon | GeoJSON.Point, {
  name: string
  type: string
  districts: string[]
  coverage: Coverage
}>

export type ProtectedArea = ProtectedFeature['properties'] & {
  feature: ProtectedFeature
  /** Mapped footprint area from the boundary geometry, null for point-only entries. */
  areaKm2: number | null
  /** Declaration year (DNPWC network list, via Wikipedia's protected areas table). */
  establishedYear?: number
  establishedNote?: string
}

/** Declaration years keyed by the GeoJSON `name`. Krishnasar is intentionally
 *  absent: its year could not be verified against the national list. */
const ESTABLISHED: Record<string, { year: number; note?: string }> = {
  'Annapurna Conservation Area': { year: 1992 },
  'Api Nampa Conservation Area': { year: 2010 },
  'Banke National Park': { year: 2010 },
  'Bardiya National Park': { year: 1988 },
  'Chhayanath National Park': { year: 2025 },
  'Chitwan National Park': { year: 1973 },
  'Dhorpatan Hunting Reserve': { year: 1987 },
  'Gaurishankar Conservation Area': { year: 2010 },
  'Kanchenjunga Conservation Area': { year: 1997 },
  'Khaptad National Park': { year: 1984 },
  'Koshi Tappu Wildlife Reserve': { year: 1976 },
  'Langtang National Park': { year: 1976 },
  'Makalu Barun National Park': { year: 1992 },
  'Manaslu Conservation Area': { year: 1998 },
  'Parsa National Park': { year: 1984, note: 'wildlife reserve; national park in 2017' },
  'Rara National Park': { year: 1976 },
  'Sagarmatha National Park': { year: 1976 },
  'Shey Phoksundo National Park': { year: 1984 },
  'Shivapuri Nagarjun National Park': { year: 2002 },
  'Shuklaphanta National Park': { year: 1976, note: 'wildlife reserve; national park in 2017' },
}

/** Approximate polygon area in km² from lon/lat rings (same approach as ward areas). */
function ringAreaKm2(ring: [number, number][], latScale: number): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    sum += x1 * y2 - x2 * y1
  }
  return Math.abs(sum / 2) * 111.32 * latScale * 110.57
}

function geometryAreaKm2(geometry: ProtectedFeature['geometry']): number | null {
  const polys: [number, number][][][] = geometry.type === 'Polygon'
    ? [geometry.coordinates as [number, number][][]]
    : geometry.type === 'MultiPolygon' ? (geometry.coordinates as [number, number][][][]) : []
  if (!polys.length) return null
  let total = 0
  for (const poly of polys) {
    if (!poly.length) continue
    const lat0 = poly[0][0]?.[1] ?? 28
    const latScale = Math.cos((lat0 * Math.PI) / 180)
    poly.forEach((ring, i) => { total += (i === 0 ? 1 : -1) * ringAreaKm2(ring, latScale) })
  }
  return total > 0 ? total : null
}

export async function fetchProtectedAreas(): Promise<ProtectedArea[]> {
  const res = await fetch('/geo/protected-areas.geojson')
  if (!res.ok) throw new Error('Protected areas could not be loaded')
  const collection: GeoJSON.FeatureCollection<ProtectedFeature['geometry'], ProtectedFeature['properties']> = await res.json()
  return collection.features.map(feature => ({
    ...feature.properties,
    feature,
    areaKm2: geometryAreaKm2(feature.geometry),
    establishedYear: ESTABLISHED[feature.properties.name]?.year,
    establishedNote: ESTABLISHED[feature.properties.name]?.note,
  }))
}
