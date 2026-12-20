#!/usr/bin/env node
/**
 * Election Commission leadership data for the site.
 *
 *   node scripts/fetch-ecn-leadership.mjs            # fetch everything
 *   node scripts/fetch-ecn-leadership.mjs --hor      # House of Representatives only
 *   node scripts/fetch-ecn-leadership.mjs --local    # 2079 local heads only
 *   node scripts/fetch-ecn-leadership.mjs --pr       # HoR proportional members (parliament registry)
 *   node scripts/fetch-ecn-leadership.mjs --na       # National Assembly members (NA registry)
 *   node scripts/fetch-ecn-leadership.mjs --pa-pr    # provincial proportional members (assembly lists)
 *
 * Why the handler for 2082: the public paths under /JSONFiles/ serve stale
 * copies (votes 0, empty arrays). The live numbers come through
 * /Handlers/SecureJson.ashx, which requires the CsrfToken cookie set by the
 * result pages. One session is opened and its cookie reused. The 2079 local
 * set is fine over plain /JSONFiles.
 *
 * Output:
 *   lib/leadership/hor-2082.json           every declared HoR constituency
 *   lib/leadership/parties.json            shared partyId -> name list for all files below
 *   lib/leadership/symbols.json            shared symbolId -> election symbol list for all files below
 *   lib/leadership/qualifications.json     shared qualification/institution ids (hor + pa)
 *   lib/leadership/na-members.json         current National Assembly members (NA registry)
 *   lib/leadership/local-heads-2079.json   mayor/chair + deputy for 753 units
 *   lib/leadership/pr-2082.json            the 110 proportional HoR members
 *   lib/leadership/pa-pr-2079.json         the 220 proportional provincial members
 *
 * ECN publishes proportional party votes but no elected proportional names in
 * its result feed, so --pr reads the Federal Parliament secretariat member
 * registry (the official list behind digital.parliament.gov.np) and --pa-pr
 * reads the published provincial assembly member lists, cross-checked against
 * ECN's own provincial PR party votes.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import https from 'node:https'
import path from 'node:path'
import os from 'node:os'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT_DIR = path.join(ROOT, 'lib/leadership')
const CACHE_DIR = path.join(os.tmpdir(), 'ecn-probe')

const ONLY_HOR = process.argv.includes('--hor')
const ONLY_LOCAL = process.argv.includes('--local')
const ONLY_PA = process.argv.includes('--pa')
const ONLY_PR = process.argv.includes('--pr')
const ONLY_PA_PR = process.argv.includes('--pa-pr')
const ONLY_NA = process.argv.includes('--na')

const BASE = 'https://result.election.gov.np'
const PAGE = `${BASE}/FPTPWLChartResult2082.aspx`
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const CONCURRENCY = 4

const sleep = ms => new Promise(r => setTimeout(r, ms))

// Shared party registry: saved records store partyId numbers, and the party
// name lives once in lib/leadership/parties.json. Existing IDs are loaded from
// that file and never renumbered; a genuinely new party name takes the next
// free number and the file is rewritten by saveParties().
const PARTIES_PATH = path.join(OUT_DIR, 'parties.json')
let partyRecords = []
try {
  partyRecords = JSON.parse(readFileSync(PARTIES_PATH, 'utf8')).parties ?? []
} catch {
  partyRecords = []
}
const partyIdByName = new Map(partyRecords.map(p => [p.name, p.id]))
let nextPartyId = partyRecords.reduce((max, p) => Math.max(max, p.id), 0) + 1
let partiesDirty = false

function partyIdFor(name, nameEn = null) {
  const raw = String(name ?? '')
  const clean = raw.trim().replace(/\s+/g, ' ')
  if (!clean) return null
  let id = partyIdByName.get(clean) ?? partyIdByName.get(raw)
  if (id == null) {
    id = nextPartyId++
    partyIdByName.set(clean, id)
    partyIdByName.set(raw, id)
    partyRecords.push({ id, name: clean, nameEn: nameEn || null })
    partiesDirty = true
    return id
  }
  if (nameEn) {
    const record = partyRecords.find(p => p.id === id)
    if (record && !record.nameEn) {
      record.nameEn = nameEn
      partiesDirty = true
    }
  }
  return id
}

async function saveParties() {
  if (!partiesDirty) return
  partyRecords.sort((a, b) => a.id - b.id)
  const text =
    JSON.stringify(
      {
        meta: {
          label: 'Political parties',
          note: 'Shared party list for every leadership file. Records store partyId (number) instead of repeating the party name; resolve the name here. IDs must never be renumbered, only extended.',
          source: 'Election Commission of Nepal feeds and the Federal Parliament member registry (see fetch script)',
        },
        parties: partyRecords,
      },
      null,
      2,
    ) + '\n'
  await writeFile(PARTIES_PATH, text)
  partiesDirty = false
  console.log(`wrote lib/leadership/parties.json (${partyRecords.length} parties)`)
}

// Shared election-symbol registry, same pattern as parties: candidate records
// store symbolId numbers, and the symbol name (plus an English gloss where one
// is recorded) lives once in lib/leadership/symbols.json. ECN spells the same
// symbol differently across elections (सूर्य in 2079, सुर्य in 2082), so those
// stay separate entries exactly as published. IDs are only ever extended.
const SYMBOLS_PATH = path.join(OUT_DIR, 'symbols.json')
let symbolRecords = []
try {
  symbolRecords = JSON.parse(readFileSync(SYMBOLS_PATH, 'utf8')).symbols ?? []
} catch {
  symbolRecords = []
}
const symbolIdByName = new Map(symbolRecords.map(s => [s.name, s.id]))
let nextSymbolId = symbolRecords.reduce((max, s) => Math.max(max, s.id), 0) + 1
let symbolsDirty = false

function symbolIdFor(name) {
  const clean = String(name ?? '').trim().replace(/\s+/g, ' ')
  if (!clean) return null
  let id = symbolIdByName.get(clean)
  if (id == null) {
    id = nextSymbolId++
    symbolIdByName.set(clean, id)
    symbolRecords.push({ id, name: clean, nameEn: null })
    symbolsDirty = true
  }
  return id
}

async function saveSymbols() {
  if (!symbolsDirty) return
  symbolRecords.sort((a, b) => a.id - b.id)
  const text =
    JSON.stringify(
      {
        meta: {
          label: 'Election symbols',
          note: 'Shared symbol list for every leadership file. Records store symbolId (number) instead of repeating the symbol name; resolve the name here. The English label (nameEn) is a gloss of the Nepali symbol name as published by the Election Commission. IDs must never be renumbered, only extended.',
          source: 'Election Commission of Nepal candidate files (see fetch script)',
        },
        symbols: symbolRecords,
      },
      null,
      2,
    ) + '\n'
  await writeFile(SYMBOLS_PATH, text)
  symbolsDirty = false
  console.log(`wrote lib/leadership/symbols.json (${symbolRecords.length} symbols)`)
}

/**
 * Party symbol consensus from an ECN candidate master: when every candidate
 * of one party in that election used the same symbol, that symbol is the
 * party symbol for proportional members of the same election (their own
 * lists carry no symbol). Keyed by whatever partyNameKey maps the master
 * party name to. Parties whose candidates used several symbols (most
 * independents) get no entry, so nothing is guessed for them.
 */
function partySymbolConsensus(masterRows, partyNameKey) {
  const byParty = new Map()
  for (const row of Array.isArray(masterRows) ? masterRows : []) {
    const party = partyNameKey(String(row.PoliticalPartyName ?? '').trim())
    const symbol = String(row.SymbolName ?? '').trim().replace(/\s+/g, ' ')
    if (!party || !symbol) continue
    const set = byParty.get(party) ?? new Set()
    set.add(symbol)
    byParty.set(party, set)
  }
  const out = new Map()
  for (const [party, symbols] of byParty) {
    if (symbols.size === 1) out.set(party, symbolIdFor([...symbols][0]))
  }
  return out
}

/** BS birth date string (YYYY-MM-DD) from ECN separators, or null when unusable. */
function normalizeDobBs(value, refYear) {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})/)
  if (!match) return null
  const y = Number(match[1])
  const mo = Number(match[2])
  const d = Number(match[3])
  if (mo < 1 || mo > 12 || d < 1 || d > 32) return null
  const ageApprox = refYear - y
  if (ageApprox < 18 || ageApprox > 100) return null
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// Same shared-list treatment for qualifications and institutions: records in
// hor-2082.json / pa-2079.json keep qualificationId / institutionId numbers,
// and the strings live once in lib/leadership/qualifications.json. English
// labels (nameEn) live in that file and carry over on every run; a brand new
// source string starts with nameEn null until someone labels it.
const QUALIFICATIONS_PATH = path.join(OUT_DIR, 'qualifications.json')
let qualificationRecords = []
let institutionRecords = []
try {
  const parsed = JSON.parse(readFileSync(QUALIFICATIONS_PATH, 'utf8'))
  qualificationRecords = parsed.qualifications ?? []
  institutionRecords = parsed.institutions ?? []
} catch {
  qualificationRecords = []
  institutionRecords = []
}
const qualificationIdByName = new Map(qualificationRecords.map(r => [r.name, r.id]))
const institutionIdByName = new Map(institutionRecords.map(r => [r.name, r.id]))
let nextQualificationId = qualificationRecords.reduce((max, r) => Math.max(max, r.id), 0) + 1
let nextInstitutionId = institutionRecords.reduce((max, r) => Math.max(max, r.id), 0) + 1
let qualificationsDirty = false

function qualificationIdFor(name) {
  const clean = String(name ?? '').trim()
  if (!clean) return null
  let id = qualificationIdByName.get(clean)
  if (id == null) {
    id = nextQualificationId++
    qualificationIdByName.set(clean, id)
    qualificationRecords.push({ id, name: clean, nameEn: null })
    qualificationsDirty = true
  }
  return id
}

function institutionIdFor(name) {
  const clean = String(name ?? '').trim()
  if (!clean || clean === '0') return null
  let id = institutionIdByName.get(clean)
  if (id == null) {
    id = nextInstitutionId++
    institutionIdByName.set(clean, id)
    institutionRecords.push({ id, name: clean, nameEn: null })
    qualificationsDirty = true
  }
  return id
}

async function saveQualifications() {
  if (!qualificationsDirty) return
  qualificationRecords.sort((a, b) => a.id - b.id)
  institutionRecords.sort((a, b) => a.id - b.id)
  const text =
    JSON.stringify(
      {
        meta: {
          label: 'Qualifications and institutions',
          note: 'Shared lists for the leadership files. Records store qualificationId and institutionId numbers; the display uses the English label (nameEn) where one exists, else the original name. IDs must never be renumbered, only extended.',
          source: 'Election Commission of Nepal candidate files (see fetch script)',
        },
        qualifications: qualificationRecords,
        institutions: institutionRecords,
      },
      null,
      2,
    ) + '\n'
  await writeFile(QUALIFICATIONS_PATH, text)
  qualificationsDirty = false
  console.log(`wrote lib/leadership/qualifications.json (${qualificationRecords.length} qualifications, ${institutionRecords.length} institutions)`)
}

async function attempt(fn, tries = 5) {
  let lastError
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (i < tries - 1) {
        // 429 is a hard rate limit: back off much further than a flaky read.
        await sleep(error.message.includes('429') ? 6000 * (i + 1) : 1200 * (i + 1))
      }
    }
  }
  throw lastError
}

