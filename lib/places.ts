// Place knowledge layer: province > district > palika, with open, key-free
// enrichment sources. Everything here is client-safe (all endpoints send CORS).
//
// Sources
//  - Hierarchy (7 / 77 / 753) is bundled in `lib/geo-constants.ts`.
//  - Land area, palika centroids and province codes: bundled snapshots
//    `lib/district-facts.json` + `lib/palika-facts.json` (OCHA COD areas).
//  - Census 2021 + palika centroids: BIPAD / NDRRMA `demographic` + `municipality`.
//  - Weather / air quality: Open-Meteo (via `lib/meteo.ts`).
//  - About text, lead image, nearby landmarks: Wikipedia / Wikimedia (CC BY-SA).

import { DISTRICTS, LOCAL_UNITS, PROVINCES, type DistrictDef, type LocalUnitDef, type ProvinceDef } from '@/lib/geo-constants'
import districtFactsJson from '@/lib/district-facts.json'
import palikaFactsJson from '@/lib/palika-facts.json'
import { fetchBipadDistrictCentroids, fetchBipadPalikaCensus, type PalikaCensus } from '@/lib/bipad'
import { canonDistrictKey, normName } from '@/lib/district-geo'

const HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  Accept: 'application/json',
}

export const KIND_LABEL: Record<LocalUnitDef['kind'], string> = {
  metropolitan: 'Metropolitan city',
  sub_metropolitan: 'Sub-metropolitan city',
  municipality: 'Municipality',
  rural_municipality: 'Rural municipality',
}

export const KIND_ORDER: LocalUnitDef['kind'][] = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality']

export function findProvince(slug: string): ProvinceDef | undefined {
  return PROVINCES.find(p => p.slug === slug)
}

export function findProvinceByName(name: string): ProvinceDef | undefined {
  return PROVINCES.find(p => p.name === name)
}

export function findDistrict(slug: string): DistrictDef | undefined {
  return DISTRICTS.find(d => d.slug === slug)
}

export function findPalika(districtName: string, palikaSlug: string): LocalUnitDef | undefined {
  return LOCAL_UNITS.find(u => u.district === districtName && u.slug === palikaSlug)
}

export function districtsOfProvince(province: string): DistrictDef[] {
  return DISTRICTS.filter(d => d.province === province)
}

export function palikasOfDistrict(district: string): LocalUnitDef[] {
  return LOCAL_UNITS.filter(u => u.district === district)
}

export function provinceOfDistrict(district: string): string {
  return DISTRICTS.find(d => d.name === district)?.province ?? ''
}

export type PlaceArea = { areaSqKm: number | null; nameNe: string | null; lat: number | null; lon: number | null; pcode: string | null }
export type PlaceAreas = { provinces: Record<string, PlaceArea>; districts: Record<string, PlaceArea>; palikas: Record<string, PlaceArea> }

/** Key for a palika row (slugs collide across districts, so scope by parent). */
export function palikaKey(district: string, slug: string): string {
  return `${canonDistrictKey(district)}:${slug}`
}

/** OCHA COD province codes. */
const PROVINCE_PCODE: Record<string, string> = {
  koshi: 'NP01', madhesh: 'NP02', bagmati: 'NP03', gandaki: 'NP04',
  lumbini: 'NP05', karnali: 'NP06', sudurpashchim: 'NP07',
}

/** Land area, centre point and province code for every province, district
 *  and palika, built straight from the bundled snapshots:
 *  `district-facts.json` carries the OCHA COD district areas,
 *  `palika-facts.json` the palika areas and centroids, and a province area
 *  is the sum of its districts. */
let cachedPlaceAreas: PlaceAreas | undefined

