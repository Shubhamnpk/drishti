// Elected representatives, from the Election Commission's own result feed.
//
// Data is written by `scripts/fetch-ecn-leadership.mjs`; this module only reads
// it. Everything here is client-safe (plain JSON imports, no fetch).
//
// Coverage notes:
//  - House of Representatives 2082: all 275 seats. 165 FPTP from ECN (one seat
//    rebuilt from the live candidate master) plus 110 proportional members
//    from the Federal Parliament secretariat registry, since ECN publishes
//    proportional party votes but no elected proportional names.
//  - National Assembly: the current members whose staggered terms are still
//    running, from the National Assembly secretariat registry (na-members.json).
//    The registry publishes no election symbol, so those records carry none.
//  - Provincial assemblies 2079: all 330 FPTP members, plus the proportional
//    members from the published assembly lists (pa-pr-2079.json), cross-checked
//    against ECN's provincial PR party votes. These are still the current
//    assemblies (next provincial election due 2027).
//  - Local 2079: head, deputy, ward chairs and ward members for all 753
//    units, keyed the same way as `palikaKey()` in lib/places.ts.
//  - Storage: records keep partyId (number into parties.json) and, where the
//    source has one, dobBs and symbolId (number into symbols.json); names,
//    ages and symbols are resolved here at load time. Qualifications and
//    institutions likewise keep ids into qualifications.json and resolve to
//    their English label where recorded.

import horJson from '@/lib/leadership/hor-2082.json'
import prJson from '@/lib/leadership/pr-2082.json'
import paJson from '@/lib/leadership/pa-2079.json'
import paPrJson from '@/lib/leadership/pa-pr-2079.json'
import naJson from '@/lib/leadership/na-members.json'
import localJson from '@/lib/leadership/local-heads-2079.v2.json'
import partiesJson from '@/lib/leadership/parties.json'
import symbolsJson from '@/lib/leadership/symbols.json'
import qualificationsJson from '@/lib/leadership/qualifications.json'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'

// Storage format: records keep `partyId` (a number into parties.json) instead
// of repeating the long Devanagari party name on every person, and elected
// federal/provincial members keep `dobBs` (BS birth date) instead of a stored
// age. This module resolves both back to names and ages, so every consumer
// still sees plain strings and numbers. Local 2079 has no birth dates in the
// source feed, so local records keep their age at the 2079 election.
export type PartyRecord = { id: number; name: string; nameEn: string | null }

export const PARTIES: PartyRecord[] = (partiesJson as { parties: PartyRecord[] }).parties

const partyById = new Map(PARTIES.map(party => [party.id, party]))

export function partyNameById(id: number | null | undefined): string | null {
  if (id == null) return null
  return partyById.get(id)?.name ?? null
}

export function partyEnById(id: number | null | undefined): string | null {
  if (id == null) return null
  return partyById.get(id)?.nameEn ?? null
}

// Election symbols repeat too, so candidate records keep symbolId (number into
// symbols.json) instead of repeating the symbol name. ECN spells the same
// symbol differently across elections (सूर्य in 2079, सुर्य in 2082), so those
// stay separate entries exactly as published, each with an English gloss.
export type SymbolRecord = { id: number; name: string; nameEn: string | null }

export const SYMBOLS: SymbolRecord[] = (symbolsJson as { symbols: SymbolRecord[] }).symbols

const symbolById = new Map(SYMBOLS.map(symbol => [symbol.id, symbol]))

export function symbolNameById(id: number | null | undefined): string | null {
  if (id == null) return null
  return symbolById.get(id)?.name ?? null
}

export function symbolEnById(id: number | null | undefined): string | null {
  if (id == null) return null
  return symbolById.get(id)?.nameEn ?? null
}

// Qualifications and institutions repeat across members, so the files store
// qualificationId / institutionId numbers into qualifications.json. The
// display label is the English name where one is recorded, else the original
// source string (the ECN spellings vary a lot: Bachelor, स्नातक, B.A. ...).
export type QualificationRecord = { id: number; name: string; nameEn: string | null }

const qualificationsData = qualificationsJson as {
  qualifications: QualificationRecord[]
  institutions: QualificationRecord[]
}

export const QUALIFICATIONS: QualificationRecord[] = qualificationsData.qualifications
export const INSTITUTIONS: QualificationRecord[] = qualificationsData.institutions

const qualificationById = new Map(QUALIFICATIONS.map(record => [record.id, record]))
const institutionById = new Map(INSTITUTIONS.map(record => [record.id, record]))

export function qualificationLabel(id: number | null | undefined): string | null {
  if (id == null) return null
  const record = qualificationById.get(id)
  return record ? (record.nameEn ?? record.name) : null
}

export function institutionLabel(id: number | null | undefined): string | null {
  if (id == null) return null
  const record = institutionById.get(id)
  return record ? (record.nameEn ?? record.name) : null
}

export type BsYmd = { y: number; m: number; d: number }

/** Election days in BS: federal 2082 on 21 Falgun, provincial 2079 on 4 Mangsir. */
const FEDERAL_ELECTION_BS: BsYmd = { y: 2082, m: 11, d: 21 }
const PROVINCIAL_ELECTION_BS: BsYmd = { y: 2079, m: 8, d: 4 }

/** Completed years on a BS reference date, or null when the date is unusable. */
export function ageFromDobBs(dobBs: string | null | undefined, ref: BsYmd): number | null {
  const match = typeof dobBs === 'string' ? dobBs.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (m < 1 || m > 12 || d < 1 || d > 32) return null
  let age = ref.y - y
  if (ref.m < m || (ref.m === m && ref.d < d)) age -= 1
  return age < 0 || age > 110 ? null : age
}

export type Candidate = {
  name: string
  party: string
  partyEn: string | null
  /** Election symbol the candidate contested on, as published by ECN. */
  symbol: string | null
  symbolEn: string | null
  votes: number
  candidateId: number | null
}

export type HorWinner = Candidate & {
  photo: string | null
  /** Age at the election, derived from dobBs when the source date is valid. */
  age: number | null
  /** Birth date in Bikram Sambat (YYYY-MM-DD) from the commission file. */
  dobBs: string | null
  gender: string | null
  /** English label from qualifications.json where available, else the source string. */
  qualification: string | null
  institution: string | null
  address: string | null
}

type RawCandidate = Omit<Candidate, 'party' | 'partyEn' | 'symbol' | 'symbolEn'> & {
  partyId: number | null
  symbolId?: number | null
}

type RawHorWinner = Omit<
  HorWinner,
  'party' | 'partyEn' | 'symbol' | 'symbolEn' | 'age' | 'dobBs' | 'qualification' | 'institution'
