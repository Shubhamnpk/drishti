export type SearchField = { text: string; weight: number }

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim()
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

/**
 * Scores all query tokens against weighted fields. A hit must match every
 * query token; exact phrase and primary-field matches receive strong boosts.
 */
export function rankSearchFields(queryText: string, fields: SearchField[]): number {
  const query = normalizeSearchText(queryText)
  const queryTokens = query.split(' ').filter(Boolean)
  if (!queryTokens.length) return 0

  const normalizedFields = fields.map(field => ({
    text: normalizeSearchText(field.text),
    weight: field.weight,
    tokens: normalizeSearchText(field.text).split(' ').filter(Boolean),
  })).filter(field => field.text)
  if (!normalizedFields.length) return 0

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
      field.tokens.forEach((token, position) => {
        const candidateScore = tokenScore(queryToken, token)
        if (candidateScore > match) {
          match = candidateScore
          matchPosition = position
        }
      })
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