/** Snapshot-only lookup: safe to use in the initial HTML without a network call. */
export function bundledPlaceAreas(): PlaceAreas {
  if (cachedPlaceAreas) return cachedPlaceAreas
  const out: PlaceAreas = { provinces: {}, districts: {}, palikas: {} }
  const base = (): PlaceArea => ({ areaSqKm: null, nameNe: null, lat: null, lon: null, pcode: null })

  const districtByCanon = new Map((districtFactsJson as Array<{ name: string; areaSqKm: number | null }>).map(f => [canonDistrictKey(f.name), f]))
  for (const d of DISTRICTS) {
    out.districts[d.slug] = { ...base(), areaSqKm: districtByCanon.get(canonDistrictKey(d.name))?.areaSqKm ?? null }
  }

  const palikaByKey = new Map((palikaFactsJson as Array<{ slug: string; district: string | null; areaSqKm: number | null; lat: number | null; lon: number | null }>).map(f => [palikaKey(f.district ?? '', f.slug), f]))
  for (const u of LOCAL_UNITS) {
    const fact = palikaByKey.get(palikaKey(u.district, u.slug))
    out.palikas[palikaKey(u.district, u.slug)] = fact
      ? { ...base(), areaSqKm: fact.areaSqKm, lat: fact.lat, lon: fact.lon }
      : base()
  }

  for (const p of PROVINCES) {
    const sum = DISTRICTS.filter(d => d.province === p.name).reduce((s, d) => s + (out.districts[d.slug]?.areaSqKm ?? 0), 0)
    out.provinces[p.slug] = { ...base(), areaSqKm: sum > 0 ? sum : null, pcode: PROVINCE_PCODE[p.slug] ?? null }
  }
  cachedPlaceAreas = out
  return out
}

/** Retain async contract for other existing client consumers. */
export async function fetchPlaceAreas(): Promise<PlaceAreas> {
  return bundledPlaceAreas()
}

export type DistrictGeoMeta = { id: number | null; lat: number | null; lon: number | null }

/** BIPAD district id + centroid, keyed by `canonDistrictKey(district)`.
 *  BIPAD spells several districts differently (Chitwan, Dhanusa, Makwanpur, Kavrepalanchok),
 *  so plain `normName` lookups miss them. */
export async function fetchDistrictGeoMeta(): Promise<Record<string, DistrictGeoMeta>> {
  const { results } = await fetchBipadDistrictCentroids()
  const out: Record<string, DistrictGeoMeta> = {}
  for (const d of results) {
    const name = String(d.title ?? '')
    if (!name) continue
    out[canonDistrictKey(name)] = {
      id: typeof d.id === 'number' ? d.id : null,
      lat: d.centroid?.coordinates?.[1] ?? null,
      lon: d.centroid?.coordinates?.[0] ?? null,
    }
  }
  return out
}

/** Census 2021 rows for every palika of a district, keyed by `normName(name)`. */
export async function fetchDistrictPalikaCensus(districtId: number): Promise<{ year: string; rows: PalikaCensus[]; byName: Record<string, PalikaCensus> }> {
  return fetchBipadPalikaCensus(districtId)
}

/** Transliteration folded for fuzzy matching: ph->f, kh->k, chh/ch->c, th->t, w->v, ee->i, aa->a, ... */
function roughKey(s: string): string {
  return normName(s)
    .replace(/ph/g, 'f').replace(/kh/g, 'k').replace(/chh/g, 'c').replace(/ch/g, 'c')
    .replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b').replace(/gh/g, 'g')
    .replace(/jh/g, 'j').replace(/sh/g, 's').replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/aa/g, 'a').replace(/w/g, 'v').replace(/y/g, 'i').replace(/z/g, 'j')
}

/** Census row for one palika. BIPAD and the boundary file spell names differently
 *  (Gharapjhong/Gharpajhong, Baragung Muktikhsetra/Varagung Muktichhetra, Barah/
 *  Barahachhetra, "Godawari_Kailali"), so fall back through rough-key equality,
 *  first-word matching, then edit distance. */