> & {
  partyId: number | null
  symbolId?: number | null
  dobBs?: string | null
  age?: number | null
  qualificationId?: number | null
  institutionId?: number | null
}

type RawHorConstituency = Omit<HorConstituency, 'winner' | 'runnerUp'> & {
  winner: RawHorWinner
  runnerUp: RawCandidate | null
}

function normalizeCandidate(candidate: RawCandidate | null): Candidate | null {
  if (!candidate) return null
  const { partyId, symbolId, ...rest } = candidate
  return {
    ...rest,
    party: partyNameById(partyId) ?? '',
    partyEn: partyEnById(partyId),
    symbol: symbolNameById(symbolId),
    symbolEn: symbolEnById(symbolId),
  }
}

function normalizeWinner(winner: RawHorWinner, ref: BsYmd): HorWinner {
  const { partyId, symbolId, dobBs, age, qualificationId, institutionId, ...rest } = winner
  return {
    ...rest,
    party: partyNameById(partyId) ?? '',
    partyEn: partyEnById(partyId),
    symbol: symbolNameById(symbolId),
    symbolEn: symbolEnById(symbolId),
    age: ageFromDobBs(dobBs, ref) ?? age ?? null,
    dobBs: dobBs ?? null,
    qualification: qualificationLabel(qualificationId),
    institution: institutionLabel(institutionId),
  }
}

export type HorConstituency = {
  id: string
  key: string
  province: string | null
  provinceId: number | null
  district: string
  districtNe: string
  districtSlug: string | null
  districtCd: number
  constituency: number
  winner: HorWinner
  runnerUp: Candidate | null
  cast: number
  candidates: number
}

type HorFile = {
  meta: {
    election: string
    office: string
    label: string
    source: string
    fetchedAt: string
    declared: number
    seats: number
    note: string
  }
  parties: { id: number; name: string; seats: number }[]
  constituencies: HorConstituency[]
}

type RawHorFile = {
  meta: HorFile['meta']
  parties: { partyId: number | null; seats: number }[]
  constituencies: RawHorConstituency[]
}

const horRaw = horJson as unknown as RawHorFile

export const HOR_2082: HorFile = {
  meta: horRaw.meta,
  parties: horRaw.parties.map(party => ({
    id: party.partyId ?? 0,
    name: partyNameById(party.partyId) ?? '',
    seats: party.seats,
  })),
  constituencies: horRaw.constituencies.map(row => ({
    ...row,
    winner: normalizeWinner(row.winner, FEDERAL_ELECTION_BS),
    runnerUp: normalizeCandidate(row.runnerUp),
  })),
}

/** One elected proportional House member, from the parliament registry. */
export type PrMember = {
  id: string
  parliamentId: number
  slug: string | null
  name: string
  nameEn: string | null
  party: string | null
  partyEn: string | null
  /** The one symbol every candidate of this party used in the 2082 election. */
  symbol: string | null
  symbolEn: string | null
  district: string | null
  districtNe: string | null
  districtSlug: string | null
  province: string | null
  dobBs: string | null
  age: number | null
  gender: string | null
  photo: string | null
}

type PrFile = {
  meta: HorFile['meta']
  parties: { name: string; nameEn: string | null; seats: number; sequence: number }[]
  members: PrMember[]
}

type RawPrMember = Omit<PrMember, 'party' | 'partyEn' | 'symbol' | 'symbolEn' | 'age'> & {
  partyId: number | null
  symbolId?: number | null
  age?: number | null
}

type RawPrFile = {
  meta: HorFile['meta']
  parties: { partyId: number | null; seats: number; sequence: number }[]
  members: RawPrMember[]
}

const prRaw = prJson as unknown as RawPrFile

export const HOR_PR_2082: PrFile = {
  meta: prRaw.meta,
  parties: prRaw.parties.map(party => ({
    name: partyNameById(party.partyId) ?? '',
    nameEn: partyEnById(party.partyId),
    seats: party.seats,
    sequence: party.sequence,
  })),
  members: prRaw.members.map(member => {
    const { partyId, symbolId, age, ...rest } = member
    return {
      ...rest,
      party: partyNameById(partyId),
      partyEn: partyEnById(partyId),
      symbol: symbolNameById(symbolId),
      symbolEn: symbolEnById(symbolId),
      age: ageFromDobBs(member.dobBs, FEDERAL_ELECTION_BS) ?? age ?? null,
    }
  }),
}

/** One elected provincial assembly member. Losing candidates are not stored. */
export type PaConstituency = {
  id: string
  key: string
  province: string | null
  provinceId: number | null
  district: string
  districtNe: string
  districtSlug: string | null
  districtCd: number
  /** House constituency number inside the district. */
  federalConstituency: number
  /** Provincial constituency number inside that House constituency. */
  constituency: number
  winner: HorWinner
  candidates: number
}

type PaFile = {
  meta: HorFile['meta']
  parties: { name: string; seats: number }[]
  constituencies: PaConstituency[]
}

type RawPaConstituency = Omit<PaConstituency, 'winner'> & { winner: RawHorWinner }

type RawPaFile = {
  meta: HorFile['meta']
  parties: { partyId: number | null; seats: number }[]
  constituencies: RawPaConstituency[]
}

const paRaw = paJson as unknown as RawPaFile

export const PA_2079: PaFile = {
  meta: paRaw.meta,
  parties: paRaw.parties.map(party => ({
    name: partyNameById(party.partyId) ?? '',
    seats: party.seats,
  })),
  constituencies: paRaw.constituencies.map(row => ({
    ...row,
    winner: normalizeWinner(row.winner, PROVINCIAL_ELECTION_BS),
  })),
}

/**
 * One elected proportional provincial member. ECN publishes provincial PR
 * party votes but no elected names, so these come from the published assembly
 * member lists (see scripts/fetch-ecn-leadership.mjs --pa-pr for the
 * allocation cross-check against ECN's own PR votes).
 */
export type PaPrMember = {
  id: string
  province: string
  provinceId: number
  name: string
  nameEn: string | null
  party: string
  partyEn: string | null
  /** The one symbol every candidate of this party used in the 2079 election. */
  symbol: string | null
  symbolEn: string | null
  cluster: string | null
  sourceUrl: string
}

type PaPrFile = {
  meta: HorFile['meta']
  parties: { name: string; seats: number }[]
  members: PaPrMember[]
}

type RawPaPrMember = Omit<PaPrMember, 'party' | 'partyEn' | 'symbol' | 'symbolEn'> & {
  partyId: number | null
  symbolId?: number | null
}

type RawPaPrFile = {
  meta: HorFile['meta']
  parties: { partyId: number | null; seats: number }[]
  members: RawPaPrMember[]
}

