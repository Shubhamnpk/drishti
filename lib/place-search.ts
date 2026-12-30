import { DISTRICTS, LOCAL_UNITS, PROVINCES, type LocalUnitKind } from './geo-constants'
import { boundedSearchEditDistance, normalizeSearchText } from './search-ranking'
import { provinceNameNe, districtNameNe, palikaNameNe } from './place-names-ne'

type PlaceKind = 'province' | 'district' | 'palika'
export type PlaceIntentHit = {
  id: string
  kind: PlaceKind | 'page'
  label: string
  sub: string
  labelNe?: string
  subNe?: string
  href: string
  map?: boolean
}

type Place = {
  id: string
  name: string
  nameNe?: string
  kind: PlaceKind
  unitKind?: LocalUnitKind
  province: string
  district?: string
  href: string
  aliases: string[]
}

const normalize = normalizeSearchText
const districtByName = new Map(DISTRICTS.map(d => [d.name, d]))
const districtAliases: Record<string, string[]> = {
  // The source uses both Kathmandu spellings (district and municipality).
  Kathmandu: [palikaNameNe('Kathmandu', 'kathmandu') ?? 'काठमाडौँ'],
  Chitawan: ['Chitwan'],
  Dhanusa: ['Dhanusha'],
  Kavrepalanchok: ['Kabhrepalanchok', 'Kavrepalanchowk', 'Kavre'],
  Makwanpur: ['Makawanpur'],
  Sindhupalchok: ['Sindhupalchowk'],
  Terhathum: ['Tehrathum'],
  Kapilbastu: ['Kapilvastu'],
}

const places: Place[] = [
  ...PROVINCES.map(p => ({
    id: `province:${p.slug}`, name: p.name, nameNe: provinceNameNe(p.name), kind: 'province' as const,
    province: p.name, href: `/provinces/${p.slug}`, aliases: [],
  })),
  ...DISTRICTS.map(d => ({
    id: `district:${d.slug}`, name: d.name, nameNe: districtNameNe(d.name), kind: 'district' as const,
    province: d.province, district: d.name, href: `/districts/${d.slug}`,
    aliases: districtAliases[d.name] ?? [],
  })),
  ...LOCAL_UNITS.flatMap(u => {
    const d = districtByName.get(u.district)
    if (!d) return []
    return [{
      id: `palika:${d.slug}:${u.slug}`, name: u.name, nameNe: palikaNameNe(u.district, u.slug), kind: 'palika' as const, unitKind: u.kind,
      province: u.province, district: u.district, href: `/districts/${d.slug}/${u.slug}`,
      aliases: u.slug === 'janakpurdham' ? ['Janakpur'] :
        d.slug === 'kathmandu' && u.slug === 'kathmandu' ? [districtNameNe('Kathmandu') ?? 'काठमाडौं'] : [],
    }]
  }),
]

const unitLabels: Record<LocalUnitKind, string> = {
  metropolitan: 'Metropolitan city',
  sub_metropolitan: 'Sub-metropolitan city',
  municipality: 'Municipality',
  rural_municipality: 'Rural municipality',
}
export const unitLabelsNe: Record<LocalUnitKind, string> = {
  metropolitan: 'महानगरपालिका',
  sub_metropolitan: 'उपमहानगरपालिका',
  municipality: 'नगरपालिका',
  rural_municipality: 'गाउँपालिका',
}
const placeKindLabel = (p: Place) => p.kind === 'province'
  ? 'Province' : p.kind === 'district' ? 'District' : unitLabels[p.unitKind!]
const placeKindLabelNe = (p: Place) => p.kind === 'province'
  ? 'प्रदेश' : p.kind === 'district' ? 'जिल्ला' : unitLabelsNe[p.unitKind!]
