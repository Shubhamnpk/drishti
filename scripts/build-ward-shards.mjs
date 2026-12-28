// Build ward boundary shards: public/geo/wards/<districtSlug>.geojson with
// every ward polygon of the district's palikas, decimated for display.
//
// Run: bun scripts/build-ward-shards.mjs
//
// Coordinates are written unshifted on purpose: consumers run the shard
// through `shiftCollection` (lib/district-geo.ts) at load, the same ~250 m
// west nudge every other boundary layer gets, so wards land on the basemap
// exactly like palikas and districts do. Do not bake the shift in here.
//
// Source: the `nepal_geo` package (MIT), whose bundled ward outlines come
// from the community ward layer at Lalitgis/nepalboundaries (MIT), itself
// acknowledging the Survey Department of Nepal; province/district/palika
// outlines there derive from OCHA COD-AB NPL (CC BY 3.0 IGO). Ward lines
// are community data, not legal boundary records. Ward names/numbers join
// to our palikas by normalized name within the district, with a near-match
// pass for spelling variants (Budhanilakantha vs Budhanilkhantha).
import { writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as NepalGeo from 'nepal_geo'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '../lib/geo-constants.ts'
import { normName } from '../lib/district-geo.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'geo', 'wards')
mkdirSync(outDir, { recursive: true })

const editDistance = (a, b) => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)))
    prev = cur
  }
  return prev[b.length]
}

/** Exact, then unique near match, then unique containment either way
 *  (Doramba Shailung vs Doramba, Bheri vs Bheri Malika). */
const resolveName = (norm, candidates) => {
  if (candidates.has(norm)) return norm
  const scored = [...candidates].map(c => ({ c, d: editDistance(norm, c) })).filter(x => x.d <= 3)
  const best = scored.sort((a, b) => a.d - b.d)
  if (best.length && (best.length === 1 || best[0].d < best[1].d) && best[0].d <= 2) return best[0].c
  const contained = [...candidates].filter(c => c.startsWith(norm) || norm.startsWith(c))
  if (contained.length === 1) return contained[0]
  if (best.length === 1) return best[0].c
  return null
}

/** COD district names that differ from ours by more than a spelling. */
const DISTRICT_ALIASES = { nawalpur: 'Nawalparasi East', nawalparasi: 'Nawalparasi West' }

/** Package palika names that differ from ours by more than a near match.
 *  nashong: the package's NP0438401 "Nashong" ward polygons fall inside the
 *  COD-AB "Neshyang" palika boundary (point-in-polygon checked 2026-12-28),
 *  which is our Ngisyang. Without this alias the fuzzy pass maps it to Nason
 *  (edit distance 2), duplicating every Nason ward id and dropping Ngisyang.
 *  The package's NP0438404 "Nason" polygons fall inside COD "Nashong", which
 *  is our Nason, so it matches exactly and needs no alias. */
const PALIKA_ALIASES = { phakphokthum: 'Fakfokathum', dudhkoshi: 'Mapya Dudhkoshi', nashong: 'Ngisyang' }

const decimateRing = (ring) => {
  const step = Math.max(1, Math.ceil(ring.length / 110))
  const out = []
  for (let i = 0; i < ring.length; i += step) out.push([Math.round(ring[i][0] * 1e5) / 1e5, Math.round(ring[i][1] * 1e5) / 1e5])
  const last = ring[ring.length - 1]
  const tail = [Math.round(last[0] * 1e5) / 1e5, Math.round(last[1] * 1e5) / 1e5]
  if (out.length === 0 || out[out.length - 1][0] !== tail[0] || out[out.length - 1][1] !== tail[1]) out.push(tail)
  return out
}

const decimateGeom = (geom) => {
  if (geom.type === 'Polygon') return { type: 'Polygon', coordinates: geom.coordinates.map(decimateRing) }
  if (geom.type === 'MultiPolygon') return { type: 'MultiPolygon', coordinates: geom.coordinates.map(poly => poly.map(decimateRing)) }
  return geom
}

await NepalGeo.ready()

let totalWards = 0
let totalPalikas = 0
const unmatchedPalikas = []
const unmatchedDistricts = []
const emptySourcePalikas = []
const wardKeys = new Set()

const provinceCode = new Map(PROVINCES.map((p, i) => [p.name, `NP0${i + 1}`]))

