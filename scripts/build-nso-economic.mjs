// NSO Census 2021 district economic indicators for the map Data drawer.
// Each district's /economic payload (occupation, industry, employment status,
// work months, labour-force counts) is reduced to a few Total-series shares,
// one small JSON per metric so the browser loads a dataset only when picked.
// Run: bun scripts/build-nso-economic.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { DISTRICTS, PROVINCES } from '../lib/geo-constants.ts'
import nsoGeo from '../lib/nso-geo.json' with { type: 'json' }

const BASE = 'https://censusapi.cbs.gov.np/api/v1'
const OUT = new URL('../lib/map-data/nso/', import.meta.url)

const provinceCodeByName = new Map()
for (const p of PROVINCES) {
  const key = p.slug === 'sudurpashchim' ? 'sudur-paschim' : p.slug
  const code = nsoGeo.provinces[key]
  if (code != null) provinceCodeByName.set(p.name, Number(code))
}

const blank = () => Object.fromEntries(DISTRICTS.map(d => [d.name, null]))
const rounded = v => Math.round(v * 100) / 100
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : null }

function seriesTotal(block, name) {
  if (!block?.categories || !Array.isArray(block.series)) return null
  const s = block.series.find(x => String(x?.name ?? '').toLowerCase() === 'total')
  if (!s) return null
  const i = block.categories.findIndex(c => String(c).toLowerCase() === name)
  return i >= 0 ? num(s.data?.[i]) : null
}
function seriesBySex(block, name) {
  if (!block?.categories || !Array.isArray(block.series)) return { total: null, male: null, female: null }
  const i = block.categories.findIndex(c => String(c).toLowerCase() === name)
  const pick = sex => {
    const s = block.series.find(x => String(x?.name ?? '').toLowerCase() === sex)
    return i >= 0 ? num(s?.data?.[i]) : null
  }
  return { total: pick('total'), male: pick('male'), female: pick('female') }
}
const sumCats = (block, names) => {
  const parts = names.map(n => seriesTotal(block, n))
  return parts.some(v => v == null) ? null : rounded(parts.reduce((a, b) => a + b, 0))
}

// Denominators (NSO Census 2021 economic tables): occupation, industry and
// employment-status shares use people aged 10+ who performed economic activity
// in the preceding 12 months, NOT the smaller usually-employed count. The
// work-duration share uses everyone aged 10+ with a stated work duration,
// including people who did not work. Labels must say so.
const WORKERS_10PLUS = '% of people aged 10+ who performed economic activity in the preceding 12 months'
const FILES = {
  'econ-employment-rate': { label: 'Employment rate (usual activity, 12 months)', unit: '% of labour force', values: blank() },
  'econ-wage-employees': { label: 'Wage employees', unit: WORKERS_10PLUS, values: blank() },
  'econ-whitecollar': { label: 'Manager, professional, technician, clerical', unit: WORKERS_10PLUS, values: blank() },
  'econ-steady-work': { label: 'Working 6 months or more a year', unit: '% of people aged 10+ with stated work duration', values: blank() },
  'agri-employment-total': { label: 'Employment in agriculture', unit: WORKERS_10PLUS, values: blank() },
  'agri-employment-female': { label: 'Employment in agriculture, female', unit: '% of females aged 10+ who performed economic activity in the preceding 12 months', values: blank() },
  'agri-employment-male': { label: 'Employment in agriculture, male', unit: '% of males aged 10+ who performed economic activity in the preceding 12 months', values: blank() },
}

async function fetchDistrict(d) {
  const province = provinceCodeByName.get(d.province)
  const district = nsoGeo.districts[d.slug]
  if (province == null || district == null) throw new Error(`no codes for ${d.name}`)
  const res = await fetch(`${BASE}/economic?province=${province}&district=${district}`)
  if (!res.ok) throw new Error(`${res.status} ${d.name}`)
  const data = (await res.json())?.data
  if (!data) throw new Error(`empty ${d.name}`)

  const counts = data.economicActivity?.economicActiveType?.countSeries?.find(s => String(s?.name ?? '').toLowerCase() === 'total')?.data
  const employed = num(counts?.[0]), unemployed = num(counts?.[1])
  if (employed != null && unemployed != null && employed + unemployed > 0) {
    FILES['econ-employment-rate'].values[d.name] = rounded((employed / (employed + unemployed)) * 100)
  }
  FILES['econ-wage-employees'].values[d.name] = seriesTotal(data.employmentStats, 'employee')
  FILES['econ-whitecollar'].values[d.name] = sumCats(data.majorOccupation, ['manager', 'professional', 'technician', 'clerical'])
  FILES['econ-steady-work'].values[d.name] = seriesTotal(data.workMonth, '6 month or more')
  const ag = seriesBySex(data.industry, 'agriculture')
  if (ag.total != null) FILES['agri-employment-total'].values[d.name] = ag.total
  if (ag.female != null) FILES['agri-employment-female'].values[d.name] = ag.female
  if (ag.male != null) FILES['agri-employment-male'].values[d.name] = ag.male
}

mkdirSync(OUT, { recursive: true })
let cursor = 0, done = 0, failed = 0
async function worker() {
  while (cursor < DISTRICTS.length) {
    const d = DISTRICTS[cursor++]
    try { await fetchDistrict(d) } catch (e) { failed++; console.log(`failed ${d.name}: ${e.message}`) }
    done++
    if (done % 15 === 0) console.log(`...${done}/${DISTRICTS.length}`)
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
if (failed > 0) throw new Error(`${failed} districts failed, refusing to write`)
for (const [id, f] of Object.entries(FILES)) {
  const filled = Object.values(f.values).filter(v => v != null).length
  if (filled < 70) throw new Error(`${id} too sparse: ${filled}/${DISTRICTS.length}`)
  writeFileSync(new URL(`${id}.json`, OUT), `${JSON.stringify({ id, label: f.label, unit: f.unit, source: 'NSO Census 2021', year: '2021', detail: `NSO Census 2021 economic activity tables. Denominator: ${f.unit}.`, values: f.values }, null, 2)}\n`)
  console.log(`${id}: ${filled}/${DISTRICTS.length}`)
}
