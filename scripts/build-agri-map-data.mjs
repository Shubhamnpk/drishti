// Agriculture snapshots for the map Data drawer from MoALD district tables
// (via OpenDataNepal CKAN package "statistical-information-on-nepalese-
// agriculture"), FY 2081/82 (BS), 2024/25 (AD). One small JSON per metric:
// cereal production and yield per crop, livestock headcount per species,
// milk and meat production, potato and oilseed production, egg production.
// Run: bun scripts/build-agri-map-data.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { DISTRICTS } from '../lib/geo-constants.ts'

const PKG = 'https://api.opendatanepal.com/dataset/a5cd9780-11f1-4267-bee3-b5b4448bc138'
const CEREAL_URL = `${PKG}/resource/44319d28-6398-42fa-8d33-f2e186d49281/download`
const LIVESTOCK_URL = `${PKG}/resource/e9a74824-f5dc-45c1-a965-e0ae0772a3f9/download`
const CASH_URL = `${PKG}/resource/85b2351b-d6d9-406f-917c-1cb22ab2ae4e/download`
const PRODUCTS_URL = `${PKG}/resource/02f56955-854a-4cff-b31b-22eb6c4fb789/download`
const OUT = new URL('../lib/map-data/agriculture/', import.meta.url)

const names = new Set(DISTRICTS.map(d => d.name))
// CKAN district spellings that differ from geo-constants.
const ALIASES = {
  'Dhanusha': 'Dhanusa',
  'Chitwan': 'Chitawan',
  'Kabhrepalanchok': 'Kavrepalanchok',
  'Nawalparasi east': 'Nawalparasi East',
  'Nawalparasi west': 'Nawalparasi West',
  'Tanahun': 'Tanahu',
  'Rukum east': 'Rukum East',
  'Rukum west': 'Rukum West',
}
const canon = name => ALIASES[name] ?? name

const num = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : null }
const rounded = v => Math.round(v * 100) / 100
const blank = () => Object.fromEntries(DISTRICTS.map(d => [d.name, null]))

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(Boolean)
  const head = lines[0].split(',').map(h => h.trim())
  return lines.slice(1).map(line => {
    const cells = line.split(',')
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()]))
  })
}

const unmatched = new Set()
function tally(rows, keyOf, valueOf) {
  const map = new Map()
  for (const r of rows) {
    const district = canon(r.District)
    if (!names.has(district)) { unmatched.add(r.District); continue }
    const v = valueOf(r)
    if (v == null) continue
    const key = `${district}\0${keyOf(r)}`
    map.set(key, (map.get(key) ?? 0) + v)
  }
  return map
}
const valuesFrom = (map, key, round = true) => {
  const values = blank()
  for (const d of DISTRICTS) {
    const v = map.get(`${d.name}\0${key}`)
    if (v != null) values[d.name] = round ? Math.round(v) : v
  }
  return values
}
const yieldFrom = (prodMap, areaMap, key) => {
  const values = blank()
  for (const d of DISTRICTS) {
    const p = prodMap.get(`${d.name}\0${key}`)
    const a = areaMap.get(`${d.name}\0${key}`)
    if (p != null && a) values[d.name] = rounded(p / a)
  }
  return values
}
const sumValues = (...maps) => {
  const values = blank()
  for (const d of DISTRICTS) {
    let total = null
    for (const m of maps) {
      // maps here are raw tally maps keyed per district with single key ''
      const v = m.get(`${d.name}\0`)
      if (v != null) total = (total ?? 0) + v
    }
    if (total != null) values[d.name] = Math.round(total)
  }
  return values
}

mkdirSync(OUT, { recursive: true })
const SOURCE = 'MoALD district tables via OpenDataNepal, FY 2081/82 (2024/25)'

// --- Cereals and cash crops (Crop x Measure long tables) ---
const cerealRows = parseCsv(await (await fetch(CEREAL_URL)).text())
const cashRows = parseCsv(await (await fetch(CASH_URL)).text())
const cropKey = r => (r.Crop.startsWith('Paddy') ? 'Paddy' : r.Crop)
const cerealProd = tally(cerealRows, cropKey, r => r.Measure === 'Production_Mt' ? num(r.Value) : null)
const cerealArea = tally(cerealRows, cropKey, r => r.Measure === 'Area_Ha' ? num(r.Value) : null)
// Total area/production maps for the all-cereals sum: tally with constant key.
const cerealProdAll = tally(cerealRows, () => '', r => r.Measure === 'Production_Mt' ? num(r.Value) : null)
const cashProd = tally(cashRows, r => r.Crop, r => r.Measure === 'Production_Mt' ? num(r.Value) : null)

// --- Livestock headcount by species ---
const livestockRows = parseCsv(await (await fetch(LIVESTOCK_URL)).text())
const herd = tally(livestockRows, r => r.Livestock, r => num(r.Population))
const herdAll = tally(livestockRows, () => '', r => num(r.Population))

