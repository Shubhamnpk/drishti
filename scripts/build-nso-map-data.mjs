// NSO Census 2021 district map indicators for the map Data drawer.
// Each metric is fetched from the official NSO API and written to its own
// small JSON file so the browser can import a dataset only when it is picked.
// Run: bun scripts/build-nso-map-data.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { DISTRICTS, PROVINCES } from '../lib/geo-constants.ts'
import nsoGeo from '../lib/nso-geo.json' with { type: 'json' }

const BASE = 'https://censusapi.cbs.gov.np/api/v1'
const OUT = new URL('../lib/map-data/nso/', import.meta.url)

const METRICS = [
  { id: 'population', category: 'population', type: 'pop_size', label: 'Population', unit: 'people', source: 'NSO Census 2021' },
  { id: 'population-density', category: 'population', type: 'population_density', label: 'Population density', unit: 'people/km²', source: 'NSO Census 2021' },
  { id: 'population-growth', category: 'population', type: 'growth_rate', label: 'Population growth rate', unit: '% per year', source: 'NSO Census 2021' },
  { id: 'sex-ratio', category: 'population', type: 'sex_ratio', label: 'Sex ratio', unit: 'males per 100 females', source: 'NSO Census 2021' },
  { id: 'children-under-15', category: 'population', type: 'pop_below_15_per', label: 'Children under 15', unit: '% of population', source: 'NSO Census 2021' },
  { id: 'seniors-65-plus', category: 'population', type: 'pop_over_65_per', label: 'Age 65 and older', unit: '% of population', source: 'NSO Census 2021' },
  { id: 'average-household-size', category: 'population', type: 'average_household', label: 'Average household size', unit: 'people per household', source: 'NSO Census 2021' },
  { id: 'women-headed-households', category: 'population', type: 'hh_headed_women_per', label: 'Women-headed households', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'owned-homes', category: 'household', type: 'owned', label: 'Owned homes', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'rented-homes', category: 'household', type: 'rented', label: 'Rented homes', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'institutional-homes', category: 'household', type: 'institutional', label: 'Institutional homes', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'no-toilet', category: 'household', type: 'no_toilet', label: 'Households without a toilet', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'internet-access', category: 'household', type: 'internet', label: 'Internet at home', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'smartphone-access', category: 'household', type: 'mobile_phone2', label: 'Households with a smartphone', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'house-only', category: 'household', type: 'house_only', label: 'Women own a house only', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'land-only', category: 'household', type: 'land_only', label: 'Women own land only', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'house-and-land', category: 'household', type: 'house_and_land', label: 'Women own house and land', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'absent-abroad', category: 'household', type: 'absent_abroad_household', label: 'Households with a member absent abroad', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'absent-country', category: 'household', type: 'absent_country_household', label: 'Households with a member absent in Nepal', unit: '% of households', source: 'NSO Census 2021' },
  { id: 'absent-abroad-male', category: 'household', type: 'absent_abroad_male', label: 'Absent abroad, male share', unit: '% of absent population', source: 'NSO Census 2021' },
  { id: 'absent-abroad-female', category: 'household', type: 'absent_abroad_female', label: 'Absent abroad, female share', unit: '% of absent population', source: 'NSO Census 2021' },
  { id: 'pop-share', category: 'population', type: 'pop_per', label: 'Share of national population', unit: '% of Nepal population', source: 'NSO Census 2021' },
  { id: 'birth-registration', category: 'population', type: 'pop_children_under_5_birth_registered_per', label: 'Birth registration, children under 5', unit: '% of children under 5', source: 'NSO Census 2021' },
]

const districtByCode = new Map()
for (const d of DISTRICTS) {
  const code = nsoGeo.districts[d.slug]
  if (code != null) districtByCode.set(Number(code), d.name)
}
if (districtByCode.size !== DISTRICTS.length) {
  throw new Error(`NSO district code map incomplete: ${districtByCode.size}/${DISTRICTS.length}`)
}

const blankValues = () => Object.fromEntries(DISTRICTS.map(d => [d.name, null]))
const rounded = v => Math.round(v * 100) / 100