const paPrRaw = paPrJson as unknown as RawPaPrFile

export const PA_PR_2079: PaPrFile = {
  meta: paPrRaw.meta,
  parties: paPrRaw.parties.map(party => ({
    name: partyNameById(party.partyId) ?? '',
    seats: party.seats,
  })),
  members: paPrRaw.members.map(member => {
    const { partyId, symbolId, ...rest } = member
    return {
      ...rest,
      party: partyNameById(partyId) ?? '',
      partyEn: partyEnById(partyId),
      symbol: symbolNameById(symbolId),
      symbolEn: symbolEnById(symbolId),
    }
  }),
}

/**
 * One current National Assembly member. Terms are staggered over six years
 * (batches end in different years) and members are chosen by provincial and
 * local electoral assemblies, so there is no single election day or vote
 * count to show. The two presidential nominees carry no party. The registry
 * publishes no election symbol, so `symbol` stays null for every member
 * rather than borrowing a symbol from a different election.
 */
export type NaMember = {
  id: string
  parliamentId: number
  slug: string | null
  name: string
  nameEn: string | null
  office: string
  nominated?: boolean
  party: string | null
  partyEn: string | null
  symbol: string | null
  symbolEn: string | null
  district: string | null
  districtNe: string | null
  districtSlug: string | null
  province: string | null
  dobBs: string | null
  termEnd: string | null
  gender: string | null
  photo: string | null
}

type NaFile = {
  meta: HorFile['meta']
  parties: { name: string | null; nameEn: string | null; seats: number }[]
  members: NaMember[]
}

type RawNaMember = Omit<NaMember, 'party' | 'partyEn' | 'symbol' | 'symbolEn'> & {
  partyId: number | null
  symbolId?: number | null
}

type RawNaFile = {
  meta: HorFile['meta']
  parties: { partyId: number | null; seats: number }[]
  members: RawNaMember[]
}

const naRaw = naJson as unknown as RawNaFile

export const NATIONAL_ASSEMBLY: NaFile = {
  meta: naRaw.meta,
  parties: naRaw.parties.map(party => ({
    name: partyNameById(party.partyId),
    nameEn: partyEnById(party.partyId),
    seats: party.seats,
  })),
  members: naRaw.members.map(member => {
    const { partyId, symbolId, ...rest } = member
    return {
      ...rest,
      party: partyNameById(partyId),
      partyEn: partyEnById(partyId),
      symbol: symbolNameById(symbolId),
      symbolEn: symbolEnById(symbolId),
    }
  }),
}

export type LocalPerson = {
  name: string | null
  nameNe: string | null
  party: string | null
  partyEn: string | null
  /** Election symbol the candidate contested on, as published by ECN. */
  symbol: string | null
  symbolEn: string | null
  votes: number | null
  age?: number | null
  gender?: string | null
  /** Won without a contest; ECN records the vote count as 0. */
  unopposed?: boolean
}

export type LocalHead = LocalPerson & {
  id: string
  office: string
  runnerUp: LocalPerson[]
  candidates: number
}

export type LocalDeputy = LocalPerson & {
  id: string
  office: string
  candidates: number
  runnerUp?: LocalPerson[]
}

export type WardChair = LocalPerson & {
  id: string
  ward: number | null
  runnerUp: LocalPerson[]
  candidates: number
}

export type WardMemberPost = 'member' | 'female' | 'dalitFemale'

export type WardMember = LocalPerson & {
  id: string
  post: WardMemberPost
  ward: number | null
  runnerUp: LocalPerson[]
  candidates: number
}

export const WARD_MEMBER_OFFICE: Record<WardMemberPost, string> = {
  member: 'Ward Member',
  female: 'Female Ward Member',
  dalitFemale: 'Dalit Female Ward Member',
}

export type LocalLeadership = {
  ecnId: number
  head: LocalHead | null
  deputy: LocalDeputy | null
  wardChairs: WardChair[]
  wardMembers: WardMember[]
  wards: number
  elected: number
  candidates: number
}

const LOCAL_GENDERS = ['पुरुष', 'महिला'] as const
const LOCAL_POSTS = ['member', 'female', 'dalitFemale'] as const

type CompactRunnerUpTuple = [
  name: string | null,
  nameNe: string | null,
  partyId: number | null,
  votes: number | null,
  age: number | null,
  gender: 0 | 1,
  symOverride?: number,
]

type CompactHeadTuple = [
  name: string | null,
  nameNe: string | null,
  partyId: number | null,
  votes: number | null,
  age: number | null,
  gender: 0 | 1,
  candidates: number,
  ru: CompactRunnerUpTuple | 0,
  symOverride?: number,
  unopposed?: 1,
]

type CompactChairTuple = [
  ward: number,
  name: string | null,
  nameNe: string | null,
  partyId: number | null,
  votes: number | null,
  age: number | null,
  gender: 0 | 1,
  candidates: number,
  ru: CompactRunnerUpTuple | 0,
  symOverride?: number,
  unopposed?: 1,
]

type CompactMemberTuple = [
  ward: number,
  post: 0 | 1 | 2,
  name: string | null,
  nameNe: string | null,
  partyId: number | null,
  votes: number | null,
  age: number | null,
  gender: 0 | 1,
  candidates: number,
  ru: CompactRunnerUpTuple | 0,
  symOverride?: number,
  unopposed?: 1,
]

type CompactLocalUnitTuple = [
  ecnId: number,
  wards: number,
  elected: number,
  candidates: number,
  isRural: 0 | 1,
  head: CompactHeadTuple | null,
  deputy: CompactHeadTuple | null,
  wardChairs: CompactChairTuple[],
  wardMembers: CompactMemberTuple[],
]

type CompactLocalFile = {
  v: 2
  sd: Record<string, number | null>
  u: Record<string, CompactLocalUnitTuple>
}

function decodeLocalSymbol(sd: Record<string, number | null>, partyId: number | null, code?: number): number | null {
  if (code === undefined || code === -2) return partyId == null ? null : (sd[String(partyId)] ?? null)
  if (code === -1) return null
  return code
}

function resolveLocalPersonFields(
  name: string | null,
  nameNe: string | null,
  partyId: number | null,
  symbolId: number | null,
  votes: number | null,
  age: number | null,
  genderCode: 0 | 1,
): LocalPerson {
  return {
    name,
    nameNe,
    party: partyNameById(partyId),
    partyEn: partyEnById(partyId),
    symbol: symbolNameById(symbolId),
    symbolEn: symbolEnById(symbolId),
    votes,
    age,
    gender: LOCAL_GENDERS[genderCode],
  }
}

