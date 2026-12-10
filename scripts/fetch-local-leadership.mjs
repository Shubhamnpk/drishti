#!/usr/bin/env node
/**
 * Pull the 2079 (2022) local election result for all 753 local units from the
 * Election Commission's own static JSON feed and store a compact, slug-keyed
 * copy in lib/leadership/local-units.json.
 *
 *   node scripts/fetch-local-leadership.mjs            # fetch + write
 *   node scripts/fetch-local-leadership.mjs --report   # join report only
 *   node scripts/fetch-local-leadership.mjs --refresh   # ignore the temp cache
 *
 * Source (static JSON, no key, no HTML scraping):
 *   https://result.election.gov.np/JSONFiles/Election2079/Local/Lookup/{states,districts,localbodies}.json
 *   https://result.election.gov.np/JSONFiles/Election2079/Local/<localBodyId>.json
 *
 * Each local body file holds every candidate, bilingual, with party, ward and
 * votes. Post ids: 3 head (mayor/chair), 4 deputy, 5 ward chair, 6 ward member,
 * 7 women member, 8 dalit women member.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT_DIR = path.join(ROOT, 'lib/leadership')
const OUT_FILE = path.join(OUT_DIR, 'local-units.json')
const CACHE_DIR = path.join(os.tmpdir(), 'ecn-local-2079')
const REPORT_ONLY = process.argv.includes('--report')
const REFRESH = process.argv.includes('--refresh')

const BASE = 'https://result.election.gov.np/JSONFiles/Election2079/Local'
const PLACES = 'https://datanepal.org/data/places.json'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const HEAD = 3
const DEPUTY = 4
const WARD_CHAIR = 5
const CONCURRENCY = 6

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function attempt(fn, tries = 4) {
  let lastError
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (i < tries - 1) await sleep(1500 * (i + 1))
    }
  }
  throw lastError
}

async function getJson(url) {
  return attempt(async () => {
    const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  })
}

/** Raw local body payloads are cached so a rerun costs one request per missing id. */
async function getLocalBody(id) {
  const cacheFile = path.join(CACHE_DIR, `${id}.json`)
  if (!REFRESH) {
    try {
      return JSON.parse(await readFile(cacheFile, 'utf8'))
    } catch {}
  }
  const payload = await getJson(`${BASE}/${id}.json`)
  await writeFile(cacheFile, JSON.stringify(payload))
  return payload
}

/** Devanagari-insensitive key: no spaces, no nasals, no vowel signs, ASCII digits. */
function fold(value) {
  return String(value ?? '')
    .replace(/\s*जिल्ला$/, '')
    .replace(/[\u0901-\u0903\u093C]/g, '') // chandrabindu, anusvara, visarga, nukta
    .replace(/[\u093D\u093E-\u094D\u0962\u0963]/g, '') // matras, virama, avagraha, vocalic signs
    .replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/\s+/g, '')
    .trim()
}

const isElected = c => c?.RemarksEng === 'Elected' || c?.Remarks === 'निर्वाचित'

const person = c => ({
  name: (c?.CandidateNameEng ?? '').trim() || c?.CandidateName || null,
  nameNe: c?.CandidateName ?? null,
  party: (c?.PoliticalPartyNameEng ?? '').trim() || c?.PoliticalPartyName || null,
  votes: c?.TotalVoteReceived ?? null,
})

const HEAD_OFFICE = {
  metropolitan: 'Mayor',
  sub_metropolitan: 'Mayor',
  municipality: 'Mayor',
  rural_municipality: 'Chairperson',
}

