import { originOf, parseMoney, type FinancialOrigin } from './format'
import type { CompanyFinancials } from './types'

/**
 * A compact, serialisable slice of the resolved record for the directory
 * table. The table gets exactly what it shows and nothing else.
 *
 * Revenue and result always describe the same fiscal year: the resolver
 * anchors both on one year, so the row never pairs a revenue from one year
 * with a result from another. A missing counterpart stays missing.
 *
 * The table already has a fiscal-year column, so each value carries its
 * origin instead of repeating the year: an annual report, an audited annual
 * report, or the quarterly filings it was built from. `approximate` marks a
 * year assembled from fewer than four quarters.
 */
export type DirectoryFinancials = {
  revenue: { value: number | string; label: string; fy: string; origin: FinancialOrigin; approximate: boolean } | null
  result: { value: number | string; label: string; fy: string; type: 'up' | 'down'; origin: FinancialOrigin; approximate: boolean } | null
  lastUpdated: string | null
}

export function toDirectoryFinancials(financials: CompanyFinancials): DirectoryFinancials {
  const { headline, result, lastUpdated } = financials
  const resultAmount = result ? parseMoney(result.value) : null
  // The stored label may carry a qualifier ("Accumulated Q4") that the origin
  // line states more plainly, so only the measure name is kept here.
  const short = (label: string) => label.split(' · ')[0]

  return {
    revenue: headline
      ? {
          value: headline.value,
          label: short(headline.label),
          fy: headline.fy,
          origin: originOf(headline) ?? 'annual',
          approximate: Boolean(headline.approximate),
        }
      : null,
    result: result && resultAmount != null
      ? {
          value: result.value,
          label: short(result.label),
          fy: result.fy,
          type: resultAmount >= 0 ? 'up' : 'down',
          origin: originOf(result) ?? 'annual',
          approximate: Boolean(result.approximate),
        }
      : null,
    lastUpdated,
  }
}
