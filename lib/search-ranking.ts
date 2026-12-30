import { normalizeNepaliDigits } from './i18n'

export type SearchField = { text: string; weight: number }

export type PreparedSearchField = {
  text: string
  weight: number
  tokens: string[]
}

export function normalizeSearchText(value: string): string {
  return normalizeNepaliDigits(value)
    .normalize('NFKD')
    .replace(/[\u200C\u200D\u200B\uFEFF]/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim()
}

/** Pre-normalize and tokenize weighted fields once so repeated queries stay fast. */
export function prepareSearchFields(fields: SearchField[]): PreparedSearchField[] {
  const prepared: PreparedSearchField[] = []
  for (const field of fields) {
    const text = normalizeSearchText(field.text)
    if (!text) continue
    prepared.push({
      text,
      weight: field.weight,
      tokens: text.split(' ').filter(Boolean),
    })
  }
  return prepared
}

/**
 * Conceptual synonym groups for common user queries.
 * When a user searches any term in a group, matching related concepts get
 * scored as fallback candidates (at a slightly lower weight than exact hits).
 */
const SYNONYM_GROUPS: string[][] = [
  ['organogram', 'hierarchy', 'org chart', 'orgchart', 'power map', 'structure', 'flowchart', 'diagram', 'tree', 'chain of command', 'government structure', 'state structure'],
  ['chart', 'charts', 'graph', 'graphs', 'plot', 'visual', 'visualization', 'analytics', 'trend', 'trends', 'statistics', 'stats'],
  ['map', 'maps', 'atlas', 'geography', 'gis', 'boundary', 'boundaries', 'terrain', '3d map', 'ward map'],
  ['stock', 'stocks', 'share', 'shares', 'equity', 'equities', 'scrip', 'ticker', 'nepse', 'share market', 'stock market'],
  ['broker', 'brokers', 'stockbroker', 'tms', 'floor sheet', 'floorsheet'],
  ['ipo', 'fpo', 'public offering', 'right share', 'dividend', 'book closure'],
  ['tender', 'tenders', 'procurement', 'contract', 'contracts', 'bid', 'bidding', 'egp', 'ppmo'],
  ['bill', 'bills', 'law', 'laws', 'act', 'acts', 'legislation', 'parliament bill'],
  ['leader', 'leaders', 'politician', 'politicians', 'mp', 'mps', 'member of parliament', 'mayor', 'deputy mayor', 'representative', 'elected'],
  ['party', 'parties', 'political party', 'election'],
  ['agency', 'agencies', 'ministry', 'ministries', 'department', 'office', 'authority', 'dao', 'dpo', 'cdo', 'passport', 'citizenship'],
  ['weather', 'forecast', 'rain', 'rainfall', 'temperature', 'climate', 'air quality', 'aqi', 'pm25', 'river', 'hydrology'],
  ['disaster', 'disasters', 'hazard', 'earthquake', 'quake', 'flood', 'landslide', 'fire', 'alert', 'bipad', 'relief'],
  ['holiday', 'holidays', 'calendar', 'festival', 'bikram sambat', 'bs date', 'fiscal year'],
  ['project', 'projects', 'infrastructure', 'hydropower', 'hydro', 'road', 'highway', 'airport', 'bridge', 'tunnel', 'dam'],
  ['economy', 'economic', 'gdp', 'inflation', 'cpi', 'forex', 'exchange rate', 'remittance', 'trade', 'debt', 'fiscal', 'imf'],
  ['census', 'population', 'demographics', 'literacy', 'life expectancy', 'household', 'households'],
  ['municipality', 'municipalities', 'palika', 'local unit', 'local units', 'local government', 'rural municipality', 'metropolitan', 'पालिका', 'नगरपालिका', 'गाउँपालिका', 'स्थानीय तह'],
  // Conservative bilingual concepts supplement the existing English groups.
  ['नक्सा', 'नक्शा', 'नक्साहरू', 'naksa', 'map', 'atlas'],
  ['सङ्गठन संरचना', 'संगठन संरचना', 'साङ्गठनिक संरचना', 'organogram', 'hierarchy'],
  ['तथ्याङ्क', 'तथ्यांक', 'आँकडा', 'statistics', 'data'],
  ['अर्थतन्त्र', 'अर्थव्यवस्था', 'economy', 'economic'],
  ['जनगणना', 'जनसङ्ख्या', 'जनसंख्या', 'population', 'census'],
  ['सेयर बजार', 'शेयर बजार', 'नेप्से', 'nepse', 'stock market'],
  ['विधेयक', 'विधेयकहरू', 'bill', 'bills', 'legislation'],
  ['न्यायपालिका', 'न्यायालय', 'अदालत', 'judiciary', 'court'],
  ['खरिद', 'सार्वजनिक खरिद', 'बोलपत्र', 'procurement', 'tender'],
  ['राजमार्ग', 'rajmarg', 'highway', 'roads'],
  ['आयोजना', 'परियोजना', 'project', 'projects'],
  ['प्रदेश', 'province', 'provinces'],
  ['जिल्ला', 'district', 'districts'],
  ['नेतृत्व', 'जनप्रतिनिधि', 'leader', 'leaders'],
  ['राजनीतिक दल', 'party', 'parties'],
  ['मन्त्रालय', 'सरकारी निकाय', 'agency', 'government'],
  ['मौसम', 'हावापानी', 'weather', 'climate'],
  ['विपद्', 'विपद', 'disaster', 'hazard'],
  ['पात्रो', 'बिदा', 'calendar', 'holiday'],
  ['समाचार', 'सूचना', 'news', 'updates'],
]

const TERM_TO_SYNONYMS = new Map<string, string[]>()
for (const group of SYNONYM_GROUPS) {
  for (const raw of group) {
    const term = normalizeSearchText(raw)
    if (!term) continue
    const existing = TERM_TO_SYNONYMS.get(term) ?? []
    for (const alt of group) {
      const nAlt = normalizeSearchText(alt)
      if (nAlt && nAlt !== term && !existing.includes(nAlt)) existing.push(nAlt)
    }
    TERM_TO_SYNONYMS.set(term, existing)
  }
}

function compactSearchTerms(query: string): string[] {
  const fillers = new Set([
    'a', 'an', 'the', 'of', 'for', 'in', 'on', 'to', 'at', 'by', 'from', 'with',
    'please', 'me', 'show', 'find', 'search', 'about', 'tell', 'give', 'what',
    'which', 'is', 'are', 'where', 'can', 'i', 'how', 'does',
    'को', 'का', 'की', 'मा', 'बाट', 'लाई', 'र', 'कहाँ', 'के', 'खोज्नुहोस्', 'देखाउनुहोस्', 'हेर्नुहोस्', 'मलाई',
  ])
  return query.split(' ').filter(token => token && !fillers.has(token))
}

/**
 * Query variants never discard the user's substantive words. Only natural
 * filler is removed, and synonyms substitute their own phrase in context.
 * This prevents "map of [unknown place]" from matching every map-related page.
 */
export function expandQuerySynonyms(queryText: string): string[] {
  const query = normalizeSearchText(queryText)
  if (!query) return []
  const variants: string[] = []
  const add = (text: string) => {
    if (text && text !== query && !variants.includes(text) && variants.length < 6) variants.push(text)
  }
  const direct = TERM_TO_SYNONYMS.get(query)
  if (direct) {
    direct.forEach(add)
    return variants
  }

  const tokens = compactSearchTerms(query)
  if (!tokens.length) return []
  const compact = tokens.join(' ')
  add(compact)
  const compactSynonyms = TERM_TO_SYNONYMS.get(compact)
  if (compactSynonyms) {
    compactSynonyms.forEach(add)
    return variants
  }

  // First try multi-word concepts, then single-word concepts. Keep unrelated
  // query tokens intact and cap expansion before it becomes expensive.
  for (let width = Math.min(3, tokens.length); width >= 1; width--) {
    for (let i = 0; i + width <= tokens.length && variants.length < 6; i++) {
      const phrase = tokens.slice(i, i + width).join(' ')
      const alternatives = TERM_TO_SYNONYMS.get(phrase)
      if (!alternatives) continue
      for (const alt of alternatives.slice(0, 2)) {
        add([...tokens.slice(0, i), alt, ...tokens.slice(i + width)].join(' '))
      }
    }
  }
  return variants
}


/** Damerau-Levenshtein distance with an early exit at the allowed typo count. */
export function boundedSearchEditDistance(leftText: string, rightText: string, limit: number): number {
  const left = Array.from(leftText)
  const right = Array.from(rightText)
  if (Math.abs(left.length - right.length) > limit) return limit + 1

  const matrix = Array.from({ length: left.length + 1 }, (_, row) => {
    const values = new Array<number>(right.length + 1).fill(limit + 1)
    values[0] = row
    return values
  })
  for (let column = 0; column <= right.length; column++) matrix[0]![column] = column

  for (let row = 1; row <= left.length; row++) {
    let rowMin = limit + 1
    for (let column = 1; column <= right.length; column++) {
      const substitution = matrix[row - 1]![column - 1]! + (left[row - 1] === right[column - 1] ? 0 : 1)
      const insertion = matrix[row]![column - 1]! + 1
      const deletion = matrix[row - 1]![column]! + 1
      let value = Math.min(substitution, insertion, deletion)
      if (row > 1 && column > 1 && left[row - 1] === right[column - 2] && left[row - 2] === right[column - 1]) {
        value = Math.min(value, matrix[row - 2]![column - 2]! + 1)
      }
      matrix[row]![column] = value
      rowMin = Math.min(rowMin, value)
    }
    if (rowMin > limit) return limit + 1
  }
  return matrix[left.length]![right.length]!
}

function tokenScore(query: string, candidate: string): number {
  if (candidate === query) return 100
  if (query.length >= 2 && candidate.startsWith(query)) return 82
  if (query.length >= 4 && candidate.includes(query)) return 70

  // Protect short names, acronyms, and numeric identifiers from fuzzy noise.
  if (query.length < 5 || /\d/.test(query)) return 0
  // A Devanagari token may match another Devanagari spelling, but not a
  // speculative Romanization. Roman aliases must come from indexed records.
  if (/\p{Script=Devanagari}/u.test(query) !== /\p{Script=Devanagari}/u.test(candidate)) return 0
  const maxTypos = query.length >= 9 ? 2 : 1
  const distance = boundedSearchEditDistance(query, candidate, maxTypos)
  return distance <= maxTypos ? 60 - (distance - 1) * 16 : 0
}

function scorePreparedDirect(query: string, queryTokens: string[], normalizedFields: PreparedSearchField[], matchToken: (query: string, candidate: string) => number): number {
  if (!queryTokens.length || !normalizedFields.length) return 0

  const primary = normalizedFields[0]!
  // A verified alternate-language name is also a primary field. Keep strong
  // exact/prefix scores for both scripts; descriptions stay secondary.
  let titleScore = 0
  for (const field of normalizedFields) {
    if (field.weight < primary.weight) continue
    if (field.text === query) return 1200 + primary.weight
    if (field.text.startsWith(query)) titleScore = Math.max(titleScore, 1050 + primary.weight)
    else if (field.text.includes(query)) titleScore = Math.max(titleScore, 900 + primary.weight)
  }
  if (titleScore) return titleScore

  let score = 0
  let primaryTokenMatches = 0
  const primaryPositions: number[] = []
  for (const queryToken of queryTokens) {
    let best = 0
    let primaryBest = 0
    let primaryPosition = -1
    for (const field of normalizedFields) {
      let match = 0
      let matchPosition = -1
      for (let position = 0; position < field.tokens.length; position++) {
        const candidateScore = matchToken(queryToken, field.tokens[position]!)
        if (candidateScore > match) {
          match = candidateScore
          matchPosition = position
          if (match === 100) break
        }
      }
      const weighted = match * field.weight
      if (weighted > best) best = weighted
      if (field === primary && match > 0) {
        primaryTokenMatches++
        primaryBest = match
        primaryPosition = matchPosition
      }
    }
    if (best === 0) return 0
    score += best
    if (primaryBest > 0) primaryPositions.push(primaryPosition)
  }

  if (primaryTokenMatches === queryTokens.length) {
    score += 220
    const inOrder = primaryPositions.every((position, index) => index === 0 || position > primaryPositions[index - 1]!)
    if (inOrder) {
      const span = primaryPositions[primaryPositions.length - 1]! - primaryPositions[0]! + 1
      score += Math.max(20, 100 - (span - queryTokens.length) * 12)
    }
  }
  return score
}

/** Create once per query and reuse across an entire index. Repeated words
 * (Nepal, municipality, government, etc.) share the same typo comparison. */
export function createSearchRanker(normalizedQuery: string, synonyms: string[] = []) {
  const queryTokens = normalizedQuery.split(' ').filter(Boolean)
  const alternatives = synonyms.map(query => ({ query, tokens: query.split(' ').filter(Boolean) }))
  const cache = new Map<string, Map<string, number>>()
  const matchToken = (query: string, candidate: string): number => {
    let byCandidate = cache.get(query)
    if (!byCandidate) { byCandidate = new Map(); cache.set(query, byCandidate) }
    const cached = byCandidate.get(candidate)
    if (cached !== undefined) return cached
    const score = tokenScore(query, candidate)
    byCandidate.set(candidate, score)
    return score
  }

  return (normalizedFields: PreparedSearchField[]): number => {
    if (!normalizedQuery || !normalizedFields.length) return 0
    const direct = scorePreparedDirect(normalizedQuery, queryTokens, normalizedFields, matchToken)
    if (direct >= 900) return direct
    let bestAlt = 0
    for (const alt of alternatives) {
      const altScore = scorePreparedDirect(alt.query, alt.tokens, normalizedFields, matchToken)
      if (altScore > bestAlt) bestAlt = altScore
    }
    return Math.max(direct, Math.round(bestAlt * 0.72))
  }
}

/** One-off search scorer; use createSearchRanker for a whole collection. */
export function rankPreparedFields(
  normalizedQuery: string,
  normalizedFields: PreparedSearchField[],
  synonyms: string[] = [],
): number {
  return createSearchRanker(normalizedQuery, synonyms)(normalizedFields)
}

/** Recovery suggestions are actual indexed labels with meaningful lexical
 * evidence, not generated answers. They only appear if no result matched. */
export function relatedSearchSuggestions(queryText: string, labels: readonly string[], limit = 4): string[] {
  const query = normalizeSearchText(queryText)
  const generic = new Set(['nepal', 'map', 'maps', 'page', 'places', 'place', 'district', 'province', 'municipality', 'local', 'unit', 'government', 'agency', 'list', 'best', 'top', 'visiting', 'visit', 'tourist', 'attractions'])
  const tokens = [...new Set(compactSearchTerms(query).filter(t => t.length >= 3 && !generic.has(t)))]
  if (!tokens.length) return []
  const seen = new Set<string>()
  const ranked: { label: string; score: number; length: number }[] = []
  for (const label of labels) {
    const normalized = normalizeSearchText(label)
    if (!normalized || normalized === query || seen.has(normalized)) continue
    seen.add(normalized)
    const labelTokens = normalized.split(' ')
    let matched = 0
    let score = 0
    for (const token of tokens) {
      let best = 0
      for (const candidate of labelTokens) best = Math.max(best, tokenScore(token, candidate))
      if (best < 82) continue // exact or prefix evidence; no invented typo suggestion
      matched++
      score += best
    }
    if (!matched) continue
    ranked.push({ label, score: matched * 200 + score, length: normalized.length })
  }
  return ranked.sort((a, b) => b.score - a.score || a.length - b.length || a.label.localeCompare(b.label))
    .slice(0, limit).map(row => row.label)
}


/**
 * Scores all query tokens against weighted fields. A hit must match every
 * query token; exact phrase and primary-field matches receive strong boosts.
 */
export function rankSearchFields(queryText: string, fields: SearchField[]): number {
  const query = normalizeSearchText(queryText)
  if (!query) return 0
  return rankPreparedFields(query, prepareSearchFields(fields), expandQuerySynonyms(query))
}
