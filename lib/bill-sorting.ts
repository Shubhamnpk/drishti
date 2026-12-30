import type { BillSummaryItem } from '@/lib/parliament'
import { kathmanduTodayIso } from '@/lib/time'

export type BillSortKey = 'latest' | 'updated' | 'newest' | 'oldest' | 'progress' | 'title'
type Dates = Pick<BillSummaryItem, 'registeredDate' | 'lastUpdatedDate'>

/** Parliament dates are date-only AD ISO. Reject missing and invalid calendar dates. */
export function validBillDate(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const instant = Date.parse(value + 'T00:00:00.000Z')
  if (!Number.isFinite(instant)) return null
  return new Date(instant).toISOString().slice(0, 10) === value ? value : null
}

/** Enrichment falls back to registration when no reached step has a date.
 * A later date is therefore evidence of actual progress, equal/older dates are not. */
export function billActualUpdateDate(bill: Dates, today = kathmanduTodayIso()): string | null {
  const update = reachedBillDate(bill.lastUpdatedDate, today)
  const registration = reachedBillDate(bill.registeredDate, today)
  return update && (!registration || update > registration) ? update : null
}

/** Registration and dated progress compete on a single, newest-first timeline. */
export function billLatestActivityDate(bill: Dates, today = kathmanduTodayIso()): string | null {
  const registration = reachedBillDate(bill.registeredDate, today)
  const update = reachedBillDate(bill.lastUpdatedDate, today)
  return update && (!registration || update > registration) ? update : registration
}

const byRegistration = (a: BillSummaryItem, b: BillSummaryItem) =>
  (validBillDate(a.registeredDate) ?? '').localeCompare(validBillDate(b.registeredDate) ?? '')
const byProgress = (a: BillSummaryItem, b: BillSummaryItem) =>
  b.progressDone / Math.max(1, b.progressTotal) - a.progressDone / Math.max(1, a.progressTotal)
const byRegNewest = (a: BillSummaryItem, b: BillSummaryItem) => byRegistration(b, a)

/** An event cannot be reached after Nepal's current calendar day. */
export function reachedBillDate(value: string | null | undefined, today = kathmanduTodayIso()): string | null {
  const date = validBillDate(value)
  return date && date <= today ? date : null
}

export function sortBills(bills: readonly BillSummaryItem[], sort: BillSortKey = 'latest', today = kathmanduTodayIso()): BillSummaryItem[] {
  const out = [...bills]
  const byLatest = (a: BillSummaryItem, b: BillSummaryItem) =>
    (billLatestActivityDate(b, today) ?? '').localeCompare(billLatestActivityDate(a, today) ?? '')
    || byRegNewest(a, b) || byProgress(a, b)
  const byUpdated = (a: BillSummaryItem, b: BillSummaryItem) =>
    (billActualUpdateDate(b, today) ?? '').localeCompare(billActualUpdateDate(a, today) ?? '')
    || byLatest(a, b)
  switch (sort) {
    case 'latest': return out.sort(byLatest)
    case 'updated': return out.sort(byUpdated)
    case 'newest': return out.sort(byRegNewest)
    case 'oldest': return out.sort(byRegistration)
    case 'progress': return out.sort((a, b) => byProgress(a, b) || byLatest(a, b))
    case 'title': return out.sort((a, b) => a.title.localeCompare(b.title))
  }
}

const nepalDateFormatter = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Kathmandu',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Calculate elapsed calendar days in Nepal rather than elapsed 24-hour periods
 * or client/server timezone. A past date ages at midnight NPT. */
export function billRegistrationAge(bill: Pick<BillSummaryItem, 'registeredDate' | 'status'>, now = new Date()): string | null {
  if (bill.status !== 'in_progress') return null
  const registration = validBillDate(bill.registeredDate)
  if (!registration || !Number.isFinite(now.getTime())) return null
  const parts = nepalDateFormatter.formatToParts(now)
  const part = (type: 'year' | 'month' | 'day') => parts.find(item => item.type === type)?.value
  const today = validBillDate(`${part('year')}-${part('month')}-${part('day')}`)
  if (!today) return null
  const days = Math.round((Date.parse(today + 'T00:00:00.000Z') - Date.parse(registration + 'T00:00:00.000Z')) / 86_400_000)
  if (days < 0) return null
  if (days === 0) return 'Registered today'
  if (days === 1) return 'Registered 1 day ago'
  return `Registered ${days} days ago`
}