function unpackRunnerUp(sd: Record<string, number | null>, ru: CompactRunnerUpTuple | 0): LocalPerson[] {
  if (!ru) return []
  const [name, nameNe, partyId, votes, age, gender, symOverride] = ru
  return [
    resolveLocalPersonFields(
      name,
      nameNe,
      partyId,
      decodeLocalSymbol(sd, partyId, symOverride),
      votes,
      age,
      gender,
    ),
  ]
}

function unpackLocalHead(
  sd: Record<string, number | null>,
  tuple: CompactHeadTuple | null,
  id: string,
  office: string,
): LocalHead | null {
  if (!tuple) return null
  const [name, nameNe, partyId, votes, age, gender, candidates, ru, symOverride, unopposed] = tuple
  return {
    id,
    office,
    ...resolveLocalPersonFields(
      name,
      nameNe,
      partyId,
      decodeLocalSymbol(sd, partyId, symOverride),
      votes,
      age,
      gender,
    ),
    runnerUp: unpackRunnerUp(sd, ru),
    candidates,
    ...(unopposed === 1 ? { unopposed: true } : {}),
  } as LocalHead
}

function unpackWardChair(
  sd: Record<string, number | null>,
  ecnId: number,
  tuple: CompactChairTuple,
): WardChair {
  const [ward, name, nameNe, partyId, votes, age, gender, candidates, ru, symOverride, unopposed] = tuple
  return {
    id: `local-2079-${ecnId}-ward-${ward}`,
    ward,
    ...resolveLocalPersonFields(
      name,
      nameNe,
      partyId,
      decodeLocalSymbol(sd, partyId, symOverride),
      votes,
      age,
      gender,
    ),
    runnerUp: unpackRunnerUp(sd, ru),
    candidates,
    ...(unopposed === 1 ? { unopposed: true } : {}),
  } as WardChair
}

function unpackWardMembers(
  sd: Record<string, number | null>,
  ecnId: number,
  tuples: CompactMemberTuple[],
): WardMember[] {
  const seen = new Map<string, number>()
  return tuples.map(tuple => {
    const [ward, postCode, name, nameNe, partyId, votes, age, gender, candidates, ru, symOverride, unopposed] = tuple
    const post = LOCAL_POSTS[postCode]
    const seenKey = `${ward}:${post}`
    const count = (seen.get(seenKey) ?? 0) + 1
    seen.set(seenKey, count)
    const id = post === 'member'
      ? `local-2079-${ecnId}-ward-${ward}-member-${count}`
      : `local-2079-${ecnId}-ward-${ward}-${post}`
    return {
      id,
      post,
      ward,
      ...resolveLocalPersonFields(
        name,
        nameNe,
        partyId,
        decodeLocalSymbol(sd, partyId, symOverride),
        votes,
        age,
        gender,
      ),
      runnerUp: unpackRunnerUp(sd, ru),
      candidates,
      ...(unopposed === 1 ? { unopposed: true } : {}),
    } as WardMember
  })
}

const localPacked = localJson as unknown as CompactLocalFile

export const LOCAL_2079: Record<string, LocalLeadership> = Object.fromEntries(
  Object.entries(localPacked.u).map(([key, tuple]) => {
    const [ecnId, wards, elected, candidates, isRural, headT, deputyT, chairsT, membersT] = tuple
    return [
      key,
      {
        ecnId,
        head: unpackLocalHead(localPacked.sd, headT, `local-2079-${ecnId}-head`, isRural ? 'Chairperson' : 'Mayor'),
        deputy: unpackLocalHead(localPacked.sd, deputyT, `local-2079-${ecnId}-deputy`, isRural ? 'Vice-chairperson' : 'Deputy Mayor') as LocalDeputy | null,
        wardChairs: chairsT.map(chair => unpackWardChair(localPacked.sd, ecnId, chair)),
        wardMembers: unpackWardMembers(localPacked.sd, ecnId, membersT),
        wards,
        elected,
        candidates,
      },
    ]
  }),
)

/** Short, readable labels for the parties that actually win seats. */
const PARTY_SHORT: [RegExp, string][] = [
  [/राष्ट्रिय स्वतन्त्र पार्टी/, 'RSP'],
  [/एकीकृत मार्क्सवादी लेनिनवादी|एमाले/, 'UML'],
  [/नेपाली काँग्रेस|नेपाली कांग्रेस|नेपाली काङ्ग्रेस/, 'Nepali Congress'],
  [/माओवादी/, 'Maoist Centre'],
  [/जनता समाजवादी पार्टी, नेपाल/, 'JSP Nepal'],
  [/जनता समाजवादी पार्टी/, 'JSP'],
  [/राष्ट्रिय प्रजातन्त्र पार्टी/, 'RPP'],
  [/श्रम संस्कृति पार्टी/, 'Shram Sanskriti'],
  [/स्वतन्त्र/, 'Independent'],
  [/नेपाल(ी)? कम्युनि[षस]्ट पार्टी/, 'NCP'],
]

export function partyShort(party: string | null | undefined): string {
  if (!party) return 'Independent'
  for (const [pattern, label] of PARTY_SHORT) if (pattern.test(party)) return label
  return party
}

/** Two lines are plenty for a badge; the full name stays in the title attribute. */
export function partyLines(party: string | null | undefined): string[] {
  if (!party) return ['Independent']
  const short = partyShort(party)
  if (short.length <= 18) return [short]
  const words = short.split(/[\s,()]+/).filter(Boolean)
  const first = words.slice(0, 2).join(' ')
  const rest = words.slice(2).join(' ')
  return rest ? [first, rest] : [first]
}

const byDistrictSlug = new Map<string, HorConstituency[]>()
const byProvince = new Map<string, HorConstituency[]>()
for (const row of HOR_2082.constituencies) {
  if (row.districtSlug) {
    if (!byDistrictSlug.has(row.districtSlug)) byDistrictSlug.set(row.districtSlug, [])
    byDistrictSlug.get(row.districtSlug)!.push(row)
  }
  if (row.province) {
    if (!byProvince.has(row.province)) byProvince.set(row.province, [])
    byProvince.get(row.province)!.push(row)
  }
}

export function horForDistrict(slug: string): HorConstituency[] {
  return (byDistrictSlug.get(slug) ?? []).slice().sort((a, b) => a.constituency - b.constituency)
}

export function horForProvince(province: string): HorConstituency[] {
  return (byProvince.get(province) ?? [])
    .slice()
    .sort((a, b) => a.district.localeCompare(b.district) || a.constituency - b.constituency)
}