const normalizedNames = new Map(places.map(p => [p.id, [p.name, ...(p.nameNe ? [p.nameNe] : []), ...p.aliases].map(normalize)]))
const namesFor = (p: Place) => normalizedNames.get(p.id) ?? []
const knownPlaceNames = new Set(places.flatMap(namesFor))
const knownPlaceWords = new Set([...knownPlaceNames].flatMap(name => name.split(' ')))
const ancestorWordsById = new Map(places.map(p => [p.id,
  [p.province, provinceNameNe(p.province) ?? '', p.district ?? '', districtNameNe(p.district ?? '') ?? '', ...(districtAliases[p.district ?? ''] ?? [])]
    .flatMap(text => normalize(text).split(' ')).filter(Boolean),
]))
const placeNamesById = new Map(places.map(p => [p.id, [p.name, ...p.aliases]]))
/** Explicit known spellings only; no phonetic transliteration guesses. */
export function placeSearchAliases(id: string): readonly string[] {
  return placeNamesById.get(id) ?? []
}
// Strip a Nepali grammatical suffix only if the remaining name occurs in the
// canonical administrative hierarchy. Never invent a Roman transliteration.
function placeToken(token: string): string {
  if (knownPlaceWords.has(token)) return token
  for (const suffix of ['को', 'का', 'की', 'मा', 'बाट', 'लाई']) {
    const base = token.endsWith(suffix) ? token.slice(0, -suffix.length) : ''
    if (base && (knownPlaceWords.has(base) || kindAliases.has(base) || placeFillers.has(base))) return base
  }
  return token
}

function context(p: Place): string {
  if (p.kind === 'province') return 'Province · Nepal'
  if (p.kind === 'district') return `${p.province} Province · District`
  return `${p.district} · ${p.province} Province · ${placeKindLabel(p)}`
}

function contextNe(p: Place): string {
  if (p.kind === 'province') return 'प्रदेश · नेपाल'
  const province = provinceNameNe(p.province) ?? p.province
  if (p.kind === 'district') return `${province} प्रदेश · जिल्ला`
  const district = districtNameNe(p.district ?? '') ?? p.district
  return `${district} · ${province} प्रदेश · ${placeKindLabelNe(p)}`
}

/** Engine-independent link. The atlas resolves canonical region names itself. */
function placeMapHref(p: Place): string {
  const params = new URLSearchParams({ province: p.province })
  if (p.district) params.set('district', p.district)
  if (p.kind === 'palika') params.set('palika', p.name)
  return `/map?${params.toString()}`
}

function profileHit(p: Place, visiting = false, approximate = false): PlaceIntentHit {
  return {
    id: p.id, kind: p.kind, label: p.name, labelNe: p.nameNe,
    sub: `${approximate ? 'Spelling match · ' : ''}${context(p)}${visiting ? ' · Explore landmarks and nearby places' : ''}`,
    subNe: `${approximate ? 'हिज्जेसँग मिल्दो · ' : ''}${contextNe(p)}${visiting ? ' · प्रमुख स्थल र वरपरका ठाउँहरू हेर्नुहोस्' : ''}`,
    href: p.href,
  }
}

function mapHit(p: Place, approximate = false): PlaceIntentHit {
  const suffix = p.kind === 'district' ? ' district' : p.kind === 'province' ? ' province' :
    places.some(other => other.name === p.name && other.id !== p.id) ? ` ${placeKindLabel(p).toLowerCase()}` : ''
  return {
    id: `map:${p.id}`, kind: 'page', map: true, label: `Map of ${p.name}${suffix}`,
    labelNe: `${p.nameNe ?? p.name}${suffix ? ' ' + placeKindLabelNe(p) : ''}को नक्सा`,
    sub: `${approximate ? 'Spelling match · ' : ''}Interactive atlas · ${context(p)}`, href: placeMapHref(p),
    subNe: `${approximate ? 'हिज्जेसँग मिल्दो · ' : ''}अन्तरक्रियात्मक नक्सा · ${contextNe(p)}`,
  }
}

