import { Geodesic } from 'geographiclib-geodesic'

export type MeasurePoint = { lat: number; lng: number }
const wgs84 = Geodesic.WGS84

export function measureEdge(a: MeasurePoint, b: MeasurePoint) {
  return wgs84.InverseLine(a.lat, a.lng, b.lat, b.lng)
}

export function measureDistanceM(a: MeasurePoint, b: MeasurePoint) {
  return wgs84.Inverse(a.lat, a.lng, b.lat, b.lng).s12 ?? 0
}

export function measurePath(points: readonly MeasurePoint[], closed = false) {
  const polygon = wgs84.Polygon(!closed)
  for (const { lat, lng } of points) polygon.AddPoint(lat, lng)
  const result = polygon.Compute(false, true)
  return { lengthM: result.perimeter ?? 0, signedAreaM2: result.area ?? 0 }
}

export function edgePoint(edge: ReturnType<typeof measureEdge>, distanceM: number): MeasurePoint {
  const point = edge.Position(distanceM)
  return { lat: point.lat2!, lng: point.lon2! }
}

// Keep longer edges aligned with the geodesic used for distance, area and DEM sampling.
export function traceMeasurePath(points: readonly MeasurePoint[], closed: boolean): MeasurePoint[] {
  if (!points.length) return []
  const path = [points[0]]
  const edgeCount = closed ? points.length : points.length - 1
  for (let i = 0; i < edgeCount; i++) {
    const end = points[(i + 1) % points.length]
    const edge = measureEdge(points[i], end)
    const steps = Math.ceil(edge.s13 / 5000)
    for (let step = 1; step < steps; step++) path.push(edgePoint(edge, edge.s13 * step / steps))
    path.push(end)
  }
  return path
}

export function isSimpleMeasureRing(points: readonly MeasurePoint[]): boolean {
  if (points.length < 3 || Math.abs(measurePath(points, true).signedAreaM2) < 1e-6) return false
  const ring = traceMeasurePath(points, true).map(({ lng, lat }) => ({
    x: lng,
    y: Math.asinh(Math.tan(lat * Math.PI / 180)),
  }))
  const side = (a: typeof ring[number], b: typeof ring[number], c: typeof ring[number]) =>
    Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
  const overlaps = (a: number, b: number, c: number, d: number) =>
    Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d))
  const last = ring.length - 2
  for (let i = 0; i <= last; i++) {
    const a = ring[i], b = ring[i + 1]
    for (let j = i + 2; j <= last; j++) {
      if (i === 0 && j === last) continue
      const c = ring[j], d = ring[j + 1]
      if (overlaps(a.x, b.x, c.x, d.x) && overlaps(a.y, b.y, c.y, d.y)
        && side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0) return false
    }
  }
  return true
}
