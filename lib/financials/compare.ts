import { parseMoney, quarterRank } from './format'
import type { FinancialSlot, FinancialValue, FinancialYear } from './types'

/**
 * Quarter-on-quarter comparison.
 *
 * NEPSE reports profit as a year-to-date figure, so Q2 already contains Q1.
 * Comparing the printed numbers would describe the growth of a running total,
 * not of the quarter. For cumulative series this derives the quarter-only
 * amount (this period minus the previous cumulative total) and compares that
 * with the previous quarter-only amount. Revenue is reported per quarter, so
 * its printed value is used as is.
 */
export type PeriodValue = {
  value: FinancialValue
  /** Amount for this period alone, derived when the filing reports year to date. */
  periodAmount: number | null
  /** Absolute change against the previous quarter's period amount. */
  change: number | null
  /** Change as a share of the previous quarter's period amount, in percent. */
  changePercent: number | null
}

function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

/** Attach quarter-only amounts and quarter-on-quarter change to a year's period values. */
export function withPeriodChanges(quarters: FinancialValue[]): PeriodValue[] {
  const bySlot = new Map<string, FinancialValue[]>()
  for (const value of quarters) {
    const rank = quarterRank(value.period)
    if (rank < 1 || rank > 4) continue
    const bucket = bySlot.get(value.slot)
    if (bucket) bucket.push(value)
    else bySlot.set(value.slot, [value])
  }

  const out = new Map<FinancialValue, PeriodValue>()
  for (const values of bySlot.values()) {
    const ordered = [...values].sort((a, b) => quarterRank(a.period) - quarterRank(b.period))
    let previousRank = 0
    let previousPeriodAmount: number | null = null
    let previousCumulative: number | null = null
    for (const value of ordered) {
      const rank = quarterRank(value.period)
      const amount = parseMoney(value.value)
      const cumulative = value.basis === 'cumulative' || value.basis === 'annual'
      let periodAmount: number | null = null
      if (amount != null) {
        if (!cumulative || rank === 1) periodAmount = amount
        else if (previousRank === rank - 1 && previousCumulative != null) periodAmount = amount - previousCumulative
      }
      const change = periodAmount != null && previousPeriodAmount != null ? periodAmount - previousPeriodAmount : null
      out.set(value, {
        value,
        periodAmount,
        change,
        changePercent: change == null ? null : percentChange(periodAmount!, previousPeriodAmount!),
      })
      if (amount != null) {
        previousPeriodAmount = periodAmount
        previousRank = rank
        if (cumulative) previousCumulative = amount
      }
    }
  }
  return quarters.flatMap(value => {
    const match = out.get(value)
    return match ? [match] : []
  })
}

/** Change from the previous fiscal year, in percent. Null unless both sides report a figure. */
export function annualChange(current: FinancialValue | null, previous: FinancialValue | null): number | null {
  if (!current || !previous) return null
  const now = parseMoney(current.value)
  const before = parseMoney(previous.value)
  if (now == null || before == null) return null
  return percentChange(now, before)
}

/** Quarters of one year, addressable by period and measure. */
export type PeriodTable = Map<string, Map<FinancialSlot, PeriodValue>>

export function buildPeriodTable(quarters: FinancialValue[]): PeriodTable {
  const table: PeriodTable = new Map()
  for (const row of withPeriodChanges(quarters)) {
    const period = table.get(row.value.period) ?? new Map<FinancialSlot, PeriodValue>()
    period.set(row.value.slot, row)
    table.set(row.value.period, period)
  }
  return table
}

/** The latest reported value for one measure in a year (Q4 before Q3 before Q2...). */
export function latestPeriodValue(year: FinancialYear, slot: FinancialSlot): FinancialValue | null {
  const values = year.quarters.filter(value => value.slot === slot)
  if (!values.length) return null
  return values.reduce((best, value) => (quarterRank(value.period) > quarterRank(best.period) ? value : best))
}

/** `+12.3%`, `-4.0%`, `+12127%` when a base is tiny. */
export function formatPercent(percent: number): string {
  const digits = Math.abs(percent) >= 100 ? 0 : 1
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(digits)}%`
}

/** A per-share measure (EPS, P/E, net worth per share), not a rupee amount. */
export function formatRatio(value: number | string | null | undefined, digits = 2): string {
  const amount = parseMoney(value)
  return amount == null ? 'N/A' : amount.toFixed(digits)
}

/** The year before `year` in the newest-first list, or null at the end of the record. */
export function previousYear(years: FinancialYear[], year: FinancialYear): FinancialYear | null {
  const index = years.indexOf(year)
  return index >= 0 ? years[index + 1] ?? null : null
}
