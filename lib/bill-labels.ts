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

export const UNSPECIFIED_ORG = 'Unspecified'

/** Strip zero-width joiners/spaces and collapse whitespace from scraped Nepali labels. */
function cleanOrgRaw(raw: string): string {
  return raw
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Canonical spelling fixes for known Parliament portal typos and abbreviated
 * ministry names observed on `/bills/[id]` pages.
 */
const ORG_ALIASES: Record<string, string> = {
  'अर्थ': 'अर्थ मन्त्रालय',
  'रक्षा': 'रक्षा मन्त्रालय',
  'गृह': 'गृह मन्त्रालय',
  'परराष्ट्र': 'परराष्ट्र मन्त्रालय',
  'कृर्षी, वन तथा पर्यावरण': 'कृषि, वन तथा पर्यावरण मन्त्रालय',
  'कृर्षी, वन तथा पर्यावरण मन्त्रालय': 'कृषि, वन तथा पर्यावरण मन्त्रालय',
  'महिला, बालबालिका, लैङ्गिक तथा यौनिकअल्पसङख्यक र सामाजिक सुरक्षा':
    'महिला, बालबालिका, लैङ्गिक तथा यौनिक अल्पसङ्ख्यक र सामाजिक सुरक्षा मन्त्रालय',
}

/** Normalise a loose matching key so short forms and ZWJ differences collapse cleanly. */
function orgMatchKey(cleaned: string): string {
  return cleaned
    .replace(/\s*मन्त्रालय\s*$/, '')
    .replace(/कृर्षी/g, 'कृषि')
    .replace(/सङख्यक/g, 'सङ्ख्यक')
    .replace(/[\s,]+/g, '')
}

/**
 * Map a raw scraped ministry/organization string to a canonical display label
 * so duplicates (e.g. "अर्थ" vs "अर्थ मन्त्रालय" or spelling/ZWJ variants)
 * group together in the Bills organization dictionary.
 */
export function normalizeBillOrg(raw: string | null | undefined): string {
  if (!raw) return UNSPECIFIED_ORG
  const cleaned = cleanOrgRaw(raw)
  if (!cleaned) return UNSPECIFIED_ORG
  if (ORG_ALIASES[cleaned]) return ORG_ALIASES[cleaned]
  const stripped = cleaned.replace(/\s*मन्त्रालय\s*$/, '').trim()
  if (ORG_ALIASES[stripped]) return ORG_ALIASES[stripped]
  // Check alias keys ignoring spaces/commas/ZWJs
  const key = orgMatchKey(cleaned)
  for (const [alias, canonical] of Object.entries(ORG_ALIASES)) {
    if (orgMatchKey(alias) === key) return canonical
  }
  return cleaned
}

export type BillOrgGroup = {
  key: string
  name: string
  total: number
  inProgress: number
  completed: number
  latestDate: string | null
  variants: string[]
}

/**
 * Group bills by normalized presenting ministry/organization, ordered by
 * who publishes the most bills (ties broken by latest activity, then name).
 */
export function buildBillOrgDirectory<
  T extends {
    ministry?: string | null
    status: 'in_progress' | 'completed'
    lastUpdatedDate?: string | null
    registeredDate?: string | null
  },
>(bills: T[]): BillOrgGroup[] {
  const byKey = new Map<string, BillOrgGroup & { variantSet: Set<string> }>()
  for (const bill of bills) {
    const rawClean = bill.ministry ? cleanOrgRaw(bill.ministry) : ''
    const name = normalizeBillOrg(bill.ministry)
    const key = name === UNSPECIFIED_ORG ? '__unspecified__' : orgMatchKey(name)
    let entry = byKey.get(key)
    if (!entry) {
      entry = {
        key,
        name,
        total: 0,
        inProgress: 0,
        completed: 0,
        latestDate: null,
        variants: [],
        variantSet: new Set<string>(),
      }
      byKey.set(key, entry)
    } else if (
      name !== UNSPECIFIED_ORG &&
      name.includes('मन्त्रालय') &&
      !entry.name.includes('मन्त्रालय')
    ) {
      // Prefer the fuller "…मन्त्रालय" form if we encounter it later
      entry.name = name
    }
    entry.total += 1
    if (bill.status === 'completed') entry.completed += 1
    else entry.inProgress += 1
    const date = bill.lastUpdatedDate ?? bill.registeredDate ?? null
    if (date && (!entry.latestDate || date > entry.latestDate)) entry.latestDate = date
    if (rawClean && rawClean !== entry.name) entry.variantSet.add(rawClean)
  }

  return [...byKey.values()]
    .map(({ variantSet, ...group }) => ({
      ...group,
      variants: [...variantSet].filter(v => v !== group.name),
    }))
    .sort((a, b) => {
      // Keep Unspecified at the bottom regardless of count
      if (a.key === '__unspecified__' && b.key !== '__unspecified__') return 1
      if (b.key === '__unspecified__' && a.key !== '__unspecified__') return -1
      return (
        b.total - a.total ||
        (b.latestDate ?? '').localeCompare(a.latestDate ?? '') ||
        a.name.localeCompare(b.name)
      )
    })
}

export function billOrgKeyOf(raw: string | null | undefined): string {
  const name = normalizeBillOrg(raw)
  return name === UNSPECIFIED_ORG ? '__unspecified__' : orgMatchKey(name)
}