/** Mirrors lib/district-geo.ts canonDistrictKey so keys match palikaKey() exactly. */
const CANON_DISTRICT = {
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

function districtKey(name) {
  const flat = String(name ?? '').toLowerCase().replace(/[^a-z]/g, '')
  return CANON_DISTRICT[flat] ?? flat
}

await mkdir(CACHE_DIR, { recursive: true })
await mkdir(OUT_DIR, { recursive: true })

const [states, districts, localBodies] = await Promise.all([
  getJson(`${BASE}/Lookup/states.json`),
  getJson(`${BASE}/Lookup/districts.json`),
  getJson(`${BASE}/Lookup/localbodies.json`),
])
console.log(`${states.length} provinces, ${districts.length} districts, ${localBodies.length} local units from ECN`)

// Our own measure of the 753 units, with English slugs, from the DataNepal mirror.
// Districts include the superseded rows: ECN still reports the split
// Nawalparasi East/West and Rukum East/West as separate districts.
const places = await getJson(PLACES)
const ourDistricts = places.filter(p => p.place_type === 'district')
const KINDS = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality']
const ourUnits = places.filter(p => KINDS.includes(p.place_type) && p.is_current !== false)
console.log(`${ourDistricts.length} districts, ${ourUnits.length} local units in places.json`)

const districtById = new Map(ourDistricts.map(d => [d.place_id, d]))
const key = (districtNe, unitNe) => `${fold(districtNe)}|${fold(unitNe)}`

const unitByKey = new Map()
let collisions = 0
for (const unit of ourUnits) {
  const district = districtById.get(unit.parent_place_id)
  if (!district) continue
  const k = key(district.name_ne, unit.name_ne)
  if (unitByKey.has(k)) collisions += 1
  unitByKey.set(k, unit)
}
if (collisions) console.log(`WARNING: ${collisions} local units share a folded district+name key`)

const districtNeById = new Map(districts.map(d => [d.id, d.name]))
const districtParentById = new Map(districts.map(d => [d.id, d.parentId]))
const stateNeById = new Map(states.map(s => [s.id, s.name]))

const output = {}
const matched = new Set()
const unmatched = []
const failures = []
let candidatesRead = 0

async function worker(queue) {
  while (queue.length) {
    const body = queue.shift()
    if (!body) break

    const ourUnit = unitByKey.get(key(districtNeById.get(body.parentId), body.name))
    if (!ourUnit) {
      unmatched.push({ ecnId: body.id, ecnName: body.name, districtNe: districtNeById.get(body.parentId) })
      continue
    }

    let candidates
    try {
      candidates = await getLocalBody(body.id)
    } catch (error) {
      failures.push({ name: body.name, reason: error.message })
      continue
    }
    if (!Array.isArray(candidates) || !candidates.length) {
      failures.push({ name: body.name, reason: 'empty payload' })
      continue
    }

    candidatesRead += candidates.length
    const recordKey = `${districtKey(ourUnit.parent_name_en)}:${ourUnit.slug}`
    matched.add(recordKey)

    const byPost = new Map()
    for (const c of candidates) {
      if (!byPost.has(c.PostId)) byPost.set(c.PostId, [])
      byPost.get(c.PostId).push(c)
    }
    const ranked = postId =>
      (byPost.get(postId) ?? []).slice().sort((a, b) => (b.TotalVoteReceived ?? 0) - (a.TotalVoteReceived ?? 0))
    const winner = postId => (byPost.get(postId) ?? []).find(isElected)

    const head = winner(HEAD)
    const deputy = winner(DEPUTY)
    const headRanked = ranked(HEAD)
    const deputyRanked = ranked(DEPUTY)

    const wardChairs = (byPost.get(WARD_CHAIR) ?? [])
      .filter(isElected)
      .map(c => ({ ward: Number(c.Ward) || null, ...person(c) }))
      .sort((a, b) => (a.ward ?? 0) - (b.ward ?? 0))

    const stateNe = stateNeById.get(districtParentById.get(body.parentId)) ?? null
    const kind = ourUnit.place_type

    output[recordKey] = {
      district: ourUnit.parent_name_en,
      districtNe: districtNeById.get(body.parentId) ?? null,
      province: ourUnit.parent_name_en ? provinceEnglish(stateNe) : null,
      provinceNe: stateNe,
      kind,
      nameEn: ourUnit.name_en,
      nameNe: body.name,
      ecnId: body.id,
      head: head
        ? {
            office: HEAD_OFFICE[kind] ?? 'Head',
            ...person(head),
            runnerUp: headRanked.filter(c => c !== head).slice(0, 2).map(person),
            candidates: headRanked.length,
          }
        : null,
      deputy: deputy
        ? {
            office: kind === 'rural-municipality' ? 'Vice-chairperson' : 'Deputy Mayor',
            ...person(deputy),
            runnerUp: deputyRanked.filter(c => c !== deputy).slice(0, 1).map(person),
            candidates: deputyRanked.length,
          }
        : null,
      wardChairs,
      council: {
        wards: wardChairs.length,
        elected: candidates.filter(isElected).length,
        candidates: candidates.length,
      },
      election: {
        year: 2022,
        label: 'Local election 2079',
        source: `${BASE}/${body.id}.json`,
        fetchedAt: new Date().toISOString().slice(0, 10),
      },
    }
  }
}

// ECN uses the Nepali province name; our pages use the English one.
function provinceEnglish(stateNe) {
  const map = {
    'कोशी प्रदेश': 'Koshi',
    'मधेश प्रदेश': 'Madhesh',
    'बागमती प्रदेश': 'Bagmati',
    'गण्डकी प्रदेश': 'Gandaki',
    'लुम्बिनी प्रदेश': 'Lumbini',
    'कर्णाली प्रदेश': 'Karnali',
    'सुदूरपश्चिम प्रदेश': 'Sudurpashchim',
  }
  return map[stateNe] ?? null
}

const queue = localBodies.slice()
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)))

console.log(`matched ${matched.size}/${localBodies.length} units, ${candidatesRead} candidate records`)
if (unmatched.length) console.log(`unmatched ${unmatched.length}:`, unmatched.slice(0, 8).map(u => `${u.ecnName} (${u.districtNe})`).join(', '))
if (failures.length) console.log(`failed ${failures.length}:`, failures.slice(0, 8).map(u => `${u.name} (${u.reason})`).join(', '))

const missing = ourUnits.filter(u => !matched.has(`${districtKey(u.parent_name_en)}:${u.slug}`))
if (missing.length) console.log(`our units with no ECN row ${missing.length}:`, missing.slice(0, 8).map(u => `${u.name_en} (${u.parent_name_en})`).join(', '))

if (!REPORT_ONLY) {
  const sorted = Object.fromEntries(Object.entries(output).sort(([a], [b]) => a.localeCompare(b)))
  const json = JSON.stringify(sorted) + '\n'
  await writeFile(OUT_FILE, json)
  console.log(`wrote ${OUT_FILE} (${(json.length / 1024 / 1024).toFixed(2)} MB, ${Object.keys(sorted).length} units)`)
}

const sample = output['lalitpur:lalitpur'] ?? Object.values(output)[0]
console.log('\nsample:', JSON.stringify(sample, null, 1).slice(0, 900))