export function palikaCensusOf(byName: Record<string, PalikaCensus>, name: string): PalikaCensus | undefined {
  const key = normName(name)
  const direct = byName[key]
  if (direct) return direct

  const rough = roughKey(name)
  const entries = Object.entries(byName)
  for (const [k, row] of entries) if (roughKey(k) === rough) return row

  const head = name.split(/[\s-]+/)[0] ?? ''
  if (head && normName(head) !== key) {
    const h = normName(head)
    if (byName[h]) return byName[h]
    const hr = roughKey(head)
    for (const [k, row] of entries) if (roughKey(k) === hr) return row
    const headLimit = hr.length >= 8 ? 2 : 1
    let headBest: PalikaCensus | undefined
    let headDist = headLimit + 1
    for (const [k, row] of entries) {
      const rk = roughKey(k)
      if (Math.abs(rk.length - hr.length) > headLimit) continue
      const d = editDistance(rk, hr)
      if (d <= headLimit && d < headDist) { headDist = d; headBest = row }
    }
    if (headBest) return headBest
  }

  const limit = rough.length >= 10 ? 4 : rough.length >= 7 ? 3 : 2
  let best: PalikaCensus | undefined
  let bestDist = limit + 1
  for (const [k, row] of entries) {
    const rk = roughKey(k)
    const minLen = Math.min(rk.length, rough.length)
    const d = minLen >= 5 && (rk.includes(rough) || rough.includes(rk)) ? 1 : editDistance(rk, rough)
    if (d <= limit && d < bestDist) { bestDist = d; best = row }
  }
  return best
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

// ── Weather helpers (Open-Meteo WMO codes) ───────────────────────────────────

/** WMO weather code → short human label (Open-Meteo `weather_code`). */
export function wmoText(code: number | null | undefined): string {
  if (code == null) return 'Unknown'
  if (code === 0) return 'Clear sky'
  if (code === 1) return 'Mainly clear'
  if (code === 2) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if (code === 45 || code === 48) return 'Fog'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rain'
  if (code >= 71 && code <= 77) return 'Snow'
  if (code >= 80 && code <= 82) return 'Rain showers'
  if (code === 85 || code === 86) return 'Snow showers'
  if (code === 95) return 'Thunderstorm'
  if (code === 96 || code === 99) return 'Thunderstorm, hail'
  return 'Unknown'
}

export type DailyForecast = { date: string; max: number | null; min: number | null; code: number | null; rainChance: number | null }

/** 5-day daily forecast straight from Open-Meteo (no key, CORS-open). */
export async function fetchDailyForecast(lat: number, lon: number, days = 5): Promise<DailyForecast[]> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=${days}&timezone=Asia%2FKathmandu`,
      { headers: HEADERS },
    )
    if (!res.ok) return []
    const d = (await res.json())?.daily
    if (!d?.time) return []
    return (d.time as string[]).map((date, i) => ({
      date,
      max: d.temperature_2m_max?.[i] ?? null,
      min: d.temperature_2m_min?.[i] ?? null,
      code: d.weather_code?.[i] ?? null,
      rainChance: d.precipitation_probability_max?.[i] ?? null,
    }))
  } catch {
    return []
  }
}

// ── Wikipedia ────────────────────────────────────────────────────────────────

export type WikiSummary = {
  title: string
  extract: string
  image: string | null
  url: string
  lat: number | null
  lon: number | null
}

function wikiUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
}

async function wikiSummary(title: string): Promise<WikiSummary | null> {
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`, { headers: HEADERS })
    if (!res.ok) return null
    const j = await res.json()
    if (!j || j.type === 'disambiguation' || j.type === 'no-extract' || !j.extract) return null
    return {
      title: j.title ?? title,
      extract: j.extract,
      image: j.thumbnail?.source ?? j.originalimage?.source ?? null,
      url: j.content_urls?.desktop?.page ?? wikiUrl(title),
      lat: j.coordinates?.lat ?? null,
      lon: j.coordinates?.lon ?? null,
    }
  } catch {
    return null
  }
}