async function fetchMetric(metric) {
  const url = `${BASE}/map?level=district&category=${metric.category}&type=${metric.type}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const json = await res.json()
  const rows = json?.data?.mapData
  if (!Array.isArray(rows) || !rows.length) throw new Error(`no mapData for ${metric.type}`)
  const values = blankValues()
  for (const row of rows) {
    if (!row || row.mun_id) continue
    const name = districtByCode.get(Number(row.district))
    const value = Number(row.total)
    if (!name || !Number.isFinite(value)) continue
    values[name] = rounded(value)
  }
  const filled = Object.values(values).filter(v => v != null).length
  if (filled < 70) throw new Error(`${metric.type} too sparse: ${filled}/${DISTRICTS.length}`)
  return writeMetric(metric.id, { ...metric, year: '2021', detail: 'District value published by NSO Census 2021.', values })
}

function writeMetric(id, data) {
  writeFileSync(new URL(`${id}.json`, OUT), `${JSON.stringify(data, null, 2)}\n`)
  console.log(`${id}: ${Object.values(data.values).filter(v => v != null).length}/${DISTRICTS.length}`)
  return data
}

async function fetchLiteracy() {
  const url = `${BASE}/map?level=district&category=population&type=pop_literacy_rate`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const json = await res.json()
  const rows = json?.data?.mapData
  if (!Array.isArray(rows) || rows.length < DISTRICTS.length * 3) throw new Error('literacy rows incomplete')
  const total = blankValues()
  const male = blankValues()
  const female = blankValues()
  const seen = new Map()
  for (const row of rows) {
    if (!row || row.mun_id) continue
    const name = districtByCode.get(Number(row.district))
    const value = Number(row.total)
    if (!name || !Number.isFinite(value)) continue
    const index = seen.get(name) ?? 0
    seen.set(name, index + 1)
    // NSO publishes three rows per district in total, male, female order.
    if (index === 0) total[name] = rounded(value)
    else if (index === 1) male[name] = rounded(value)
    else if (index === 2) female[name] = rounded(value)
  }
  for (const [id, label, values] of [
    ['literacy-total', 'Literacy rate', total],
    ['literacy-female', 'Female literacy rate', female],
    ['literacy-male', 'Male literacy rate', male],
  ]) {
    const filled = Object.values(values).filter(v => v != null).length
    if (filled < 70) throw new Error(`${id} too sparse: ${filled}/${DISTRICTS.length}`)
    writeMetric(id, {
      id, label, unit: '% aged 5+ literate', source: 'NSO Census 2021', year: '2021',
      detail: 'District value published by NSO Census 2021.', values,
    })
  }
}

async function fetchHouseholds() {
  const provinceCodeByName = new Map()
  for (const p of PROVINCES) {
    const key = p.slug === 'sudurpashchim' ? 'sudur-paschim' : p.slug
    const code = nsoGeo.provinces[key]
    if (code != null) provinceCodeByName.set(p.name, Number(code))
  }
  const values = blankValues()
  let cursor = 0
  let done = 0
  async function worker() {
    while (cursor < DISTRICTS.length) {
      const d = DISTRICTS[cursor++]
      const province = provinceCodeByName.get(d.province)
      const district = nsoGeo.districts[d.slug]
      if (province == null || district == null) continue
      try {
        const res = await fetch(`${BASE}/household/highlight?province=${province}&district=${district}`)
        if (res.ok) {
          const json = await res.json()
          const total = Number(json?.data?.totalHouseholds)
          if (Number.isFinite(total)) values[d.name] = total
        }
      } catch { /* keep null, counted below */ }
      done++
      if (done % 15 === 0) console.log(`... households ${done}/${DISTRICTS.length}`)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  // A few requests can drop under concurrency; retry only the gaps sequentially.
  for (const d of DISTRICTS) {
    if (values[d.name] != null) continue
    const province = provinceCodeByName.get(d.province)
    const district = nsoGeo.districts[d.slug]
    if (province == null || district == null) continue
    for (let attempt = 0; attempt < 3 && values[d.name] == null; attempt++) {
      try {
        const res = await fetch(`${BASE}/household/highlight?province=${province}&district=${district}`)
        if (!res.ok) continue
        const json = await res.json()
        const total = Number(json?.data?.totalHouseholds)
        if (Number.isFinite(total)) values[d.name] = total
      } catch { /* retry */ }
    }
    if (values[d.name] == null) console.log(`missing households: ${d.name} (${province}/${district})`)
  }
  const filled = Object.values(values).filter(v => v != null).length
  if (filled < 70) throw new Error(`households too sparse: ${filled}/${DISTRICTS.length}`)
  writeMetric('households', {
    id: 'households', label: 'Households', unit: 'households', source: 'NSO Census 2021', year: '2021',
    detail: 'District household total published by NSO Census 2021.', values,
  })
}

mkdirSync(OUT, { recursive: true })
for (const metric of METRICS) await fetchMetric(metric)
await fetchLiteracy()
await fetchHouseholds()