const paByDistrictSlug = new Map<string, PaConstituency[]>()
const paByProvince = new Map<string, PaConstituency[]>()
for (const row of PA_2079.constituencies) {
  if (row.districtSlug) {
    if (!paByDistrictSlug.has(row.districtSlug)) paByDistrictSlug.set(row.districtSlug, [])
    paByDistrictSlug.get(row.districtSlug)!.push(row)
  }
  if (row.province) {
    if (!paByProvince.has(row.province)) paByProvince.set(row.province, [])
    paByProvince.get(row.province)!.push(row)
  }
}

export function paForDistrict(slug: string): PaConstituency[] {
  return (paByDistrictSlug.get(slug) ?? [])
    .slice()
    .sort((a, b) => a.federalConstituency - b.federalConstituency || a.constituency - b.constituency)
}

export function paForProvince(province: string): PaConstituency[] {
  return (paByProvince.get(province) ?? [])
    .slice()
    .sort((a, b) => a.district.localeCompare(b.district) || a.federalConstituency - b.federalConstituency || a.constituency - b.constituency)
}

/** Seats per party in one province, biggest first. */
export function provinceSeatTally(rows: HorConstituency[]): [string, number][] {
  const seats = new Map<string, number>()
  for (const row of rows) {
    const label = partyShort(row.winner.party)
    seats.set(label, (seats.get(label) ?? 0) + 1)
  }
  return [...seats.entries()].sort((a, b) => b[1] - a[1])
}

const CANON_DISTRICT: Record<string, string> = {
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

/** Flat district key, same canonicalisation as the JSON keys and palikaKey(). */
export function canonDistrictKey(name: string): string {
  const flat = String(name ?? '').toLowerCase().replace(/[^a-z]/g, '')
  return CANON_DISTRICT[flat] ?? flat
}

/** `district-slug:palika-slug`, the same key shape as lib/places.ts palikaKey(). */
export function localLeadership(district: string, palikaSlug: string): LocalLeadership | null {
  return LOCAL_2079[`${canonDistrictKey(district)}:${palikaSlug}`] ?? null
}

// ---------------------------------------------------------------- people list

export type LeaderTier = 'federal' | 'national' | 'provincial' | 'local'

export type Leader = {
  /** Stable slug used by /leadership/<id>. */
  id: string
  tier: LeaderTier
  office: string
  /** Devanagari name, the form the commission publishes. */
  name: string
  /** Latin transliteration where the source has one. */
  nameEn: string | null
  party: string | null
  partyEn: string | null
  /** Election symbol this leader contested on (or, for proportional members, the party symbol for that election). */
  symbol: string | null
  symbolEn: string | null
  /** True for the presidential nominees in the National Assembly, who carry no party. */
  nominated: boolean
  /** National Assembly term end date (AD) where the registry gives one. */
  termEnd: string | null
  /** BS birth date where the source publishes one (federal and provincial constituency/PR members). */
  dobBs: string | null
  photo: string | null
  province: string | null
  district: string | null
  districtSlug: string | null
  localSlug: string | null
  /** "Dolakha 1" or "Kathmandu Metropolitan City". */
  area: string
  votes: number | null
  unopposed: boolean
  candidates: number
  margin: number | null
  runnerUp: {
    name: string | null
    party: string | null
    symbol: string | null
    symbolEn: string | null
    votes: number | null
  } | null
  council: { wards: number; elected: number; candidates: number } | null
  /** Set when this local office-holder also won a House seat in 2082: the local seat is vacant. */
  nowMpId: string | null
  /** Set on a federal leader who held a local office first: that local leader id. */
  formerLocalId: string | null
  bio: {
    age: number | null
    gender: string | null
    qualification: string | null
    institution: string | null
    address: string | null
  } | null
  election: string
  sourceUrl: string
  /** Short provenance label shown on profiles ("Election Commission of Nepal" or the parliament registry). */
  sourceLabel: string
}

const districtSlugByName = new Map(DISTRICTS.map(d => [d.name, d.slug]))
// Keys must use the canonical flat district form, not the route slug:
// the JSON is keyed nawalparasieast:…, the route slug is nawalparasi-east.
const localUnitByKey = new Map(
  LOCAL_UNITS.map(unit => [`${canonDistrictKey(unit.district)}:${unit.slug}`, unit]),
)

/** Loose Devanagari compare for matching the same person across the two elections. */
function foldName(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/[ँं](ग)/g, 'ङ')
    .replace(/[ँं]([क-ह])/g, 'न$1')
    .replace(/ङ्?ग/g, 'ङ')
    .replace(/[ँंः़]/g, '')
    .replace(/[ऽा-्ॢॣ]/g, '')
    .replace(/[ङञण]/g, 'न')
    .replace(/[षश]/g, 'स')
    .replace(/व/g, 'ब')
    .replace(/[ऋॠ]/g, 'र')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, '')
    .trim()
}

/**
 * Local and provincial office-holders who left (or now also sit) in parliament.
 * A name match alone is not enough in Nepal, the same name turns up in
 * several palikas. A person is marked only when the folded name is unique on
 * the parliament side, the ages line up (the elections are about four years
 * apart), and either exactly one local person fits that age window or exactly
 * one of the fitting people sits in the MP's district. Including ward members
 * in the name pool is what keeps common names (Surya Bahadur Tamang) from
 * being marked on a guess. साह/शाह style spelling differences fold together.
 *
 * Returns source leader id (local or provincial) -> parliament leader id.
 */
