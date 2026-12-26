type Coverage = 'boundary' | 'park-and-buffer' | 'historical' | 'location'

type ProtectedFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon | GeoJSON.Point, {
  name: string
  type: string
  districts: string[]
  coverage: Coverage
}>

export type ProtectedArea = ProtectedFeature['properties'] & { feature: ProtectedFeature }

export async function fetchProtectedAreas(): Promise<ProtectedArea[]> {
  const res = await fetch('/geo/protected-areas.geojson')
  if (!res.ok) throw new Error('Protected areas could not be loaded')
  const collection: GeoJSON.FeatureCollection<ProtectedFeature['geometry'], ProtectedFeature['properties']> = await res.json()
  return collection.features.map(feature => ({ ...feature.properties, feature }))
}
