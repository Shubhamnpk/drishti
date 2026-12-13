// One-off snapshot builder for `lib/district-facts.json`.
//
// District land area and census basics never change between censuses, so the
// map reads them from a bundled file instead of spending an API call on every
// place card. Re-run after a new census:
//   node scripts/build-district-facts.mjs
//
// Sources (both open, key-free)
//   BIPAD / NDRRMA  /api/v1/district/ + /api/v1/demographic/  → population,
//                   households, literacy (summed from the newest census year's
//                   palika rows, same rule as lib/bipad.ts)
//   DataNepal.org   /data/places.json                         → area_sqkm (OCHA COD)

import { writeFileSync } from 'node:fs'

const HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  Accept: 'application/json',
}

// Keep in sync with CANON_DISTRICT in lib/district-geo.ts.
const CANON = {
  chitwan: 'chitawan',
  dhanusha: 'dhanusa',
  kabhrepalanchok: 'kavrepalanchok',
  kavrepalanchowk: 'kavrepalanchok',
  makawanpur: 'makwanpur',
  nawalparasie: 'nawalparasieast',
  nawalparasiw: 'nawalparasiwest',
  rukume: 'rukumeast',
  rukumw: 'rukumwest',
  sindhupalchowk: 'sindhupalchok',
  tehrathum: 'terhathum',
  kapilvastu: 'kapilbastu',
  parasi: 'nawalparasiwest',
  easternrukum: 'rukumeast',
}
const norm = s => s.toLowerCase().replace(/[^a-z]/g, '')
const canon = s => CANON[norm(s)] ?? norm(s)

async function json(url) {
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

const sum = (rows, pick) => rows.reduce((s, r) => s + (pick(r) ?? 0), 0)

async function profile(districtId) {
  const { results } = await json(`https://bipadportal.gov.np/api/v1/demographic/?limit=100&district=${districtId}`)
  if (!Array.isArray(results) || results.length === 0) return null
  // Rows are filed once per palika per census year; the filter is ignored, so
  // take the newest year only — mixing years double counts.
  const year = [...new Set(results.map(r => String(r.censusYear ?? '')))].sort().at(-1)
  const rows = results.filter(r => String(r.censusYear ?? '') === year)
  if (!rows.length) return null
  const above5 = sum(rows, r => r.totalAboveFiveYears)
  const literate = sum(rows, r => r.totalLiterate)
  return {
    censusYear: year,
    population: sum(rows, r => r.totalPopulation),
    households: sum(rows, r => r.householdCount),
    literacy: above5 > 0 ? Math.round((literate / above5) * 1000) / 10 : null,
  }
}

const districts = (await json('https://bipadportal.gov.np/api/v1/district/?limit=100')).results
const places = await json('https://datanepal.org/data/places.json')
const areaByKey = new Map(
  places.filter(p => p.place_type === 'district' && p.area_sqkm != null).map(p => [canon(p.name_en), Math.round(p.area_sqkm * 10) / 10]),
)

const out = []
for (const d of districts) {
  const name = d.title_en ?? d.title
  const prof = await profile(d.id)
  const area = areaByKey.get(canon(name)) ?? null
  out.push({ name, areaSqKm: area, ...(prof ?? { censusYear: null, population: null, households: null, literacy: null }) })
  process.stdout.write(`${name.padEnd(22)} ${String(area).padStart(8)} km²  ${prof ? `${prof.population.toLocaleString('en-US')} · ${prof.literacy ?? '-'}%` : 'no census'}\n`)
}

out.sort((a, b) => a.name.localeCompare(b.name))
writeFileSync('lib/district-facts.json', JSON.stringify(out, null, 2) + '\n')
console.log(`\nWrote ${out.length} districts → lib/district-facts.json`)