function computeMovedToParliament(): Map<string, string> {
  const moved = new Map<string, string>()

  // Both kinds of 2082 House seat count here: a proportional MP who held a
  // local or provincial office also vacated that seat. National Assembly
  // members are deliberately not in this pool: their staggered terms and
  // missing birth dates cannot pass the age window honestly.
  type MpRef = { id: string; age: number | null; districtKey: string }
  const mpByFold = new Map<string, MpRef[]>()
  const pushMp = (id: string, name: string | null | undefined, age: number | null, district: string | null) => {
    const key = foldName(name)
    if (!key) return
    const list = mpByFold.get(key) ?? []
    list.push({ id, age, districtKey: district ? canonDistrictKey(district) : '' })
    mpByFold.set(key, list)
  }
  for (const row of HOR_2082.constituencies) pushMp(row.id, row.winner.name, row.winner.age, row.district)
  for (const member of HOR_PR_2082.members) pushMp(member.id, member.name, member.age, member.district)

  type LocalRef = { id: string; districtKey: string; age: number | null }
  const localByFold = new Map<string, LocalRef[]>()
  for (const [key, record] of Object.entries(LOCAL_2079)) {
    const districtKey = key.split(':')[0]
    const people = [
      record.head && { id: record.head.id, nameNe: record.head.nameNe, age: record.head.age ?? null },
      record.deputy && { id: record.deputy.id, nameNe: record.deputy.nameNe, age: record.deputy.age ?? null },
      ...(record.wardChairs ?? []).map(chair => ({
        id: chair.id,
        nameNe: chair.nameNe,
        age: chair.age ?? null,
      })),
      ...(record.wardMembers ?? []).map(member => ({
        id: member.id,
        nameNe: member.nameNe,
        age: member.age ?? null,
      })),
    ].filter((p): p is { id: string; nameNe: string | null; age: number | null } => Boolean(p?.id))
    for (const person of people) {
      const folded = foldName(person.nameNe)
      if (!folded) continue
      const list = localByFold.get(folded) ?? []
      list.push({ id: person.id, districtKey, age: person.age })
      localByFold.set(folded, list)
    }
  }

  // Provincial members from 2079 sit in the same pool: some of them also won
  // a House seat in 2082 and left the provincial seat vacant.
  for (const row of PA_2079.constituencies) {
    const folded = foldName(row.winner.name)
    if (!folded) continue
    const list = localByFold.get(folded) ?? []
    list.push({ id: row.id, districtKey: canonDistrictKey(row.district), age: row.winner.age })
    localByFold.set(folded, list)
  }

  for (const [folded, mps] of mpByFold) {
    if (mps.length !== 1) continue
    const mp = mps[0]
    const locals = localByFold.get(folded) ?? []
    if (!locals.length || mp.age == null) continue

    // The elections are about four years apart and declared ages wobble by a
    // year, so a plausible match differs by 3 to 5 years. A lone fit at the
    // edges (2 or 6) for a common name is not verification.
    const ageFits = locals.filter(local => local.age != null && mp.age! - local.age >= 3 && mp.age! - local.age <= 5)
    let pick: LocalRef | null = null
    if (ageFits.length === 1) {
      // One clearly matching person, even if other locals share the name at
      // ages that cannot be the MP.
      pick = ageFits[0]
    } else if (ageFits.length > 1) {
      const sameDistrict = ageFits.filter(local => local.districtKey === mp.districtKey)
      if (sameDistrict.length === 1) pick = sameDistrict[0]
    }
    if (pick) moved.set(pick.id, mp.id)
  }

  return moved
}

const MOVED_TO_PARLIAMENT = computeMovedToParliament()

/** The parliament profile a local office-holder moved to, if any. */
export function movedToParliament(localLeaderId: string): string | null {
  return MOVED_TO_PARLIAMENT.get(localLeaderId) ?? null
}

/** Reverse of the above: parliament leader id -> the local office they left. */
const FORMER_LOCAL_BY_MP = new Map([...MOVED_TO_PARLIAMENT].map(([localId, mpId]) => [mpId, localId]))

const fptpLeaders: Leader[] = HOR_2082.constituencies.map(row => ({
  id: row.id,
  tier: 'federal',
  office: 'Member of Parliament',
  name: row.winner.name,
  nameEn: null,
  party: row.winner.party,
  partyEn: row.winner.partyEn,
  symbol: row.winner.symbol,
  symbolEn: row.winner.symbolEn,
  nominated: false,
  termEnd: null,
  dobBs: row.winner.dobBs,
  photo: row.winner.photo,
  province: row.province,
  district: row.district,
  districtSlug: row.districtSlug,
  localSlug: null,
  area: `${row.district} ${row.constituency}`,
  votes: row.winner.votes,
  unopposed: false,
  candidates: row.candidates,
  margin: row.runnerUp ? row.winner.votes - row.runnerUp.votes : null,
  runnerUp: row.runnerUp
    ? {
        name: row.runnerUp.name,
        party: partyShort(row.runnerUp.party),
        symbol: row.runnerUp.symbol,
        symbolEn: row.runnerUp.symbolEn,
        votes: row.runnerUp.votes,
      }
    : null,
  council: null,
  nowMpId: null,
  formerLocalId: FORMER_LOCAL_BY_MP.get(row.id) ?? null,
  bio: {
    age: row.winner.age,
    gender: row.winner.gender,
    qualification: row.winner.qualification,
    institution: row.winner.institution,
    address: row.winner.address,
  },
  election: 'Federal election 2082',
  sourceUrl: HOR_2082.meta.source,
  sourceLabel: 'Election Commission of Nepal',
}))

const prLeaders: Leader[] = HOR_PR_2082.members.map(member => ({
  id: member.id,
  tier: 'federal',
  office: 'Member of Parliament (Proportional)',
  name: member.name,
  nameEn: member.nameEn,
  party: member.party,
  partyEn: member.partyEn,
  symbol: member.symbol,
  symbolEn: member.symbolEn,
  nominated: false,
  termEnd: null,
  dobBs: member.dobBs,
  photo: member.photo,
  province: member.province,
  district: member.district,
  districtSlug: member.districtSlug,
  localSlug: null,
  area: member.district ?? 'Proportional seat',
  votes: null,
  unopposed: false,
  candidates: 0,
  margin: null,
  runnerUp: null,
  council: null,
  nowMpId: null,
  formerLocalId: FORMER_LOCAL_BY_MP.get(member.id) ?? null,
  bio: {
    age: member.age,
    gender: member.gender,
    qualification: null,
    institution: null,
    address: null,
  },
  election: 'Federal election 2082',
  sourceUrl: member.slug ? `https://digital.parliament.gov.np/members/${member.slug}` : HOR_PR_2082.meta.source,
  sourceLabel: 'Federal Parliament member registry',
}))

const federalLeaders: Leader[] = [...fptpLeaders, ...prLeaders]

/** Current National Assembly members, in registry order (chairs first). */
const nationalLeaders: Leader[] = NATIONAL_ASSEMBLY.members.map(member => ({
  id: member.id,
  tier: 'national',
  office: member.office,
  name: member.name,
  nameEn: member.nameEn,
  party: member.party,
  partyEn: member.partyEn,
  symbol: member.symbol,
  symbolEn: member.symbolEn,
  nominated: Boolean(member.nominated),
  termEnd: member.termEnd,
  dobBs: member.dobBs,
  photo: member.photo,
  province: member.province,
  district: member.district,
  districtSlug: member.districtSlug,
  localSlug: null,
  area: member.district ?? 'National Assembly',
  votes: null,
  unopposed: false,
  candidates: 0,
  margin: null,
  runnerUp: null,
  council: null,
  nowMpId: null,
  formerLocalId: null,
  bio: {
    age: null,
    gender: member.gender,
    qualification: null,
    institution: null,
    address: null,
  },
  election: 'National Assembly (staggered terms)',
  sourceUrl: member.slug
    ? `https://digital.parliament.gov.np/members/${member.slug}`
    : NATIONAL_ASSEMBLY.meta.source,
  sourceLabel: 'National Assembly member registry',
}))

