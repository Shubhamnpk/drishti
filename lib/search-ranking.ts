export type SearchField = { text: string; weight: number }

export type PreparedSearchField = {
  text: string
  weight: number
  tokens: string[]
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKD')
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
  ['municipality', 'municipalities', 'palika', 'local unit', 'local units', 'local government', 'rural municipality', 'metropolitan'],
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

/**
 * Returns alternative normalized phrases that express the same user intent.
 * Capped so query expansion never explodes latency.
 */
export function expandQuerySynonyms(queryText: string): string[] {
  const query = normalizeSearchText(queryText)
  if (!query) return []
  const direct = TERM_TO_SYNONYMS.get(query)
  if (direct) return direct.slice(0, 6)

  const tokens = query.split(' ').filter(Boolean)
  if (tokens.length === 1) return []

  const extras: string[] = []
  for (const token of tokens) {
    const alts = TERM_TO_SYNONYMS.get(token)
    if (!alts) continue
    for (const alt of alts.slice(0, 2)) {
      if (!extras.includes(alt)) extras.push(alt)
      if (extras.length >= 6) return extras
    }
  }
  return extras
}

/** Damerau-Levenshtein distance with an early exit at the allowed typo count. */
function editDistance(leftText: string, rightText: string, limit: number): number {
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
  const maxTypos = query.length >= 9 ? 2 : 1
  const distance = editDistance(query, candidate, maxTypos)
  return distance <= maxTypos ? 60 - (distance - 1) * 16 : 0
}

function scorePreparedDirect(query: string, queryTokens: string[], normalizedFields: PreparedSearchField[]): number {
  if (!queryTokens.length || !normalizedFields.length) return 0

  const primary = normalizedFields[0]!
  if (primary.text === query) return 1200 + primary.weight
  if (primary.text.startsWith(query)) return 1050 + primary.weight
  if (primary.text.includes(query)) return 900 + primary.weight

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
        const candidateScore = tokenScore(queryToken, field.tokens[position]!)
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

/** Fast scorer against pre-normalized fields (zero repeated normalization). */
export function rankPreparedFields(
  normalizedQuery: string,
  normalizedFields: PreparedSearchField[],
  synonyms: string[] = [],
): number {
  if (!normalizedQuery || !normalizedFields.length) return 0
  const queryTokens = normalizedQuery.split(' ').filter(Boolean)
  const direct = scorePreparedDirect(normalizedQuery, queryTokens, normalizedFields)
  if (direct > 0) return direct

  if (!synonyms.length) return 0
  let bestAlt = 0
  for (const alt of synonyms) {
    const altTokens = alt.split(' ').filter(Boolean)
    const altScore = scorePreparedDirect(alt, altTokens, normalizedFields)
    if (altScore > bestAlt) bestAlt = altScore
  }
  return bestAlt > 0 ? Math.round(bestAlt * 0.72) : 0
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
