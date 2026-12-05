/**
 * Canonical financial data model.
 *
 * One shape for every entity in the directory: listed companies, statutory
 * funds and regulators. Nothing in the UI is allowed to invent its own
 * precedence between sources any more; `resolveCompanyFinancials()` in
 * `./resolve.ts` is the single place that decides what a number means.
 */

import type { Company, NepseReport } from '@/lib/types'

/**
 * The financial half of a company record. It lives in
 * `lib/financials/records.json`, keyed by page slug; the registry facts (name,
 * sector, ownership, note, logo) stay in `lib/data.ts`.
 */
export type FinancialRecordSlice = Pick<Company, 'year' | 'revenue' | 'result' | 'resultType'> &
  Partial<Pick<Company, 'quarters' | 'annualFinancials' | 'publicFundFinancials' | 'financialFilings'>>

export type FinancialEntityKind = 'company' | 'fund' | 'regulator'

/**
 * What a number *is*, independent of who published it. A fund reports
 * "total operating income", a company reports "revenue"; both are inflows,
 * so both land in `inflow` and the wording comes from the vocabulary.
 */
export type FinancialSlot =
  | 'inflow'
  | 'result'
  | 'assets'
  | 'reserves'
  | 'expenses'
  | 'contributions'
  | 'investmentIncome'
  | 'benefits'
  | 'claims'
  | 'eps'
  | 'pe'
  | 'netWorthPerShare'
  | 'paidUpCapital'
  | 'other'

export type FinancialBasis = 'annual' | 'quarter' | 'cumulative' | 'balance'
export type FinancialAudit = 'audited' | 'unaudited' | 'provisional' | 'unknown'

/** Where a value came from. Higher wins when two sources describe the same slot. */
export type FinancialProvenance = 'filing' | 'nepse' | 'annual' | 'fund' | 'summary'

export type FinancialVocabulary = {
  inflow: string
  result: string
  assets: string
  surplus: string
  expenses: string
  contributions: string
  investmentIncome: string
  benefits: string
  claims: string
}

export type FinancialValue = {
  slot: FinancialSlot
  label: string
  value: number | string
  /** Canonical BS fiscal year key, e.g. `2080/81`. Never free text. */
  fy: string
  /** `Annual`, `Q1`, `Q4`. */
  period: string
  basis: FinancialBasis
  audit: FinancialAudit
  source: string
  sourceUrl: string
  publishedAt?: string
  provenance: FinancialProvenance
  /**
   * A full-year figure assembled from fewer than four quarterly filings. It is
   * the best available answer, not the reported annual total, and the UI says
   * "partial year" wherever it is shown.
   */
  approximate?: boolean
}

/** One PDF attached to a filing. NEPSE can attach several to a single period. */
export type FinancialDocument = {
  url: string
  submittedDate?: string
}

export type FinancialFiling = {
  id: string
  title: string
  period: string
  fy: string
  quarter?: string
  basis: 'annual' | 'quarter' | 'cumulative'
  source: string
  sourceUrl: string
  publishedAt?: string
  /** Every document attached to this filing, newest first. */
  documents?: FinancialDocument[]
  audit: FinancialAudit
  statusLabel?: string
  metrics: FinancialValue[]
  note?: string
  /**
   * True when the same filing appears more than once in the source. The copy
   * stays on the record so nothing is hidden, but its figures are not counted.
   */
  superseded?: boolean
}

export type FinancialYear = {
  fy: string
  /** `2080/81 (2023/24)` */
  label: string
  /** Annual and balance-sheet values for this year. */
  values: FinancialValue[]
  /** Quarterly or cumulative values for this year. */
  quarters: FinancialValue[]
  filings: FinancialFiling[]
  inflow: FinancialValue | null
  result: FinancialValue | null
  assets: FinancialValue | null
  /** Fund contributions, shown when a fund has no operating income. */
  contributions: FinancialValue | null
}

export type CompanyFinancials = {
  kind: FinancialEntityKind
  vocabulary: FinancialVocabulary
  /** Newest fiscal year first. */
  years: FinancialYear[]
  /** The annual inflow the hero card shows. */
  headline: FinancialValue | null
  /** The annual result that belongs to the same year as the headline where possible. */
  result: FinancialValue | null
  /** Newest document on record that actually carries figures. */
  latestValuedFiling: FinancialFiling | null
  lastUpdated: string | null
  hasData: boolean
}

export type FinancialSource = {
  name: string
  entityType?: 'Statutory public fund' | 'Statutory public regulator'
  year: string
  revenue: string
  result: string
  resultType: 'up' | 'down' | 'unknown'
  operatingStatus: 'Operating' | 'Closed'
  source: string
  sourceUrl: string
  note: string
  quarters: { label: string; revenue: string; result: string; state: string }[]
  annualFinancials?: {
    year: string
    revenue?: string
    result?: string
    source?: string
    sourceUrl?: string
    note?: string
  }[]
  publicFundFinancials?: {
    year: string
    contributions?: string
    investmentIncome?: string
    operatingIncome?: string
    claimsSubmitted?: string
    benefitsPaid?: string
    operatingExpenses?: string
    annualSurplus?: string
    totalAssets?: string
    fundReserves?: string
    source: string
    sourceUrl: string
    note?: string
  }[]
}

export type FinancialLiveInput = NepseReport[] | null | undefined