/** Resolve a spelling variant to a real article title (e.g. "Chitawan District" -> "Chitwan District"). */
async function wikiSearchTitle(query: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=1&format=json&origin=*&srprop=`,
      { headers: HEADERS },
    )
    if (!res.ok) return null
    const j = await res.json()
    const title: string | undefined = j?.query?.search?.[0]?.title
    if (!title || /^(list of|disambiguation)/i.test(title)) return null
    return title
  } catch {
    return null
  }
}

/** Page summary + lead image. Tries the given titles, then a Wikipedia search for the first. */
export async function fetchWikiSummary(...titles: string[]): Promise<WikiSummary | null> {
  for (const t of titles) {
    if (!t) continue
    const hit = await wikiSummary(t)
    if (hit) return hit
  }
  const first = titles.find(Boolean)
  if (!first) return null
  const guess = await wikiSearchTitle(`${first} Nepal`)
  if (guess && !titles.includes(guess)) return wikiSummary(guess)
  return null
}

export type NearbyPlace = {
  title: string
  extract: string
  image: string | null
  distanceKm: number
  url: string
  lat: number
  lon: number
  sitelinks?: number
}

const ADMINISTRATIVE_PLACE_LEAD = /\b(?:is|was)\s+(?:a|an|the)\s+(?:former\s+)?(?:village development committee|rural municipality|municipality|metropolitan city|sub-metropolitan city|district|ward|village|town|settlement)\b/i
const NON_PLACE_LEAD = /\b(?:is|was)\s+(?:a|an|the)\s+(?:\d{4}\s+)?(?:earthquake|massacre|election|constituency|general election|battle|treaty|incident|crash|accident|pandemic|outbreak|census|airline|school|college|academy|campus|hospital|university|political party|television|radio station)\b/i
const LANDMARK_KEYWORDS = /\b(?:temple|monastery|stupa|shrine|gompa|mandir|lake|national park|wildlife reserve|conservation area|waterfall|cave|palace|durbar|museum|monument|mountain|peak|hill|heritage|pilgrimage|garden|glacier|viewpoint|sanctuary|fort)\b/i

export type ProvinceAttraction = {
  title: string
  extract: string
  image: string | null
  url: string
  lat: number
  lon: number
  sitelinks: number
}

type SparqlValue = { value?: string }
type SparqlBinding = {
  placeLabel?: SparqlValue
  coord?: SparqlValue
  article?: SparqlValue
  links?: SparqlValue
}

const ATTRACTION_TYPES = [
  'Q570116',  // tourist attraction
  'Q842402',  // Hindu temple
  'Q44539',   // temple
  'Q46169',   // national park
  'Q473972',  // protected area
  'Q23397',   // lake
  'Q8502',    // mountain
  'Q39816',   // valley
  'Q4989906', // monument
  'Q839954',  // archaeological site
  'Q1779653', // stupa
  'Q337986',  // shrine
  'Q33506',   // museum
  'Q16560',   // palace
  'Q57821',   // fortification
  'Q9259',    // UNESCO World Heritage site
  'Q34038',   // waterfall
  'Q44613',   // monastery
  'Q35509',   // cave
  'Q179049',  // nature reserve
  'Q2434238', // conservation area
  'Q697295',  // shrine
  'Q174782',  // public square
  'Q133056',  // mountain pass
]

const DISTRICT_WIKI_ALIASES: Record<string, string[]> = {
  Chitawan: ['Chitwan District', 'Chitawan District'],
  Dhanusa: ['Dhanusha District', 'Dhanusa District'],
  Makwanpur: ['Makawanpur District', 'Makwanpur District'],
  Sindhupalchok: ['Sindhupalchowk District', 'Sindhupalchok District'],
  Kabhrepalanchok: ['Kavrepalanchok District', 'Kabhrepalanchok District'],
  Terhathum: ['Tehrathum District', 'Terhathum District'],
  'Nawalparasi East': ['Nawalpur District', 'Nawalparasi East District'],
  'Nawalparasi West': ['Parasi District', 'Nawalparasi West District'],
  'Rukum East': ['Eastern Rukum District', 'Rukum East District'],
  'Rukum West': ['Western Rukum District', 'Rukum West District'],
}

function districtWikiLabels(districtName: string): string[] {
  return DISTRICT_WIKI_ALIASES[districtName] ?? [`${districtName} District`]
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10
}

function articleTitleFromUrl(url: string): string | null {
  const match = /\/wiki\/([^?#]+)/.exec(url)
  if (!match) return null
  try {
    return decodeURIComponent(match[1]).replace(/_/g, ' ')
  } catch {
    return match[1].replace(/_/g, ' ')
  }
}

type GeoSearchItem = { pageid: number; title: string; dist: number; lat: number; lon: number }
type WikiPage = {
  title: string
  extract?: string
  thumbnail?: { source?: string }
  pageviews?: Record<string, number | null>
}

async function fetchWikiDetails(titles: string[], withPageviews = false): Promise<Map<string, WikiPage>> {
  const map = new Map<string, WikiPage>()
  if (!titles.length) return map
  const chunks: string[][] = []
  for (let i = 0; i < titles.length; i += 20) chunks.push(titles.slice(i, i + 20))

  await Promise.all(chunks.map(async chunk => {
    try {
      const props = withPageviews ? 'pageimages|extracts|pageviews&pvipdays=14' : 'pageimages|extracts'
      const res = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(chunk.join('|'))}&prop=${props}&exintro=1&explaintext=1&exlimit=max&piprop=thumbnail&pithumbsize=480&format=json&origin=*&redirects=1`,
        { headers: HEADERS },
      )
      if (!res.ok) return
      const det = await res.json()
      const normalized: Record<string, string> = {}
      for (const n of det?.query?.normalized ?? []) normalized[n.from] = n.to
      const redirects: Record<string, string> = {}
      for (const r of det?.query?.redirects ?? []) redirects[r.from] = r.to
      const pages = new Map<string, WikiPage>()
      for (const p of Object.values(det?.query?.pages ?? {}) as WikiPage[]) pages.set(p.title, p)

      for (const rawTitle of chunk) {
        const resolved = redirects[normalized[rawTitle] ?? rawTitle] ?? normalized[rawTitle] ?? rawTitle
        const page = pages.get(resolved)
        if (page) map.set(rawTitle, page)
      }
    } catch {
      // Best-effort detail hydration
    }
  }))

  return map
}