// --- Livestock products (Milk / Meat / Egg by measure) ---
const productRows = parseCsv(await (await fetch(PRODUCTS_URL)).text())
const byMeasure = m => tally(productRows, () => '', r => r.Measure === m ? num(r.Value) : null)
const milkTotal = sumValues(byMeasure('Cow_Milk_Mt'), byMeasure('Buffalo_Milk_Mt'))
const meatTotal = sumValues(
  byMeasure('Buffalo_Meat_Mt'), byMeasure('Mutton_Mt'), byMeasure('Chevon_Mt'),
  byMeasure('Pork_Mt'), byMeasure('Chicken_Meat_Mt'), byMeasure('Duck_Meat_Mt'),
)
const eggTotal = sumValues(byMeasure('Hen_Egg_Thousand'), byMeasure('Duck_Egg_Thousand'))

if (unmatched.size) console.log('unmatched district names in sources:', [...unmatched].join(', '))

const FILES = [
  ['cereal-production', 'Cereal production', 'MT harvested', valuesFrom(cerealProdAll, ''), 70],
  ['prod-paddy', 'Paddy production', 'MT harvested', valuesFrom(cerealProd, 'Paddy'), 70],
  ['prod-maize', 'Maize production', 'MT harvested', valuesFrom(cerealProd, 'Maize'), 70],
  ['prod-wheat', 'Wheat production', 'MT harvested', valuesFrom(cerealProd, 'Wheat'), 70],
  ['prod-millet', 'Millet production', 'MT harvested', valuesFrom(cerealProd, 'Millet'), 70],
  ['paddy-yield', 'Paddy yield', 'MT per hectare', yieldFrom(cerealProd, cerealArea, 'Paddy'), 40],
  ['yield-maize', 'Maize yield', 'MT per hectare', yieldFrom(cerealProd, cerealArea, 'Maize'), 70],
  ['yield-wheat', 'Wheat yield', 'MT per hectare', yieldFrom(cerealProd, cerealArea, 'Wheat'), 70],
  ['yield-millet', 'Millet yield', 'MT per hectare', yieldFrom(cerealProd, cerealArea, 'Millet'), 70],
  ['livestock-total', 'Livestock population', 'head', valuesFrom(herdAll, ''), 70],
  ['livestock-goat', 'Goats', 'head', valuesFrom(herd, 'Goat'), 70],
  ['livestock-cattle', 'Cattle', 'head', valuesFrom(herd, 'Cattle'), 70],
  ['livestock-buffalo', 'Buffaloes', 'head', valuesFrom(herd, 'Buffaloes'), 70],
  ['livestock-sheep', 'Sheep', 'head', valuesFrom(herd, 'Sheep'), 70],
  ['livestock-pigs', 'Pigs', 'head', valuesFrom(herd, 'Pigs'), 70],
  ['milk-total', 'Milk production', 'MT', milkTotal, 70],
  ['milk-cow', 'Cow milk production', 'MT', valuesFrom(byMeasure('Cow_Milk_Mt'), ''), 70],
  ['milk-buffalo', 'Buffalo milk production', 'MT', valuesFrom(byMeasure('Buffalo_Milk_Mt'), ''), 70],
  ['meat-total', 'Meat production', 'MT', meatTotal, 70],
  ['meat-buffalo', 'Buffalo meat production', 'MT', valuesFrom(byMeasure('Buffalo_Meat_Mt'), ''), 70],
  ['meat-chicken', 'Chicken meat production', 'MT', valuesFrom(byMeasure('Chicken_Meat_Mt'), ''), 70],
  ['meat-chevon', 'Chevon (goat and sheep meat) production', 'MT', valuesFrom(byMeasure('Chevon_Mt'), ''), 70],
  ['meat-pork', 'Pork production', 'MT', valuesFrom(byMeasure('Pork_Mt'), ''), 70],
  ['meat-mutton', 'Mutton production', 'MT', valuesFrom(byMeasure('Mutton_Mt'), ''), 70],
  ['potato-production', 'Potato production', 'MT harvested', valuesFrom(cashProd, 'Potato'), 70],
  ['oilseed-production', 'Oilseed production', 'MT harvested', valuesFrom(cashProd, 'Oilseed'), 70],
  ['egg-production', 'Egg production', 'thousand eggs', eggTotal, 70],
]

for (const [id, label, unit, values, minFilled] of FILES) {
  const filled = Object.values(values).filter(v => v != null).length
  if (filled < minFilled) throw new Error(`${id} too sparse: ${filled}/${DISTRICTS.length}`)
  writeFileSync(new URL(`${id}.json`, OUT), `${JSON.stringify({ id, label, unit, source: SOURCE, year: '2081/82', detail: 'District aggregate from MoALD FY 2081/82 district tables.', values }, null, 2)}\n`)
  console.log(`${id}: ${filled}/${DISTRICTS.length}`)
}
