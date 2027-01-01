import { normalizeNepaliDigits, type Message } from './i18n'

export const BIRTHPLACE_CATEGORIES = [
  { id: 'nb_same_palika', target: 'all_native_born', label: { en: 'Same local level', ne: 'सोही स्थानीय तह' }, color: '#0d7c5f' },
  { id: 'nb_other_palika', target: 'all_native_born', label: { en: 'Another local level', ne: 'अर्को स्थानीय तह' }, color: '#0891b2' },
  { id: 'other_district', target: 'all_native_born', label: { en: 'Another district', ne: 'अर्को जिल्ला' }, color: '#2563eb' },
  { id: 'foreign_born', target: 'total', label: { en: 'Born abroad', ne: 'विदेशमा जन्मेका' }, color: '#b45309' },
  { id: 'not_std', target: 'total', label: { en: 'Not stated', ne: 'उल्लेख नभएको' }, color: '#64748b' },
] as const satisfies readonly { id: string; target: string; label: Message; color: string }[]

function nodeId(value: unknown): string {
  return value && typeof value === 'object' ? String((value as Record<string, unknown>).id ?? '') : String(value ?? '')
}

/** The native-born subtotal is an intermediate edge, not another birthplace. */
export function birthplaceShares(block: unknown) {
  if (!block || typeof block !== 'object') return null
  const links = (block as { links?: unknown }).links
  if (!Array.isArray(links)) return null
  const amount = (source: string, target: string): number | null => {
    const edge = links.find((link: unknown) => link && typeof link === 'object' &&
      nodeId((link as Record<string, unknown>).source) === source && nodeId((link as Record<string, unknown>).target) === target)
    if (!edge) return null
    const raw = (edge as Record<string, unknown>).value
    if (raw == null || raw === '' || typeof raw === 'boolean') return null
    const value = Number(raw)
    return Number.isSafeInteger(value) && value >= 0 ? value : null
  }
  const rows = BIRTHPLACE_CATEGORIES.flatMap(category => {
    const count = amount(category.id, category.target)
    return count == null ? [] : [{ ...category, count }]
  })
  const nativeSubtotal = amount('all_native_born', 'total')
  const nativeSum = rows.filter(row => row.target === 'all_native_born').reduce((sum, row) => sum + row.count, 0)
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  // Avoid showing a false 100% distribution if a source category is missing.
  if (!total || (nativeSubtotal != null && nativeSubtotal !== nativeSum) ||
      (nativeSubtotal == null && rows.filter(row => row.target === 'all_native_born').length !== 3) ||
      rows.filter(row => row.target === 'total').length !== 2) return null
  return { total, rows: rows.map(row => ({ ...row, pct: row.count / total * 100 })).sort((a, b) => b.count - a.count) }
}

export function censusMatches(query: string, fields: readonly string[]): boolean {
  const normalize = (value: string) => normalizeNepaliDigits(value).normalize('NFC').toLowerCase().replace(/[_-]+/g, ' ').trim()
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const haystack = normalize(fields.join(' '))
  return terms.every(term => haystack.includes(term))
}


export function isCensusComposition(rows: { share: number }[], overlapping = false): boolean {
  if (overlapping || !rows.length) return false
  const published = rows.filter(row => row.share > 0)
  return !published.length || (published.length === rows.length && Math.abs(published.reduce((sum, row) => sum + row.share, 0) - 100) <= 1)
}
