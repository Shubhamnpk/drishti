/**
 * Rebuilds `public/geo/provinces/<slug>.geojson` by dissolving the okf district
 * shards, so provinces, districts and palikas share the same vertices.
 *
 * Why: the province files came from OCHA COD-AB. Measured against the palika
 * edges, their boundary sits a median of 88 m off (p90 235 m, max 557 m), which
 * reads as a province outline drifting across the district and palika lines.
 * The okf districts are dissolved from the same municipality boundaries the map
 * draws, so dissolving them again gives a province outline that lands exactly
 * on the palika edges.
 *
 * No geometry dependency: adjacent districts repeat the same edges with
 * identical coordinates, so edges that appear twice are interior and get
 * cancelled. What is left is the province boundary, chained into rings. If the
 * data ever stops being edge-exact the script refuses to write.
 *
 * Run: bun run build:provinces
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildHomeProvinceMap } from './build-home-province-map'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHARD_DIR = join(ROOT, 'public/geo/districts-okf')
const OUT_DIR = join(ROOT, 'public/geo/provinces')

type Point = [number, number]
type Ring = Point[]

const q = (n: number) => Math.round(n * 1e5) / 1e5
const pointKey = (p: Point) => `${q(p[0])},${q(p[1])}`
const edgeKey = (a: Point, b: Point) => {
  const ka = pointKey(a)
  const kb = pointKey(b)
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
}

type Edge = { from: Point; to: Point }

const ringsOf = (geometry: { type?: string; coordinates?: unknown }): Ring[] => {
  if (geometry.type === 'Polygon') return (geometry.coordinates as Ring[]).map(r => r.map(p => [q(p[0]), q(p[1])] as Point))
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as Ring[][]).flatMap(poly => poly.map(r => r.map(p => [q(p[0]), q(p[1])] as Point)))
  }
  return []
}

/** Drops duplicate consecutive points, which would create zero-length edges. */
const cleanRing = (ring: Ring): Ring => {
  const out: Ring = []
  for (const p of ring) {
    const last = out[out.length - 1]
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p)
  }
  if (out.length > 1) {
    const first = out[0]
    const last = out[out.length - 1]
    if (first[0] === last[0] && first[1] === last[1]) out.pop()
  }
  return out
}

const files = readdirSync(SHARD_DIR).filter(f => f.endsWith('.geojson')).sort()
if (files.length !== 7) {
  console.error(`expected 7 province shards, found ${files.length}`)
  process.exit(1)
}

let wrote = 0
for (const file of files) {
  const slug = file.replace('.geojson', '')
  const shard = JSON.parse(readFileSync(join(SHARD_DIR, file), 'utf8')) as {
    features?: { properties?: { DISTRICT?: string }; geometry?: { type?: string; coordinates?: unknown } }[]
  }
  const original = JSON.parse(readFileSync(join(OUT_DIR, file), 'utf8')) as {
    features?: { properties?: Record<string, unknown> }[]
  }
  const properties = original.features?.[0]?.properties ?? {}

  const edges = new Map<string, Edge[]>()
  for (const feature of shard.features ?? []) {
    for (const raw of ringsOf(feature.geometry ?? {})) {
      const ring = cleanRing(raw)
      for (let i = 0; i < ring.length; i++) {
        const from = ring[i]
        const to = ring[(i + 1) % ring.length]
        if (from[0] === to[0] && from[1] === to[1]) continue
        const key = edgeKey(from, to)
        const list = edges.get(key)
        if (list) list.push({ from, to })
        else edges.set(key, [{ from, to }])
      }
    }
  }

  const boundary: Edge[] = []
  for (const [key, list] of edges) {
    if (list.length === 2) continue
    if (list.length !== 1) {
      console.error(`${slug}: edge ${key} seen ${list.length} times, cannot dissolve`)
      process.exit(1)
    }
    boundary.push(list[0])
  }

  // Chain boundary edges into closed rings by point key.
  const byStart = new Map<string, Edge[]>()
  for (const edge of boundary) {
    const key = pointKey(edge.from)
    const list = byStart.get(key)
    if (list) list.push(edge)
    else byStart.set(key, [edge])
  }
  const rings: Ring[] = []
  let used = 0
  for (const edge of boundary) {
    if (!edge) continue
    const startKey = pointKey(edge.from)
    const candidates = byStart.get(startKey) ?? []
    // The start of each ring must be unique once previous edges are consumed.
    if (!candidates.includes(edge)) continue
    const ring: Ring = []
    let current: Edge | undefined = edge
    let guard = 0
    while (current) {
      const list = byStart.get(pointKey(current.from)) ?? []
      const index = list.indexOf(current)
      if (index === -1) {
        console.error(`${slug}: ring walk lost its edge at ${pointKey(current.from)}`)
        process.exit(1)
      }
      list.splice(index, 1)
      used++
      ring.push(current.from)
      if (pointKey(current.to) === startKey) {
        current = undefined
        break
      }
      const nextList: Edge[] = byStart.get(pointKey(current.to)) ?? []
      if (nextList.length > 1) {
        console.error(`${slug}: boundary branches at ${pointKey(current.to)}`)
        process.exit(1)
      }
      current = nextList[0]
      if (++guard > boundary.length + 1) {
        console.error(`${slug}: ring walk did not terminate`)
        process.exit(1)
      }
    }
    if (ring.length >= 3) rings.push(ring)
  }
  if (used !== boundary.length) {
    console.error(`${slug}: ${boundary.length - used} boundary edges left unchained`)
    process.exit(1)
  }
  if (!rings.length) {
    console.error(`${slug}: no rings produced`)
    process.exit(1)
  }

  const geometry = rings.length === 1
    ? { type: 'Polygon', coordinates: [[...rings[0], rings[0][0]]] }
    : { type: 'MultiPolygon', coordinates: rings.map(r => [[...r, r[0]]]) }

  const collection = { type: 'FeatureCollection', features: [{ type: 'Feature', properties, geometry }] }
  writeFileSync(join(OUT_DIR, file), JSON.stringify(collection))

  const longest = rings.reduce((max, ring) => Math.max(max, ring.length), 0)
  wrote++
  console.log(`${slug}: ${rings.length} ring(s), ${boundary.length} boundary edges, longest ring ${longest} points`)
}

console.log(`wrote ${wrote} province outlines into ${OUT_DIR}`)

buildHomeProvinceMap()