for (const district of DISTRICTS) {
  const siblings = await NepalGeo.children({ id: provinceCode.get(district.province) })
  const byNorm = new Map((siblings.children ?? []).filter(c => c.level === 'district').map(c => [normName(c.name), c]))
  const aliasHit = Object.entries(DISTRICT_ALIASES).find(([, ours]) => ours === district.name)
  const dHit = (aliasHit ? byNorm.get(aliasHit[0]) : null)
    ?? byNorm.get(resolveName(normName(district.name), new Set(byNorm.keys())) ?? '')
  if (!dHit) { unmatchedDistricts.push(district.name); continue }
  const munis = await NepalGeo.children({ id: dHit.id })
  const ours = LOCAL_UNITS.filter(u => u.district === district.name)
  const palikaByNorm = new Map(ours.map(u => [normName(u.name), u]))
  const palikaNorms = new Set(palikaByNorm.keys())
  const features = []
  const matchedTargets = new Set()
  for (const m of munis.children ?? []) {
    const alias = PALIKA_ALIASES[normName(m.name)]
    const hit = alias ? normName(alias) : resolveName(normName(m.name), palikaNorms)
    const palika = hit ? palikaByNorm.get(hit) : null
    if (!palika) { unmatchedPalikas.push(`${district.name}/${m.name}`); continue }
    // One-to-one only: two source palikas claiming one target palika is the
    // exact failure that wrote Ngisyang's wards over Nason's ids.
    if (matchedTargets.has(palika.slug)) {
      throw new Error(`ward build: source "${m.id} ${m.name}" also resolves to ${district.name}/${palika.slug}, refusing to write ambiguous shard`)
    }
    matchedTargets.add(palika.slug)
    totalPalikas++
    const wards = await NepalGeo.children({ id: m.id })
    const wardChildren = wards.children ?? []
    if (!wardChildren.length) emptySourcePalikas.push(`${district.name}/${palika.name} (${m.id})`)
    for (const w of wardChildren) {
      const outline = await NepalGeo.outline({ id: w.id })
      if (!outline?.geometry) continue
      const wardNo = Number(String(w.id).split('-').pop())
      const wardLabel = Number.isFinite(wardNo) ? wardNo : w.name
      const key = `${district.slug}/${palika.slug}/${wardLabel}`
      if (wardKeys.has(key)) throw new Error(`ward build: duplicate ward key ${key} (${w.id}), refusing to write`)
      wardKeys.add(key)
      features.push({
        type: 'Feature',
        properties: { palika: palika.slug, name: palika.name, ward: wardLabel },
        geometry: decimateGeom(outline.geometry),
      })
      totalWards++
    }
  }
  const fc = {
    type: 'FeatureCollection',
    source: 'Ward boundaries: Lalitgis/nepalboundaries community ward layer via nepal_geo (MIT); province/district/palika outlines from OCHA COD-AB NPL (CC BY 3.0 IGO). Community data, not legal boundary records.',
    district: district.name,
    features,
  }
  const path = join(outDir, `${district.slug}.geojson`)
  writeFileSync(path, JSON.stringify(fc))
  console.log(`${district.slug}: ${features.length} wards, ${(JSON.stringify(fc).length / 1024).toFixed(0)} KB`)
}

console.log(`\nTOTAL palikas matched: ${totalPalikas}/${LOCAL_UNITS.length}, wards: ${totalWards}`)
if (wardKeys.size !== totalWards) throw new Error(`ward build: wrote ${totalWards} wards with only ${wardKeys.size} unique keys`)
if (unmatchedPalikas.length) console.log('UNMATCHED palikas:', unmatchedPalikas.join('; '))
if (unmatchedDistricts.length) console.log('UNMATCHED districts:', unmatchedDistricts.join('; '))
if (emptySourcePalikas.length) console.log('SOURCE PALIKAS WITH NO WARD POLYGONS (known upstream gap, shards stay partial for these):', emptySourcePalikas.join('; '))
if (totalWards !== 6743) console.log(`KNOWN GAP: ${totalWards}/6743 expected wards; Nisikhola, Solu Dhudhakunda and Necha Salyan polygons exist in the upstream Lalitgis layer but their ward numbers conflict with NSO official ward numbering (verified 2026-12-28), so they are deliberately not shipped. scripts/validate-census-data.mjs fails on any further loss.`)