const paFptpLeaders: Leader[] = PA_2079.constituencies.map(row => ({
  id: row.id,
  tier: 'provincial',
  office: 'Member of Provincial Assembly',
  name: row.winner.name,
  nameEn: null,
  party: row.winner.party,
  partyEn: row.winner.partyEn,
  symbol: row.winner.symbol,
  symbolEn: row.winner.symbolEn,
  nominated: false,
  termEnd: null,
  dobBs: row.winner.dobBs,
  photo: row.winner.photo,
  province: row.province,
  district: row.district,
  districtSlug: row.districtSlug,
  localSlug: null,
  area: `${row.district} ${row.federalConstituency}-${row.constituency}`,
  votes: row.winner.votes,
  unopposed: false,
  candidates: row.candidates,
  margin: null,
  runnerUp: null,
  council: null,
  nowMpId: MOVED_TO_PARLIAMENT.get(row.id) ?? null,
  formerLocalId: null,
  bio: {
    age: row.winner.age,
    gender: row.winner.gender,
    qualification: row.winner.qualification,
    institution: row.winner.institution,
    address: row.winner.address,
  },
  election: 'Provincial election 2079',
  sourceUrl: PA_2079.meta.source,
  sourceLabel: 'Election Commission of Nepal',
}))

// Proportional provincial members carry no age or district in the published
// lists, so they cannot enter the vacant-seat name pool (that match needs an
// age window) and they are not shown per district. They do appear in the
// provincial directory, profiles and province-wide lists.
const paPrLeaders: Leader[] = PA_PR_2079.members.map(member => ({
  id: member.id,
  tier: 'provincial',
  office: 'Member of Provincial Assembly (Proportional)',
  name: member.name,
  nameEn: member.nameEn,
  party: member.party,
  partyEn: member.partyEn,
  symbol: member.symbol,
  symbolEn: member.symbolEn,
  nominated: false,
  termEnd: null,
  dobBs: null,
  photo: null,
  province: member.province,
  district: null,
  districtSlug: null,
  localSlug: null,
  area: member.cluster ? `${member.cluster} (Proportional)` : 'Proportional seat',
  votes: null,
  unopposed: false,
  candidates: 0,
  margin: null,
  runnerUp: null,
  council: null,
  nowMpId: MOVED_TO_PARLIAMENT.get(member.id) ?? null,
  formerLocalId: null,
  bio: null,
  election: 'Provincial election 2079',
  sourceUrl: member.sourceUrl,
  sourceLabel: 'Published provincial assembly member list',
}))

const provincialLeaders: Leader[] = [...paFptpLeaders, ...paPrLeaders]

/** Proportional members of one provincial assembly, in list order. */
export function paPrForProvince(province: string): PaPrMember[] {
  return PA_PR_2079.members.filter(member => member.province === province)
}

const localLeaders: Leader[] = []
for (const [key, record] of Object.entries(LOCAL_2079)) {
  const unit = localUnitByKey.get(key)
  if (!unit) continue
  const districtSlug = districtSlugByName.get(unit.district) ?? null
  const area = unit.name
  const council = { wards: record.wards, elected: record.elected, candidates: record.candidates }

  // Head, deputy, then every ward chairperson. Order within the unit is kept
  // by the stable sort below.
  const people: { person: LocalHead | LocalDeputy | WardChair | WardMember; office: string; areaName: string }[] = []
  if (record.head) people.push({ person: record.head, office: record.head.office, areaName: area })
  if (record.deputy) people.push({ person: record.deputy, office: record.deputy.office, areaName: area })
  for (const chair of record.wardChairs ?? []) {
    people.push({
      person: chair,
      office: 'Ward Chairperson',
      areaName: chair.ward ? `${area} Ward ${chair.ward}` : area,
    })
  }
  for (const member of record.wardMembers ?? []) {
    people.push({
      person: member,
      office: WARD_MEMBER_OFFICE[member.post],
      areaName: member.ward ? `${area} Ward ${member.ward}` : area,
    })
  }

  for (const { person, office, areaName } of people) {
    localLeaders.push({
      id: person.id,
      tier: 'local',
      office,
      name: person.nameNe ?? person.name ?? 'Unknown',
      nameEn: person.name,
      party: person.party,
      partyEn: person.partyEn,
      symbol: person.symbol,
      symbolEn: person.symbolEn,
      nominated: false,
      termEnd: null,
      dobBs: null,
      photo: null,
      province: unit.province,
      district: unit.district,
      districtSlug,
      localSlug: unit.slug,
      area: areaName,
      votes: person.votes,
      unopposed: Boolean(person.unopposed),
      candidates: person.candidates,
      margin: person.runnerUp?.[0] && person.votes != null ? person.votes - (person.runnerUp[0].votes ?? 0) : null,
      runnerUp: person.runnerUp?.[0]
        ? {
            name: person.runnerUp[0].name,
            party: partyShort(person.runnerUp[0].party),
            symbol: person.runnerUp[0].symbol,
            symbolEn: person.runnerUp[0].symbolEn,
            votes: person.runnerUp[0].votes,
          }
        : null,
      council,
      nowMpId: MOVED_TO_PARLIAMENT.get(person.id) ?? null,
      formerLocalId: null,
      bio: {
        age: person.age ?? null,
        gender: person.gender ?? null,
        qualification: null,
        institution: null,
        address: null,
      },
      election: 'Local election 2079',
      sourceUrl: 'https://result.election.gov.np/',
      sourceLabel: 'Election Commission of Nepal',
    })
  }
}

localLeaders.sort((a, b) => (a.district ?? '').localeCompare(b.district ?? '') || a.area.localeCompare(b.area))

export const ALL_LEADERS: Leader[] = [...federalLeaders, ...nationalLeaders, ...provincialLeaders, ...localLeaders]

const leadersById = new Map(ALL_LEADERS.map(leader => [leader.id, leader]))

export function leaderById(id: string): Leader | null {
  return leadersById.get(id) ?? null
}

export function leadersByTier(tier: LeaderTier): Leader[] {
  // Provincial members are the 2079 assemblies, still current until the next
  // provincial election (due 2027). The 2082 feed has no provincial results
  // because no provincial election was held with the federal one.
  if (tier === 'federal') return federalLeaders
  if (tier === 'national') return nationalLeaders
  if (tier === 'local') return localLeaders
  return provincialLeaders
}

export function leadershipCounts() {
  return {
    federal: federalLeaders.length,
    federalFptp: fptpLeaders.length,
    federalPr: prLeaders.length,
    nationalAssembly: nationalLeaders.length,
    nationalAssemblySeats: NATIONAL_ASSEMBLY.meta.seats,
    provincial: provincialLeaders.length,
    provincialFptp: paFptpLeaders.length,
    provincialPr: paPrLeaders.length,
    local: localLeaders.length,
    vacant: localLeaders.filter(leader => leader.nowMpId).length,
    provincialVacant: provincialLeaders.filter(leader => leader.nowMpId).length,
  }
}

