/**
 * Builds `public/geo/districts-dissolved.geojson`: the 77 district outlines
 * dissolved from the palika (municipality) boundaries instead of the coarse
 * third-party district payload.
 *
 * Why this file exists:
 *   `place_boundaries.json` (datanepal) carries 5,520 vertices for all 77
 *   districts, 35 of them for Kathmandu, so its outlines read as faceted
 *   polygons next to the palika fills. The okf shards under
 *   `public/geo/districts-okf/` were dissolved from the SAME municipality
 *   boundaries the map draws, and carry 53,388 vertices, so every palika edge
 *   is present and district outlines line up exactly with palika fills.
 *
 * This script only concatenates and canonicalises: no geometry maths, no
 * dependencies. Names are mapped to the spelling the rest of the app joins on.
 *
 * Run: bun run build:districts
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHARD_DIR = join(ROOT, 'public/geo/districts-okf')
const OUT = join(ROOT, 'public/geo/districts-dissolved.geojson')

/** okf spellings that differ from the canonical (datanepal/BIPAD) spelling. */
const CANONICAL: Record<string, string> = {
  KABHREPALANCHOK: 'Kavrepalanchok',
  MAKAWANPUR: 'Makwanpur',
  NAWALPARASI_E: 'Nawalparasi East',
  NAWALPARASI_W: 'Nawalparasi West',
  RUKUM_E: 'Rukum East',
  RUKUM_W: 'Rukum West',
  DHANUSHA: 'Dhanusa',
}

const titleCase = (name: string) =>
  name.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase())

type Geometry = { type: string; coordinates: unknown }

/** ~1 m at Nepal's latitude, and roughly a third smaller on the wire. */
const round = (value: unknown): unknown => {
  if (typeof value === 'number') return Math.round(value * 1e5) / 1e5
  if (Array.isArray(value)) return value.map(round)
  return value
}

const features: { type: 'Feature'; properties: { name: string }; geometry: Geometry }[] = []
const seen = new Set<string>()

for (const file of readdirSync(SHARD_DIR).filter(f => f.endsWith('.geojson')).sort()) {
  const shard = JSON.parse(readFileSync(join(SHARD_DIR, file), 'utf8')) as {
    features?: { properties?: { DISTRICT?: string }; geometry?: Geometry }[]
  }
  for (const feature of shard.features ?? []) {
    const raw = String(feature.properties?.DISTRICT ?? '').trim()
    if (!raw || !feature.geometry) continue
    const name = CANONICAL[raw.toUpperCase()] ?? titleCase(raw)
    if (seen.has(name)) {
      console.warn(`duplicate district ${name} in ${file}, keeping the first`)
      continue
    }
    seen.add(name)
    features.push({
      type: 'Feature',
      properties: { name },
      geometry: { type: feature.geometry.type, coordinates: round(feature.geometry.coordinates) },
    })
  }
}

features.sort((a, b) => a.properties.name.localeCompare(b.properties.name))

if (features.length !== 77) {
  console.error(`expected 77 districts, built ${features.length}; not writing`)
  process.exit(1)
}

const collection = { type: 'FeatureCollection', features }
const json = JSON.stringify(collection)
writeFileSync(OUT, json)

let vertices = 0
const count = (value: unknown): number => {
  if (!Array.isArray(value)) return 0
  return typeof value[0] === 'number' ? 1 : value.reduce((sum: number, item) => sum + count(item), 0)
}
for (const feature of features) {
  const coords = (feature.geometry.coordinates as number[][][])
  vertices += count(coords)
}

console.log(`wrote ${OUT}`)
console.log(`${features.length} districts, ${vertices} vertices, ${Math.round(Buffer.byteLength(json) / 1024)} KB`)