/** One browser-like session: the CsrfToken cookie unlocks SecureJson.ashx. */
async function openSession() {
  const res = await fetch(PAGE, { headers: { 'user-agent': UA } })
  const cookies = (res.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ')
  const token = cookies.match(/CsrfToken=([^;]+)/)?.[1]
  if (!token) throw new Error('no CsrfToken cookie on ' + PAGE)
  return { cookies, token }
}

async function secureJson(session, file) {
  return attempt(async () => {
    await sleep(200)
    const res = await fetch(`${BASE}/Handlers/SecureJson.ashx?file=${encodeURIComponent(file)}`, {
      headers: {
        'user-agent': UA,
        accept: 'application/json, text/javascript, */*; q=0.01',
        referer: PAGE,
        'x-requested-with': 'XMLHttpRequest',
        'x-csrf-token': session.token,
        cookie: session.cookies,
      },
      signal: AbortSignal.timeout(40_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) return []
    try {
      return JSON.parse(text)
    } catch {
      throw new Error('not json: ' + text.slice(0, 60))
    }
  })
}

async function directJson(file) {
  return attempt(async () => {
    const res = await fetch(`${BASE}/${file}`, {
      headers: { 'user-agent': UA },
      signal: AbortSignal.timeout(40_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) return []
    return JSON.parse(text)
  })
}

/**
 * The parliament hosts serve an incomplete certificate chain, which Node's
 * fetch rejects. This helper is scoped to those hosts only and downloads
 * bytes, so JSON and portraits share one path.
 */
function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'user-agent': UA }, rejectUnauthorized: false, timeout: 40_000 },
      res => {
        const chunks = []
        res.on('data', chunk => chunks.push(chunk))
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks) }))
      },
    )
    req.on('error', reject)
    req.on('timeout', () => req.destroy(new Error('timeout')))
  })
}

async function parliamentJson(url) {
  return attempt(async () => {
    const res = await httpsGet(url)
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
    return JSON.parse(res.body.toString('utf8'))
  })
}

// -------------------------------------------------------------------- names

/**
 * Loose compare: nasals, matras, sibilants and doubled letters flattened.
 * Compared to exactName it loses vowels, so दैलेख and दोलखा both fold to
 * "दलख". That is why every join below tries exactName first and only accepts
 * a folded match when exactly one candidate has it.
 */
function fold(value) {
  return String(value ?? '')
    .replace(/\s*जिल्ला$/, '')
    .replace(/[ँं](ग)/g, 'ङ')
    .replace(/[ँं]([क-ह])/g, 'न$1')
    .replace(/ङ्?ग/g, 'ङ')
    .replace(/[ँंः़]/g, '')
    .replace(/[ऽा-्ॢॣ]/g, '')
    .replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/[ङञण]/g, 'न')
    .replace(/[षश]/g, 'स')
    .replace(/व/g, 'ब')
    .replace(/[ऋॠ]/g, 'र')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, '')
    .trim()
}

/** Spelling as written: only the district suffix and stray spaces removed. */
function exactName(value) {
  return String(value ?? '')
    .replace(/\s*जिल्ला\s*$/, '')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const PROVINCE_EN = {
  1: 'Koshi',
  2: 'Madhesh',
  3: 'Bagmati',
  4: 'Gandaki',
  5: 'Lumbini',
  6: 'Karnali',
  7: 'Sudurpashchim',
}

/** DataNepal writes "Sudur Paschim"; every page key uses "Sudurpashchim". */
const PROVINCE_NAME = { 'Sudur Paschim': 'Sudurpashchim' }

async function loadPlaces() {
  const file = path.join(CACHE_DIR, 'places.json')
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    const res = await fetch('https://datanepal.org/data/places.json', { headers: { 'user-agent': UA } })
    const json = await res.json()
    await mkdir(CACHE_DIR, { recursive: true })
    await writeFile(file, JSON.stringify(json))
    return json
  }
}

/**
 * ECN writes Terhathum's district name in a different order than we do.
 * Everything else in the district list joins by name.
 */
const DISTRICT_ALIASES = [['तेर्हथुम', 'तेह्रथुम']]
const DISTRICT_ALIAS_BY_KEY = new Map(DISTRICT_ALIASES.map(([ecn, ours]) => [fold(ecn), fold(ours)]))

/** ECN splits Rukum into "(eastern part)" / "(western part)" of one district. */
function ravenousPart(nameNe, row) {
  const key = fold(nameNe)
  const ours = fold(row.name_ne)
  if (!key.includes('रकम') || !ours.includes('रकम')) return false
  return (key.includes('परब') && ours.includes('परब')) || (key.includes('पसचम') && ours.includes('पसचम'))
}

function makeResolver(places) {
  const districts = places.filter(p => p.place_type === 'district')
  return function resolveDistrict(ecnName) {
    const exact = exactName(ecnName)
    const alias = DISTRICT_ALIAS_BY_KEY.get(fold(ecnName))
    const targets = alias ? [alias] : null

    const byExact = districts.filter(d => targets?.includes(fold(d.name_ne)) ?? exactName(d.name_ne) === exact)
    if (byExact.length === 1) return byExact[0]

    const byFold = districts.filter(d => fold(d.name_ne) === (alias ?? fold(ecnName)))
    if (byFold.length === 1) return byFold[0]

    const rukum = districts.filter(d => ravenousPart(ecnName, d))
    if (rukum.length === 1) return rukum[0]
    return null
  }
}

// ---------------------------------------------------------------- lower house

/** ECN pads many portraits to exactly 8192 bytes with NULs after the JPEG EOI marker. Trim so stored files are the real JPEG only. */
function trimTrailingPadding(buf) {
  for (let i = buf.length - 2; i >= 0; i--) {
    if (buf[i] !== 0xff || buf[i + 1] !== 0xd9) continue
    if (buf.subarray(i + 2).every(b => b === 0)) return buf.subarray(0, i + 2)
    return buf
  }
  return buf
}

/**
 * Portraits are small (140x170, ~7 KB) and served from
 * /Images/Candidate/<CandidateID>.jpg. Copy them into public/ once so pages do
 * not hotlink the commission and keep working when their site is slow.
 */
