// NSO Census 2021 results API - official National Statistics Office service
// behind censusresults.nsonepal.gov.np. Keyless, CORS `*`, plain GET JSON
// ({status, code, success, data, message}). Full catalogue + quirks in
// docs/apis.md. Place codes come from the bundled snapshot lib/nso-geo.json
// (built by scripts/build-nso-geo.mjs from the NSO longform CSV).
//
// Everything here is fetched on demand only: callers invoke these fetchers
// from the Census fold's first-open handler, never on plain page render.

import nsoGeo from './nso-geo.json'
import { PROVINCES } from './geo-constants'

const NSO_BASE = 'https://censusapi.cbs.gov.np/api/v1'

const HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  Accept: 'application/json',
}

const GEO = nsoGeo as {
  provinces: Record<string, number>
  districts: Record<string, number>
  palikas: Record<string, number>
}

export function nsoProvinceCodeForSlug(slug: string): number | null {
  const key = slug === 'sudurpashchim' ? 'sudur-paschim' : slug
  return GEO.provinces[key] ?? null
}

export function nsoProvinceCodeForName(name: string): number | null {
  const p = PROVINCES.find(pr => pr.name === name)
  return p ? nsoProvinceCodeForSlug(p.slug) : null
}

export function nsoDistrictCode(districtSlug: string): number | null {
  return GEO.districts[districtSlug] ?? null
}

/** Municipality code within its district, keyed by our district+palika slugs. */
export function nsoMunicipalityCode(districtSlug: string, palikaSlug: string): number | null {
  return GEO.palikas[`${districtSlug}:${palikaSlug}`] ?? null
}

