// One-off repair (2026-12-28): relabel the western Manang ward set in
// public/geo/wards/manang.geojson from nason to ngisyang. Evidence: each
// feature's bbox centre falls inside COD-AB "Neshyang" (our Ngisyang) or
// "Nashong" (our Nason) in public/geo/municipalities/gandaki.geojson.
// Throws if any feature falls outside both or the result is not 9+9.
import { readFileSync, writeFileSync } from 'node:fs'

const muni = JSON.parse(readFileSync(new URL('../public/geo/municipalities/gandaki.geojson', import.meta.url), 'utf8'))
const cod = Object.fromEntries(
  muni.features.filter(f => f.properties.DISTRICT === 'MANANG').map(f => [f.properties.GaPa_NaPa, f.geometry]),
)
const ringContains = (ring, x, y) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
const contains = (geom, x, y) =>
  (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates).some(p => ringContains(p[0], x, y))
const bboxCenter = (geom) => {
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity
  const walk = (c) => {
    if (Array.isArray(c[0])) return c.forEach(walk)
    mnx = Math.min(mnx, c[0]); mxx = Math.max(mxx, c[0])
    mny = Math.min(mny, c[1]); mxy = Math.max(mxy, c[1])
  }
  walk(geom.coordinates)
  return [(mnx + mxx) / 2, (mny + mxy) / 2]
}

const path = new URL('../public/geo/wards/manang.geojson', import.meta.url)
const shard = JSON.parse(readFileSync(path, 'utf8'))
const counts = {}
for (const f of shard.features) {
  if (f.properties.palika !== 'nason') { counts[f.properties.palika] = (counts[f.properties.palika] ?? 0) + 1; continue }
  const [cx, cy] = bboxCenter(f.geometry)
  if (contains(cod.Neshyang, cx, cy)) {
    f.properties.palika = 'ngisyang'
    f.properties.name = 'Ngisyang'
  } else if (!contains(cod.Nashong, cx, cy)) {
    throw new Error(`ward ${f.properties.ward} centre (${cx}, ${cy}) is inside neither COD palika`)
  }
  counts[f.properties.palika] = (counts[f.properties.palika] ?? 0) + 1
}
if (counts.nason !== 9 || counts.ngisyang !== 9) throw new Error(`unexpected counts after relabel: ${JSON.stringify(counts)}`)
writeFileSync(path, JSON.stringify(shard))
console.log('manang.geojson relabelled by COD containment:', counts)
