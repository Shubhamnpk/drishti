// Agriculture snapshots for the map Data drawer from MoALD district tables
// (via OpenDataNepal CKAN). Every file carries a `years` map so the drawer can
// switch years per dataset while the browser still loads only what is picked:
//   - MoALD Statistical Information on Nepalese Agriculture FY 2081/82:
//     cereals/cash crops, livestock by species, milk/meat/egg products.
//   - MoALD crop production + area series, AD 2003/04-2014/15 (BS
//     2060/61-2071/72): paddy, maize, wheat, millet, oilseed, potato; yield
//     derived from production / area. A handful of obvious source misprints
//     (>6x the district's own median) are nulled and logged.
//   - MoALD Statistical Information 2073/74 district tables: milk, meat, egg.
//   - MoALD Livestock and Fisheries Statistics FY 2076/77-2080/81: livestock
//     by species, livestock products (milk/meat/egg/wool).
//   - MoALD Statistics of Fisheries and Aquaculture FY 2079/80: fish.
//   - National Centre for Fruit Development FY 2075/76-2076/77: fruit.
// Pre-2015 files use the old 75 districts, so Nawalparasi and Rukum (later
// split east/west) stay null for those years.
// Run: bun scripts/build-agri-map-data.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { DISTRICTS } from '../lib/geo-constants.ts'

const CK = 'https://api.opendatanepal.com/dataset'
const OUT = new URL('../lib/map-data/agriculture/', import.meta.url)

const LATEST = 'a5cd9780-11f1-4267-bee3-b5b4448bc138'
const OLD_PROD = '09fafd1d-ab6f-4d78-be59-f6a6b11dc458'
const OLD_AREA = 'c7ebb166-42b1-420d-b978-62d1cb94e0e5'
const OLD_2073 = '1fb30f5f-13c6-43fc-a206-4b428d8cdb17'
const LIVESTOCK_5Y = 'f7b128dc-c702-4cfb-9f8e-727303ba7827'
const FISHERIES = 'fb5cb798-93fc-4644-aa8c-e370c9c5e819'
const FRUIT = '0770de02-6189-4498-8556-9a7252150796'

const url = (pkg, rid) => `${CK}/${pkg}/resource/${rid}/download`
const SOURCES = {
  latest: `MoALD Statistical Information on Nepalese Agriculture FY 2081/82 via OpenDataNepal (${url(LATEST, '44319d28-6398-42fa-8d33-f2e186d49281').replace(/\/resource\/.*/, '')})`,
  old: 'MoALD crop production and area series AD 2003/04-2014/15 (BS 2060/61-2071/72) via OpenDataNepal',
  old2073: 'MoALD Statistical Information on Nepalese Agriculture 2073/74 (2016/17) via OpenDataNepal',
  livestock5y: 'MoALD Livestock and Fisheries Statistics FY 2076/77-2080/81 via OpenDataNepal',
  fish: 'MoALD Statistics of Fisheries and Aquaculture FY 2079/80 via OpenDataNepal',
  fruit: 'National Centre for Fruit Development fruit statistics FY 2075/76-2076/77 via OpenDataNepal',
}

const districtNames = new Map(DISTRICTS.map(d => [d.name.toLowerCase(), d.name]))
const ALIASES = {
  dhanusha: 'Dhanusa',
  chitwan: 'Chitawan',
  kabhrepalanchok: 'Kavrepalanchok',
  kavrepalanchowk: 'Kavrepalanchok',
  kavre: 'Kavrepalanchok',
  tanahun: 'Tanahu',
  tanahu: 'Tanahu',
  kapilvastu: 'Kapilbastu',
  makawanpur: 'Makwanpur',
  tehrathum: 'Terhathum',
  sindhupalchowk: 'Sindhupalchok',
  'nawalparasi east': 'Nawalparasi East',
  'nawalparasi west': 'Nawalparasi West',
  'rukum east': 'Rukum East',
  'rukum west': 'Rukum West',
  'dang deokhuri': 'Dang',
  sankhuwashava: 'Sankhuwasabha',
  illam: 'Ilam',
  ramechap: 'Ramechhap',
  bajhura: 'Bajura',
  mygadi: 'Myagdi',
}
const unmatched = new Set()
function resolve(name) {
  const key = String(name ?? '').trim().toLowerCase()
  if (!key) return null
  const hit = ALIASES[key] ?? districtNames.get(key)
  if (!hit) unmatched.add(String(name).trim())
  return hit ?? null
}

