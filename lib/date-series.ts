/** Short English month labels shared by market, economy, and place date series. */
export const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/
const ISO_STAMP_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/

/** "2026-01-04" → "4 Jan 2026". Returns `fallback` when missing, or raw string if non-ISO. */
export function fmtIsoDate(iso: string | null | undefined, fallback = ''): string {
  if (!iso) return fallback
  const match = ISO_DATE_RE.exec(iso)
  return match ? `${Number(match[3])} ${SHORT_MONTHS[Number(match[2]) - 1]} ${match[1]}` : iso
}

/** "2026-01-04" → "4 Jan '26" (default) or "4 Jan" when `withYear` is false. */
export function fmtIsoShort(iso: string | null | undefined, withYear = true): string {
  if (!iso) return ''
  const match = ISO_DATE_RE.exec(iso)
  if (!match) return iso
  const base = `${Number(match[3])} ${SHORT_MONTHS[Number(match[2]) - 1]}`
  return withYear ? `${base} '${match[1].slice(2)}` : base
}

/** "2026-01-04T14:30" → "4 Jan, 14:30". */
export function fmtIsoStamp(iso?: string): string {
  const match = ISO_STAMP_RE.exec(iso ?? '')
  return match ? `${Number(match[3])} ${SHORT_MONTHS[Number(match[2]) - 1]}, ${match[4]}:${match[5]}` : ''
}

/** Subtract `days` calendar days from an ISO date string in UTC. Returns '' on invalid input. */
export function cutoffIsoDate(latest: string, days: number): string {
  const match = ISO_DATE_RE.exec(latest)
  if (!match) return ''
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (Number.isNaN(date.getTime())) return ''
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}
