/**
 * Build the homepage's deliberately low-zoom province SVG from the canonical
 * boundary shards. The first render is interactive without a network or
 * geometry-projection round trip on the phone. Geographic maps still use
 * the original full-detail GeoJSON.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PROVINCES, DISTRICTS, LOCAL_UNITS } from '../lib/geo-constants'
import districtFacts from '../lib/district-facts.json'

export const HOME_MAP_WIDTH = 640
export const HOME_MAP_HEIGHT = 360
const PADDING = 28
const LONGITUDE_SCALE = Math.cos(28 * Math.PI / 180)
// Less than one fifth of a pixel on a typical phone (at the original SVG size).
const MAX_ERROR = 0.25
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUTPUT = join(ROOT, 'lib/home-province-map-data.json')

type Position = [number, number, ...number[]]
type Point = readonly [number, number, ...number[]]
type Boundary = { type: 'Polygon'; coordinates: Position[][] } | { type: 'MultiPolygon'; coordinates: Position[][][] }

function ringsFor(geo: Boundary): Position[][] {
  return geo.type === 'Polygon' ? geo.coordinates : geo.coordinates.flat()
}
const key = ([x, y]: Point) => x + ',' + y

function perpendicularDistance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const lengthSquared = dx * dx + dy * dy
  const t = lengthSquared ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSquared)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

function simplify(points: Point[]): Point[] {
  if (points.length <= 2) return points
  let index = 0, distance = MAX_ERROR
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], points[0], points.at(-1)!)
    if (d > distance) { index = i; distance = d }
  }
  return index ? [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))] : [points[0], points.at(-1)!]
}

function openRing(ring: Point[]) {
  const points = ring.filter((p, i) => !i || key(p) !== key(ring[i - 1]))
  if (points.length > 1 && key(points[0]) === key(points.at(-1)!)) points.pop()
  return points
}

/** Simplify complete shared arcs in one deterministic direction. Neighbouring
 * provinces retain the exact same vertices along their common boundaries,
 * instead of simplification creating tiny visible gaps between shapes. */
function simplifyRing(ring: Point[], neighbours: Map<string, Set<string>>): Point[] {
  if (ring.length < 4) return ring
  const anchors = ring.map((p, i) => ({ p, i })).filter(({ p }) => neighbours.get(key(p))?.size !== 2)
  const starts = anchors.length ? anchors : ring.map((p, i) => ({ p, i }))
  const start = starts.reduce((a, b) => key(a.p) < key(b.p) ? a : b).i
  const ordered = [...ring.slice(start), ...ring.slice(0, start)]
  const split = [0]
  for (let i = 1; i < ordered.length; i++) {
    if (neighbours.get(key(ordered[i]))?.size !== 2) split.push(i)
  }
  ordered.push(ordered[0]); split.push(ordered.length - 1)
  const out: Point[] = []
  for (let i = 1; i < split.length; i++) {
    const arc = ordered.slice(split[i - 1], split[i] + 1)
    const reverse = key(arc[0]) > key(arc.at(-1)!)
    const reduced = simplify(reverse ? arc.reverse() : arc)
    out.push(...(reverse ? reduced.reverse() : reduced).slice(0, -1))
  }
  return new Set(out.map(key)).size >= 3 ? out : ring
}

export function getHomeProvinceMapData() {
  const boundaries = PROVINCES.map(province => {
    const raw = JSON.parse(readFileSync(join(ROOT, 'public/geo/provinces', province.slug + '.geojson'), 'utf8')) as { features?: Array<{ geometry?: Boundary }> }
    const geo = raw.features?.[0]?.geometry
    if (!geo || (geo.type !== 'Polygon' && geo.type !== 'MultiPolygon')) throw new Error('Missing boundary: ' + province.slug)
    return { ...province, rings: ringsFor(geo).map(openRing) }
  })
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  const neighbours = new Map<string, Set<string>>()
  for (const boundary of boundaries) for (const ring of boundary.rings) for (let i = 0; i < ring.length; i++) {
    const p = ring[i], x = p[0] * LONGITUDE_SCALE, y = p[1]
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y)
    const k = key(p)
    const adjacent = neighbours.get(k) ?? new Set<string>()
    adjacent.add(key(ring[(i + 1) % ring.length])); adjacent.add(key(ring[(i + ring.length - 1) % ring.length]))
    neighbours.set(k, adjacent)
  }
  const width = maxX - minX, height = maxY - minY
  const scale = Math.min((HOME_MAP_WIDTH - PADDING * 2) / width, (HOME_MAP_HEIGHT - PADDING * 2) / height)
  const offsetX = (HOME_MAP_WIDTH - width * scale) / 2
  const offsetY = (HOME_MAP_HEIGHT - height * scale) / 2
  const project = ([lon, lat]: Point): Point => [offsetX + (lon * LONGITUDE_SCALE - minX) * scale, offsetY + (maxY - lat) * scale]

  // Use geographic vertices to identify shared arcs; the SVG projection uses
  // equal-scale longitude/latitude, so measure error in pixels in simplify().
  const projectedNeighbours = new Map<string, Set<string>>()
  for (const boundary of boundaries) for (const ring of boundary.rings) for (const point of ring) {
    const k = key(project(point))
    projectedNeighbours.set(k, neighbours.get(key(point))!)
  }
  const populationByDistrict = new Map(districtFacts.map(d => [d.name, d.population]))
  return {
    width: HOME_MAP_WIDTH,
    height: HOME_MAP_HEIGHT,
    regions: boundaries.map(({ name, slug, rings }) => {
      const districts = DISTRICTS.filter(d => d.province === name)
      const populations = districts.map(d => populationByDistrict.get(d.name))
      const population = populations.every((p): p is number => typeof p === 'number') ? populations.reduce((a, b) => a + b, 0) : null
      const d = rings.map(ring => {
        const points = simplifyRing(ring.map(project), projectedNeighbours)
        // Keep the original one-decimal projection precision, omit redundant
        // L commands and consecutive duplicate rounded points (not a new map).
        const rounded = openRing(points.map(([x, y]) => [Number(x.toFixed(1)), Number(y.toFixed(1))] as const))
        return 'M' + (rounded.length >= 3 ? rounded : points).map(key).join(' ') + 'Z'
      }).join('')
      return { name, slug, districtCount: districts.length, localUnitCount: LOCAL_UNITS.filter(u => u.province === name).length, population, d }
    }),
  }
}

export function buildHomeProvinceMap() {
  const data = getHomeProvinceMapData()
  const json = JSON.stringify(data)
  writeFileSync(OUTPUT, json + '\n')
  console.log('Wrote ' + data.regions.length + ' homepage province paths, ' + Buffer.byteLength(json) + ' bytes.')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildHomeProvinceMap()
