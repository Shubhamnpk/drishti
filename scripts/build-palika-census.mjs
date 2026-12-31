// Build the official NSO Census 2021 headline snapshot for all 753 palikas.
// Run: bun scripts/build-palika-census.mjs [population.csv literacy.json]
// Optional input paths must be the original, unmodified downloads below.
import { readFileSync, writeFileSync } from 'node:fs'
import { DISTRICTS, LOCAL_UNITS } from '../lib/geo-constants.ts'
import nsoGeo from '../lib/nso-geo.json' with { type: 'json' }

const POP_URL = 'https://censusresults.nsonepal.gov.np/files/longform-dataset/Indv01_PopulationBySex.csv'
const LIT_URL = 'https://censusapi.cbs.gov.np/api/v1/map?level=municipality&category=population&type=pop_literacy_rate'

async function input(path, url) {
  if (path) return readFileSync(path, 'utf8')
  const res = await fetch(url, { headers: { 'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}

function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i <= text.length; i++) {
    const c = text[i]
    if (i === text.length || (c === '\n' && !quoted) || (c === '\r' && !quoted)) {
      if (c === '\r') continue
      row.push(field); field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else field += c
  }
  const [header, ...body] = rows
  return body.map(r => Object.fromEntries(header.map((name, i) => [name, r[i]])))
}

const rows = parseCsv(await input(process.argv[2], POP_URL))
const lit = JSON.parse(await input(process.argv[3], LIT_URL))?.data?.mapData
if (!Array.isArray(lit)) throw new Error('Missing NSO literacy mapData')
const key = (district, local) => `${Number(district)}:${Number(local)}`
const localRows = rows.filter(r => +r.dist > 0 && +r.gapa > 0 && +r.gapa < 99)
if (localRows.length !== 753) throw new Error(`Expected 753 local-level rows, got ${localRows.length}`)
const byCode = new Map(localRows.map(r => [key(r.dist, r.gapa), r]))
if (byCode.size !== 753) throw new Error('Duplicate local-level census codes')
const litByCode = new Map()
for (const row of lit) {
  if (!row || !(row.district > 0 && row.mun_id > 0 && row.mun_id < 99)) continue
  const k = key(row.district, row.mun_id)
  if (!litByCode.has(k)) litByCode.set(k, [])
  litByCode.get(k).push(row.total)
}
const districtByName = new Map(DISTRICTS.map(d => [d.name,d.slug]))
const integer = v => {
  if (v == null || String(v).trim() === '' || !Number.isSafeInteger(Number(v)) || Number(v) < 0) throw new Error(`Invalid census count: ${v}`)
  return Number(v)
}
const consumed = new Set()
const records = {}
for (const unit of LOCAL_UNITS) {
  const districtSlug = districtByName.get(unit.district)
  const slug = `${districtSlug}:${unit.slug}`
  const k = key(nsoGeo.districts[districtSlug], nsoGeo.palikas[slug])
  const row = byCode.get(k)
  const rates = litByCode.get(k)
  if (!row || consumed.has(k) || rates?.length !== 3) throw new Error(`Missing or ambiguous NSO census record ${slug} (${k})`)
  consumed.add(k)
  // The NSO map publishes rows in total, male, female order (also used
  // by the existing district snapshot builder). Preserve the published rate.
  const literacy = rates[0] != null && String(rates[0]).trim() !== '' ? Number(rates[0]) : NaN
  const record = { population: integer(row.total), households: integer(row.nHhld), male: integer(row.male), female: integer(row.female), literacy }
  if (record.population !== record.male + record.female || !Number.isFinite(literacy) || literacy < 0 || literacy > 100) throw new Error(`Invalid census figures ${slug}`)
  records[slug] = record
}
if (consumed.size !== 753 || Object.keys(records).length !== 753) throw new Error('Local-level coverage incomplete')

for (const d of DISTRICTS) {
  const code = nsoGeo.districts[d.slug]
  const district = rows.find(r => +r.dist === code && +r.gapa === 0)
  const institution = rows.find(r => +r.dist === code && +r.gapa === 99)
  if (!district || !institution) throw new Error(`Missing district or institutional row ${d.slug}`)
  for (const [source, target] of [['total','population'],['nHhld','households'],['male','male'],['female','female']]) {
    const total = Object.entries(records).filter(([k]) => k.startsWith(d.slug + ':')).reduce((sum,[,r]) => sum + r[target], 0)
    if (total + integer(institution[source]) !== integer(district[source])) throw new Error(`District reconciliation failed: ${d.slug} ${source}`)
  }
}
const lines = Object.entries(records).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
writeFileSync(new URL('../lib/palika-census-2021.json', import.meta.url), '{\n' + lines.join(',\n') + '\n}\n')
console.log(`Wrote ${consumed.size} exact NSO local-level census records (all 77 district totals reconciled with institutional rows)`)