async function runSparql(query: string): Promise<SparqlBinding[]> {
  try {
    const res = await fetch(
      `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
      { headers: HEADERS },
    )
    if (!res.ok) return []
    const json = await res.json()
    return json?.results?.bindings ?? []
  } catch {
    return []
  }
}

function parseSparqlAttractions(bindings: SparqlBinding[], limit: number): ProvinceAttraction[] {
  const seenTitles = new Set<string>()
  const seenUrls = new Set<string>()
  const picks: ProvinceAttraction[] = []

  for (const b of bindings) {
    const title = String(b.placeLabel?.value ?? '').trim()
    const article = String(b.article?.value ?? '')
    const coord = String(b.coord?.value ?? '')
    const match = coord.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/)
    if (!title || !article || !match) continue
    const articleTitle = (articleTitleFromUrl(article) ?? title).toLowerCase()
    const key = title.toLowerCase()
    if (seenTitles.has(key) || seenUrls.has(articleTitle)) continue
    seenTitles.add(key)
    seenUrls.add(articleTitle)
    picks.push({
      title,
      extract: '',
      image: null,
      url: article,
      lon: Number(match[1]),
      lat: Number(match[2]),
      sitelinks: Number(b.links?.value ?? 0),
    })
    if (picks.length >= limit) break
  }
  return picks
}

/** Province-wide attractions from Wikidata (1-3 administrative hops), ranked by
 *  Wikipedia language editions, then hydrated with English extracts and images. */
export async function fetchProvinceAttractions(wikidata: string, limit = 12): Promise<ProvinceAttraction[]> {
  if (!/^Q\d+$/.test(wikidata)) return []
  const query = `
SELECT DISTINCT ?place ?placeLabel ?coord ?article ?links WHERE {
  VALUES ?type { ${ATTRACTION_TYPES.map(t => `wd:${t}`).join(' ')} }
  { ?place wdt:P131 wd:${wikidata} . }
  UNION
  { ?place wdt:P131/wdt:P131 wd:${wikidata} . }
  UNION
  { ?place wdt:P131/wdt:P131/wdt:P131 wd:${wikidata} . }
  ?place wdt:P31 ?type .
  ?place wdt:P625 ?coord .
  ?place wikibase:sitelinks ?links .
  ?article schema:about ?place; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?links)
LIMIT 36`

  const bindings = await runSparql(query)
  const picks = parseSparqlAttractions(bindings, limit)
  if (!picks.length) return []

  const lookupTitles = picks.map(p => articleTitleFromUrl(p.url) ?? p.title)
  const pages = await fetchWikiDetails(lookupTitles, false)

  return picks
    .map((place, index) => {
      const page = pages.get(lookupTitles[index]!) ?? pages.get(place.title)
      return {
        ...place,
        extract: (page?.extract ?? '').trim(),
        image: page?.thumbnail?.source ?? null,
      }
    })
    .filter(place => Boolean(place.extract))
}

function pageViews14d(page?: WikiPage): number {
  if (!page?.pageviews) return 0
  let total = 0
  for (const val of Object.values(page.pageviews)) {
    if (typeof val === 'number' && Number.isFinite(val)) total += val
  }
  return total
}

function isSkippableArticle(title: string, extract: string, excludeLower?: string): boolean {
  if (!extract) return true
  if (excludeLower && title.toLowerCase().includes(excludeLower) && ADMINISTRATIVE_PLACE_LEAD.test(extract)) return true
  const lead = extract.split(/(?<=[.!?])\s/, 1)[0] ?? extract
  if (ADMINISTRATIVE_PLACE_LEAD.test(lead)) return true
  if (NON_PLACE_LEAD.test(lead) && !LANDMARK_KEYWORDS.test(lead)) return true
  return false
}

/** Notable nearby places around a coordinate via Wikipedia geosearch, ranked by
 *  14-day pageviews, photo availability, landmark keywords, and proximity. */
export async function fetchNearbyPlaces(
  lat: number,
  lon: number,
  radiusM = 12000,
  limit = 8,
  excludeName?: string,
): Promise<NearbyPlace[]> {
  const radius = Math.min(Math.round(radiusM), 10000)
  try {
    const geoRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}%7C${lon}&gsradius=${radius}&gslimit=40&format=json&origin=*`,
      { headers: HEADERS },
    )
    if (!geoRes.ok) return []
    const geo = await geoRes.json()
    const items: GeoSearchItem[] = geo?.query?.geosearch ?? []
    if (!items.length) return []

    const pages = await fetchWikiDetails(items.map(i => i.title), true)
    const excludeLower = excludeName?.trim().toLowerCase()
    const scored: { place: NearbyPlace; score: number }[] = []

    for (const item of items) {
      const page = pages.get(item.title)
      const extract = (page?.extract ?? '').trim()
      if (isSkippableArticle(item.title, extract, excludeLower)) continue
      const distanceKm = Math.round((item.dist / 1000) * 10) / 10
      const views = pageViews14d(page)
      const hasImage = Boolean(page?.thumbnail?.source)
      const isLandmark = LANDMARK_KEYWORDS.test(`${item.title} ${extract.slice(0, 260)}`)
      const score = Math.log1p(views) * 12 + (hasImage ? 25 : 0) + (isLandmark ? 20 : 0) - distanceKm * 0.8
      scored.push({
        score,
        place: {
          title: item.title,
          extract,
          image: page?.thumbnail?.source ?? null,
          distanceKm,
          url: wikiUrl(item.title),
          lat: item.lat,
          lon: item.lon,
        },
      })
    }

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(entry => entry.place)
  } catch {
    return []
  }
}