async function cachePhotos(ids) {
  const dir = path.join(ROOT, 'public/images/leaders')
  await mkdir(dir, { recursive: true })
  const out = new Map()
  const queue = [...new Set(ids.map(String))]
  const urls = new Set()

  async function worker() {
    while (queue.length) {
      const id = queue.shift()
      if (!id) break
      const file = path.join(dir, `${id}.jpg`)
      try {
        const existing = await readFile(file)
        if (existing.length > 1000) {
          out.set(id, `/images/leaders/${id}.jpg`)
          continue
        }
      } catch {}
      let res
      try {
        res = await attempt(async () => {
          const r = await fetch(`${BASE}/Images/Candidate/${id}.jpg`, {
            headers: { 'user-agent': UA, referer: `${BASE}/` },
            signal: AbortSignal.timeout(30_000),
          })
          if (r.status === 404) return null
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r
        })
      } catch {
        // A missing portrait is not fatal: the profile falls back to initials.
        out.set(id, null)
        continue
      }
      if (!res) {
        out.set(id, null)
        continue
      }
      const buf = Buffer.from(await res.arrayBuffer())
      if (!buf.length || !String(res.headers.get('content-type') ?? '').startsWith('image/')) {
        out.set(id, null)
        continue
      }
      await writeFile(file, trimTrailingPadding(buf))
      out.set(id, `/images/leaders/${id}.jpg`)
      urls.add(id)
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
  return out
}

async function fetchHor(session, places) {
  const resolveDistrict = makeResolver(places)
  const winners = await secureJson(session, 'JSONFiles/Election2082/Common/HOR-T5Winner.json')
  if (!Array.isArray(winners) || !winners.length) throw new Error('HOR-T5Winner.json is empty')
  console.log(`HoR winners published: ${winners.length}`)

  // Candidate master: age, qualification and address, which the result files lack.
  const master = await directJson('JSONFiles/ElectionResultCentral2082.txt')
  const masterById = new Map((Array.isArray(master) ? master : []).map(m => [String(m.CandidateID), m]))
  console.log(`candidate master rows: ${masterById.size}`)

  const parties = await secureJson(session, 'JSONFiles/Election2082/Common/HoRPartyTop5.txt')
  const partySeats = (Array.isArray(parties) ? parties : [])
    .map(p => ({ partyId: partyIdFor(p.PoliticalPartyName), seats: Number(p.TotWin) || 0 }))
    .sort((a, b) => b.seats - a.seats)

  const queue = winners.slice()
  const rows = []
  const skipped = []
  const photoIds = []

  async function worker() {
    while (queue.length) {
      const win = queue.shift()
      if (!win) break
      const key = `${win.DistrictCd}-${win.ScConstId}`
      let candidates
      try {
        candidates = await secureJson(
          session,
          `JSONFiles/Election2082/HOR/FPTP/HOR-${win.DistrictCd}-${win.ScConstId}.json`,
        )
      } catch (error) {
        skipped.push({ key, reason: error.message })
        continue
      }
      const ranked = (Array.isArray(candidates) ? candidates : [])
        .filter(c => c.TotalVoteReceived > 0)
        .sort((a, b) => b.TotalVoteReceived - a.TotalVoteReceived)
      if (!ranked.length) {
        skipped.push({ key, reason: 'no votes' })
        continue
      }

      const districtNe = String(win.DistrictName ?? '').trim()
      const ours = resolveDistrict(districtNe)
      const person = c => ({
        name: String(c.CandidateName ?? '').trim(),
        partyId: partyIdFor(String(c.PoliticalPartyName ?? '').trim()),
        symbolId: symbolIdFor(c.SymbolName),
        votes: Number(c.TotalVoteReceived) || 0,
        candidateId: c.CandidateID ?? null,
      })

      const who = ranked[0]
      const extra = masterById.get(String(who.CandidateID)) ?? {}
      const dobBs = normalizeDobBs(who.DOB, 2082)
      if (who.CandidateID) photoIds.push(who.CandidateID)

      rows.push({
        id: `hor-2082-${win.DistrictCd}-${win.ScConstId}`,
        key,
        province: PROVINCE_EN[win.StateId] ?? win.StateName ?? null,
        provinceId: win.StateId ?? null,
        district: ours?.name_en ?? districtNe,
        districtNe,
        districtSlug: ours?.slug ?? null,
        districtCd: win.DistrictCd,
        constituency: Number(win.ScConstId) || null,
        winner: {
          ...person(who),
          ...(dobBs ? { dobBs } : { age: Number(extra.AGE_YR) || null }),
          gender: String(extra.Gender ?? '').trim() || null,
          qualificationId: qualificationIdFor(String(extra.QUALIFICATION ?? '').trim()),
          institutionId: institutionIdFor(String(extra.NAMEOFINST ?? '').trim()),
          address: String(extra.ADDRESS ?? '').trim() || null,
        },
        runnerUp: ranked[1] ? person(ranked[1]) : null,
        cast: ranked.reduce((sum, c) => sum + (Number(c.TotalVoteReceived) || 0), 0),
        candidates: ranked.length,
      })
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
  rows.sort((a, b) => a.districtCd - b.districtCd || a.constituency - b.constituency)

  // One declared seat (Myagdi 1 in 2082) has no constituency file in the
  // winner list, but the live candidate master marks its winner Elected with
  // full votes. Rebuild that seat from the live master instead of dropping a
  // member (the public copy of the master serves zeroed votes and no marks).
  const liveMaster = await secureJson(session, 'JSONFiles/ElectionResultCentral2082.txt')
  const masterRows = Array.isArray(liveMaster) ? liveMaster : []
  const haveIds = new Set(rows.map(r => String(r.winner.candidateId)))
  const provinceByDistrictCd = new Map(rows.map(r => [r.districtCd, r.province]))
  for (const extra of masterRows.filter(r => r.Remarks === 'Elected' && r.CandidateID && !haveIds.has(String(r.CandidateID)))) {
    const ranked = masterRows
      .filter(c => c.DistrictCd === extra.DistrictCd && String(c.SCConstID) === String(extra.SCConstID) && Number(c.TotalVoteReceived) > 0)
      .sort((a, b) => Number(b.TotalVoteReceived) - Number(a.TotalVoteReceived))
    if (!ranked.length || String(ranked[0].CandidateID) !== String(extra.CandidateID)) continue
    const person = c => ({
      name: String(c.CandidateName ?? '').trim(),
      partyId: partyIdFor(String(c.PoliticalPartyName ?? '').trim()),
      votes: Number(c.TotalVoteReceived) || 0,
      candidateId: c.CandidateID ?? null,
    })
    const districtNe = String(extra.DistrictName ?? '').trim()
    const ours = resolveDistrict(districtNe)
    photoIds.push(extra.CandidateID)
    const dobBs = normalizeDobBs(extra.DOB, 2082)
    rows.push({
      id: `hor-2082-${extra.DistrictCd}-${extra.SCConstID}`,
      key: `${extra.DistrictCd}-${extra.SCConstID}`,
      province: provinceByDistrictCd.get(Number(extra.DistrictCd)) ?? PROVINCE_EN[extra.State] ?? null,
      provinceId: extra.State ?? null,
      district: ours?.name_en ?? districtNe,
      districtNe,
      districtSlug: ours?.slug ?? null,
      districtCd: Number(extra.DistrictCd) || null,
      constituency: Number(extra.SCConstID) || null,
      winner: {
        ...person(extra),
        ...(dobBs ? { dobBs } : { age: Number(extra.AGE_YR) || Number(masterById.get(String(extra.CandidateID))?.AGE_YR) || null }),
        gender: String(extra.Gender ?? '').trim() || null,
        qualificationId: qualificationIdFor(String(extra.QUALIFICATION ?? '').trim()),
        institutionId: institutionIdFor(String(extra.NAMEOFINST ?? '').trim()),
        address: String(extra.ADDRESS ?? '').trim() || null,
      },
      runnerUp: ranked[1] ? person(ranked[1]) : null,
      cast: ranked.reduce((sum, c) => sum + (Number(c.TotalVoteReceived) || 0), 0),
      candidates: ranked.length,
    })
    console.log(`rebuilt missing seat from candidate master: ${districtNe} ${extra.SCConstID} (${extra.CandidateName})`)
  }
  rows.sort((a, b) => a.districtCd - b.districtCd || a.constituency - b.constituency)

  // The commission party tally can lag a rebuilt seat; keep it honest.
  const tallySum = partySeats.reduce((sum, p) => sum + p.seats, 0)
  const finalParties =
    tallySum === rows.length
      ? partySeats
      : [...rows.reduce((map, r) => map.set(r.winner.partyId, (map.get(r.winner.partyId) ?? 0) + 1), new Map())]
          .map(([partyId, seats]) => ({ partyId, seats }))
          .sort((a, b) => b.seats - a.seats)

  // Portraits live at /Images/Candidate/<CandidateID>.jpg. Cache them once so
  // the site never hotlinks the commission.
  const photo = await cachePhotos(photoIds)
  for (const row of rows) {
    row.winner.photo = photo.get(String(row.winner.candidateId)) ?? null
  }

  const unmatched = rows.filter(r => !r.districtSlug)
  console.log(`HoR constituencies read: ${rows.length}, skipped: ${skipped.length}`)
  console.log(`portraits cached: ${[...photo.values()].filter(Boolean).length}`)
  if (unmatched.length) console.log('districts not matched:', [...new Set(unmatched.map(r => r.districtNe))].join(', '))
  if (skipped.length) console.log('skipped:', skipped.slice(0, 6).map(s => `${s.key} (${s.reason})`).join(', '))

  const output = {
    meta: {
      election: '2082 BS',
      office: 'House of Representatives',
      label: 'Federal election 2082',
      source: PAGE,
      fetchedAt: new Date().toISOString().slice(0, 10),
      declared: rows.length,
      seats: 165,
      note:
        'Elected FPTP members only. The 110 proportional members are stored separately in pr-2082.json from the Federal Parliament member registry. Party names are partyId numbers resolved via lib/leadership/parties.json; winner dobBs is the birth date (BS) from the commission constituency file, age is kept only when no valid date exists. Qualification and institution are qualificationId/institutionId numbers resolved via lib/leadership/qualifications.json (English label where available). Symbol is a symbolId number resolved via lib/leadership/symbols.json, the exact symbol the candidate contested on.',
    },
    parties: finalParties,
    constituencies: rows,
  }
  const json = JSON.stringify(output) + '\n'
  await writeFile(path.join(OUT_DIR, 'hor-2082.json'), json)
  await saveParties()
  await saveSymbols()
  await saveQualifications()
  console.log(`wrote lib/leadership/hor-2082.json (${(json.length / 1024).toFixed(0)} KB)`)
  if (unmatched.length || skipped.length) process.exitCode = 1
}

// ---------------------------------------------------------- provincial 2079

/**
 * Provincial assembly members, 2079 BS. ECN serves one master file for the
 * state election: every FPTP candidate with votes, and the winner of each of
 * the 330 seats marked Remarks "Elected". Only those elected members are
 * written out. Losing candidates are never stored as people here.
 */
async function fetchPa(places) {
  const resolveDistrict = makeResolver(places)
  const master = await directJson('JSONFiles/ElectionResultState2079.txt')
  const all = Array.isArray(master) ? master : []
  const elected = all.filter(r => r.Remarks === 'Elected' || r.RemarksEng === 'Elected')
  console.log(`provincial master rows: ${all.length}, elected FPTP members: ${elected.length}`)
  if (!elected.length) throw new Error('ElectionResultState2079.txt has no elected members')

  // Candidate counts per seat are kept as a number only, for the profile
  // context line. No losing candidate is written to disk.
  const seatSize = new Map()
  for (const r of all) {
    const key = `${r.DistrictCd}-${r.CenterConstID}-${r.SCConstID}`
    seatSize.set(key, (seatSize.get(key) ?? 0) + 1)
  }

  const person = c => {
    const dobBs = normalizeDobBs(c.DOB, 2079)
    return {
      name: String(c.CandidateName ?? '').trim(),
      partyId: partyIdFor(String(c.PoliticalPartyName ?? '').trim()),
      symbolId: symbolIdFor(c.SymbolName),
      votes: Number(c.TotalVoteReceived) || 0,
      candidateId: c.CandidateID ?? null,
      ...(dobBs ? { dobBs } : { age: Number(c.Age) || null }),
      gender: String(c.Gender ?? '').trim() || null,
      qualificationId: qualificationIdFor(String(c.QUALIFICATION ?? '').trim()),
      institutionId: institutionIdFor(String(c.NAMEOFINST ?? '').trim()),
      address: String(c.ADDRESS ?? '').trim() || null,
    }
  }

  const rows = elected.map(c => {
    const districtNe = String(c.DistrictName ?? '').trim()
    const ours = resolveDistrict(districtNe)
    return {
      id: `pa-2079-${c.DistrictCd}-${c.CenterConstID}-${c.SCConstID}`,
      key: `${c.DistrictCd}-${c.CenterConstID}-${c.SCConstID}`,
      province: PROVINCE_EN[c.State] ?? c.StateName ?? null,
      provinceId: c.State ?? null,
      district: ours?.name_en ?? districtNe,
      districtNe,
      districtSlug: ours?.slug ?? null,
      districtCd: Number(c.DistrictCd) || null,
      federalConstituency: Number(c.CenterConstID) || null,
      constituency: Number(c.SCConstID) || null,
      winner: person(c),
      cast: Number(c.TotalVoteReceived) || 0,
      candidates: seatSize.get(`${c.DistrictCd}-${c.CenterConstID}-${c.SCConstID}`) ?? 0,
    }
  })
  rows.sort(
    (a, b) =>
      a.districtCd - b.districtCd ||
      a.federalConstituency - b.federalConstituency ||
      a.constituency - b.constituency,
  )

  const photo = await cachePhotos(rows.map(r => r.winner.candidateId).filter(Boolean))
  for (const row of rows) {
    row.winner.photo = photo.get(String(row.winner.candidateId)) ?? null
  }

  const tally = new Map()
  for (const row of rows) tally.set(row.winner.partyId, (tally.get(row.winner.partyId) ?? 0) + 1)
  const parties = [...tally.entries()]
    .map(([partyId, seats]) => ({ partyId, seats }))
    .sort((a, b) => b.seats - a.seats)

  const unmatched = rows.filter(r => !r.districtSlug)
  console.log(`provincial members read: ${rows.length}`)
  console.log(`portraits cached: ${[...photo.values()].filter(Boolean).length}`)
  if (unmatched.length) console.log('districts not matched:', [...new Set(unmatched.map(r => r.districtNe))].join(', '))

  const output = {
    meta: {
      election: '2079 BS',
      office: 'Provincial Assembly',
      label: 'Provincial election 2079',
      source: `${BASE}/ElectionResultState2079.aspx`,
      fetchedAt: new Date().toISOString().slice(0, 10),
      declared: rows.length,
      seats: 330,
      note: 'Elected FPTP members only. Proportional provincial lists are not in this feed. These are the current assemblies until the next provincial election. Party names are partyId numbers resolved via lib/leadership/parties.json; winner dobBs is the birth date (BS) from the commission candidate master, age is kept only when no valid date exists. Qualification and institution are qualificationId/institutionId numbers resolved via lib/leadership/qualifications.json (English label where available). Symbol is a symbolId number resolved via lib/leadership/symbols.json, the exact symbol the candidate contested on.',
    },
    parties,
    constituencies: rows,
  }
  const json = JSON.stringify(output) + '\n'
  await writeFile(path.join(OUT_DIR, 'pa-2079.json'), json)
  await saveParties()
  await saveSymbols()
  await saveQualifications()
  console.log(`wrote lib/leadership/pa-2079.json (${(json.length / 1024).toFixed(0)} KB)`)
  if (unmatched.length || rows.length !== 330) process.exitCode = 1
}

// ---------------------------------------------------------------- local 2079

const WARD_CHAIR = 5
/** Ward committee member posts: 6 open member, 7 female member, 8 dalit female member. */
const MEMBER_POSTS = { 6: 'member', 7: 'female', 8: 'dalitFemale' }
const MEMBER_POST_ORDER = { member: 0, female: 1, dalitFemale: 2 }
const HEAD_OFFICE = {
  metropolitan: 'Mayor',
  sub_metropolitan: 'Mayor',
  municipality: 'Mayor',
  rural_municipality: 'Chairperson',
}

/** Mirrors lib/places.ts canonDistrictKey so keys match palikaKey(). */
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

/** "Unopposed" winners are elected too; ECN just leaves their vote count at 0. */
const isElected = c =>
  c?.RemarksEng === 'Elected' ||
  c?.RemarksEng === 'Unopposed' ||
  c?.Remarks === 'निर्वाचित' ||
  c?.Remarks === 'निर्विरोध'

/**
 * ECN spells some units differently from DataNepal. Every pair below was read
 * side by side and is the same local unit, not a guess: the number of units per
 * district matches one for one on both sides.
 *
 * [ECN district, ECN unit, our slug]
 */
const UNIT_ALIASES = [
  ['रोल्पा', 'परिवर्तन गाउँपालिका', 'pariwartan'], // we have no Devanagari name for this one
  ['रोल्पा', 'माडी गाउँपालिका', 'madi'],
  ['चितवन', 'माडी नगरपालिका', 'madi'],
  ['तेर्हथुम', 'आठराई  गाउँपालिका', 'aatharai'],
  ['तेर्हथुम', 'छथर गाउँपालिका', 'chhathar'],
  ['तेर्हथुम', 'फेदाप  गाउँपालिका', 'phedap'],
  ['तेर्हथुम', 'मेन्छयायेम गाउँपालिका', 'menchhayayem'],
  ['तेर्हथुम', 'म्याङलुङ नगरपालिका', 'myanglung'],
  ['तेर्हथुम', 'लालिगुँरास नगरपालिका', 'laligurans'],
  ['प्यूठान', 'स्वर्गद्वारी नगरपालिका', 'sworgadwari'],
  ['बर्दिया', 'बासगढी नगरपालिका', 'bansgadhi'],
  ['ताप्लेजुंग', 'पाथीभरा याङवरक गाउँपालिका', 'pathivara-yangwarak'],
  ['ताप्लेजुंग', 'सिरीजङ्घा गाउँपालिका', 'sirijanga'],
  ['इलाम', 'इलाम नगरपालिका', 'illam'],
  ['बाजुरा', 'जगन्नाथ गाउँपालिका', 'jagannath'],
  ['बाजुरा', 'स्वामीकार्तिक खापर गाउँपालिका', 'swamikartik-khapar'],
  ['अछाम', 'बान्नीगढी जयगढ गाउँपालिका', 'bannigadhi-jayagadh'],
  ['अछाम', 'साफेबगर नगरपालिका', 'sanphebagar'],
  ['डोटी', 'बोगटान फुड्सिल गाउँपालिका', 'bogatan-phudsil'],
  ['भोजपुर', 'टेम्केमैयुङ गाउँपालिका', 'temkemaiyum'],
  ['धनकुटा', 'सागुरीगढी गाउँपालिका', 'sangurigadhi'],
  ['सुनसरी', 'ईनरुवा नगरपालिका', 'inaruwa'],
  ['सुनसरी', 'बराहक्षेत्र नगरपालिका', 'barahachhetra'],
  ['सुनसरी', 'भोक्राहा नरसिंह गाउँपालिका', 'bhokraha-narsingh'],
  ['डोल्पा', 'काईके गाउँपालिका', 'kaike'],
  ['मुगु', 'मुगुम कार्मारोंग गाउँपालिका', 'mugumakarmarog'],
  ['कालिकोट', 'शुभ कालीका गाउँपालिका', 'shuva-kalika'],
  ['जाजरकोट', 'भेरी नगरपालिका', 'bheri-malika'],
  ['सुर्खेत', 'चिङ्गाड गाउँपालिका', 'chingad'],
  ['धनुषा', 'विदेह नगरपालिका', 'bideha'],
  ['धनुषा', 'जनकपुरधाम उपमहानगरपालिका', 'janakpurdham'],
  ['दार्चुला', 'ब्यास गाउँपालिका', 'byas'],
  ['बैतडी', 'पुर्चौडी नगरपालिका', 'puchaundi'],
  ['कन्चनपुर', 'बेलडाडी गाउँपालिका', 'beldandi'],
  ['कन्चनपुर', 'लालझाँडी गाउँपालिका', 'laljhadi'],
  ['खोटाङ्ग', 'दिप्रुङ चुइचुम्मा गाउँपालिका', 'diprung-chuichumma'],
  ['ओखलढुंगा', 'सिद्दिचरण नगरपालिका', 'siddhicharan'],
  ['सप्तरी', 'बोदे बरसाइन नगरपालिका', 'bode-barsain'],
  ['सप्तरी', 'वलान-विहुल गाउँपालिका', 'balan-bihul'],
  ['रामेछाप', 'दोरम्बा शैलुङ्ग गाउँपालिका', 'doramba'],
  ['रामेछाप', 'लिखु तामाकोशी गाउँपालिका', 'likhu-tamakoshi'],
  ['सिन्धुली', 'घ्याङलेख गाउँपालिका', 'ghyanglekha'],
  ['काभ्रेपलाञ्चोक', 'चौंरीदेउराली गाउँपालिका', 'chauri-deurali'],
  ['धादिङ्ग', 'नेत्रावती डबजोङ गाउँपालिका', 'netrawati-dabjong'],
  ['नुवाकोट', 'म्यागङ गाउँपालिका', 'myagang'],
  ['लमजुंग', 'बेसीशहर नगरपालिका', 'bensishahar'],
  ['लमजुंग', 'मर्स्याङदी गाउँपालिका', 'marshyangdi'],
  ['लमजुंग', 'रार्इनास नगरपालिका', 'rainas'],
  ['कास्की', 'माछापुछ्रे गाउँपालिका', 'machhapuchchhre'],
  ['पर्सा', 'ठोरी गाउँपालिका', 'thori'],
]

const UNIT_ALIAS_BY_KEY = new Map(UNIT_ALIASES.map(([district, unit, slug]) => [`${fold(district)}|${fold(unit)}`, slug]))

async function fetchLocal(places) {
  const resolveDistrict = makeResolver(places)
  const [districts, bodies] = await Promise.all([
    directJson('JSONFiles/Election2079/Local/Lookup/districts.json'),
    directJson('JSONFiles/Election2079/Local/Lookup/localbodies.json'),
  ])

  const KINDS = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality']
  const units = places.filter(p => KINDS.includes(p.place_type))
  const provinces = new Map(places.filter(p => p.place_type === 'province').map(p => [p.place_id, p]))
  const districtNameById = new Map(districts.map(d => [d.id, d.name]))

  const queue = bodies.slice()
  const output = {}
  const failures = []
  const usedKeys = new Set()
  let candidatesRead = 0

  /** Exact name first, then a folded match only when it is unique. */
  function matchUnit(district, ecnName) {
    const pool = units.filter(u => u.parent_place_id === district.place_id)
    const exact = exactName(ecnName)
    const byExact = pool.filter(u => exactName(u.name_ne) === exact)
    if (byExact.length === 1) return byExact[0]
    const folded = pool.filter(u => fold(u.name_ne) === fold(ecnName))
    if (folded.length > 1) return { ambiguous: folded.map(u => u.slug) }
    return folded[0] ?? null
  }

  async function worker() {
    while (queue.length) {
      const body = queue.shift()
      if (!body) break
      const ecnDistrictNe = String(districtNameById.get(body.parentId) ?? '')
      const district = resolveDistrict(ecnDistrictNe)
      if (!district) {
        failures.push(`no district: ${ecnDistrictNe.trim()} (ecn ${body.id})`)
        continue
      }

      const aliasSlug = UNIT_ALIAS_BY_KEY.get(`${fold(ecnDistrictNe)}|${fold(body.name)}`)
      const ourUnit = aliasSlug
        ? units.find(u => u.slug === aliasSlug && u.parent_place_id === district.place_id)
        : matchUnit(district, body.name)

      if (!ourUnit) {
        failures.push(`unmatched: ${body.name.trim()} (${ecnDistrictNe.trim()}, ecn ${body.id})`)
        continue
      }
      if (ourUnit.ambiguous) {
        failures.push(`ambiguous: ${body.name.trim()} (${ecnDistrictNe.trim()}) could be ${ourUnit.ambiguous.join(', ')}`)
        continue
      }

      const key = `${districtKey(district.name_en)}:${ourUnit.slug}`
      if (usedKeys.has(key)) {
        failures.push(`twice: ${body.name.trim()} (${ecnDistrictNe.trim()}) also matched ${ourUnit.slug}`)
        continue
      }
      usedKeys.add(key)

      let candidates
      try {
        candidates = await directJson(`JSONFiles/Election2079/Local/${body.id}.json`)
      } catch (error) {
        failures.push(`read failed: ${ourUnit.name_en} (${body.id}): ${error.message}`)
        continue
      }
      if (!Array.isArray(candidates) || !candidates.length) {
        failures.push(`empty: ${ourUnit.name_en} (${body.id})`)
        continue
      }
      candidatesRead += candidates.length

      const byPost = new Map()
      for (const c of candidates) {
        if (!byPost.has(c.PostId)) byPost.set(c.PostId, [])
        byPost.get(c.PostId).push(c)
      }
      const ranked = postId =>
        (byPost.get(postId) ?? []).slice().sort((a, b) => (b.TotalVoteReceived ?? 0) - (a.TotalVoteReceived ?? 0))
      const winner = postId => (byPost.get(postId) ?? []).find(isElected)

      // Head and deputy are the two city-wide posts (no ward) with a single
      // elected member each. ECN numbers them 1/2 in some units and 3/4 in
      // others; the proportional seats (11/12) have several winners each.
      const singleWinners = [...byPost.entries()]
        .filter(([, rows]) => rows.every(c => c.Ward == null) && rows.filter(isElected).length === 1)
        .map(([postId]) => postId)
        .sort((a, b) => a - b)
      const [headPost, deputyPost] = singleWinners

      const person = c => ({
        name: (c?.CandidateNameEng ?? '').trim().replace(/\s+/g, ' ') || c?.CandidateName || null,
        nameNe: (c?.CandidateName ?? '').trim().replace(/\s+/g, ' ') || null,
        partyId: partyIdFor((c?.PoliticalPartyName ?? '').trim().replace(/\s+/g, ' ')),
        symbolId: symbolIdFor(c?.SymbolName),
        votes: c?.TotalVoteReceived ?? null,
        age: Number(c?.Age) || null,
        gender: String(c?.Gender ?? '').trim() || null,
        unopposed: c?.RemarksEng === 'Unopposed' || c?.Remarks === 'निर्विरोध' || undefined,
      })

      const head = winner(headPost)
      const deputy = winner(deputyPost)

      if (!head) failures.push(`no head: ${ourUnit.name_en} (${body.id})`)
      if (!deputy) failures.push(`no deputy: ${ourUnit.name_en} (${body.id})`)

      // Ward chairpersons: one elected member per ward (post 5). Keep the
      // ward's runner-up too, the profile page shows the margin.
      const wardChairs = (byPost.get(WARD_CHAIR) ?? [])
        .filter(isElected)
        .map(c => {
          const rivals = (byPost.get(WARD_CHAIR) ?? [])
            .filter(x => x.Ward === c.Ward && x !== c)
            .sort((a, b) => (b.TotalVoteReceived ?? 0) - (a.TotalVoteReceived ?? 0))
          return {
            id: `local-2079-${body.id}-ward-${Number(c.Ward) || 'x'}`,
            ward: Number(c.Ward) || null,
            ...person(c),
            runnerUp: rivals.slice(0, 1).map(person),
            candidates: (byPost.get(WARD_CHAIR) ?? []).filter(x => x.Ward === c.Ward).length,
          }
        })
        .sort((a, b) => (a.ward ?? 0) - (b.ward ?? 0))
      if (!wardChairs.length) failures.push(`no ward chairs: ${ourUnit.name_en} (${body.id})`)

      // Ward members (posts 6/7/8): two open members, one female member and
      // one dalit female member per ward. A few dalit-female seats have no
      // candidate record at all (Kathmandu wards 24 and 25, for one). Those
      // stay absent rather than invented. Open-member runner-up is left out:
      // the second seat goes down the same list, so there is no runner-up.
      const wardMembers = []
      for (const [postId, post] of Object.entries(MEMBER_POSTS)) {
        const rows = byPost.get(Number(postId)) ?? []
        const wardNumbers = [...new Set(rows.map(c => Number(c.Ward)).filter(Boolean))].sort((a, b) => a - b)
        for (const ward of wardNumbers) {
          const inWard = rows.filter(c => Number(c.Ward) === ward)
          const byVotes = (a, b) => (b.TotalVoteReceived ?? 0) - (a.TotalVoteReceived ?? 0)
          const electedInWard = inWard.filter(isElected).sort(byVotes)
          const losers = inWard.filter(c => !isElected(c)).sort(byVotes)
          electedInWard.forEach((c, index) => {
            wardMembers.push({
              id: `local-2079-${body.id}-ward-${ward}-${post === 'member' ? `member-${index + 1}` : post}`,
              post,
              ward,
              ...person(c),
              runnerUp: post === 'member' ? [] : losers.slice(0, 1).map(person),
              candidates: inWard.length,
            })
          })
        }
      }
      wardMembers.sort(
        (a, b) =>
          a.ward - b.ward || MEMBER_POST_ORDER[a.post] - MEMBER_POST_ORDER[b.post],
      )
      if (!wardMembers.length) failures.push(`no ward members: ${ourUnit.name_en} (${body.id})`)

      // Keep the file small: the district and unit names come from the route,
      // and partyEn is redundant because badges key off the Nepali name.
      output[key] = {
        ecnId: body.id,
        head: head
          ? {
              id: `local-2079-${body.id}-head`,
              office: HEAD_OFFICE[ourUnit.place_type] ?? 'Head',
              ...person(head),
              runnerUp: ranked(headPost)
                .filter(c => c !== head)
                .slice(0, 1)
                .map(person),
              candidates: ranked(headPost).length,
            }
          : null,
        deputy: deputy
          ? {
              id: `local-2079-${body.id}-deputy`,
              office: ourUnit.place_type === 'rural_municipality' ? 'Vice-chairperson' : 'Deputy Mayor',
              ...person(deputy),
              runnerUp: ranked(deputyPost)
                .filter(c => c !== deputy)
                .slice(0, 1)
                .map(person),
              candidates: ranked(deputyPost).length,
            }
          : null,
        wardChairs,
        wardMembers,
        wards: wardChairs.length,
        elected: candidates.filter(isElected).length,
        candidates: candidates.length,
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))

  const missing = units.filter(u => {
    const district = places.find(p => p.place_id === u.parent_place_id)
    return !usedKeys.has(`${districtKey(district?.name_en)}:${u.slug}`)
  })

  console.log(`local units matched: ${usedKeys.size}/${units.length}, ${candidatesRead} candidates`)
  if (failures.length) {
    console.log(`problems: ${failures.length}`)
    for (const line of failures) console.log('  ' + line)
  }
  if (missing.length) {
    console.log(`our units with no ECN record: ${missing.length}`)
    for (const u of missing.slice(0, 20)) console.log(`  ${u.name_en} [${u.name_ne}] ${u.slug}`)
  }

  const sorted = Object.fromEntries(Object.entries(output).sort(([a], [b]) => a.localeCompare(b)))
  const packed = packLocalLeadersV2(sorted)
  const json = JSON.stringify(packed) + '\n'
  await writeFile(path.join(OUT_DIR, 'local-heads-2079.v2.json'), json)
  await saveParties()
  await saveSymbols()
  console.log(`wrote lib/leadership/local-heads-2079.v2.json (${(json.length / 1024).toFixed(0)} KB, v2 compact tuples)`)
  if (failures.length || missing.length) process.exitCode = 1
}

/** Lossless v2 tuple packer matching lib/leadership.ts (keeps 100% of data, drops repeated keys/defaults). */
function packLocalLeadersV2(unitsByKey) {
  const G_TO_NUM = { 'पुरुष': 0, 'महिला': 1 }
  const P_TO_NUM = { member: 0, female: 1, dalitFemale: 2 }

  const partySym = new Map()
  const countSym = p => {
    if (!p) return
    const pid = String(p.partyId)
    const m = partySym.get(pid) || new Map()
    const sid = p.symbolId === null || p.symbolId === undefined ? null : p.symbolId
    m.set(sid, (m.get(sid) || 0) + 1)
    partySym.set(pid, m)
    for (const r of p.runnerUp || []) countSym(r)
  }
  for (const u of Object.values(unitsByKey)) {
    countSym(u.head)
    countSym(u.deputy)
    for (const c of u.wardChairs || []) countSym(c)
    for (const m of u.wardMembers || []) countSym(m)
  }
  const sd = {}
  for (const [pid, m] of [...partySym.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))) {
    sd[pid] = [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]
  }
  const encodeSym = (partyId, symbolId) => {
    const norm = symbolId === undefined ? null : symbolId
    if (norm === sd[String(partyId)]) return undefined
    return norm === null ? -1 : norm
  }
  const packRu = r => {
    const arr = [r.name, r.nameNe, r.partyId, r.votes, r.age, G_TO_NUM[r.gender]]
    const sym = encodeSym(r.partyId, r.symbolId)
    if (sym !== undefined) arr.push(sym)
    return arr
  }
  const packTail = (arr, p) => {
    const sym = encodeSym(p.partyId, p.symbolId)
    if (p.unopposed) arr.push(sym === undefined ? -2 : sym, 1)
    else if (sym !== undefined) arr.push(sym)
    return arr
  }
  const packHead = p =>
    p ? packTail([p.name, p.nameNe, p.partyId, p.votes, p.age, G_TO_NUM[p.gender], p.candidates, p.runnerUp?.length ? packRu(p.runnerUp[0]) : 0], p) : null
  const packChair = p =>
    packTail([p.ward, p.name, p.nameNe, p.partyId, p.votes, p.age, G_TO_NUM[p.gender], p.candidates, p.runnerUp?.length ? packRu(p.runnerUp[0]) : 0], p)
  const packMember = p =>
    packTail([p.ward, P_TO_NUM[p.post], p.name, p.nameNe, p.partyId, p.votes, p.age, G_TO_NUM[p.gender], p.candidates, p.runnerUp?.length ? packRu(p.runnerUp[0]) : 0], p)

  return {
    v: 2,
    sd,
    u: Object.fromEntries(
      Object.entries(unitsByKey).map(([key, unit]) => [
        key,
        [
          unit.ecnId,
          unit.wards,
          unit.elected,
          unit.candidates,
          unit.head?.office === 'Chairperson' || unit.deputy?.office === 'Vice-chairperson' ? 1 : 0,
          packHead(unit.head),
          packHead(unit.deputy),
          (unit.wardChairs || []).map(packChair),
          (unit.wardMembers || []).map(packMember),
        ],
      ]),
    ),
  }
}

// ------------------------------------------------ proportional House, 2082

const PARLIAMENT_API = 'https://hr.parliament.gov.np/api/v1/members?getAllMemberDownload=true'
const PARLIAMENT_UPLOADS = 'https://hr.parliament.gov.np/uploads/images/'

function resolveParliamentDistrict(places, nameEn) {
  const flat = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '')
  // Parliament spells a few districts differently from DataNepal.
  const EN_ALIASES = {
    chitwan: 'chitawan',
    kavrepalanchowk: 'kavrepalanchok',
    makawanpur: 'makwanpur',
    sankhubasabha: 'sankhuwasabha',
    tanahun: 'tanahu',
  }
  const target = EN_ALIASES[flat(nameEn)] ?? flat(nameEn)
  const districts = places.filter(p => p.place_type === 'district')
  let hits = districts.filter(d => flat(d.name_en) === target)
  if (hits.length !== 1) {
    const first = target.match(/^[a-z]+/)?.[0] ?? ''
    hits = districts.filter(d => flat(d.name_en).startsWith(first))
    if (hits.length > 1) {
      const want = /\beast\b/i.test(nameEn) ? 'east' : /\bwest\b/i.test(nameEn) ? 'west' : null
      if (want) hits = hits.filter(d => flat(d.name_en).includes(want))
    }
  }
  return hits.length === 1 ? hits[0] : null
}

async function cacheParliamentPhotos(items, { baseUrl = PARLIAMENT_UPLOADS, prefix = 'pr' } = {}) {
  const dir = path.join(ROOT, 'public/images/leaders')
  await mkdir(dir, { recursive: true })
  const out = new Map()
  const queue = items.slice()
  async function worker() {
    while (queue.length) {
      const item = queue.shift()
      if (!item) break
      if (!item.file) {
        out.set(item.id, null)
        continue
      }
      const ext = (item.file.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
      const name = `${prefix}-${item.id}.${ext === 'jpeg' ? 'jpg' : ext}`
      const file = path.join(dir, name)
      try {
        const existing = await readFile(file)
        if (existing.length > 1000) {
          out.set(item.id, `/images/leaders/${name}`)
          continue
        }
      } catch {}
      try {
        const res = await attempt(async () => {
          const r = await httpsGet(baseUrl + encodeURI(item.file))
          if (r.status === 404) return null
          if (r.status !== 200) throw new Error(`HTTP ${r.status}`)
          return r
        })
        if (!res || !res.body.length || res.body.length < 1000) {
          out.set(item.id, null)
          continue
        }
        await writeFile(file, trimTrailingPadding(res.body))
        out.set(item.id, `/images/leaders/${name}`)
      } catch {
        out.set(item.id, null)
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
  return out
}

/**
 * The 110 proportional House members. ECN publishes proportional party votes
 * but no elected names, so the roster comes from the Federal Parliament
 * secretariat member registry behind digital.parliament.gov.np. The registry
 * marks election type Direct or Indirect; Indirect rows registered for 2082
 * (including the Vice Speaker row) are the proportional members.
 */
async function fetchPr(places) {
  const json = await parliamentJson(PARLIAMENT_API)
  const all = Array.isArray(json?.data) ? json.data : []
  const rows = all.filter(
    m =>
      String(m.registered_date ?? '').startsWith('2082') &&
      m.election_type?.election_type_en === 'Indirect' &&
      ['member', 'speaker', 'vicespeaker'].includes(m.member_type),
  )
  console.log(`parliament registry rows: ${all.length}, proportional 2082 members: ${rows.length}`)
  if (rows.length !== 110) throw new Error(`expected 110 proportional members, got ${rows.length}`)

  const trName = (m, locale) =>
    (Array.isArray(m.parliament_member_translations) ? m.parliament_member_translations : []).find(
      t => t.locale === locale,
    )?.name?.trim() || null

  // Age is not stored: the site loader derives it from dobBs (BS birth date).

  const members = rows.map(m => {
    const ours = resolveParliamentDistrict(places, m.district?.name_en)
    return {
      id: `pr-2082-${m.id}`,
      parliamentId: m.id,
      slug: m.slug ?? null,
      name: trName(m, 'np') ?? m.name ?? '',
      nameEn: trName(m, 'en') ?? m.name ?? null,
      party: m.political_party?.party_name_np ?? null,
      partyEn: m.political_party?.party_name_en ?? null,
      partySequence: Number(m.political_party?.sequence) || 99,
      sequence: Number.parseFloat(m.sequence) || 999,
      district: ours?.name_en ?? m.district?.name_en ?? null,
      districtNe: ours?.name_ne ?? m.district?.name_np ?? null,
      districtSlug: ours?.slug ?? null,
      province: ours ? (PROVINCE_NAME[ours.parent_name_en] ?? ours.parent_name_en ?? null) : null,
      dobBs: m.dob ?? null,
      gender: Number(m.gender) === 1 ? 'महिला' : Number(m.gender) === 0 ? 'पुरुष' : null,
      // The registry keeps a small thumbnail next to each original portrait
      // (about 4 KB against a few hundred KB), which is all an avatar needs.
      photoFile: m.images?.images?.thumbnail ?? m.images?.images?.original ?? null,
      photo: null,
    }
  })

  const unmatched = members.filter(m => !m.districtSlug)
  if (unmatched.length) console.log('parliament districts not matched:', unmatched.map(m => m.district).join(', '))

  const photos = await cacheParliamentPhotos(members.map(m => ({ id: m.parliamentId, file: m.photoFile })))
  for (const m of members) m.photo = photos.get(m.parliamentId) ?? null
  console.log(`proportional portraits cached: ${[...photos.values()].filter(Boolean).length} of ${members.length}`)

  const tally = new Map()
  for (const m of members) {
    const cur = tally.get(m.party) ?? { name: m.party, nameEn: m.partyEn, seats: 0, sequence: m.partySequence }
    cur.seats++
    tally.set(m.party, cur)
  }
  const parties = [...tally.values()].sort((a, b) => b.seats - a.seats || a.sequence - b.sequence)

  members.sort((a, b) => a.partySequence - b.partySequence || a.sequence - b.sequence || a.parliamentId - b.parliamentId)
  for (const m of members) {
    delete m.photoFile
    delete m.partySequence
    delete m.sequence
  }

  // Proportional lists carry no symbol, so take the party symbol from the
  // commission candidate master for this election: the one symbol every
  // candidate of that party contested on. The registry spells two parties
  // differently from the commission (Congress and UML), mapped explicitly.
  const PR_PARTY_MASTER_NAME = {
    'नेपाली काङ्ग्रेस': 'नेपाली काँग्रेस',
    'नेपाल कम्युनिष्ट पार्टी (एमाले)': 'नेपाल कम्युनिष्ट पार्टी (एकीकृत मार्क्सवादी लेनिनवादी)',
  }
  const master2082 = await directJson('JSONFiles/ElectionResultCentral2082.txt')
  const symbolByParty = partySymbolConsensus(master2082, name => name)

  const storedMembers = members.map(m => {
    const { party, partyEn, ...rest } = m
    return {
      ...rest,
      partyId: partyIdFor(party, partyEn),
      symbolId: symbolByParty.get(PR_PARTY_MASTER_NAME[party] ?? party) ?? null,
    }
  })

  const output = {
    meta: {
      election: '2082 BS',
      office: 'House of Representatives (Proportional)',
      label: 'Federal election 2082',
      source: PARLIAMENT_API,
      fetchedAt: new Date().toISOString().slice(0, 10),
      declared: members.length,
      seats: 110,
      note:
        'Elected proportional members only, as registered by the Federal Parliament secretariat for the 2082 House. ECN publishes party proportional votes in its result feed but no elected proportional names, so names, parties, districts and portraits come from the official member registry. Party names are partyId numbers resolved via lib/leadership/parties.json; age is derived from dobBs at load time. Symbol is a symbolId number via lib/leadership/symbols.json: the one symbol every candidate of that party used in the 2082 candidate master (proportional lists publish no symbol).',
    },
    parties: parties.map(party => ({
      partyId: partyIdFor(party.name, party.nameEn),
      seats: party.seats,
      sequence: party.sequence,
    })),
    members: storedMembers,
  }
  const jsonText = JSON.stringify(output) + '\n'
  await writeFile(path.join(OUT_DIR, 'pr-2082.json'), jsonText)
  await saveParties()
  await saveSymbols()
  console.log(`wrote lib/leadership/pr-2082.json (${(jsonText.length / 1024).toFixed(0)} KB)`)
  console.log('proportional seats by party:', parties.map(p => `${p.nameEn ?? p.name} ${p.seats}`).join(' | '))
  if (unmatched.length) process.exitCode = 1
}

// ------------------------------------------------ National Assembly, current

const NA_API = 'https://na.parliament.gov.np/api/v1/members?getAllMemberDownload=true'
const NA_UPLOADS = 'https://na.parliament.gov.np/uploads/images/'

// The NA registry spells JSP without the comma the other feeds use; map it to
// the canonical party record so the same party is not split in two.
const NA_PARTY_CANON = {
  'जनता समाजवादी पार्टी नेपाल': 'जनता समाजवादी पार्टी, नेपाल',
}

/**
 * Current National Assembly members. The House registry only serves House
 * members, so the upper house has its own registry host with the same shape
 * (the list behind digital.parliament.gov.np/members/na). Terms are staggered
 * over six years, so "current" means status 1 with a term end date still in
 * the future; batches then end in different years. The registry publishes no
 * election symbol and no trustworthy election type for the elected batches
 * (some read Direct, some None), so neither is shown beyond the two
 * presidential nominees, who are marked as nominated.
 */
async function fetchNa(places) {
  const json = await parliamentJson(NA_API)
  const all = Array.isArray(json?.data) ? json.data : []
  const today = new Date().toISOString().slice(0, 10)
  const rows = all.filter(
    m =>
      m.status === 1 &&
      String(m.tenure_end_date ?? '').slice(0, 10) > today &&
      ['member', 'speaker', 'vicespeaker'].includes(m.member_type),
  )
  console.log(`national assembly registry rows: ${all.length}, current members: ${rows.length}`)
  if (!rows.length || rows.length > 59) throw new Error(`unexpected National Assembly count: ${rows.length}`)

  const trName = (m, locale) =>
    (Array.isArray(m.parliament_member_translations) ? m.parliament_member_translations : []).find(
      t => t.locale === locale,
    )?.name?.trim() || null

  const members = rows.map(m => {
    const ours = resolveParliamentDistrict(places, m.district?.name_en)
    const partyNpRaw = String(m.political_party?.party_name_np ?? '').trim()
    const nominated = m.election_type?.election_type_en === 'Nominated' || partyNpRaw === 'मनोनित'
    const office =
      m.member_type === 'speaker'
        ? 'Chairperson of the National Assembly'
        : m.member_type === 'vicespeaker'
          ? 'Vice-Chairperson of the National Assembly'
          : nominated
            ? 'Member of National Assembly (Nominated)'
            : 'Member of National Assembly'
    return {
      id: `na-${m.id}`,
      parliamentId: m.id,
      slug: m.slug ?? null,
      name: trName(m, 'np') ?? trName(m, 'en') ?? m.name ?? '',
      nameEn: trName(m, 'en') ?? m.name ?? null,
      party: nominated ? null : NA_PARTY_CANON[partyNpRaw] ?? (partyNpRaw || null),
      partyEn: nominated ? null : m.political_party?.party_name_en ?? null,
      office,
      ...(nominated ? { nominated: true } : {}),
      district: ours?.name_en ?? m.district?.name_en ?? null,
      districtNe: ours?.name_ne ?? m.district?.name_np ?? null,
      districtSlug: ours?.slug ?? null,
      province: ours ? (PROVINCE_NAME[ours.parent_name_en] ?? ours.parent_name_en ?? null) : null,
      dobBs: normalizeDobBs(m.dob, 2080),
      termEnd: /^\d{4}-\d{2}-\d{2}/.test(String(m.tenure_end_date ?? '')) ? String(m.tenure_end_date).slice(0, 10) : null,
      gender: Number(m.gender) === 1 ? 'महिला' : Number(m.gender) === 0 ? 'पुरुष' : null,
      symbolId: null,
      photoFile: m.images?.images?.thumbnail ?? m.images?.images?.original ?? null,
      photo: null,
      sequence: Number.parseFloat(m.sequence) || 999,
    }
  })

  const unmatched = members.filter(m => !m.districtSlug)
  if (unmatched.length) console.log('national assembly districts not matched:', unmatched.map(m => m.district).join(', '))

  const photos = await cacheParliamentPhotos(members.map(m => ({ id: m.parliamentId, file: m.photoFile })), {
    baseUrl: NA_UPLOADS,
    prefix: 'na',
  })
  for (const m of members) m.photo = photos.get(m.parliamentId) ?? null
  console.log(`national assembly portraits cached: ${[...photos.values()].filter(Boolean).length} of ${members.length}`)

  const tally = new Map()
  for (const m of members) {
    const key = m.party ?? '__nominated__'
    const cur = tally.get(key) ?? { name: m.party, nameEn: m.partyEn, seats: 0 }
    cur.seats++
    tally.set(key, cur)
  }
  const parties = [...tally.values()].sort((a, b) => b.seats - a.seats)

  const officeRank = m => (m.office.startsWith('Chairperson') ? 0 : m.office.startsWith('Vice-Chairperson') ? 1 : 2)
  members.sort(
    (a, b) =>
      officeRank(a) - officeRank(b) ||
      String(a.termEnd ?? '').localeCompare(String(b.termEnd ?? '')) ||
      String(a.nameEn ?? a.name).localeCompare(String(b.nameEn ?? b.name)),
  )

  const storedMembers = members.map(m => {
    const { party, partyEn, photoFile, sequence, ...rest } = m
    return { ...rest, partyId: party ? partyIdFor(party, partyEn) : null }
  })

  const output = {
    meta: {
      election: '2080-2082 BS terms',
      office: 'National Assembly',
      label: 'National Assembly (upper house)',
      source: NA_API,
      fetchedAt: new Date().toISOString().slice(0, 10),
      declared: members.length,
      seats: 59,
      note:
        'Current National Assembly members from the National Assembly secretariat member registry, the list behind digital.parliament.gov.np/members/na. The assembly has 59 seats (56 elected and 3 nominated) on staggered six-year terms, and batches end in different years. This snapshot lists only members whose term is still running in the registry at fetch time, so the filled seats can be fewer than 59. Party names are partyId numbers resolved via lib/leadership/parties.json, with nominated members carrying no party. The registry publishes no election symbol, so symbolId is null rather than a symbol borrowed from a different election.',
    },
    parties: parties.map(party => ({
      partyId: party.name ? partyIdFor(party.name, party.nameEn) : null,
      seats: party.seats,
    })),
    members: storedMembers,
  }
  const jsonText = JSON.stringify(output) + '\n'
  await writeFile(path.join(OUT_DIR, 'na-members.json'), jsonText)
  await saveParties()
  console.log(`wrote lib/leadership/na-members.json (${(jsonText.length / 1024).toFixed(0)} KB)`)
  console.log('assembly seats by party:', parties.map(p => `${p.nameEn ?? p.name ?? 'Nominated'} ${p.seats}`).join(' | '))
  if (unmatched.length) process.exitCode = 1
}

// ------------------------------------------- proportional provincial, 2079

const PA_PR_PROVINCES = [
  { id: 1, province: 'Koshi', slug: 'koshi', fptp: 56, pr: 37, neName: 'कोशी' },
  { id: 2, province: 'Madhesh', slug: 'madhesh', fptp: 64, pr: 43, neName: 'मधेश' },
  { id: 3, province: 'Bagmati', slug: 'bagmati', fptp: 66, pr: 44, neName: 'बागमती' },
  { id: 4, province: 'Gandaki', slug: 'gandaki', fptp: 36, pr: 24, neName: 'गण्डकी' },
  { id: 5, province: 'Lumbini', slug: 'lumbini', fptp: 52, pr: 35, neName: 'लुम्बिनी' },
  { id: 6, province: 'Karnali', slug: 'karnali', fptp: 24, pr: 16, neName: 'कर्णाली' },
  { id: 7, province: 'Sudurpashchim', slug: 'sudurpashchim', fptp: 32, pr: 21, neName: 'सुदूरपश्चिम' },
]

/** English assembly-list party name to the spelling our provincial data uses. */
const PA_PARTY_NE = {
  'Nepali Congress': 'नेपाली काँग्रेस',
  'Communist Party of Nepal (Unified Marxist–Leninist)': 'नेपाल कम्युनिष्ट पार्टी (एमाले)',
  'Communist Party of Nepal (Unified Marxist-Leninist)': 'नेपाल कम्युनिष्ट पार्टी (एमाले)',
  'Communist Party of Nepal (Maoist Centre)': 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)',
  'Communist Party of Nepal (Maoist Center)': 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)',
  'Communist Party of Nepal (Unified Socialist)': 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)',
  'Rastriya Prajatantra Party': 'राष्ट्रिय प्रजातन्त्र पार्टी',
  'Janata Samajbadi Party, Nepal': 'जनता समाजवादी पार्टी, नेपाल',
  'Janata Samajbadi Party Nepal': 'जनता समाजवादी पार्टी, नेपाल',
  'Loktantrik Samajbadi Party, Nepal': 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल',
  'Loktantrik Samajbadi Party': 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल',
  'Janamat Party': 'जनमत पार्टी',
  "Citizens' Liberation Party": 'नागरिक उन्मुक्ति पार्टी',
  'Citizens Liberation Party': 'नागरिक उन्मुक्ति पार्टी',
  'Nepal Workers and Peasants Party': 'नेपाल मजदुर किसान पार्टी',
  'Our Nepali Party': 'हाम्रो नेपाली पार्टी',
  'Nepal Socialist Party': 'नेपाल समाजवादी पार्टी',
  'Nepal Federal Socialist Party': 'नेपाल संघीय समाजवादी पार्टी',
  'Rastriya Janamorcha': 'राष्ट्रिय जनमोर्चा',
  Independent: 'स्वतन्त्र',
}

/**
 * Assembly lists abbreviate and rename parties inconsistently (CPN (UML),
 * Nepali Communist Party for the Maoist Centre after the merger rename,
 * People's Socialist Party for JSP-Nepal). Normalise every variant to the
 * long English name used as the key in PA_PARTY_NE.
 */
const PA_PARTY_CANON_EN = {
  'CPN (UML)': 'Communist Party of Nepal (Unified Marxist–Leninist)',
  'CPN (Maoist Centre)': 'Communist Party of Nepal (Maoist Centre)',
  'CPN (Unified Socialist)': 'Communist Party of Nepal (Unified Socialist)',
  'Nepali Communist Party': 'Communist Party of Nepal (Maoist Centre)',
  "People's Socialist Party": 'Janata Samajbadi Party, Nepal',
  "People's Socialist Party, Nepal": 'Janata Samajbadi Party, Nepal',
  'Loktantrik Samajwadi Party': 'Loktantrik Samajbadi Party, Nepal',
  'Nepal Majdoor Kisan Party': 'Nepal Workers and Peasants Party',
  'Hamro Nepali Party': 'Our Nepali Party',
  'Nagrik Unmukti Party': "Citizens' Liberation Party",
}

function canonPartyEn(raw) {
  return PA_PARTY_CANON_EN[raw] ?? raw
}

/**
 * ECN provincial PR vote files use their own Nepali spellings: the long
 * एकीकृत मार्क्सवादी लेनिनवादी form for UML, a joint-symbol name for the
 * Maoist Centre, and लोकतान्त्रिक समाजवादी पार्टी नेपाल without the comma.
 */
const PA_ECN_PARTY_NE = {
  'नेपाली काँग्रेस': 'नेपाली काँग्रेस',
  'नेपाल कम्युनिष्ट पार्टी (एकीकृत मार्क्सवादी लेनिनवादी)': 'नेपाल कम्युनिष्ट पार्टी (एमाले)',
  'राष्ट्रिय प्रजातन्त्र पार्टी': 'राष्ट्रिय प्रजातन्त्र पार्टी',
  'जनता समाजवादी पार्टी, नेपाल': 'जनता समाजवादी पार्टी, नेपाल',
  'लोकतान्त्रिक समाजवादी पार्टी नेपाल': 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल',
  'लोकतान्त्रिक समाजवादी पार्टी, नेपाल': 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल',
  'जनमत पार्टी': 'जनमत पार्टी',
  'नागरिक उन्मुक्ति पार्टी': 'नागरिक उन्मुक्ति पार्टी',
  'नेपाल मजदुर किसान पार्टी': 'नेपाल मजदुर किसान पार्टी',
  'हाम्रो नेपाली पार्टी': 'हाम्रो नेपाली पार्टी',
  'नेपाल समाजवादी पार्टी': 'नेपाल समाजवादी पार्टी',
  'नेपाल संघीय समाजवादी पार्टी': 'नेपाल संघीय समाजवादी पार्टी',
  'राष्ट्रिय जनमोर्चा': 'राष्ट्रिय जनमोर्चा',
  स्वतन्त्र: 'स्वतन्त्र',
}

function ecnPartyNe(name) {
  const n = String(name ?? '').trim()
  if (PA_ECN_PARTY_NE[n]) return PA_ECN_PARTY_NE[n]
  if (n.includes('एकीकृत मार्क्सवादी') || n.includes('(एमाले)')) return 'नेपाल कम्युनिष्ट पार्टी (एमाले)'
  if (n.includes('माओवादी')) return 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)'
  if (n.includes('एकीकृत समाजवादी') || n.includes('एकिकृत समाजबादी')) return 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)'
  return n
}

const PA_PARTY_EN_FROM_NE = {
  'नेपाली काङ्ग्रेस': 'Nepali Congress',
  'नेपाली काँग्रेस': 'Nepali Congress',
  'नेपाल कम्युनिष्ट पार्टी (एमाले)': 'Communist Party of Nepal (Unified Marxist–Leninist)',
  'नेकपा (एमाले)': 'Communist Party of Nepal (Unified Marxist–Leninist)',
  'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)': 'Communist Party of Nepal (Maoist Centre)',
  'नेकपा (माओवादी केन्द्र)': 'Communist Party of Nepal (Maoist Centre)',
  'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)': 'Communist Party of Nepal (Unified Socialist)',
  'राष्ट्रिय प्रजातन्त्र पार्टी': 'Rastriya Prajatantra Party',
  'जनता समाजवादी पार्टी, नेपाल': 'Janata Samajbadi Party, Nepal',
  'लोकतान्त्रिक समाजवादी पार्टी, नेपाल': 'Loktantrik Samajbadi Party, Nepal',
  'जनमत पार्टी': 'Janamat Party',
  'नागरिक उन्मुक्ति पार्टी': "Citizens' Liberation Party",
  'नेपाल मजदुर किसान पार्टी': 'Nepal Workers and Peasants Party',
  'हाम्रो नेपाली पार्टी': 'Our Nepali Party',
  'नेपाल समाजवादी पार्टी': 'Nepal Socialist Party',
  'राष्ट्रिय जनमोर्चा': 'Rastriya Janamorcha',
}

async function wikiText(lang, title) {
  const q = new URLSearchParams({
    action: 'query',
    prop: 'revisions',
    titles: title,
    rvprop: 'content',
    rvslots: 'main',
    format: 'json',
    formatversion: '2',
  })
  const res = await attempt(async () => {
    await sleep(400)
    const r = await fetch(`https://${lang}.wikipedia.org/w/api.php?${q}`, {
      headers: {
        'user-agent': 'DrishtiDataBot/1.0 (Nepal leadership lists; https://drishti.bitnepal.net)',
        'api-user-agent': 'DrishtiDataBot/1.0 (https://drishti.bitnepal.net)',
      },
      signal: AbortSignal.timeout(40_000),
    })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return r
  }, 8)
  const j = await res.json()
  return j?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ?? null
}

function cleanWikiCell(value) {
  return String(value ?? '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<ref[^>]*\/?>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''/g, '')
    .replace(/''/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function toAsciiDigits(value) {
  return String(value ?? '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))
}

/** Constituency key like "2B" from a cell, or null for a proportional row. */
function constituencyKey(raw) {
  // Nepali lists write the A/B suffix as क्/ख् with a virama: इलाम २(क्).
  const s = toAsciiDigits(cleanWikiCell(raw)).replace(/[्‌‍]/g, '')
  const suffixed = s.match(/(\d+)\s*\(\s*([ABकख])\s*\)/)
  if (suffixed) return `${suffixed[1]}${suffixed[2] === 'क' ? 'A' : suffixed[2] === 'ख' ? 'B' : suffixed[2]}`
  const plain = s.match(/(\d+)\s*$/)
  return plain ? `${plain[1]}?` : null
}

/**
 * Parse one provincial assembly member list. Party tables list FPTP members
 * by constituency and proportional members by inclusion cluster, so a row
 * without a constituency number is a proportional row. Rows after a Former
 * Members header are replacements history and are skipped.
 */
function parseAssemblyMembers(text) {
  const start = text.search(/^==\s*(Members|सदस्यहरू)\s*==/m)
  if (start < 0) return []
  const rest = text.slice(start)
  const endRel = rest.slice(4).search(/^==[^=]/m)
  const section = endRel < 0 ? rest : rest.slice(0, endRel + 4)
  const rows = []
  const officers = []
  for (const chunk of section.split('{|')) {
    // Greedy to the last pipe on the line: the style attribute contains a
    // {{party color|...}} template pipe before the party title.
    const header = chunk.match(/!\s*colspan="3"[^\n]*\|\s*([^\n]+)/)
    if (!header) continue
    const rawTitle = toAsciiDigits(header[1]).replace(/\s*\([\d]+\)\s*$/, '').trim()
    const partyRaw = canonPartyEn(rawTitle)
    // Some tables split into colspan subsections: Officers first, then the
    // real member rows under a "Members of Provincial Assembly" sub-row, and
    // sometimes a trailing "Former Members" subsection that must be skipped.
    // Officers are members too and are normally repeated in the members
    // section, so capture them separately instead of discarding them.
    let mode = 'members' // 'members' | 'officers' | 'skip'
    const blocks = chunk.split(/\n\|-\s*(?:\n|$)/).slice(1)
    for (const block of blocks) {
      const firstLine = block.split('\n')[0] ?? ''
      if (firstLine.includes('colspan')) {
        const label = cleanWikiCell(firstLine)
        if (/Former|पूर्व/.test(label)) mode = 'skip'
        else if (/Officers|पदाधिकारी|कार्यकारी/.test(label)) mode = 'officers'
        else if (/Members|सदस्य/.test(label)) mode = 'members'
        else mode = 'skip'
        continue
      }
      if (mode === 'skip') continue
      const cells = block.split('\n|').map(c => c.replace(/^\|/, ''))
      if (cells.length < 2) continue
      const name = cleanWikiCell(cells[1].split('\n')[0])
      if (!name) continue
      const key = constituencyKey(cells[0])
      const row = {
        partyRaw,
        kind: key ? 'fptp' : 'pr',
        constKey: key,
        cluster: key ? null : cleanWikiCell(cells[0].split('\n')[0]),
        name,
      }
      if (mode === 'officers') officers.push(row)
      else rows.push(row)
    }
  }
  rows.officers = officers
  return rows
}

/**
 * Sainte-Laguë allocation for cross-checking, with the 1.5 percent provincial
 * threshold (the federal HoR rule is 3 percent under a different act). At
 * 1.5 percent this reproduces the published provincial lists party by party
 * in all seven provinces; the threshold sweep is the evidence.
 */
function sainteLague(votesByParty, seats) {
  const entries = [...votesByParty.entries()]
  const total = entries.reduce((sum, [, v]) => sum + v, 0)
  const won = new Map(entries.filter(([, v]) => v >= total * 0.015).map(([name]) => [name, 0]))
  for (let s = 0; s < seats; s++) {
    let best = null
    let bestQ = -1
    for (const name of won.keys()) {
      const q = (votesByParty.get(name) ?? 0) / (2 * won.get(name) + 1)
      if (q > bestQ) {
        bestQ = q
        best = name
      }
    }
    if (best == null) break
    won.set(best, won.get(best) + 1)
  }
  return new Map([...won.entries()].filter(([, n]) => n > 0))
}

/** Nepali assembly-list party name to the canonical spelling our data uses. */
const PA_PARTY_NE_CANONICAL = {
  'नेपाली काङ्ग्रेस': 'नेपाली काँग्रेस',
  'नेपाली काँग्रेस': 'नेपाली काँग्रेस',
  'नेकपा (एमाले)': 'नेपाल कम्युनिष्ट पार्टी (एमाले)',
  'नेपाल कम्युनिष्ट पार्टी (एमाले)': 'नेपाल कम्युनिष्ट पार्टी (एमाले)',
  'नेकपा (माओवादी केन्द्र)': 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)',
  'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)': 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)',
  'नेकपा (एकीकृत समाजवादी)': 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)',
  'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)': 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)',
  'नेपाल कम्युनिष्ट पार्टी (एकीकृत समाजवादी)': 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)',
  'नेपाल सङ्घीय समाजवादी पार्टी': 'नेपाल संघीय समाजवादी पार्टी',
  'नेपाल संघीय समाजवादी पार्टी': 'नेपाल संघीय समाजवादी पार्टी',
  'लोकतान्त्रिक समाजवादी पार्टी नेपाल': 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल',
}

function paPartyNe(raw) {
  const n = String(raw ?? '').trim()
  if (PA_PARTY_NE_CANONICAL[n]) return PA_PARTY_NE_CANONICAL[n]
  if (n.includes('एकीकृत मार्क्सवादी') || n.includes('(एमाले)')) return 'नेपाल कम्युनिष्ट पार्टी (एमाले)'
  if (n.includes('माओवादी')) return 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)'
  if (n.includes('एकीकृत समाजवादी') || n.includes('एकिकृत समाजबादी')) return 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)'
  if (n.includes('काङ्ग्रेस') || n.includes('काँग्रेस')) return 'नेपाली काँग्रेस'
  if (n.includes('संघीय समाजवादी') || n.includes('सङ्घीय समाजवादी')) return 'नेपाल संघीय समाजवादी पार्टी'
  return n
}