const mapWords = /\b(?:maps?|atlas|naksa|naksha)\b|नक्सा|नक्शा/u
const visitWords = /\b(?:places?\s+to\s+visit|visiting\s+places?|visit\s+places?|(?:best|top)\s+places?|where\s+(?:can\s+i\s+)?(?:to\s+)?visit|tourist\s+(?:places?|attractions?|destinations?|spots?)|travel\s+destinations?|sightseeing|(?:popular|nearby)\s+places?|things\s+to\s+see|what\s+to\s+see|attractions?|landmarks?)\b|घुम्नलायक ठाउँ|घुम्ने ठाउँ|पर्यटकीय स्थल/u
const ignoreWords = new Set(['show', 'me', 'find', 'open', 'please', 'the', 'a', 'of', 'in', 'for', 'on', 'to', 'around', 'near', 'best', 'top', 'some', 'all', 'good', 'nepal', 'maps', 'map', 'atlas', 'naksa', 'visit', 'visiting', 'places', 'place', 'tourist', 'tourism', 'travel', 'destinations', 'destination', 'spots', 'spot', 'popular', 'nearby', 'things', 'what', 'where', 'can', 'i', 'see', 'sightseeing', 'attractions', 'attraction', 'landmark', 'landmarks'])
const kindWords = new Set(['district', 'province', 'municipality', 'palika', 'rural', 'city', 'metropolitan', 'sub', 'local', 'unit'])
const kindAliases = new Map(Object.entries({
  'जिल्ला': ['district'], jilla: ['district'],
  'प्रदेश': ['province'], pradesh: ['province'],
  'नगरपालिका': ['municipality'], nagarpalika: ['municipality'],
  'गाउँपालिका': ['rural', 'municipality'], gaunpalika: ['rural', 'municipality'], gaupalika: ['rural', 'municipality'],
  'महानगरपालिका': ['metropolitan'], 'उपमहानगरपालिका': ['sub', 'metropolitan'],
  'पालिका': ['palika'], 'स्थानीय': ['local'], 'तह': ['unit'],
}).map(([key, words]) => [normalize(key), words] as const))
const placeFillers = new Set(['को', 'का', 'की', 'मा', 'बाट', 'लाई', 'नेपाल', 'नक्सा', 'नक्शा', 'नक्सामा', 'नक्शामा', 'हेर्नुहोस्', 'देखाउनुहोस्', 'मलाई', 'घुम्नलायक', 'घुम्ने', 'ठाउँ', 'ठाउँहरू', 'पर्यटकीय', 'स्थल', 'स्थलहरू', 'naksha', 'ko', 'ma'].map(normalize))

function findPlaces(tokens: string[]): Place[] {
  const nameTokens = tokens.filter(t => !kindWords.has(t))
  if (!nameTokens.length) return []
  const nameQuery = nameTokens.join(' ')
  const asksLocal = tokens.some(t => ['municipality', 'palika', 'rural', 'city', 'metropolitan', 'local'].includes(t))
  const asksDistrict = tokens.includes('district')
  const asksProvince = tokens.includes('province')
  const scored = places.flatMap(p => {
    if (asksLocal && p.kind !== 'palika') return []
    if (asksLocal && tokens.includes('rural') && p.unitKind !== 'rural_municipality') return []
    if (asksLocal && tokens.includes('metropolitan') && p.unitKind !== (tokens.includes('sub') ? 'sub_metropolitan' : 'metropolitan')) return []
    const names = namesFor(p)
    const ancestorWords = ancestorWordsById.get(p.id) ?? []
    const exact = names.includes(nameQuery)
    const qualified = names.some(name => {
      const words = name.split(' ')
      return words.every(t => nameTokens.includes(t))
        && nameTokens.every(t => words.includes(t) || ancestorWords.includes(t))
    })
    if (!exact && !qualified) return []
    // When a name is both a district and a municipality, the unqualified
    // query prefers the larger region; an explicit municipality wins.
    // Ancestor qualifiers (e.g. Thakre Dhading district) still work.
    if (asksDistrict && !asksLocal && exact && p.kind !== 'district' &&
        places.some(d => d.kind === 'district' && namesFor(d).includes(nameQuery))) return []
    if (asksProvince && !asksLocal && exact && p.kind !== 'province' &&
        places.some(d => d.kind === 'province' && namesFor(d).includes(nameQuery))) return []
    const level = p.kind === 'province' ? 3 : p.kind === 'district' ? 2 : 1
    return [{ p, score: (exact ? 100 : 50) + level }]
  })
  return scored.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name) || a.p.province.localeCompare(b.p.province) || a.p.id.localeCompare(b.p.id)).map(x => x.p)
}

// Only promote a spelling fallback if one canonical place name is uniquely
// closest. District/municipality records sharing that canonical name remain
// separate choices. Ambiguous unrelated names never become a guessed map pin.
function fuzzyPlaces(tokens: string[]): Place[] {
  const nameQuery = tokens.filter(t => !kindWords.has(t)).join(' ')
  if (nameQuery.length < 5 || /\d/.test(nameQuery)) return []
  const asksLocal = tokens.some(t => ['municipality', 'palika', 'rural', 'city', 'metropolitan', 'local'].includes(t))
  const asksDistrict = tokens.includes('district') && !asksLocal
  const asksProvince = tokens.includes('province') && !asksLocal
  const limit = nameQuery.length >= 10 ? 2 : 1
  const matches = places.flatMap(p => {
    if (asksLocal && p.kind !== 'palika') return []
    if (asksDistrict && p.kind !== 'district') return []
    if (asksProvince && p.kind !== 'province') return []
    if (asksLocal && tokens.includes('rural') && p.unitKind !== 'rural_municipality') return []
    if (asksLocal && tokens.includes('metropolitan') && p.unitKind !== (tokens.includes('sub') ? 'sub_metropolitan' : 'metropolitan')) return []
    const sameScript = namesFor(p).filter(name => /\p{Script=Devanagari}/u.test(name) === /\p{Script=Devanagari}/u.test(nameQuery))
    const distance = Math.min(...sameScript.map(name => boundedSearchEditDistance(nameQuery, name, limit)))
    return distance <= limit ? [{ p, distance }] : []
  })
  if (!matches.length) return []
  const best = Math.min(...matches.map(m => m.distance))
  const closest = matches.filter(m => m.distance === best).map(m => m.p)
  const names = new Set(closest.map(p => normalize(p.name)))
  if (names.size !== 1) return []
  const level = { province: 3, district: 2, palika: 1 }
  return closest.sort((a, b) => level[b.kind] - level[a.kind] || a.id.localeCompare(b.id))
}

