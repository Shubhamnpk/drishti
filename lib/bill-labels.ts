// Display labels for parliament bills. Client-safe (no fetching here);
// data fetching and parsing live in lib/parliament.ts (server-only).
import type { BillCategory, BillHouse, BillKind } from '@/lib/parliament'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** ISO yyyy-mm-dd -> "2 Dec 2026" without timezone surprises. */
export function formatAdDate(iso: string | null): string {
  if (!iso) return 'Not recorded'
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${MONTHS[m - 1]} ${y}`
}

export const HOUSE_LABEL: Record<BillHouse, string> = {
  hor: 'House of Representatives',
  na: 'National Assembly',
}

export const CATEGORY_LABEL: Record<BillCategory, string> = {
  ordinary: 'Ordinary Bill',
  finance: 'Finance Bill',
}

export const KIND_LABEL: Record<BillKind, string> = {
  original: 'Original',
  amendment: 'Amendment',
}

export const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI']

/** Quiet state words for journey phases, processes and houses. */
export function billStateWord(state: string | null | undefined): string {
  if (state === 'completed') return 'Completed'
  if (state === 'current') return 'Underway'
  if (state === 'upcoming') return 'Yet to come'
  return ''
}