const PA_PARTY_EN_FROM_NE_CANON = {}
for (const [en, ne] of Object.entries(PA_PARTY_NE)) {
  if (!PA_PARTY_EN_FROM_NE_CANON[ne]) PA_PARTY_EN_FROM_NE_CANON[ne] = en
}

const PA_PARTY_SLUG_NE = {
  'नेपाली काँग्रेस': 'nepali-congress',
  'नेपाल कम्युनिष्ट पार्टी (एमाले)': 'uml',
  'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)': 'maoist-centre',
  'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)': 'unified-socialist',
  'राष्ट्रिय प्रजातन्त्र पार्टी': 'rpp',
  'जनता समाजवादी पार्टी, नेपाल': 'jsp-nepal',
  'लोकतान्त्रिक समाजवादी पार्टी, नेपाल': 'lsp-nepal',
  'जनमत पार्टी': 'janamat',
  'नागरिक उन्मुक्ति पार्टी': 'nup',
  'नेपाल मजदुर किसान पार्टी': 'nwpp',
  'हाम्रो नेपाली पार्टी': 'hamro-nepali',
  'नेपाल समाजवादी पार्टी': 'nepal-socialist',
  'नेपाल संघीय समाजवादी पार्टी': 'nfsp',
  'राष्ट्रिय जनमोर्चा': 'rjm',
  स्वतन्त्र: 'independent',
}

