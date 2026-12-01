import { formatNpr, formatNprText } from '@/lib/currency'
import { formatFiscalYearLabel } from '@/lib/fiscal-year'
import type { FinancialAudit, FinancialValue } from './types'

const SENTINELS = /^(?:|[-—–]|n\/?a|not reported|not published|not disclosed|unavailable|not applicable|not comparable|pending|none|nil)$/i

/** True when a field carries a real figure rather than a placeholder. */
export function isReported(value: unknown): boolean {
  if (value == null) return false
  if (typeof value === 'number') return Number.isFinite(value)
  return !SENTINELS.test(String(value).trim())
}

const UNIT_MULTIPLIER: Array<[RegExp, number]> = [
  [/^(?:trillion|tn|t)$/, 1e12],
  [/^(?:kharab)$/, 1e11],
  [/^(?:billion|bn|b|arba)$/, 1e9],
  [/^(?:crore|cr)$/, 1e7],
  [/^(?:million|mn|m)$/, 1e6],
  [/^(?:lakh|lac|l)$/, 1e5],
  [/^(?:thousand|k)$/, 1e3],
]

/** Parse `2.149B`, `-320M`, `Dividend 320M`, `रु 10.681 Arba` into an absolute NPR number. */
export function parseMoney(input: unknown): number | null {
  if (input == null) return null
  if (typeof input === 'number') return Number.isFinite(input) ? input : null
  if (!isReported(input)) return null
  const text = String(input)
    .replace(/(?:NPR|Rs\.?|रु)/gi, ' ')
    .replace(/^\s*Dividend\s+/i, '')
    .trim()
  const match = text.match(/^([+-])?\s*([\d,]+(?:\.\d+)?)\s*([a-zA-Z]+)?$/)
  if (!match) return null
  const amount = Number(match[2].replace(/,/g, ''))
  if (!Number.isFinite(amount)) return null
  const unit = (match[3] ?? '').toLowerCase()
  const multiplier = unit ? UNIT_MULTIPLIER.find(([pattern]) => pattern.test(unit))?.[1] : 1
  if (multiplier == null) return null
  return (match[1] === '-' ? -amount : amount) * multiplier
}

/** Canonical money display: numbers in the Nepali scale, unparsable strings left as written. */
export function formatMoney(value: number | string | null | undefined): string {
  if (!isReported(value)) return 'N/A'
  if (typeof value === 'number') return formatNpr(value)
  const parsed = parseMoney(value)
  if (parsed != null) return formatNpr(parsed)
  return formatNprText(String(value))
}

/**
 * Normalise any fiscal-year spelling to a BS start/end key: `2080/81`.
 * Accepts `FY 2080/81`, `Q1 · FY 2081/82`, `2080-81`, `2023/24`, `Ashadh 2082`.
 * Returns `''` when no year can be found, so callers can drop the value
 * instead of printing free text as if it were a period.
 */
export function fyKey(raw: string | null | undefined): string {
  if (!raw) return ''
  const range = String(raw).match(/(20\d{2})\s*[/-]\s*(\d{2,4})/)
  if (range) {
    const first = Number(range[1])
    const bsStart = first >= 2070 ? first : first + 57
    return `${bsStart}/${String(bsStart + 1).slice(-2)}`
  }
  const single = String(raw).match(/(20\d{2})/)
  if (single) {
    const first = Number(single[1])
    const bsStart = first >= 2070 ? first : first + 57
    return `${bsStart}/${String(bsStart + 1).slice(-2)}`
  }
  return ''
}

/** Sortable BS start year. `0` when the value has no recognisable year. */
export function fyStartYear(raw: string | null | undefined): number {
  const key = fyKey(raw)
  if (!key) return 0
  return Number(key.slice(0, 4))
}

/** `2080/81 (2023/24)` from a canonical key or any raw fiscal-year string. */
export function fyLabel(raw: string | null | undefined): string {
  const key = fyKey(raw)
  if (!key) return ''
  return formatFiscalYearLabel(`FY ${key}`)
}

export function auditLabel(audit: FinancialAudit): string {
  switch (audit) {
    case 'audited':
      return 'Audited'
    case 'unaudited':
      return 'Unaudited'
    case 'provisional':
      return 'Provisional'
    default:
      return 'Source not dated'
  }
}

export function quarterRank(period: string): number {
  const text = period.toLowerCase()
  if (text.includes('annual')) return 9
  if (/\bq1\b/.test(text) || text.includes('first')) return 1
  if (/\bq2\b/.test(text) || text.includes('second')) return 2
  if (/\bq3\b/.test(text) || text.includes('third')) return 3
  if (/\bq4\b/.test(text) || text.includes('fourth')) return 4
  return 5
}

/** A single comparable number for a value, used for sorting and conflict checks. */
export function valueNumber(value: FinancialValue | null | undefined): number | null {
  if (!value) return null
  return parseMoney(value.value)
}

/**
 * Where an annual figure came from. A year can report a full-year result in an
 * annual report, or the resolver can accumulate four quarterly filings. The
 * two look identical in a table cell, so the cell has to say which it is.
 */
export type FinancialOrigin = 'accumulated' | 'annual' | 'audited'

export function originOf(value: FinancialValue | null | undefined): FinancialOrigin | null {
  if (!value) return null
  if (value.approximate || /accumulated|q1-q4 total|of 4 quarters|year to date/i.test(value.label)) return 'accumulated'
  if (value.audit === 'audited') return 'audited'
  return 'annual'
}

export function originLabel(origin: FinancialOrigin | null, approximate = false): string {
  const base = (() => {
    switch (origin) {
      case 'accumulated':
        return 'From quarterly filings'
      case 'audited':
        return 'Audited annual report'
      case 'annual':
        return 'From annual report'
      default:
        return ''
    }
  })()
  return base && approximate ? `${base} · partial year` : base
}