async function getNso<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${NSO_BASE}${path}`, { headers: HEADERS, next: { revalidate: 3600 } })
    if (!res.ok) return null
    const json = await res.json()
    return (json?.data ?? null) as T | null
  } catch {
    return null
  }
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''))
  return Number.isFinite(n) ? n : null
}

export type NsoTopItem = { label: string; pct: number; count: number | null }

const LABELS: Record<string, string> = {
  hindu: 'Hindu', bouddha: 'Buddhist', islam: 'Islam', kirat: 'Kirat', christian: 'Christian',
  prakriti: 'Prakriti', bon: 'Bon', jain: 'Jain', bahai: "Baha'i", sikha: 'Sikh',
  never_married: 'Never married', married: 'Married', widow: 'Widowed',
  divorced: 'Divorced', separated: 'Separated',
}

function labelFor(cat: unknown): string {
  const s = String(cat ?? '')
  const key = s.toLowerCase()
  if (LABELS[key]) return LABELS[key]
  if (/^[a-z_]+$/.test(s)) return s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  return s
}

type ChartSeries = { name?: string; data?: unknown[]; total?: unknown }
type ChartData = {
  categories?: unknown[]
  series?: ChartSeries[] | unknown[]
  countSeries?: ChartSeries[] | unknown[]
  total?: { percentage?: unknown }
  rate?: unknown
  maleRate?: unknown
  femaleRate?: unknown
}

const TOTAL_NAMES = new Set(['total', 'both sexes'])

/** All published groups from a chart payload (categories + Total/Both-sexes series). */
function topList(data: ChartData | null, limit = Number.POSITIVE_INFINITY): NsoTopItem[] {
  if (!data?.categories?.length || !Array.isArray(data.series)) return []
  const pick = (list: unknown) =>
    Array.isArray(list) ? list.find((s): s is ChartSeries => TOTAL_NAMES.has(String((s as ChartSeries)?.name ?? '').toLowerCase())) : undefined
  const pcts = pick(data.series)?.data ?? []
  const counts = pick(data.countSeries)?.data ?? []
  return data.categories
    .map((cat, i) => ({ label: labelFor(cat), pct: num(pcts[i]) ?? 0, count: num(counts[i]) }))
    .filter(it => it.pct > 0 || (it.count != null && it.count > 0))
    .slice(0, limit)
}

/** Percent for named categories in a plain aligned block (household facility). */
function pctOf(block: { categories?: unknown[]; series?: unknown[] } | null | undefined, keys: string[]): number | null {
  if (!block?.categories || !Array.isArray(block.series)) return null
  let sum: number | null = null
  block.categories.forEach((cat, i) => {
    if (keys.includes(String(cat))) sum = (sum ?? 0) + (num(block.series![i]) ?? 0)
  })
  return sum
}

/** Ward-weighted percent: per-ward percents weighted by per-ward totals. */
function weightedPct(series: unknown[] | undefined, weights: unknown[] | undefined): number | null {
  if (!series?.length || !weights?.length) return null
  let top = 0, bottom = 0
  series.forEach((v, i) => {
    const p = num(v), w = num(weights[i])
    if (p != null && w != null && w > 0) { top += p * w; bottom += w }
  })
  return bottom > 0 ? top / bottom : null
}

/** Overall percent from per-ward counts over per-ward totals. */
function sumRatio(counts: unknown[] | undefined, totals: unknown[] | undefined): number | null {
  if (!counts?.length || !totals?.length) return null
  const c = counts.reduce((s: number, v: unknown) => s + (num(v) ?? 0), 0)
  const t = totals.reduce((s: number, v: unknown) => s + (num(v) ?? 0), 0)
  return t > 0 ? (c / t) * 100 : null
}

const qs = (o: Record<string, number | undefined>) =>
  Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => `${k}=${v}`).join('&')

export type NsoAreaExtra = {
  religion: NsoTopItem[]
  caste: NsoTopItem[]
  motherTongue: NsoTopItem[]
  marital: { neverMarried: number | null; married: number | null }
  disabilityPct: number | null
  literacy: { total: number | null; male: number | null; female: number | null } | null
}

/** District/province Census 2021 detail from NSO (identity top groups, marital
 *  status, disability, literacy). Fetched only when the age panel opens. */
export async function fetchNsoAreaExtra(codes: { province?: number; district?: number } = {}): Promise<NsoAreaExtra | null> {
  const q = qs({ province: codes.province, district: codes.district })
  const [religion, caste, tongue, marital, disability, literacy] = await Promise.all([
    getNso<ChartData>(`/population/religion?${q}`),
    getNso<ChartData>(`/population/caste?${q}`),
    getNso<ChartData>(`/population/mother-tongue?${q}`),
    getNso<ChartData>(`/population/marital-status?${q}`),
    getNso<ChartData>(`/population/disability-summary?${q}`),
    getNso<ChartData>(`/literacy/highlight?${q}`),
  ])
  if (!religion && !caste && !tongue && !marital && !disability && !literacy) return null
  const maritalPcts = new Map<string, number | null>()
  if (marital?.categories && Array.isArray(marital.series)) {
    const total = (marital.series as ChartSeries[]).find(s => String(s.name ?? '').toLowerCase() === 'total')
    marital.categories.forEach((c, i) => maritalPcts.set(String(c).toLowerCase(), num(total?.data?.[i])))
  }
  return {
    religion: topList(religion),
    caste: topList(caste),
    motherTongue: topList(tongue),
    marital: { neverMarried: maritalPcts.get('never_married') ?? null, married: maritalPcts.get('married') ?? null },
    disabilityPct: num(disability?.total?.percentage),
    literacy: literacy
      ? { total: num(literacy.rate), male: num(literacy.maleRate), female: num(literacy.femaleRate) }
      : null,
  }
}

export type NsoNationalPopulation = {
  male: number | null
  female: number | null
  sexRatio: number | null
  density: number | null
  growthRate: number | null
  ageBands: { band: string; male: number; female: number }[]
}

/** National 2021 population headline and five-year age/sex breakdown. */
export async function fetchNsoNationalPopulation(): Promise<NsoNationalPopulation | null> {
  return fetchNsoAgePopulation()
}

/** Official NSO 2021 age/sex breakdown at national, province or district level.
 *  These bands sum to the published NSO total for the same geography, unlike
 *  BIPAD palika-row sums, which omit the institutional population. */
export async function fetchNsoAgePopulation(codes: { province?: number; district?: number } = {}): Promise<NsoNationalPopulation | null> {
  const q = qs(codes)
  const suffix = q ? `?${q}` : ''
  const [highlight, ages] = await Promise.all([
    getNso<Record<string, unknown>>(`/population/highlight${suffix}`),
    getNso<ChartData>(`/population/age-group${suffix}`),
  ])
  if (!highlight && !ages) return null
  const ageRecords = Array.isArray(ages?.countSeries) ? ages.countSeries as Record<string, unknown>[] : []
  const ageBandsFromRecords = new Map<string, { male: number; female: number }>()
  for (const row of ageRecords) {
    const band = String(row.category ?? '')
    const sex = String(row.sex ?? '').toUpperCase()
    if (!band || (sex !== 'M' && sex !== 'F')) continue
    const current = ageBandsFromRecords.get(band) ?? { male: 0, female: 0 }
    if (sex === 'M') current.male = num(row.value) ?? 0
    else current.female = num(row.value) ?? 0
    ageBandsFromRecords.set(band, current)
  }
  const ageSeries = Array.isArray(ages?.series) ? ages.series as ChartSeries[] : []
  const maleSeries = ageSeries.find(s => /male/i.test(String(s.name ?? '')) && !/female/i.test(String(s.name ?? '')))
  const femaleSeries = ageSeries.find(s => /female/i.test(String(s.name ?? '')))
  const ageBands = ageBandsFromRecords.size
    ? [...ageBandsFromRecords.entries()].map(([band, value]) => ({ band, ...value }))
    : (ages?.categories ?? []).map((value, i) => ({ band: String(value), male: num(maleSeries?.data?.[i]) ?? 0, female: num(femaleSeries?.data?.[i]) ?? 0 }))
  const maleTotal = highlight?.male
  const femaleTotal = highlight?.female
  const bandMale = ageBands.reduce((sum, row) => sum + row.male, 0)
  const bandFemale = ageBands.reduce((sum, row) => sum + row.female, 0)
  return {
    male: num(maleTotal) ?? (bandMale || null),
    female: num(femaleTotal) ?? (bandFemale || null),
    sexRatio: num(highlight?.sex_ratio),
    density: num(highlight?.density),
    growthRate: num(highlight?.growth_rate),
    ageBands,
  }
}

export type NsoNationalMore = {
  household: { highlight: unknown; detail: unknown }
  economic: unknown
  fertility: unknown
  migration: unknown
  absent: unknown
}

/** Extra census topics for Nepal, a province or a district. */
export async function fetchNsoAreaMore(codes: { province?: number; district?: number; municipality?: number } = {}): Promise<NsoNationalMore | null> {
  const q = qs(codes)
  const endpoint = (path: string) => q ? `${path}?${q}` : path
  const [householdHighlight, household, economic, fertility, migration, absent] = await Promise.all([
    getNso<unknown>(endpoint('/household/highlight')),
    getNso<unknown>(endpoint('/household')),
    getNso<unknown>(endpoint('/economic')),
    getNso<unknown>(endpoint('/fertility')),
    getNso<unknown>(endpoint('/migration')),
    getNso<unknown>(endpoint('/absent')),
  ])
  if (![householdHighlight, household, economic, fertility, migration, absent].some(Boolean)) return null
  return { household: { highlight: householdHighlight, detail: household }, economic, fertility, migration, absent }
}

/** National alias retained for the Nepal overview page. */
export function fetchNsoNationalMore(): Promise<NsoNationalMore | null> {
  return fetchNsoAreaMore()
}

export type NsoPalikaExtra = {
  religion: NsoTopItem[]
  caste: NsoTopItem[]
  literacy: { total: number | null; male: number | null; female: number | null } | null
  wardLiteracy: { minWard: number; minPct: number; maxWard: number; maxPct: number; wards: number } | null
  womenLedPct: number | null
  internetPct: number | null
  tapWaterPct: number | null
  flushToiletPct: number | null
  noToiletPct: number | null
  gasCookingPct: number | null
  disabilityPct: number | null
  age60PlusPct: number | null
  absentAbroadPct: number | null
  absentCountryPct: number | null
}

type facilityBlock = { categories?: unknown[]; series?: unknown[]; countSeries?: unknown[]; total?: unknown }
type religionCasteData = {
  religion?: facilityBlock & { total?: number }
  caste?: facilityBlock & { total?: number }
}

/** Counts block (palika religion/caste) to a percent list for every published group. */
function countTopList(block: (facilityBlock & { total?: unknown }) | null | undefined, limit = Number.POSITIVE_INFINITY): NsoTopItem[] {
  if (!block?.categories || !Array.isArray(block.series)) return []
  const total = num(block.total) ?? block.series.reduce((s: number, v: unknown) => s + (num(v) ?? 0), 0)
  if (!total) return []
  return block.categories
    .map((cat, i) => {
      const count = num(block.series![i]) ?? 0
      return { label: labelFor(cat), pct: Math.round((count / total) * 1000) / 10, count }
    })
    .filter(it => it.count > 0)
    .slice(0, limit)
}

/** Palika Census 2021 detail from NSO's local-level endpoints, including
 *  ward-weighted household figures. Fetched only when the fold opens. */
export async function fetchNsoPalikaExtra(codes: { province: number; district: number; municipality: number }): Promise<NsoPalikaExtra | null> {
  const q = qs(codes)
  const [religionCaste, facility, literacyInd, disability, oldAge, womenLed, absentee] = await Promise.all([
    getNso<religionCasteData>(`/local-level-container/religion-caste?${q}`),
    getNso<Record<string, facilityBlock>>(`/local-level-container/household-facility?${q}`),
    getNso<Record<string, ChartData & facilityBlock>>(`/local-level-container/literacy-indicator?${q}`),
    getNso<Record<string, facilityBlock>>(`/local-level-container/disability?${q}`),
    getNso<Record<string, facilityBlock>>(`/local-level-container/old-age?${q}`),
    getNso<facilityBlock>(`/local-level-container/female-household-lead?${q}`),
    getNso<ChartData>(`/local-level-container/absentee-indicator?${q}`),
  ])
  if (!religionCaste && !facility && !literacyInd && !disability && !oldAge && !womenLed && !absentee) return null

  let literacy: NsoPalikaExtra['literacy'] = null
  let wardLiteracy: NsoPalikaExtra['wardLiteracy'] = null
  const overall = literacyInd?.overallLiteracyRate
  if (overall?.categories && Array.isArray(overall.series)) {
    const byCat = new Map(overall.categories.map((c, i) => [String(c).toLowerCase(), num((overall.series as unknown[])[i])]))
    if (byCat.has('total')) literacy = { total: byCat.get('total') ?? null, male: byCat.get('male') ?? null, female: byCat.get('female') ?? null }
  }
  const wardBlock = literacyInd?.wardLiteracyStatus
  if (wardBlock?.categories && Array.isArray(wardBlock.series) && wardBlock.categories.length) {
    let min = { ward: 0, pct: Infinity }, max = { ward: 0, pct: -Infinity }
    wardBlock.categories.forEach((c, i) => {
      const p = num(wardBlock.series![i]) ?? 0
      const w = num(c) ?? i + 1
      if (p < min.pct) min = { ward: w, pct: p }
      if (p > max.pct) max = { ward: w, pct: p }
    })
    wardLiteracy = { minWard: min.ward, minPct: min.pct, maxWard: max.ward, maxPct: max.pct, wards: wardBlock.categories.length }
  }

  const absenteePct = (name: string) => {
    if (!Array.isArray(absentee?.series)) return null
    const s = (absentee.series as ChartSeries[]).find(x => String(x.name ?? '').toLowerCase() === name)
    return num(s?.total)
  }

  return {
    religion: countTopList(religionCaste?.religion),
    caste: countTopList(religionCaste?.caste),
    literacy,
    wardLiteracy,
    womenLedPct: weightedPct(womenLed?.series as unknown[], womenLed?.total as unknown[]),
    internetPct: weightedPct(facility?.internetFacility?.series, facility?.internetFacility?.total as unknown[]),
    tapWaterPct: pctOf(facility?.sourceOfDrinkingWater, ['tap_piped1', 'tap_piped2']),
    flushToiletPct: pctOf(facility?.typesOfToilet, ['flush_toilet1', 'flush_toilet2']),
    noToiletPct: pctOf(facility?.typesOfToilet, ['no_toilet']),
    gasCookingPct: pctOf(facility?.cookingFuel, ['lp_gas']),
    disabilityPct: weightedPct(disability?.disabilityRate?.series, disability?.disabilityRate?.total as unknown[]),
    age60PlusPct: sumRatio(oldAge?.ageSixtyPlusData?.countSeries, oldAge?.ageSixtyPlusData?.total as unknown[]),
    absentAbroadPct: absenteePct('absent_abroad'),
    absentCountryPct: absenteePct('absent_country'),
  }
}

/** Census 2021 population per ward of one palika (NSO ward distribution:
 *  male/female series over ward-number categories). Keyed by ward number. */
export async function fetchNsoWardPopulation(codes: { province: number; district: number; municipality: number }): Promise<Record<number, number> | null> {
  const data = await getNso<ChartData>(`/population/distribution/ward?${qs(codes)}`)
  if (!data?.categories?.length || !Array.isArray(data.series)) return null
  const series = data.series as ChartSeries[]
  const named = (name: string) => series.find(s => String(s.name ?? '').toLowerCase() === name)
  const total = named('total') ?? named('both sexes') ?? named('both')
  const male = named('male')
  const female = named('female')
  const out: Record<number, number> = {}
  data.categories.forEach((cat, i) => {
    const ward = num(cat) ?? i + 1
    const v = total ? num(total.data?.[i]) : (num(male?.data?.[i]) ?? 0) + (num(female?.data?.[i]) ?? 0)
    if (v != null && v > 0) out[ward] = v
  })
  return Object.keys(out).length ? out : null
}
