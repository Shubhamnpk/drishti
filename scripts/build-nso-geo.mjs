// One-off snapshot builder for `lib/nso-geo.json` (NSO Census 2021 place codes).
//
// The official NSO results API (censusapi.cbs.gov.np/api/v1) addresses places
// by numeric codes: province (1-7), district (1-77 national), municipality
// (sequential within its district). Those codes never change between
// censuses' published tables, so we bundle the join once instead of fuzzy
// matching names in the browser on every page.
//
// Source: NSO longform table Indv01_PopulationBySex.csv (public, coded
// prov/dist/gapa columns; gapa 0 = district total, 99 = institutional, both
// skipped for palikas). Our names/slugs come from lib/geo-constants.ts.
//   node scripts/build-nso-geo.mjs

import { readFileSync, writeFileSync } from 'node:fs'

const norm = s => s.toLowerCase().replace(/[^a-z]/g, '')
const rough = s => norm(s).replace(/ph/g, 'f').replace(/kh/g, 'k').replace(/chh/g, 'c').replace(/ch/g, 'c')
  .replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b').replace(/gh/g, 'g').replace(/jh/g, 'j')
  .replace(/sh/g, 's').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/aa/g, 'a').replace(/w/g, 'v')
  .replace(/y/g, 'i').replace(/z/g, 'j')

// Keep in sync with CANON_DISTRICT in lib/district-geo.ts.
const CANON = {
  chitwan: 'chitawan', dhanusha: 'dhanusa', kabhrepalanchok: 'kavrepalanchok',
  kavrepalanchowk: 'kavrepalanchok', makawanpur: 'makwanpur', nawalparasie: 'nawalparasieast',
  nawalparasiw: 'nawalparasiwest', rukume: 'rukumeast', rukumw: 'rukumwest',
  sindhupalchowk: 'sindhupalchok', tehrathum: 'terhathum', kapilvastu: 'kapilbastu',
  parasi: 'nawalparasiwest', easternrukum: 'rukumeast',
}
const canon = s => CANON[norm(s)] ?? norm(s)

// NSO spelling is "Melanchi"; ours (DataNepal) is "Melamchi".
const PALIKA_ALIASES = { melamchi: 'melanchi' }

const geo = readFileSync('lib/geo-constants.ts', 'utf8')
const provStart = geo.indexOf('export const PROVINCES')
const provBlock = geo.slice(provStart, geo.indexOf('\n]', provStart))
const PROVINCES = [...provBlock.matchAll(/\{ name: '([^']+)', slug: '([^']+)' \}/g)]
  .map(m => ({ name: m[1], slug: m[2] }))
const districts = [...geo.matchAll(/\{ name: '([^']+)', slug: '([^']+)', province: '([^']+)' \}/g)]
  .map(m => ({ name: m[1], slug: m[2], province: m[3] }))
const units = [...geo.matchAll(/\{ name: '([^']+)', slug: '([^']+)', kind: '([^']+)', district: '([^']+)', province: '([^']+)' \}/g)]
  .map(m => ({ name: m[1], slug: m[2], district: m[4] }))

// Tiny quoted-field CSV reader (fields here rarely quote, but names can).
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
      continue
    }
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else field += c
  }
  return rows
}

const csvUrl = 'https://censusresults.nsonepal.gov.np/files/longform-dataset/Indv01_PopulationBySex.csv'
const res = await fetch(csvUrl)
if (!res.ok) throw new Error(`${res.status} ${csvUrl}`)
const rows = parseCsv(await res.text())
const [header, ...body] = rows
const col = Object.fromEntries(header.map((h, i) => [h, i]))
const pick = (r, name) => r[col[name]] ?? ''

// District totals (gapa=0, dist>0) give district + province codes by name.
const districtRows = body.filter(r => pick(r, 'gapa') === '0' && +pick(r, 'dist') > 0)
const districtByCanon = new Map(districts.map(d => [canon(d.name), d]))
const districtCodes = {}
const codeByDistrictSlug = new Map()
for (const r of districtRows) {
  // NSO district totals use the legal names for the two Nawalparasis.
  const dname = pick(r, 'dname').replace(/\(BARDAGHAT SUSTA (EAST|WEST)\)/i, '$1')
  const ours = districtByCanon.get(canon(dname))
    ?? districts.find(d => rough(d.name) === rough(dname))
  if (!ours) throw new Error(`district unmatched: ${pick(r, 'dname')}`)
  districtCodes[ours.slug] = +pick(r, 'dist')
  codeByDistrictSlug.set(ours.slug, +pick(r, 'dist'))
}
if (Object.keys(districtCodes).length !== 77) throw new Error(`expected 77 districts, got ${Object.keys(districtCodes).length}`)

// Province order in geo-constants is Koshi(1) .. Sudurpashchim(7); the CSV
// province rows confirm the numbering (Koshi is still labelled "PROVINCE - 1").
const provinceCodes = Object.fromEntries(PROVINCES.map((p, i) => [p.slug, i + 1]))

// Palika base name: drop the kind suffix. NSO spells it "Metropolitian City",
// so the metro strip is a pattern, not a literal list.
function baseName(label) {
  return norm(label)
    .replace(/submetropolit[a-z]*city$/, '')
    .replace(/metropolit[a-z]*city$/, '')
    .replace(/gaunpalika$/, '')
    .replace(/municipality$/, '')
    .replace(/city$/, '')
}

const palikaRows = body.filter(r => +pick(r, 'gapa') >= 1 && +pick(r, 'gapa') <= 98)
const palikaCodes = {}
const unmatched = []
for (const u of units) {
  const dcode = codeByDistrictSlug.get(districts.find(d => d.name === u.district)?.slug)
  const cands = palikaRows.filter(r => +pick(r, 'dist') === dcode)
  const target = norm(PALIKA_ALIASES[norm(u.name)] ?? u.name)
  let hit = cands.find(r => baseName(pick(r, 'gapaname')) === target)
    ?? cands.find(r => {
      const b = baseName(pick(r, 'gapaname'))
      return b.endsWith(target) && b.length > target.length // e.g. "Manang Ngisyang" -> Ngisyang
    })
    ?? cands.find(r => rough(baseName(pick(r, 'gapaname'))) === rough(target))
  if (!hit) { unmatched.push(`${u.district}/${u.name}`); continue }
  palikaCodes[`${districts.find(d => d.name === u.district).slug}:${u.slug}`] = +pick(hit, 'gapa')
}
if (unmatched.length) throw new Error(`unmatched palikas (${unmatched.length}): ${unmatched.join('; ')}`)

const out = { provinces: provinceCodes, districts: districtCodes, palikas: palikaCodes }
writeFileSync('lib/nso-geo.json', JSON.stringify(out, null, 1) + '\n')
console.log(`Wrote ${Object.keys(districtCodes).length} districts, ${Object.keys(palikaCodes).length} palikas -> lib/nso-geo.json`)
console.log('Kathmandu Metro:', palikaCodes['kathmandu:kathmandu'], '| Pokhara:', palikaCodes['kaski:pokhara'], '| Kathmandu district:', districtCodes.kathmandu)