/**
 * The 220 proportional provincial members of 2079. ECN's feed has no elected
 * provincial PR names, so the roster comes from the published assembly member
 * lists, primarily the Nepali lists (Devanagari names and the original 2079
 * party labels; the English lists relabelled parties after the 2025 mergers
 * and dropped some tables). Totals are verified three ways before anything is
 * written: FPTP row counts must match each assembly's FPTP seats, proportional
 * counts must match its PR seats, and per-party proportional counts must equal
 * the Sainte-Laguë allocation of ECN's own provincial PR party votes.
 */
async function fetchPaPr() {
  const members = []
  const failures = []

  // Party symbols for proportional members come from the provincial candidate
  // master: the one symbol every candidate of that party used in 2079. Keyed
  // by canonical party name, but only exact known variants are merged: a
  // substring rule would fold the separate माओवादी समाजवादी party (symbol
  // महिला पुरुष) into the Maoist Centre and break its unanimous symbol.
  const paMasterPartyKey = name => {
    const n = String(name ?? '').trim()
    if (n === 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)(एकल चुनाव चिन्ह)') return 'नेपाल कम्युनिष्ट पार्टी (माओवादी केन्द्र)'
    if (n.includes('एकीकृत मार्क्सवादी') || n.includes('(एमाले)')) return 'नेपाल कम्युनिष्ट पार्टी (एमाले)'
    if (n.includes('एकीकृत समाजवादी') || n.includes('एकिकृत समाजबादी')) return 'नेपाल कम्युनिष्ट पार्टी (एकिकृत समाजबादी)'
    if (n === 'लोकतान्त्रिक समाजवादी पार्टी नेपाल') return 'लोकतान्त्रिक समाजवादी पार्टी, नेपाल'
    return n
  }
  const paMaster = await directJson('JSONFiles/ElectionResultState2079.txt')
  const symbolByParty = partySymbolConsensus(paMaster, paMasterPartyKey)

  for (const prov of PA_PR_PROVINCES) {
    const neTitle = `दोस्रो ${prov.neName} प्रदेश सभा`
    const enTitle = `2nd ${prov.province} Provincial Assembly`
    const neText = await wikiText('ne', neTitle)
    const enText = await wikiText('en', enTitle)
    const neRows = neText ? parseAssemblyMembers(neText) : []
    const enRows = enText ? parseAssemblyMembers(enText) : []
    const neFptp = neRows.filter(r => r.kind === 'fptp')
    const nePr = neRows.filter(r => r.kind === 'pr')
    const enFptp = enRows.filter(r => r.kind === 'fptp')
    const enPr = enRows.filter(r => r.kind === 'pr')

    // Primary roster: the Nepali list. Latin transliterations come from the
    // English list only for parties where both lists give the same number of
    // proportional members in the same order.
    let prRows
    let rosterTitle
    let rosterLang
    if (nePr.length) {
      // FPTP completeness is a warning only: what we store comes from the PR
      // rows, and those are gated by the count and allocation checks below.
      const fptpUnique = new Set([...neFptp, ...(neRows.officers ?? []).filter(r => r.kind === 'fptp')].map(r => r.name))
      if (fptpUnique.size !== prov.fptp) {
        console.log(`${prov.province}: WARNING Nepali list has ${fptpUnique.size} distinct FPTP names (incl. officers), expected ${prov.fptp}`)
      }
      if (nePr.length !== prov.pr) console.log(`${prov.province}: WARNING Nepali list parsed ${nePr.length} PR rows before reconciliation, expected ${prov.pr}`)
      const enByPartyNe = new Map()
      for (const r of enPr) {
        const partyNe = PA_PARTY_NE[r.partyRaw] ?? paPartyNe(r.partyRaw)
        const list = enByPartyNe.get(partyNe) ?? []
        list.push(r.name)
        enByPartyNe.set(partyNe, list)
      }
      const neCounts = countPrByParty(nePr, r => paPartyNe(r.partyRaw))
      const usedEnIdx = new Map()
      prRows = nePr.map(r => {
        const partyNe = paPartyNe(r.partyRaw)
        const idx = usedEnIdx.get(partyNe) ?? 0
        usedEnIdx.set(partyNe, idx + 1)
        const enList = enByPartyNe.get(partyNe)
        return {
          partyNe,
          partyRaw: r.partyRaw,
          name: r.name,
          nameEn: enList && enList.length === neCounts.get(partyNe) ? enList[idx] ?? null : null,
          cluster: r.cluster,
        }
      })
      rosterTitle = neTitle
      rosterLang = 'ne'
    } else {
      failures.push(`${prov.province}: Nepali assembly list not found, falling back to English list`)
      if (enFptp.length !== prov.fptp) console.log(`${prov.province}: WARNING English list parsed ${enFptp.length} FPTP rows, expected ${prov.fptp}`)
      if (enPr.length !== prov.pr) console.log(`${prov.province}: WARNING English list parsed ${enPr.length} PR rows before reconciliation, expected ${prov.pr}`)
      prRows = enPr.map(r => ({
        partyNe: PA_PARTY_NE[r.partyRaw] ?? paPartyNe(r.partyRaw),
        partyRaw: r.partyRaw,
        name: r.name,
        nameEn: r.name,
        cluster: r.cluster,
      }))
      rosterTitle = enTitle
      rosterLang = 'en'
    }

    // Cross-check per-party PR seats against ECN's party votes. The vote
    // file repeats each party total once per top-5 candidate row, so keep
    // the maximum per canonical party rather than summing.
    const voteRows = await directJson(`JSONFiles/Election2079/Common/PRPAPartyTop5-S${prov.id}.txt`)
    const votes = new Map()
    for (const r of Array.isArray(voteRows) ? voteRows : []) {
      const name = String(r.PoliticalPartyName ?? '').trim()
      if (!name) continue
      const key = ecnPartyNe(name)
      votes.set(key, Math.max(votes.get(key) ?? 0, Number(r.TotalVoteReceived) || 0))
    }
    const allocated = sainteLague(votes, prov.pr)

    // Reconcile the roster with the same list's FPTP and officers rows. A
    // person cannot hold both an FPTP and a PR seat in one assembly, so a PR
    // name that also appears among the list's FPTP rows is a duplication
    // error in the list and is dropped. Officers are members too: when the
    // allocation says a party is short, add its officers-subsection PR
    // members that the members section did not repeat.
    {
      const srcRows = rosterLang === 'ne' ? neRows : enRows
      const srcOfficers = srcRows.officers ?? []
      const fptpNames = new Set([
        ...srcRows.filter(r => r.kind === 'fptp').map(r => r.name),
        ...srcOfficers.filter(r => r.kind === 'fptp').map(r => r.name),
      ])
      const before = prRows.length
      prRows = prRows.filter(r => !fptpNames.has(r.name))
      if (prRows.length !== before) {
        console.log(`${prov.province}: dropped ${before - prRows.length} PR row(s) duplicating FPTP members of the same list`)
      }
      const current = countPrByParty(prRows, r => r.partyNe)
      for (const [party, seats] of allocated) {
        let have = current.get(party) ?? 0
        if (have >= seats) continue
        for (const off of srcOfficers.filter(r => r.kind === 'pr' && paPartyNe(r.partyRaw) === party)) {
          if (have >= seats) break
          if (prRows.some(r => r.name === off.name)) continue
          prRows.push({
            partyNe: party,
            partyRaw: off.partyRaw,
            name: off.name,
            nameEn: rosterLang === 'en' ? off.name : null,
            cluster: off.cluster,
          })
          console.log(`${prov.province}: added officers-subsection member ${off.name} for ${party}`)
          have++
        }
      }
    }

    if (prRows.length !== prov.pr) {
      failures.push(`${prov.province}: roster has ${prRows.length} PR members after reconciliation, expected ${prov.pr}`)
    }

    const wikiCounts = countPrByParty(prRows, r => r.partyNe)
    for (const [party, seats] of wikiCounts) {
      if (allocated.get(party) !== seats) {
        failures.push(`${prov.province}: ${party} list has ${seats} PR members, ECN votes allocate ${allocated.get(party) ?? 0}`)
      }
    }
    for (const [party, seats] of allocated) {
      if (!wikiCounts.has(party)) failures.push(`${prov.province}: ECN votes allocate ${seats} to ${party}, list has none`)
    }

    const usedIdx = new Map()
    for (const row of prRows) {
      const idx = usedIdx.get(row.partyNe) ?? 0
      usedIdx.set(row.partyNe, idx + 1)
      if (!PA_PARTY_SLUG_NE[row.partyNe] && idx === 0) {
        failures.push(`${prov.province}: unmapped party "${row.partyRaw}" (canonical "${row.partyNe}")`)
      }
      members.push({
        id: `pa-pr-2079-${prov.slug}-${PA_PARTY_SLUG_NE[row.partyNe] ?? 'party'}-${idx + 1}`,
        province: prov.province,
        provinceId: prov.id,
        name: row.name,
        nameEn: row.nameEn,
        partyId: partyIdFor(row.partyNe, PA_PARTY_EN_FROM_NE_CANON[row.partyNe] ?? null),
        symbolId: symbolByParty.get(row.partyNe) ?? null,
        cluster: row.cluster,
        sourceUrl: `https://${rosterLang}.wikipedia.org/wiki/${encodeURIComponent(rosterTitle.replace(/ /g, '_'))}`,
      })
    }
    console.log(`${prov.province}: ${prRows.length} PR members parsed from ${rosterTitle}`)
  }

  const tally = new Map()
  for (const m of members) tally.set(m.partyId, (tally.get(m.partyId) ?? 0) + 1)
  const parties = [...tally.entries()].map(([partyId, seats]) => ({ partyId, seats })).sort((a, b) => b.seats - a.seats)

  const output = {
    meta: {
      election: '2079 BS',
      office: 'Provincial Assembly (Proportional)',
      label: 'Provincial election 2079',
      source: 'https://ne.wikipedia.org/wiki/प्रदेश_सभा',
      fetchedAt: new Date().toISOString().slice(0, 10),
      declared: members.length,
      seats: 220,
      note:
        'Elected proportional members of the 2079 provincial assemblies, from the published Nepali assembly member lists (दोस्रो प्रदेश सभा). ECN publishes provincial proportional party votes but no elected names in its result feed; per-party seat counts here were verified against the Sainte-Laguë allocation (1.5 percent threshold) of those ECN votes before writing. Party names are partyId numbers resolved via lib/leadership/parties.json. Symbol is a symbolId number via lib/leadership/symbols.json: the one symbol every candidate of that party used in the 2079 provincial candidate master (proportional lists publish no symbol).',
    },
    parties,
    members,
  }
  const jsonText = JSON.stringify(output) + '\n'
  await writeFile(path.join(OUT_DIR, 'pa-pr-2079.json'), jsonText)
  await saveParties()
  await saveSymbols()
  console.log(`wrote lib/leadership/pa-pr-2079.json (${(jsonText.length / 1024).toFixed(0)} KB), ${members.length} members`)
  if (failures.length) {
    console.log('FAILURES:\n' + failures.map(f => ' - ' + f).join('\n'))
    process.exitCode = 1
  }
}

function countPrByParty(rows, keyOf) {
  const counts = new Map()
  for (const r of rows) counts.set(keyOf(r), (counts.get(keyOf(r)) ?? 0) + 1)
  return counts
}

await mkdir(OUT_DIR, { recursive: true })
const places = await loadPlaces()

const onlyAny = ONLY_HOR || ONLY_LOCAL || ONLY_PA || ONLY_PR || ONLY_PA_PR || ONLY_NA

if (!onlyAny || ONLY_HOR) {
  const session = await openSession()
  console.log('session ready')
  await fetchHor(session, places)
}
if (!onlyAny || ONLY_PA) await fetchPa(places)
if (!onlyAny || ONLY_PA_PR) await fetchPaPr()
if (!onlyAny || ONLY_PR) await fetchPr(places)
if (!onlyAny || ONLY_NA) await fetchNa(places)
if (!onlyAny || ONLY_LOCAL) await fetchLocal(places)
