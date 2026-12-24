// Census history snapshots for the map Data drawer: combines the NSO Census
// 2021 district files with the 2011 Population and Housing Census district
// table (OpenDataNepal CKAN package) and the 2011 Census literacy report.
// Writes one file per metric with a `years` map, so the Census folder can
// switch between 2011 and 2021. The old 75-district tables have no split for
// Nawalparasi and Rukum, so the four split districts stay null for 2011.
// Run: bun scripts/build-census-history.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { DISTRICTS } from '../lib/geo-constants.ts'

const OUT = new URL('../lib/map-data/nso/', import.meta.url)
const CK = 'https://api.opendatanepal.com/dataset'
const CENSUS_2011 = `${CK}/b2312625-b782-4910-b9b1-d0dc57692ffa/resource/37eb6294-26f5-432c-bbef-4a61159ae243/download`
const LITERACY_2011 = `${CK}/3233aebd-3d63-4fd4-959a-ada197670ebd/resource/dc53c413-5c76-46d2-b6b2-bb9a497b8519/download`

const names = new Map(DISTRICTS.map(d => [d.name.toLowerCase(), d.name]))
const oldNames = {
  chitwan: 'Chitawan',
  tanahun: 'Tanahu',
  makawanpur: 'Makwanpur',
}
function resolve(name) {
  const key = String(name ?? '').trim().toLowerCase()
  if (!key) return null
  return oldNames[key] ?? names.get(key) ?? null
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(Boolean)
  const head = lines[0].split(',').map(h => h.trim())
  return lines.slice(1).map(line => {
    const cells = line.split(',')
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()]))
  })
}
async function fetchCsv(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return parseCsv(await res.text())
}
const num = v => {
  const n = Number(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}
const rounded = v => Math.round(v * 100) / 100
const blank = () => Object.fromEntries(DISTRICTS.map(d => [d.name, null]))

const rows2011 = await fetchCsv(CENSUS_2011)
const lit2011 = await fetchCsv(LITERACY_2011)
if (rows2011.length < 70) throw new Error(`Census 2011 table sparse: ${rows2011.length}`)
const total2011 = rows2011.reduce((sum, r) => sum + (num(r['Total Population']) ?? 0), 0)

const byDistrict2011 = new Map()
for (const r of rows2011) {
  const name = resolve(r.Districts)
  if (name) byDistrict2011.set(name, r)
}
const litByDistrict = new Map()
for (const r of lit2011) {
  const name = resolve(r.District)
  if (name) litByDistrict.set(name, r)
}

function values2011(pick) {
  const values = blank()
  for (const d of DISTRICTS) {
    const row = byDistrict2011.get(d.name)
    if (!row) continue
    const v = pick(row)
    if (v != null) values[d.name] = v
  }
  return values
}

function read2021(file) {
  const json = JSON.parse(readFileSync(new URL(`../lib/map-data/nso/${file}`, import.meta.url), 'utf8'))
  return json.values
}

function writeHistory(id, { label, unit, detail, from2021, pick2011 }) {
  const years = {}
  if (pick2011) {
    const v2011 = pick2011 === 'literacy'
      ? (() => {
          const values = blank()
          for (const d of DISTRICTS) {
            const row = litByDistrict.get(d.name)
            const v = row ? num(row[id.split('-').at(-1) === 'total' ? 'Total' : id.split('-').at(-1) === 'female' ? 'Female' : 'Male']) : null
            if (v != null) values[d.name] = v
          }
          return values
        })()
      : values2011(pick2011)
    const n = Object.values(v2011).filter(v => v != null).length
    if (n < 70) throw new Error(`${id} 2011 too sparse: ${n}`)
    years['2011'] = v2011
  }
  years['2021'] = read2021(from2021)
  writeFileSync(new URL(`history-${id}.json`, OUT), `${JSON.stringify({
    id: `history-${id}`, label, unit,
    source: 'NSO Census 2011 and 2021 via OpenDataNepal / censusresults.nsonepal.gov.np',
    detail: detail ?? '2011 Population and Housing Census and NSO Census 2021, district level.',
    years,
  }, null, 2)}\n`)
  const counts = Object.entries(years).map(([y, v]) => `${y}:${Object.values(v).filter(x => x != null).length}`)
  console.log(`history-${id}: ${counts.join(' ')}`)
}

const METRICS = [
  {
    id: 'population', label: 'Population', unit: 'people', from2021: 'population.json',
    pick2011: r => num(r['Total Population']),
  },
  {
    id: 'population-density', label: 'Population density', unit: 'people/km²', from2021: 'population-density.json',
    pick2011: r => {
      const p = num(r['Total Population'])
      const a = num(r['Area in Sq. KM'])
      return p != null && a ? rounded(p / a) : null
    },
  },
  {
    id: 'households', label: 'Households', unit: 'households', from2021: 'households.json',
    pick2011: r => num(r.Households),
  },
  {
    id: 'average-household-size', label: 'Average household size', unit: 'people per household', from2021: 'average-household-size.json',
    pick2011: r => num(r['Average Household Size']),
  },
  {
    id: 'sex-ratio', label: 'Sex ratio', unit: 'males per 100 females', from2021: 'sex-ratio.json',
    pick2011: r => {
      const m = num(r.Male)
      const f = num(r.Female)
      return m != null && f ? rounded((m / f) * 100) : null
    },
  },
  {
    id: 'pop-share', label: 'Share of national population', unit: '% of Nepal population', from2021: 'pop-share.json',
    pick2011: r => {
      const p = num(r['Total Population'])
      return p != null && total2011 ? rounded((p / total2011) * 100) : null
    },
  },
  {
    id: 'literacy-total', label: 'Literacy rate (total)', unit: '% aged 5+ literate', from2021: 'literacy-total.json',
    pick2011: 'literacy',
    detail: '2011 Census literacy report (published 2013) and NSO Census 2021. Literacy aged 5+.',
  },
  {
    id: 'literacy-female', label: 'Literacy rate (female)', unit: '% aged 5+ literate', from2021: 'literacy-female.json',
    pick2011: 'literacy',
    detail: '2011 Census literacy report (published 2013) and NSO Census 2021. Literacy aged 5+.',
  },
  {
    id: 'literacy-male', label: 'Literacy rate (male)', unit: '% aged 5+ literate', from2021: 'literacy-male.json',
    pick2011: 'literacy',
    detail: '2011 Census literacy report (published 2013) and NSO Census 2021. Literacy aged 5+.',
  },
  {
    id: 'children-under-15', label: 'Children under 15', unit: '% of population', from2021: 'children-under-15.json',
  },
  {
    id: 'seniors-65-plus', label: 'Age 65 and older', unit: '% of population', from2021: 'seniors-65-plus.json',
  },
  {
    id: 'women-headed-households', label: 'Women-headed households', unit: '% of households', from2021: 'women-headed-households.json',
  },
  {
    id: 'population-growth', label: 'Population growth rate', unit: '% per year', from2021: 'population-growth.json',
  },
]

for (const m of METRICS) writeHistory(m.id, m)
