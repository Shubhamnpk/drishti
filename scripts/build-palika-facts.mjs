// One-off snapshot builder for `lib/palika-facts.json`.
//
// Palika land area from DataNepal (OCHA COD boundaries) — it never changes
// between censuses, so palika panels read it from the bundled file instead
// of fetching anything.
//   node scripts/build-palika-facts.mjs
import { writeFileSync } from 'node:fs'

const norm = s => s.toLowerCase().replace(/[^a-z]/g, '')
const list = (await fetch('https://datanepal.org/data/places.json').then(r => r.json()))
const palikas = list.filter(p => ['municipality', 'rural_municipality', 'metropolitan', 'sub_metropolitan'].includes(p.place_type))
const out = palikas.map(p => ({
  name: p.name_en,
  slug: p.slug,
  district: p.parent_name_en ?? null,
  areaSqKm: p.area_sqkm != null ? Math.round(p.area_sqkm * 10) / 10 : null,
  lat: p.center_lat != null ? Math.round(p.center_lat * 10000) / 10000 : null,
  lon: p.center_lon != null ? Math.round(p.center_lon * 10000) / 10000 : null,
}))
out.sort((a, b) => a.name.localeCompare(b.name))
writeFileSync('lib/palika-facts.json', JSON.stringify(out, null, 2) + '\n')
console.log(`Wrote ${out.length} palikas → lib/palika-facts.json`)
