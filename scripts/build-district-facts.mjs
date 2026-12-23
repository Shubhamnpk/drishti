// Snapshot builder for `lib/district-facts.json`.
//
// District land area comes from DataNepal (OCHA COD boundaries); population,
// households and literacy come from the official NSO Census 2021 API, not
// BIPAD aggregates. Re-run after a new census:
//   bun scripts/build-district-facts.mjs
//
// Sources
//   NSO Census API   https://censusapi.cbs.gov.np/api/v1/  → population,
//                    households, literacy (official district figures)
//   Existing snapshot areaSqKm (DataNepal / OCHA COD land area) is kept.

import { readFileSync, writeFileSync } from 'node:fs'
import { DISTRICTS, PROVINCES } from '../lib/geo-constants.ts'
import nsoGeo from '../lib/nso-geo.json' with { type: 'json' }

const NSO_BASE = 'https://censusapi.cbs.gov.np/api/v1'
const HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  Accept: 'application/json',
}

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

const value = v => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null
}

async function json(url) {
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

const previous = JSON.parse(readFileSync(new URL('../lib/district-facts.json', import.meta.url), 'utf8'))
const areaByKey = new Map(previous.map(r => [canon(r.name), r.areaSqKm ?? null]))

const districtByCode = new Map()
for (const d of DISTRICTS) {
  const code = nsoGeo.districts[d.slug]
  if (code != null) districtByCode.set(Number(code), d.name)
}

const population = new Map()
const literacy = new Map()
const popRows = (await json(`${NSO_BASE}/map?level=district&category=population&type=pop_size`))?.data?.mapData ?? []
for (const row of popRows) {
  if (!row || row.mun_id) continue
  const name = districtByCode.get(Number(row.district))
  const v = value(row.total)
  if (name && v != null) population.set(name, v)
}
const litRows = (await json(`${NSO_BASE}/map?level=district&category=population&type=pop_literacy_rate`))?.data?.mapData ?? []
const seen = new Map()
for (const row of litRows) {
  if (!row || row.mun_id) continue
  const name = districtByCode.get(Number(row.district))
  if (!name) continue
  const index = seen.get(name) ?? 0
  seen.set(name, index + 1)
  if (index === 0) {
    const v = value(row.total)
    if (v != null) literacy.set(name, v)
  }
}

const provinceCodeByName = new Map()
for (const p of PROVINCES) {
  const key = p.slug === 'sudurpashchim' ? 'sudur-paschim' : p.slug
  const code = nsoGeo.provinces[key]
  if (code != null) provinceCodeByName.set(p.name, Number(code))
}
const households = new Map()
let cursor = 0
async function worker() {
  while (cursor < DISTRICTS.length) {
    const d = DISTRICTS[cursor++]
    const province = provinceCodeByName.get(d.province)
    const district = nsoGeo.districts[d.slug]
    if (province == null || district == null) continue
    for (let attempt = 0; attempt < 3 && !households.has(d.name); attempt++) {
      try {
        const res = await fetch(`${NSO_BASE}/household/highlight?province=${province}&district=${district}`, { headers: HEADERS })
        if (!res.ok) continue
        const jsonRes = await res.json()
        const total = Number(jsonRes?.data?.totalHouseholds)
        if (Number.isFinite(total)) households.set(d.name, total)
      } catch { /* retry */ }
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))

const out = DISTRICTS.map(d => ({
  name: d.name,
  areaSqKm: areaByKey.get(canon(d.name)) ?? null,
  censusYear: '2021',
  population: population.get(d.name) ?? null,
  households: households.get(d.name) ?? null,
  literacy: literacy.get(d.name) ?? null,
}))
out.sort((a, b) => a.name.localeCompare(b.name))
const filled = out.filter(r => r.population != null && r.households != null && r.literacy != null).length
if (filled < 70) throw new Error(`district-facts too sparse: ${filled}/${out.length}`)
writeFileSync(new URL('../lib/district-facts.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`)
console.log(`Wrote ${out.length} districts with official NSO Census figures → lib/district-facts.json`)