// Examples of actual place profiles across Nepal, not an unsupported
// popularity ranking. Each profile already has its own live place knowledge.
const districtExamples = ['Kathmandu', 'Kaski', 'Chitawan', 'Solukhumbu', 'Mustang', 'Rupandehi', 'Ilam', 'Dhanusa', 'Bardiya', 'Mugu', 'Doti']
const localExamples = [
  'palika:kaski:pokhara', 'palika:kathmandu:kathmandu', 'palika:chitawan:bharatpur',
  'palika:rupandehi:lumbini-sanskritik', 'palika:dhanusa:janakpurdham',
  'palika:solukhumbu:khumbu-pasanglhamu', 'palika:palpa:tansen',
  'palika:tanahu:bandipur',
]

/**
 * Targeted instant hits appear ahead of generic lexical/remote matches.
 * Every place is resolved from the same canonical hierarchy as its profile;
 * no external services or guessed coordinates are needed.
 */
export function placeIntentHits(queryText: string): PlaceIntentHit[] {
  const query = normalize(queryText)
  const isVisit = visitWords.test(query)
  const isMap = !isVisit && mapWords.test(query)
  const tokens = query.replace(/नक्सा(?:मा)?|नक्शा(?:मा)?/gu, ' ').split(' ')
    .map(placeToken)
    .filter(t => t && !ignoreWords.has(t) && !placeFillers.has(t))
    .flatMap(t => kindAliases.get(t) ?? [t])
  const explicitlyQualified = tokens.some(token => kindWords.has(token))
  if (!isVisit && !isMap && !explicitlyQualified) return []
  const exactTargets = findPlaces(tokens)
  // A qualified profile request is promoted only on an actual name match;
  // historical generic page queries still use the normal search ranker.
  if (!isVisit && !isMap) return exactTargets.slice(0, 12).map(p => profileHit(p))
  const targets = exactTargets.length ? exactTargets : fuzzyPlaces(tokens)
  const approximate = !exactTargets.length && targets.length > 0
  if (isMap) return targets.slice(0, 12).flatMap(p => [mapHit(p, approximate), profileHit(p, false, approximate)])

  if (tokens.some(t => !kindWords.has(t))) {
    if (!targets.length) return []
    const out: PlaceIntentHit[] = targets.map(p => profileHit(p, true, approximate))
    const scope = targets[0]!
    if (scope.kind === 'province') {
      out.push(...places.filter(p => p.kind === 'district' && p.province === scope.name).map(p => profileHit(p, true)))
    } else if (scope.kind === 'district') {
      out.push(...places.filter(p => p.kind === 'palika' && p.district === scope.name).map(p => profileHit(p, true)))
    }
    return [...new Map(out.map(hit => [hit.id, hit])).values()]
  }

  const byId = new Map(places.map(p => [p.id, p]))
  const districts = districtExamples.flatMap(name => places.filter(p => p.kind === 'district' && p.name === name))
  const locals = localExamples.flatMap(id => byId.has(id) ? [byId.get(id)!] : [])
  return [
    { id: 'page:places', kind: 'page', label: 'Explore places to visit in Nepal', labelNe: 'नेपालका घुम्नलायक ठाउँहरू', sub: 'Place directory · Seven provinces, 77 districts and all local units', subNe: 'स्थानहरूको सूची · सात प्रदेश, ७७ जिल्ला र सबै स्थानीय तह', href: '/places' },
    ...districts.map(p => profileHit(p, true)),
    ...locals.map(p => profileHit(p, true)),
    ...places.filter(p => p.kind === 'province').map(p => profileHit(p, true)),
  ]
}
