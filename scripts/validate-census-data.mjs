// Deterministic census-data gate: `bun scripts/validate-census-data.mjs`.
// Fails (exit 1) on any regression of the 2026-12-28 data-accuracy audit fixes:
// district/province totals must stay the official NSO figures (never BIPAD
// palika sums), 2011 history must reconcile, wellbeing province values keep
// full precision, economic denominators keep their labels, and ward shards
// keep unique keys with no palika loss beyond the known upstream gaps.
// Run it after regenerating any snapshot. It reads only bundled files.
import { readdirSync, readFileSync } from 'node:fs'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '../lib/geo-constants.ts'
import { DISTRICT_SEO, PROVINCE_SEO } from '../lib/place-seo.ts'

const failures = []
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`)
  if (!ok) failures.push(label)
}
const readJson = (rel) => JSON.parse(readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8'))
const sum = (rows, k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0)

// 1. District snapshot: official NSO totals, complete 77/77.
const facts = readJson('lib/district-facts.json')
check('district-facts has 77 districts', facts.length === 77, `${facts.length}`)
check('district sex counts sum to population', facts.every(r => r.population != null && r.male + r.female === r.population))
check('district population national total', sum(facts, 'population') === 29164578, `${sum(facts, 'population')}`)
check('district male national total', sum(facts, 'male') === 14253551, `${sum(facts, 'male')}`)
check('district female national total', sum(facts, 'female') === 14911027, `${sum(facts, 'female')}`)
check('district households national total', sum(facts, 'households') === 6666937, `${sum(facts, 'households')}`)
const ktm = facts.find(r => r.name === 'Kathmandu')
check('Kathmandu official total', ktm?.population === 2041587 && ktm?.households === 544867 && ktm?.literacy === 89.2,
  `pop=${ktm?.population} hh=${ktm?.households} lit=${ktm?.literacy}`)

// 2. Province snapshot: published NSO totals, district sums agree per province.
const provinces = readJson('lib/province-facts.json')
check('province-facts has 7 provinces', provinces.length === 7, `${provinces.length}`)
check('province population sums to national', sum(provinces, 'population') === 29164578, `${sum(provinces, 'population')}`)
check('province households sum to national', sum(provinces, 'households') === 6666937, `${sum(provinces, 'households')}`)
for (const p of provinces) {
  const districtSum = facts
    .filter(r => DISTRICTS.find(d => d.name === r.name)?.province === p.name)
    .reduce((s, r) => s + r.population, 0)
  check(`province ${p.name} matches its district sum`, districtSum === p.population, `${districtSum} vs ${p.population}`)
}

// SEO metadata and social previews must use the same official totals as the
// profile cards, rather than an older hard-coded copy of the palika sum.
const districtSeoMismatches = DISTRICTS.filter(d => {
  const row = facts.find(r => r.name === d.name)
  const match = DISTRICT_SEO[d.slug]?.match(/Census (\d{4}): ([\d,]+) people in (\d+) local units/)
  const units = LOCAL_UNITS.filter(u => u.district === d.name).length
  return !row || !match || match[1] !== row.censusYear ||
    Number(match[2].replaceAll(',', '')) !== row.population || Number(match[3]) !== units
}).map(d => d.slug)
check('SEO district descriptions match all 77 official NSO totals and local unit counts',
  DISTRICTS.length === 77 && districtSeoMismatches.length === 0, districtSeoMismatches.join(', ') || '77/77')
const provinceSeoMismatches = PROVINCES.filter(p => {
  const row = provinces.find(r => r.name === p.name)
  const match = PROVINCE_SEO[p.slug]?.match(/(\d+) districts, (\d+) local units, ([\d,]+) people at the 2021 census/)
  const districts = DISTRICTS.filter(d => d.province === p.name).length
  const units = LOCAL_UNITS.filter(u => u.province === p.name).length
  return !row || !match || Number(match[1]) !== districts || Number(match[2]) !== units ||
    Number(match[3].replaceAll(',', '')) !== row.population
}).map(p => p.slug)
check('SEO province descriptions match all 7 official NSO totals and administrative counts',
  PROVINCES.length === 7 && provinceSeoMismatches.length === 0, provinceSeoMismatches.join(', ') || '7/7')
check('SEO legacy Sudurpashchim alias uses the canonical description',
  PROVINCE_SEO['sudur-paschim'] === PROVINCE_SEO.sudurpashchim)

// 3. 2011 history: Annex 2 split districts filled, total reconciles. Metrics
// Annex 2 does not cover stay null for exactly those four districts.
const histPop = readJson('lib/map-data/nso/history-population.json')
const y2011 = histPop.years['2011']
check('2011 population covers 77 districts', Object.values(y2011).every(v => v != null))
check('2011 population national total', Object.values(y2011).reduce((s, v) => s + v, 0) === 26494504,
  `${Object.values(y2011).reduce((s, v) => s + v, 0)}`)
const SPLIT4 = ['Nawalparasi East', 'Nawalparasi West', 'Rukum East', 'Rukum West']
for (const id of ['households', 'average-household-size', 'sex-ratio', 'literacy-total']) {
  const j = readJson(`lib/map-data/nso/history-${id}.json`)
  const nulls = Object.entries(j.years['2011']).filter(([, v]) => v == null).map(([k]) => k).sort()
  check(`2011 ${id} nulls are exactly the Annex 2 split districts`,
    JSON.stringify(nulls) === JSON.stringify([...SPLIT4].sort()), nulls.join(','))
}

// 4. Wellbeing snapshot: 7 province HDI values at full 3-decimal precision.
const vital = readJson('lib/district-vital.json')
const hdiValues = [...new Set(vital.map(r => r.hdi))].sort((a, b) => a - b)
check('vital covers 77 districts', vital.length === 77, `${vital.length}`)
check('HDI keeps 7 distinct province values at 3 decimals',
  JSON.stringify(hdiValues) === JSON.stringify([0.51, 0.538, 0.547, 0.563, 0.58, 0.618, 0.661]),
  hdiValues.join(', '))

// 5. Economic denominators: labels state the real NSO base population.
const WORKERS = 'performed economic activity in the preceding 12 months'
const econExpect = {
  'econ-steady-work': 'aged 10+ with stated work duration',
  'econ-wage-employees': WORKERS,
  'econ-whitecollar': WORKERS,
  'agri-employment-total': WORKERS,
  'agri-employment-female': `females aged 10+ who ${WORKERS}`,
  'agri-employment-male': `males aged 10+ who ${WORKERS}`,
}
for (const [id, phrase] of Object.entries(econExpect)) {
  const j = readJson(`lib/map-data/nso/${id}.json`)
  check(`${id} denominator label`, String(j.unit).includes(phrase), `${j.unit}`)
}
const steady = readJson('lib/map-data/nso/econ-steady-work.json')
check('Kathmandu steady-work share is of the 10+ duration base', steady.values['Kathmandu'] === 38.8, `${steady.values['Kathmandu']}`)

// 6. Ward shards: unique district/palika/ward keys, no palika loss beyond the
// three known gaps. Checked 2026-12-28 against the upstream Lalitgis ward.rds
// (and an identical 6,803-feature shapefile conversion): polygons exist there
// for Nisikhola, Solu Dhudhakunda and Necha Salyan, but their ward numbers
// conflict with NSO's official ward distribution (Nisikhola labelled 1-6,9 vs
// NSO 1-7; Solu Dhudhakunda 10 vs NSO 11; Necha Salyan 6 vs NSO 5), so shipping
// them would shade census data onto wrongly numbered wards. They stay out
// until a source with NSO-matching ward identifiers appears.
const KNOWN_EMPTY = ['baglung/nisikhola', 'solukhumbu/necha-salyan', 'solukhumbu/solu-dhudhakunda']
const wardKeys = new Set()
let duplicates = 0
let featureCount = 0
const palikasWithWards = new Set()
for (const file of readdirSync(new URL('../public/geo/wards/', import.meta.url)).filter(f => f.endsWith('.geojson'))) {
  const slug = file.replace(/\.geojson$/, '')
  const fc = readJson(`public/geo/wards/${file}`)
  for (const f of fc.features ?? []) {
    featureCount++
    const key = `${slug}/${f.properties.palika}/${f.properties.ward}`
    if (wardKeys.has(key)) duplicates++
    wardKeys.add(key)
    palikasWithWards.add(`${slug}/${f.properties.palika}`)
  }
}
check('ward keys are unique', duplicates === 0, `${duplicates} duplicates, ${featureCount} features`)
const districtSlugOf = new Map(DISTRICTS.map(d => [d.name, d.slug]))
const missing = LOCAL_UNITS
  .map(u => `${districtSlugOf.get(u.district)}/${u.slug}`)
  .filter(k => !palikasWithWards.has(k))
  .sort()
check('ward palika gaps are exactly the known upstream gaps',
  JSON.stringify(missing) === JSON.stringify(KNOWN_EMPTY), missing.join(', ') || 'none')
check('ward feature count', featureCount === 6743 - 23, `${featureCount}/6743 expected wards (23 absent upstream)`)

if (failures.length) {
  console.error(`\nvalidate-census-data: ${failures.length} failure(s): ${failures.join('; ')}`)
  process.exit(1)
}
console.log('\nvalidate-census-data: all checks passed')