const num = v => {
  const n = Number(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}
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
async function fetchCsv(pkg, rid) {
  const res = await fetch(url(pkg, rid))
  if (!res.ok) throw new Error(`${res.status} ${url(pkg, rid)}`)
  return parseCsv(await res.text())
}

// "2003/2004" (AD FY) -> "2060/61" (BS FY); BS = AD start + 57.
const toBsFy = adFy => {
  const start = Number(String(adFy).split('/')[0])
  const bs = start + 57
  return `${bs}/${String((bs + 1) % 100).padStart(2, '0')}`
}
const BS_FY = adFy => {
  const m = String(adFy).match(/^(\d{4})\/(\d{2}|\d{4})$/)
  if (!m) return String(adFy)
  return `${m[1]}/${String(Number(m[2]) % 100).padStart(2, '0')}`
}

const FILES = new Map()
function file(id, { label, unit, detail, source }) {
  let f = FILES.get(id)
  if (!f) {
    f = { id, label, unit, detail, source, years: {} }
    FILES.set(id, f)
  }
  return f
}
function setYears(id, meta, year, values) {
  file(id, meta).years[year] = values
}
// Skip a year outright when the source table lacks it (e.g. maize production
// has no 2008/09 column); a real district-level year always has >30 values.
function setYearsIfFilled(id, meta, year, values, min = 30) {
  if (Object.values(values).filter(v => v != null).length < min) return
  setYears(id, meta, year, values)
}
function writeAll() {
  mkdirSync(OUT, { recursive: true })
  for (const f of FILES.values()) {
    const years = Object.fromEntries(Object.keys(f.years).sort().map(y => [y, f.years[y]]))
    let minFilled = Infinity
    const counts = []
    for (const y of Object.keys(years)) {
      const n = Object.values(years[y]).filter(v => v != null).length
      minFilled = Math.min(minFilled, n)
      counts.push(`${y}:${n}`)
    }
    if (minFilled < 25) throw new Error(`${f.id} too sparse in a year (${counts.join(', ')})`)
    writeFileSync(new URL(`${f.id}.json`, OUT), `${JSON.stringify({
      id: f.id, label: f.label, unit: f.unit, source: f.source, detail: f.detail, years,
    }, null, 2)}\n`)
    console.log(`${f.id}: ${counts.join(' ')}`)
  }
}

// --- helpers for district-keyed tables ---
function tally(rows, { districtKey, keyOf, valueOf, filter }) {
  const map = new Map()
  for (const r of rows) {
    if (filter && !filter(r)) continue
    const district = resolve(r[districtKey])
    if (!district) continue
    const v = valueOf(r)
    if (v == null) continue
    const key = `${district}\0${keyOf(r)}`
    map.set(key, (map.get(key) ?? 0) + v)
  }
  return map
}
const valuesFrom = (map, key, { round = true } = {}) => {
  const values = blank()
  for (const d of DISTRICTS) {
    const v = map.get(`${d.name}\0${key}`)
    if (v != null) values[d.name] = round ? Math.round(v) : rounded(v)
  }
  return values
}
const sumMaps = maps => {
  // maps: array of raw tally maps; each entry is added under its own key;
  // here we read the district total across measures.
  const values = blank()
  for (const d of DISTRICTS) {
    let total = null
    for (const m of maps) {
      for (const [k, v] of m) {
        if (k.startsWith(`${d.name}\0`)) total = (total ?? 0) + v
      }
    }
    if (total != null) values[d.name] = Math.round(total)
  }
  return values
}

// Forecaster-yield: production (Mt) / area (Ha).
function yieldValues(prodMap, areaMap, key) {
  const values = blank()
  for (const d of DISTRICTS) {
    const p = prodMap.get(`${d.name}\0${key}`)
    const a = areaMap.get(`${d.name}\0${key}`)
    if (p != null && a) values[d.name] = rounded(p / a)
  }
  return values
}

// Null obvious source misprints: production > 6x the district's own median;
// area outside 1/6..6x the district's median (low area inflates yield).
function cleanSeries(map, { bothSides = false } = {}) {
  const removed = []
  const keys = new Set([...map.keys()].map(k => k.split('\0')[0]))
  for (const district of keys) {
    const entries = [...map.entries()].filter(([k]) => k.startsWith(`${district}\0`))
    const positive = entries.map(([, v]) => v).filter(v => v > 0).sort((a, b) => a - b)
    if (positive.length < 5) continue
    const med = positive[Math.floor(positive.length / 2)]
    for (const [k, v] of entries) {
      const high = v > med * 6
      const low = bothSides && v < med / 6
      if (v > 0 && (high || low)) {
        removed.push(`${district} ${k.split('\0')[1]} ${v} (median ${med})`)
        map.delete(k)
      }
    }
  }
  return removed
}

const META = {
  cereal: { label: 'Cereal production', unit: 'MT harvested', detail: 'District total from MoALD crop tables.', source: SOURCES.latest },
  livestock: { label: 'Livestock population', unit: 'head', detail: 'District headcount from MoALD livestock tables.', source: SOURCES.latest },
  milk: { label: 'Milk production', unit: 'MT', detail: 'Cow and buffalo milk combined.', source: SOURCES.latest },
  meat: { label: 'Meat production', unit: 'MT', detail: 'Buffalo, mutton, chevon, pork, chicken and duck meat.', source: SOURCES.latest },
  egg: { label: 'Egg production', unit: 'thousand eggs', detail: 'Hen and duck eggs.', source: SOURCES.latest },
}

// ============ 1. Latest FY 2081/82 ============
const cerealRows = await fetchCsv(LATEST, '44319d28-6398-42fa-8d33-f2e186d49281')
const cashRows = await fetchCsv(LATEST, '85b2351b-d6d9-406f-917c-1cb22ab2ae4e')
const liveRowsLatest = await fetchCsv(LATEST, 'e9a74824-f5dc-45c1-a965-e0ae0772a3f9')
const productRowsLatest = await fetchCsv(LATEST, '02f56955-854a-4cff-b31b-22eb6c4fb789')

const cropKey = r => (r.Crop.startsWith('Paddy') ? 'Paddy' : r.Crop)
const latestCerealProd = tally(cerealRows, { districtKey: 'District', keyOf: cropKey, valueOf: r => r.Measure === 'Production_Mt' ? num(r.Value) : null })
const latestCerealArea = tally(cerealRows, { districtKey: 'District', keyOf: cropKey, valueOf: r => r.Measure === 'Area_Ha' ? num(r.Value) : null })
const latestCerealProdAll = tally(cerealRows, { districtKey: 'District', keyOf: () => '', valueOf: r => r.Measure === 'Production_Mt' ? num(r.Value) : null })
const latestCashProd = tally(cashRows, { districtKey: 'District', keyOf: r => r.Crop, valueOf: r => r.Measure === 'Production_Mt' ? num(r.Value) : null })
const latestHerd = tally(liveRowsLatest, { districtKey: 'District', keyOf: r => r.Livestock, valueOf: r => num(r.Population) })
const latestHerdAll = tally(liveRowsLatest, { districtKey: 'District', keyOf: () => '', valueOf: r => num(r.Population) })
const latestProduct = m => tally(productRowsLatest, { districtKey: 'District', keyOf: () => '', valueOf: r => r.Measure === m ? num(r.Value) : null })

const milkLatest = sumMaps([latestProduct('Cow_Milk_Mt'), latestProduct('Buffalo_Milk_Mt')])
const meatLatest = sumMaps([
  latestProduct('Buffalo_Meat_Mt'), latestProduct('Mutton_Mt'), latestProduct('Chevon_Mt'),
  latestProduct('Pork_Mt'), latestProduct('Chicken_Meat_Mt'), latestProduct('Duck_Meat_Mt'),
])
const eggLatest = sumMaps([latestProduct('Hen_Egg_Thousand'), latestProduct('Duck_Egg_Thousand')])

// ============ 2. Old crop series AD 2003/04-2014/15 (BS 2060/61-2071/72) ============
const OLD_CROPS = {
  paddy: { prod: '4308eaea-90f1-4b1b-b8ef-2e938b00fd99', area: 'e0824bfc-1636-4e84-898a-55488fcf0001', label: 'Paddy production' },
  maize: { prod: 'b77708bc-f8d5-4cce-a260-1fb488216b00', area: '433863e9-b5f9-4d25-867e-04525bf5204f', label: 'Maize production' },
  wheat: { prod: 'ccd1e432-0dc9-480d-97f8-93769bfb67c4', area: 'b24b17fd-14fa-465a-93ca-a2422ec3ed11', label: 'Wheat production' },
  millet: { prod: '78deb15a-a277-4cca-a8c4-3c45b68513d5', area: '4a3483b3-25ca-4913-bf0f-7879e41b99ad', label: 'Millet production' },
  oilseed: { prod: '0843f3a0-4a1b-4ed7-be54-9990163315af', area: 'a38052bd-066d-436a-9cb3-5815620090c9', label: 'Oilseed production' },
  potato: { prod: 'd631643c-8434-44ff-bd07-9361a2ab4d03', label: 'Potato production' },
  barley: { prod: '2560ea6e-17b8-4cd2-bb34-c2eb915cc511', label: 'Barley production' },
}
const oldCropData = {}
for (const [crop, meta] of Object.entries(OLD_CROPS)) {
  const prodRows = await fetchCsv(OLD_PROD, meta.prod)
  const areaRows = meta.area ? await fetchCsv(OLD_AREA, meta.area) : null
  const adYears = Object.keys(prodRows[0]).filter(k => k !== 'District')
  const prodByYear = {}
  const areaByYear = {}
  for (const adYear of adYears) {
    const bs = toBsFy(adYear)
    const pm = new Map()
    for (const r of prodRows) {
      if (r.District === 'Nepal') continue
      const d = resolve(r.District)
      if (!d) continue
      const v = num(r[adYear])
      if (v != null) pm.set(`${d}\0${bs}`, v)
    }
    if (areaRows) {
      const am = new Map()
      for (const r of areaRows) {
        if (r.District === 'Nepal') continue
        const d = resolve(r.District)
        if (!d) continue
        const v = num(r[adYear])
        if (v != null) am.set(`${d}\0${bs}`, v)
      }
      areaByYear[bs] = am
    }
    prodByYear[bs] = pm
  }
  oldCropData[crop] = { prodByYear, areaByYear }
}

// Clean old production (highs only) and area (both sides), then emit by year.
const cleanedProd = {}
const cleanedArea = {}
for (const [crop, data] of Object.entries(oldCropData)) {
  const prodFlat = new Map()
  for (const [bs, m] of Object.entries(data.prodByYear)) for (const [k, v] of m) prodFlat.set(k, v)
  const removedProd = cleanSeries(prodFlat)
  if (removedProd.length) console.log(`[typo filter] ${crop} production: ${removedProd.join('; ')}`)
  cleanedProd[crop] = prodFlat
  if (data.areaByYear) {
    const areaFlat = new Map()
    for (const [bs, m] of Object.entries(data.areaByYear)) for (const [k, v] of m) areaFlat.set(k, v)
    const removedArea = cleanSeries(areaFlat, { bothSides: true })
    if (removedArea.length) console.log(`[typo filter] ${crop} area: ${removedArea.join('; ')}`)
    cleanedArea[crop] = areaFlat
  }
}

const OLD_AD_YEARS = Object.keys(oldCropData.paddy.prodByYear).sort()
for (const bs of OLD_AD_YEARS) {
  // per-crop values
  for (const crop of ['paddy', 'maize', 'wheat', 'millet', 'oilseed', 'potato', 'barley']) {
    const vals = blank()
    for (const d of DISTRICTS) {
      const v = cleanedProd[crop].get(`${d.name}\0${bs}`)
      if (v != null) vals[d.name] = Math.round(v)
    }
    const meta = crop === 'barley'
      ? { label: 'Barley production', unit: 'MT harvested', detail: 'District production.', source: SOURCES.old }
      : {
          label: OLD_CROPS[crop].label, unit: OLD_CROPS[crop].unit ?? 'MT harvested',
          detail: 'District production; obvious source misprints filtered.', source: SOURCES.old,
        }
    if (crop === 'paddy') setYearsIfFilled('prod-paddy', meta, bs, vals)
    if (crop === 'maize') setYearsIfFilled('prod-maize', meta, bs, vals)
    if (crop === 'wheat') setYearsIfFilled('prod-wheat', meta, bs, vals)
    if (crop === 'millet') setYearsIfFilled('prod-millet', meta, bs, vals)
    if (crop === 'oilseed') setYearsIfFilled('oilseed-production', meta, bs, vals)
    if (crop === 'potato') setYearsIfFilled('potato-production', meta, bs, vals)
  }
  // total cereals (paddy, maize, wheat, millet, barley; buckwheat not in old series)
  const total = blank()
  for (const d of DISTRICTS) {
    let sum = null
    for (const c of ['paddy', 'maize', 'wheat', 'millet', 'barley']) {
      const v = cleanedProd[c].get(`${d.name}\0${bs}`)
      if (v != null) sum = (sum ?? 0) + v
    }
    if (sum != null) total[d.name] = Math.round(sum)
  }
  setYears('cereal-production', { ...META.cereal, detail: 'Paddy, maize, wheat, millet and barley; buckwheat not covered in the old series.', source: SOURCES.old }, bs, total)
  // yields
  for (const crop of ['paddy', 'maize', 'wheat', 'millet']) {
    const vals = blank()
    for (const d of DISTRICTS) {
      const p = cleanedProd[crop].get(`${d.name}\0${bs}`)
      const a = cleanedArea[crop].get(`${d.name}\0${bs}`)
      if (p != null && a && a > 0) vals[d.name] = rounded(p / a)
    }
    const meta = {
      label: `${crop[0].toUpperCase()}${crop.slice(1)} yield`, unit: 'MT per hectare',
      detail: 'Production divided by area; obvious source misprints filtered.', source: SOURCES.old,
    }
    if (crop === 'paddy') setYearsIfFilled('paddy-yield', meta, bs, vals)
    if (crop === 'maize') setYearsIfFilled('yield-maize', meta, bs, vals)
    if (crop === 'wheat') setYearsIfFilled('yield-wheat', meta, bs, vals)
    if (crop === 'millet') setYearsIfFilled('yield-millet', meta, bs, vals)
  }
}

// ============ 3. Latest FY 2081/82 values ============
setYears('cereal-production', META.cereal, '2081/82', valuesFrom(latestCerealProdAll, ''))
for (const [crop, id, label] of [
  ['Paddy', 'prod-paddy', 'Paddy production'],
  ['Maize', 'prod-maize', 'Maize production'],
  ['Wheat', 'prod-wheat', 'Wheat production'],
  ['Millet', 'prod-millet', 'Millet production'],
]) {
  setYears(id, { ...META.cereal, label, detail: 'District production from MoALD FY 2081/82 tables.', source: SOURCES.latest }, '2081/82', valuesFrom(latestCerealProd, crop))
}
for (const [crop, id, label] of [
  ['Paddy', 'paddy-yield', 'Paddy yield'],
  ['Maize', 'yield-maize', 'Maize yield'],
  ['Wheat', 'yield-wheat', 'Wheat yield'],
  ['Millet', 'yield-millet', 'Millet yield'],
]) {
  setYears(id, { label, unit: 'MT per hectare', detail: 'Production divided by area, FY 2081/82.', source: SOURCES.latest }, '2081/82', yieldValues(latestCerealProd, latestCerealArea, crop))
}
setYears('potato-production', { label: 'Potato production', unit: 'MT harvested', detail: 'District production from MoALD FY 2081/82 tables.', source: SOURCES.latest }, '2081/82', valuesFrom(latestCashProd, 'Potato'))
setYears('oilseed-production', { label: 'Oilseed production', unit: 'MT harvested', detail: 'District production from MoALD FY 2081/82 tables.', source: SOURCES.latest }, '2081/82', valuesFrom(latestCashProd, 'Oilseed'))
setYears('livestock-total', { ...META.livestock, detail: 'All livestock species combined.' }, '2081/82', valuesFrom(latestHerdAll, ''))
for (const [species, id, label] of [
  ['Goat', 'livestock-goat', 'Goats'],
  ['Cattle', 'livestock-cattle', 'Cattle'],
  ['Buffaloes', 'livestock-buffalo', 'Buffaloes'],
  ['Sheep', 'livestock-sheep', 'Sheep'],
  ['Pigs', 'livestock-pigs', 'Pigs'],
  ['Fowl', 'livestock-fowl', 'Fowl (poultry)'],
  ['Duck', 'livestock-duck', 'Ducks'],
]) {
  setYears(id, { ...META.livestock, label }, '2081/82', valuesFrom(latestHerd, species))
}
setYears('milk-total', { ...META.milk, label: 'Milk production' }, '2081/82', milkLatest)
setYears('milk-cow', { ...META.milk, label: 'Cow milk production' }, '2081/82', valuesFrom(latestProduct('Cow_Milk_Mt'), ''))
setYears('milk-buffalo', { ...META.milk, label: 'Buffalo milk production' }, '2081/82', valuesFrom(latestProduct('Buffalo_Milk_Mt'), ''))
setYears('meat-total', { ...META.meat, label: 'Meat production' }, '2081/82', meatLatest)
for (const [measure, id, label] of [
  ['Buffalo_Meat_Mt', 'meat-buffalo', 'Buffalo meat production'],
  ['Chicken_Meat_Mt', 'meat-chicken', 'Chicken meat production'],
  ['Chevon_Mt', 'meat-chevon', 'Chevon (goat and sheep meat) production'],
  ['Pork_Mt', 'meat-pork', 'Pork production'],
  ['Mutton_Mt', 'meat-mutton', 'Mutton production'],
]) {
  setYears(id, { ...META.meat, label }, '2081/82', valuesFrom(latestProduct(measure), ''))
}
setYears('egg-production', { ...META.egg, label: 'Egg production' }, '2081/82', eggLatest)

// ============ 4. Livestock + products FY 2076/77-2080/81 ============
const liveRows5y = await fetchCsv(LIVESTOCK_5Y, 'c7fc4960-15fe-4589-8ebe-ab9f96abcafb')
const liveYears = [...new Set(liveRows5y.map(r => r.BS_Year))].sort()
for (const year of liveYears) {
  const rows = liveRows5y.filter(r => r.BS_Year === year)
  const totalMap = new Map()
  for (const r of rows) {
    const d = resolve(r.District)
    const v = num(r.Population)
    if (d && v != null) totalMap.set(`${d}\0`, (totalMap.get(`${d}\0`) ?? 0) + v)
  }
  setYears('livestock-total', { ...META.livestock, detail: 'All livestock species combined.', source: SOURCES.livestock5y }, year, valuesFrom(totalMap, ''))
  for (const [species, id, label] of [
    ['Goat', 'livestock-goat', 'Goats'],
    ['Cattle', 'livestock-cattle', 'Cattle'],
    ['Buffaloes', 'livestock-buffalo', 'Buffaloes'],
    ['Sheep', 'livestock-sheep', 'Sheep'],
    ['Pigs', 'livestock-pigs', 'Pigs'],
    ['Fowl', 'livestock-fowl', 'Fowl (poultry)'],
    ['Duck', 'livestock-duck', 'Ducks'],
  ]) {
    const m = new Map()
    for (const r of rows) {
      if (r.Livestock !== species) continue
      const d = resolve(r.District)
      const v = num(r.Population)
      if (d && v != null) m.set(`${d}\0`, v)
    }
    setYears(id, { ...META.livestock, label, source: SOURCES.livestock5y }, year, valuesFrom(m, ''))
  }
  for (const [species, id, label] of [
    ['Yak Nak Chauri', 'livestock-yak', 'Yaks, nak and chauri'],
    ['Rabbit', 'livestock-rabbit', 'Rabbits'],
    ['Horses Asses', 'livestock-horse', 'Horses and asses'],
  ]) {
    const m = new Map()
    for (const r of rows) {
      if (r.Livestock !== species) continue
      const d = resolve(r.District)
      const v = num(r.Population)
      if (d && v != null) m.set(`${d}\0`, v)
    }
    setYearsIfFilled(id, { label, unit: 'head', detail: `${label} headcount.`, source: SOURCES.livestock5y }, year, valuesFrom(m, ''), 5)
  }
}

const prodRows5y = await fetchCsv(LIVESTOCK_5Y, '7deb1327-10dc-453c-bbce-0080f3d71f66')
const prodYears = [...new Set(prodRows5y.map(r => r.BS_Year))].sort()
for (const year of prodYears) {
  const rows = prodRows5y.filter(r => r.BS_Year === year)
  const measure = m => {
    const map = new Map()
    for (const r of rows) {
      if (r.Measure !== m) continue
      const d = resolve(r.District)
      const v = num(r.Value)
      if (d && v != null) map.set(`${d}\0`, v)
    }
    return map
  }
  const milkTotal = sumMaps([measure('Cow_Milk_Mt'), measure('Buffalo_Milk_Mt')])
  const meatTotal = sumMaps([
    measure('Buffalo_Meat_Mt'), measure('Mutton_Mt'), measure('Chevon_Mt'),
    measure('Pork_Mt'), measure('Chicken_Meat_Mt'), measure('Duck_Meat_Mt'),
  ])
  const eggTotal = sumMaps([measure('Hen_Egg_Thousand'), measure('Duck_Egg_Thousand')])
  setYears('milk-total', { ...META.milk, label: 'Milk production', source: SOURCES.livestock5y }, year, milkTotal)
  setYears('milk-cow', { ...META.milk, label: 'Cow milk production', source: SOURCES.livestock5y }, year, valuesFrom(measure('Cow_Milk_Mt'), ''))
  setYears('milk-buffalo', { ...META.milk, label: 'Buffalo milk production', source: SOURCES.livestock5y }, year, valuesFrom(measure('Buffalo_Milk_Mt'), ''))
  setYears('meat-total', { ...META.meat, label: 'Meat production', source: SOURCES.livestock5y }, year, meatTotal)
  for (const [m, id, label] of [
    ['Buffalo_Meat_Mt', 'meat-buffalo', 'Buffalo meat production'],
    ['Chicken_Meat_Mt', 'meat-chicken', 'Chicken meat production'],
    ['Chevon_Mt', 'meat-chevon', 'Chevon (goat and sheep meat) production'],
    ['Pork_Mt', 'meat-pork', 'Pork production'],
    ['Mutton_Mt', 'meat-mutton', 'Mutton production'],
  ]) setYears(id, { ...META.meat, label, source: SOURCES.livestock5y }, year, valuesFrom(measure(m), ''))
  setYears('egg-production', { ...META.egg, label: 'Egg production', source: SOURCES.livestock5y }, year, eggTotal)
  setYears('wool-production', { label: 'Wool production', unit: 'kg', detail: 'District wool production.', source: SOURCES.livestock5y }, year, valuesFrom(measure('Wool_Kg'), ''))
}

// ============ 5. Statistical Information 2073/74 (2016/17) ============
const oldMilk = await fetchCsv(OLD_2073, '2ec1101c-c370-4290-a0d3-4e13400e47f8')
const oldMeat = await fetchCsv(OLD_2073, '9c48b808-9395-4c74-8195-19a2e9505f65')
const oldEgg = await fetchCsv(OLD_2073, '8fb1d9a6-535f-4d8a-a3df-45cc9079beec')
const pick2073 = (rows, col, round = false) => {
  const vals = blank()
  for (const r of rows) {
    const d = resolve(r.DISTRICT)
    if (!d) continue
    const v = num(r[col])
    if (v != null) vals[d] = round ? rounded(v) : Math.round(v)
  }
  return vals
}
setYears('milk-total', { ...META.milk, label: 'Milk production', source: SOURCES.old2073 }, '2073/74', pick2073(oldMilk, 'TOTAL MILK PRODUCED'))
setYears('milk-cow', { ...META.milk, label: 'Cow milk production', source: SOURCES.old2073 }, '2073/74', pick2073(oldMilk, 'COW MILK'))
setYears('milk-buffalo', { ...META.milk, label: 'Buffalo milk production', source: SOURCES.old2073 }, '2073/74', pick2073(oldMilk, 'BUFF MILK'))
setYears('meat-total', { ...META.meat, label: 'Meat production', source: SOURCES.old2073 }, '2073/74', pick2073(oldMeat, 'TOTAL MEAT'))
for (const [col, id, label] of [
  ['BUFF', 'meat-buffalo', 'Buffalo meat production'],
  ['MUTTON', 'meat-mutton', 'Mutton production'],
  ['CHEVON', 'meat-chevon', 'Chevon (goat and sheep meat) production'],
  ['PORK', 'meat-pork', 'Pork production'],
  ['CHICKEN', 'meat-chicken', 'Chicken meat production'],
]) setYears(id, { ...META.meat, label, source: SOURCES.old2073 }, '2073/74', pick2073(oldMeat, col))
setYears('egg-production', { ...META.egg, label: 'Egg production', source: SOURCES.old2073 }, '2073/74', pick2073(oldEgg, 'TOTAL EGG'))

// ============ 6. Fish FY 2079/80 ============
const fishRows = await fetchCsv(FISHERIES, 'bcbf6be1-170c-4646-b655-97bf4ae2e17d')
const fishVals = blank()
for (const r of fishRows) {
  if (r.Measure !== 'Fish_Production_Mt') continue
  const d = resolve(r.District)
  const v = num(r.Value)
  if (d && v != null) fishVals[d] = rounded(v)
}
setYears('fish-production', { label: 'Fish production', unit: 'MT', detail: 'District fish production from all aquaculture and capture sources.', source: SOURCES.fish }, '2079/80', fishVals)

// ============ 7. Fruit FY 2075/76-2076/77 ============
const fruitRows = await fetchCsv(FRUIT, 'c8f72dfb-9561-4e84-9db4-6689a9aa691f')
const FRUIT_VARIANTS = [
  ['fruit-citrus', 'All citrus fruits', 'All citrus fruits'],
  ['fruit-temperate', 'All temperate fruits', 'All temperate fruits'],
  ['fruit-monsoon', 'All monsoon fruits', 'All monsoon fruits'],
  ['fruit-apple', 'Apple', 'Apple production'],
  ['fruit-mandarin', 'Mandarin orange (Suntala)', 'Mandarin orange production'],
  ['fruit-banana', 'Banana', 'Banana production'],
  ['fruit-mango', 'Mango', 'Mango production'],
]
const fruitYears = [...new Set(fruitRows.map(r => r.BS_Year))].sort()
for (const [id, fruit, label] of FRUIT_VARIANTS) {
  for (const year of fruitYears) {
    const vals = blank()
    for (const r of fruitRows) {
      if (r.Measure !== 'Production' || r.Fruit !== fruit || r.BS_Year !== year) continue
      const d = resolve(r.District)
      const v = num(r.Value)
      if (d && v != null) vals[d] = Math.round(v)
    }
    setYears(id, { label, unit: 'MT', detail: 'District fruit production from the National Centre for Fruit Development.', source: SOURCES.fruit }, year, vals)
  }
}

if (unmatched.size) {
  const list = [...unmatched].sort()
  console.log(`unmatched source labels (${list.length}); first 25: ${list.slice(0, 25).join(' | ')}`)
}
writeAll()