/**
 * Party groupings over every elected leader, keyed by the short party label
 * (partyShort), so spelling variants of one party merge exactly like the
 * tallies on /nepal do. Nominated National Assembly members have no party
 * and form their own group. Slugs come from PARTY_SLUG_OVERRIDES where the
 * label is Devanagari, else from the English label, else a stable hash.
 */
export function partyGroupLabel(leader: Pick<Leader, 'party' | 'nominated'>): string {
  return leader.nominated ? 'Nominated' : partyShort(leader.party)
}

const PARTY_SLUG_OVERRIDES: Record<string, string> = {
  'Nepali Congress': 'nepali-congress',
  UML: 'uml',
  'Maoist Centre': 'maoist-centre',
  'JSP Nepal': 'jsp-nepal',
  JSP: 'jsp',
  NCP: 'ncp',
  RPP: 'rpp',
  RSP: 'rsp',
  'Shram Sanskriti': 'shram-sanskriti',
  Independent: 'independent',
  Nominated: 'nominated',
  'लोकतान्त्रिक समाजवादी पार्टी, नेपाल': 'loktantrik-samajbadi-party-nepal',
  'राष्ट्रिय जनमोर्चा': 'rastriya-janamorcha',
  'जनमत पार्टी': 'janamat-party',
  'नागरिक उन्मुक्ति पार्टी': 'citizens-liberation-party',
  'नेपाल मजदुर किसान पार्टी': 'nepal-workers-and-peasants-party',
  'जनता प्रगतिशिल पार्टी, नेपाल': 'janata-pragatishil-party-nepal',
  'तराइ-मधेश लोकतान्त्रिक पार्टी': 'tarai-madhesh-loktantrik-party',
  'विवेकशील साझा पार्टी': 'bibekshil-sajha-party',
  'नेपाल जनता पार्टी': 'nepal-janata-party',
  'संघीय लोकतान्त्रिक राष्ट्रिय मञ्च': 'sanghiya-loktantrik-rastriya-manch',
  'नेपाल लोकतान्त्रिक पार्टी': 'nepal-loktantrik-party',
  'राष्ट्रिय जनमुक्ति पार्टी': 'rastriya-janamukti-party',
  'बहुजन शक्ति पार्टी': 'bahujan-shakti-party',
  'बहुजन एकता पार्टी नेपाल': 'bahujan-ekta-party-nepal',
  'नेपाल सुशासन पार्टी': 'nepal-sushasan-party',
  'हाम्रो नेपाली पार्टी': 'hamro-nepali-party',
  'नेपाल समाजवादी पार्टी(एकल चुनाव चिन्ह)': 'nepal-samajbadi-party',
  'नेपाल संघीय समाजवादी पार्टी': 'nepal-sanghiya-samajbadi-party',
  'नेपाल सद्भावना पार्टी': 'nepal-sadbhawana-party',
}

function fallbackPartySlug(label: string): string {
  let hash = 0
  for (const ch of label) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  return `party-${hash.toString(16)}`
}

export type PartyGroup = {
  /** Short label, as partyShort returns it (may be the full Nepali name). */
  label: string
  slug: string
  /** English party name where any record in the group carries one. */
  nameEn: string | null
  /** Full Nepali party name from a record in the group, where known. */
  nameNe: string | null
  count: number
  leaders: Leader[]
}

const partyGroupsByLabel = new Map<string, PartyGroup>()
for (const leader of ALL_LEADERS) {
  const label = partyGroupLabel(leader)
  let group = partyGroupsByLabel.get(label)
  if (!group) {
    group = { label, slug: PARTY_SLUG_OVERRIDES[label] ?? fallbackPartySlug(label), nameEn: null, nameNe: null, count: 0, leaders: [] }
    partyGroupsByLabel.set(label, group)
  }
  if (!group.nameEn && leader.partyEn) group.nameEn = leader.partyEn
  if (!group.nameNe && leader.party && leader.party !== label) group.nameNe = leader.party
  group.count += 1
  group.leaders.push(leader)
}

/** Every party group with elected leaders, biggest first. */
export const PARTY_GROUPS: PartyGroup[] = [...partyGroupsByLabel.values()].sort(
  (a, b) => b.count - a.count || a.label.localeCompare(b.label),
)

const partyGroupBySlugMap = new Map(PARTY_GROUPS.map(group => [group.slug, group]))

export function partyGroupBySlug(slug: string): PartyGroup | null {
  return partyGroupBySlugMap.get(slug) ?? null
}

export function partySlugForLabel(label: string): string {
  return PARTY_SLUG_OVERRIDES[label] ?? partyGroupsByLabel.get(label)?.slug ?? fallbackPartySlug(label)
}

export type LeaderSort = 'default' | 'name' | 'youngest' | 'oldest' | 'votes' | 'party'

/** Apply a directory sort. Leaders missing the sort field sink to the end. */
export function sortLeaders(leaders: Leader[], sort: LeaderSort): Leader[] {
  if (sort === 'default') return leaders
  const sorted = [...leaders]
  const byMissingLast = (a: number | null, b: number | null, dir: 1 | -1) =>
    a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : dir * (a - b)
  const byName = (a: Leader, b: Leader) => (a.nameEn ?? a.name).localeCompare(b.nameEn ?? b.name)
  switch (sort) {
    case 'name':
      return sorted.sort(byName)
    case 'party':
      return sorted.sort((a, b) => partyGroupLabel(a).localeCompare(partyGroupLabel(b)) || byName(a, b))
    case 'youngest':
      return sorted.sort((a, b) => byMissingLast(a.bio?.age ?? null, b.bio?.age ?? null, 1))
    case 'oldest':
      return sorted.sort((a, b) => byMissingLast(a.bio?.age ?? null, b.bio?.age ?? null, -1))
    case 'votes':
      return sorted.sort((a, b) => byMissingLast(a.votes, b.votes, -1))
  }
}

/** Simple substring search over names, party, symbol, area and district. */
export function searchLeaders(leaders: Leader[], query: string): Leader[] {
  const q = query.trim().toLowerCase()
  if (!q) return leaders
  return leaders.filter(leader =>
    [
      leader.name,
      leader.nameEn,
      leader.party,
      leader.partyEn,
      leader.symbol,
      leader.symbolEn,
      leader.area,
      leader.district,
      leader.office,
      leader.nominated ? 'nominated' : null,
      leader.nowMpId ? 'seat vacant now mp parliament' : null,
    ]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(q)),
  )
}