/**
 * Best places to visit for a district or palika: combines Wikidata landmark
 * attractions (within radius + district administrative containment, ranked by
 * Wikipedia sitelinks) with top-scored Wikipedia geosearch landmarks.
 */
export async function fetchRecommendedPlaces({
  lat,
  lon,
  districtName,
  palikaName,
  radiusKm = 25,
  limit = 6,
}: {
  lat: number
  lon: number
  districtName?: string
  palikaName?: string
  radiusKm?: number
  limit?: number
}): Promise<NearbyPlace[]> {
  const aroundQuery = `
SELECT DISTINCT ?place ?placeLabel ?coord ?article ?links WHERE {
  SERVICE wikibase:around {
    ?place wdt:P625 ?coord .
    bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral .
    bd:serviceParam wikibase:radius "${radiusKm}" .
  }
  VALUES ?type { ${ATTRACTION_TYPES.map(t => `wd:${t}`).join(' ')} }
  ?place wdt:P31 ?type .
  ?place wdt:P17 wd:Q837 .
  ?place wikibase:sitelinks ?links .
  ?article schema:about ?place; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?links)
LIMIT 16`

  const districtQuery = districtName && !palikaName
    ? `
SELECT DISTINCT ?place ?placeLabel ?coord ?article ?links WHERE {
  VALUES ?dLabel { ${districtWikiLabels(districtName).map(l => `"${l}"@en`).join(' ')} }
  VALUES ?type { ${ATTRACTION_TYPES.map(t => `wd:${t}`).join(' ')} }
  ?district wdt:P17 wd:Q837 ; rdfs:label ?dLabel .
  { ?place wdt:P131 ?district . } UNION { ?place wdt:P131/wdt:P131 ?district . }
  ?place wdt:P31 ?type ; wdt:P625 ?coord ; wikibase:sitelinks ?links .
  ?article schema:about ?place; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?links)
LIMIT 16`
    : null

  const [aroundBindings, districtBindings, nearbyPicks] = await Promise.all([
    runSparql(aroundQuery),
    districtQuery ? runSparql(districtQuery) : Promise.resolve([]),
    fetchNearbyPlaces(lat, lon, 10000, limit * 2, palikaName ?? districtName),
  ])

  const mergedSparql = parseSparqlAttractions(
    [...districtBindings, ...aroundBindings].sort((a, b) => Number(b.links?.value ?? 0) - Number(a.links?.value ?? 0)),
    limit * 2,
  )

  const excludeNames = [palikaName, districtName].filter((v): v is string => Boolean(v)).map(v => v.toLowerCase())
  const filteredSparql = mergedSparql.filter(item => {
    const t = item.title.toLowerCase()
    return !excludeNames.some(ex => t === ex || t === `${ex} district` || t === `${ex} valley` && ex !== 'kathmandu')
  })

  const lookupTitles = filteredSparql.map(p => articleTitleFromUrl(p.url) ?? p.title)
  const wikiDetails = await fetchWikiDetails(lookupTitles, false)

  const out: NearbyPlace[] = []
  const seenUrls = new Set<string>()
  const seenTitles = new Set<string>()

  for (let i = 0; i < filteredSparql.length; i++) {
    const item = filteredSparql[i]!
    const canonicalTitle = lookupTitles[i]!
    const page = wikiDetails.get(canonicalTitle) ?? wikiDetails.get(item.title)
    const extract = (page?.extract ?? '').trim()
    if (!extract) continue
    const urlKey = canonicalTitle.toLowerCase()
    const nameKey = item.title.toLowerCase()
    if (seenUrls.has(urlKey) || seenTitles.has(nameKey)) continue
    seenUrls.add(urlKey)
    seenTitles.add(nameKey)
    out.push({
      title: item.title,
      extract,
      image: page?.thumbnail?.source ?? null,
      distanceKm: haversineKm(lat, lon, item.lat, item.lon),
      url: item.url,
      lat: item.lat,
      lon: item.lon,
      sitelinks: item.sitelinks,
    })
    if (out.length >= limit) break
  }

  for (const place of nearbyPicks) {
    if (out.length >= limit) break
    const urlKey = (articleTitleFromUrl(place.url) ?? place.title).toLowerCase()
    const nameKey = place.title.toLowerCase()
    if (seenUrls.has(urlKey) || seenTitles.has(nameKey)) continue
    seenUrls.add(urlKey)
    seenTitles.add(nameKey)
    out.push(place)
  }

  return out
}
