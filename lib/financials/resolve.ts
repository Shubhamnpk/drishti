import type { CompanyFinancialFiling, CompanyFinancialMetric, NepseReport } from '@/lib/types'
import { getCompanyFinancialFilings } from './filings'
import { fyKey, fyLabel, fyStartYear, isReported, parseMoney, quarterRank } from './format'
import type {
  CompanyFinancials,
  FinancialAudit,
  FinancialBasis,
  FinancialEntityKind,
  FinancialFiling,
  FinancialLiveInput,
  FinancialProvenance,
  FinancialSlot,
  FinancialSource,
  FinancialValue,
  FinancialVocabulary,
  FinancialYear,
} from './types'

import { nepseDocumentUrl } from '@/lib/nepse-document'

const NEPSE_SOURCE_URL = 'https://raw.githubusercontent.com/Shubhamnpk/yonepse/main/data/company/financials.json'
const NEPSE_SOURCE = 'NEPSE filings via YONepse'

export { nepseDocumentUrl }

/** Higher wins when two sources describe the same number in the same year. */
const PROVENANCE_RANK: Record<FinancialProvenance, number> = {
  filing: 5,
  nepse: 4,
  annual: 3,
  fund: 2,
  summary: 1,
}

const VOCABULARIES: Record<FinancialEntityKind, FinancialVocabulary> = {
  company: {
    inflow: 'Revenue / income',
    result: 'Net profit / loss',
    assets: 'Total assets',
    surplus: 'Net profit / loss',
    expenses: 'Operating expenses',
    contributions: 'Contributions',
    investmentIncome: 'Investment income',
    benefits: 'Benefits paid',
    claims: 'Claims submitted',
  },
  fund: {
    inflow: 'Total operating income',
    result: 'Fund surplus',
    assets: 'Fund assets',
    surplus: 'Fund surplus',
    expenses: 'Operating expenses',
    contributions: 'Contributions',
    investmentIncome: 'Investment income',
    benefits: 'Benefits paid',
    claims: 'Claims submitted',
  },
  regulator: {
    inflow: 'Total income',
    result: 'Net result',
    assets: 'Total assets',
    surplus: 'Net result',
    expenses: 'Operating expenses',
    contributions: 'Fees collected',
    investmentIncome: 'Investment income',
    benefits: 'Benefits paid',
    claims: 'Claims processed',
  },
}

function entityKind(company: FinancialSource): FinancialEntityKind {
  if (company.entityType === 'Statutory public fund') return 'fund'
  if (company.entityType === 'Statutory public regulator') return 'regulator'
  return 'company'
}

function roleToSlot(role: CompanyFinancialMetric['role']): FinancialSlot {
  switch (role) {
    case 'revenue':
    case 'operatingIncome':
      return 'inflow'
    case 'netResult':
    case 'periodResult':
    case 'annualSurplus':
      return 'result'
    case 'totalAssets':
    case 'fundReserves':
      return 'assets'
    case 'expenses':
      return 'expenses'
    case 'contributions':
      return 'contributions'
    case 'investmentIncome':
      return 'investmentIncome'
    case 'benefitsPaid':
      return 'benefits'
    case 'claimsSubmitted':
      return 'claims'
    case 'eps':
      return 'eps'
    default:
      return 'other'
  }
}

function scopeToBasis(scope: CompanyFinancialMetric['scope']): FinancialBasis {
  if (scope === 'balance') return 'balance'
  if (scope === 'cumulative') return 'cumulative'
  if (scope === 'quarterly') return 'quarter'
  return 'annual'
}

function auditFromStatus(status: CompanyFinancialFiling['status']): FinancialAudit {
  switch (status) {
    case 'Audited':
      return 'audited'
    case 'Unaudited':
      return 'unaudited'
    default:
      return 'unknown'
  }
}

function periodLabel(period: string): string {
  const text = period.replace(/\s*·\s*/g, ' ').trim()
  if (/annual/i.test(text)) return 'Annual'
  const quarter = text.match(/\bQ([1-4])\b/i)
  if (quarter) return `Q${quarter[1]}`
  if (/first/i.test(text)) return 'Q1'
  if (/second/i.test(text)) return 'Q2'
  if (/third/i.test(text)) return 'Q3'
  if (/fourth/i.test(text)) return 'Q4'
  return text || 'Period'
}

function filingBasis(period: string): FinancialFiling['basis'] {
  if (/cumulative|year to date|ytd/i.test(period)) return 'cumulative'
  if (/annual/i.test(period)) return 'annual'
  return 'quarter'
}

/** A `FY 2080/81` style span, as opposed to a single month or year stamp. */
function hasYearRange(value: string | undefined): boolean {
  return Boolean(value && /20\d{2}\s*[/-]\s*\d{2,4}/.test(value))
}

/** Curated filings, normalised into the one record. */
function curatedFilings(company: FinancialSource): FinancialFiling[] {
  return getCompanyFinancialFilings(company).map((filing, index) => {
    const fy = fyKey(filing.period) || fyKey(filing.metrics?.[0]?.year) || ''
    const audit = auditFromStatus(filing.status)
    const metrics: FinancialValue[] = (filing.metrics ?? []).flatMap(metric => {
      if (!isReported(metric.value)) return []
      // A balance-sheet date like "Ashadh 2082" belongs to the filing's own
      // fiscal year, not to a new one named after the Ashadh month.
      const metricFy = hasYearRange(metric.year) ? fyKey(metric.year) : fy
      if (!metricFy) return []
      return [{
        slot: roleToSlot(metric.role),
        label: metric.label,
        value: metric.value,
        fy: metricFy,
        period: periodLabel(filing.period),
        basis: scopeToBasis(metric.scope),
        audit,
        source: filing.source,
        sourceUrl: filing.sourceUrl,
        publishedAt: filing.publishedAt,
        provenance: 'filing' as const,
      }]
    })
    return {
      id: `filing:${fy}:${filing.period}:${index}`,
      title: filing.title,
      period: filing.period,
      fy,
      quarter: /Q[1-4]/i.test(filing.period) ? periodLabel(filing.period) : undefined,
      basis: filingBasis(filing.period),
      source: filing.source,
      sourceUrl: filing.sourceUrl,
      publishedAt: filing.publishedAt,
      audit,
      statusLabel: filing.status,
      metrics,
      note: filing.note,
    }
  })
}

/** NEPSE reports become filings so they stop living in a parallel code path. */
function nepseFilings(reports: NepseReport[]): FinancialFiling[] {
  // The mirror sometimes carries the same filing twice and never says which
  // copy is newer. Every copy stays on the record so nothing disappears, but
  // only the most complete one feeds the figures: two copies of one quarter
  // must never be added or printed as two different quarters.
  const completeness = (report: NepseReport): number =>
    [report.revenue, report.profit, report.eps, report.pe, report.net_worth_per_share, report.paid_up_capital]
      .filter(value => value != null && Number.isFinite(value)).length
  const groups = new Map<string, NepseReport[]>()
  for (const report of reports) {
    const fy = fyKey(report.fy_nepali) || fyKey(report.fy)
    if (!fy) continue
    const period = report.type === 'Annual Report' ? 'Annual' : periodLabel(report.quarter)
    const key = `${fy}:${period}`
    const group = groups.get(key)
    if (group) group.push(report)
    else groups.set(key, [report])
  }

  const toFiling = (report: NepseReport, index: number, current: boolean): FinancialFiling | null => {
    const fy = fyKey(report.fy_nepali) || fyKey(report.fy)
    if (!fy) return null
    const annual = report.type === 'Annual Report'
    const period = annual ? 'Annual' : periodLabel(report.quarter)
    // The mirror lists every uploaded PDF of the report. Opening one goes to
    // the NEPSE viewer for that document instead of a generic data dump. A
    // quarter can carry more than one file (cover letter, corrected copy), so
    // all of them travel with the filing, newest first.
    const documents = [...(report.documents ?? [])]
      .filter(entry => entry.path)
      .sort((a, b) => String(b.submitted_date ?? '').localeCompare(String(a.submitted_date ?? '')))
      .map(entry => ({
        url: nepseDocumentUrl(entry.path),
        submittedDate: entry.submitted_date || undefined,
      }))
    const document = documents[0]
    const sourceUrl = document?.url ?? NEPSE_SOURCE_URL
    const publishedAt = document?.submittedDate
    const metrics: FinancialValue[] = []
    const push = (slot: FinancialSlot, label: string, value: number | null, basis: FinancialBasis) => {
      if (value == null || !Number.isFinite(value)) return
      metrics.push({
        slot,
        label,
        value,
        fy,
        period,
        basis,
        audit: 'unknown',
        source: NEPSE_SOURCE,
        sourceUrl,
        publishedAt,
        provenance: 'nepse',
      })
    }
    const basis: FinancialBasis = annual ? 'annual' : 'quarter'
    push('inflow', 'Revenue / income', report.revenue ?? null, basis)
    // NEPSE quarterly profit is the year-to-date figure through that quarter,
    // not a standalone three-month result. Q4 is therefore the full-year total.
    push('result', annual ? 'Net result' : 'Net result · year to date', report.profit, annual ? 'annual' : 'cumulative')
    push('eps', 'Earnings per share', report.eps, basis)
    push('pe', 'P/E ratio', report.pe, basis)
    push('netWorthPerShare', 'Net worth per share', report.net_worth_per_share, basis)
    push('paidUpCapital', 'Paid-up capital', report.paid_up_capital, basis)
    return {
      id: current ? `nepse:${fy}:${period}` : `nepse:${fy}:${period}:copy${index + 1}`,
      title: annual ? 'Annual report' : `${period} report`,
      period: annual ? `Annual · FY ${fy}` : `${period} · FY ${fy}`,
      fy,
      quarter: annual ? undefined : period,
      basis: annual ? 'annual' : 'quarter',
      source: NEPSE_SOURCE,
      sourceUrl,
      publishedAt,
      documents,
      audit: 'unknown',
      statusLabel: current
        ? annual ? 'Annual report' : 'Quarterly report'
        : 'Earlier copy of this filing',
      metrics,
      superseded: !current,
      note: current
        ? undefined
        : 'The source lists this filing more than once. It is shown for completeness; the figures above come from the most complete copy of this period.',
    }
  }

  return [...groups.values()].flatMap(group => {
    let primary = 0
    group.forEach((report, index) => {
      if (completeness(report) > completeness(group[primary])) primary = index
    })
    const ordered = [group[primary], ...group.filter((_, index) => index !== primary)]
    return ordered.map((report, index) => toFiling(report, index, index === 0)).filter((filing): filing is FinancialFiling => filing != null)
  })
}

/** `Dividend 320M` is a payout, not a net result. Keep it out of the P/L slot. */
function summaryValue(
  raw: string | undefined,
  slot: FinancialSlot,
  label: string,
  company: FinancialSource,
  fy: string,
): FinancialValue | null {
  if (!isReported(raw)) return null
  const isDividend = /^dividend\b/i.test(String(raw).trim())
  return {
    slot: isDividend ? 'other' : slot,
    label: isDividend ? 'Dividend declared' : label,
    value: raw!,
    fy,
    period: 'Annual',
    basis: 'annual',
    audit: 'unknown',
    source: company.source,
    sourceUrl: company.sourceUrl,
    provenance: 'summary',
  }
}

function valueFromSummary(company: FinancialSource): FinancialValue[] {
  const fy = fyKey(company.year)
  if (!fy) return []
  return [
    summaryValue(company.revenue, 'inflow', 'Revenue / income', company, fy),
    summaryValue(company.result, 'result', 'Net result', company, fy),
  ].filter((value): value is FinancialValue => value != null)
}

function valuesFromAnnual(company: FinancialSource): FinancialValue[] {
  return (company.annualFinancials ?? []).flatMap(annual => {
    const fy = fyKey(annual.year)
    if (!fy) return []
    const values: FinancialValue[] = []
    const base = {
      fy,
      period: 'Annual',
      basis: 'annual' as const,
      audit: 'unknown' as const,
      source: annual.source ?? company.source,
      sourceUrl: annual.sourceUrl ?? company.sourceUrl,
      provenance: 'annual' as const,
    }
    if (isReported(annual.revenue)) values.push({ ...base, slot: 'inflow', label: 'Revenue / income', value: annual.revenue! })
    if (isReported(annual.result)) values.push({ ...base, slot: 'result', label: 'Net result', value: annual.result! })
    return values
  })
}

function valuesFromFund(company: FinancialSource): FinancialValue[] {
  return (company.publicFundFinancials ?? []).flatMap(annual => {
    const fy = fyKey(annual.year)
    if (!fy) return []
    const base = {
      fy,
      period: 'Annual',
      basis: 'annual' as const,
      audit: 'unknown' as const,
      source: annual.source,
      sourceUrl: annual.sourceUrl,
      provenance: 'fund' as const,
    }
    const fields: Array<[FinancialSlot, string, string | undefined]> = [
      ['inflow', 'Total operating income', annual.operatingIncome],
      ['result', 'Annual fund surplus', annual.annualSurplus],
      ['contributions', 'Contributions', annual.contributions],
      ['investmentIncome', 'Investment income', annual.investmentIncome],
      ['benefits', 'Benefits paid', annual.benefitsPaid],
      ['claims', 'Claims submitted', annual.claimsSubmitted],
      ['expenses', 'Operating expenses', annual.operatingExpenses],
      ['assets', 'Total assets', annual.totalAssets],
      ['reserves', 'Fund reserves', annual.fundReserves],
    ]
    return fields.flatMap(([slot, label, value]) =>
      isReported(value) ? [{ ...base, slot, label, value: value! }] : [],
    )
  })
}

function valuesFromQuarters(company: FinancialSource): FinancialValue[] {
  const fy = fyKey(company.year)
  if (!fy) return []
  return (company.quarters ?? []).flatMap(quarter => {
    const values: FinancialValue[] = []
    const base = {
      fy,
      period: periodLabel(quarter.label),
      basis: 'quarter' as const,
      audit: 'unknown' as const,
      source: company.source,
      sourceUrl: company.sourceUrl,
      provenance: 'summary' as const,
    }
    const push = (slot: FinancialSlot, label: string, raw: string) => {
      if (!isReported(raw)) return
      // A quarter stamp that names a dividend is a payout, not a net result.
      const dividend = slot === 'result' && /^dividend\b/i.test(String(raw).trim())
      values.push({ ...base, slot: dividend ? 'other' : slot, label: dividend ? 'Dividend declared' : label, value: raw })
    }
    push('inflow', 'Revenue / income', quarter.revenue)
    push('result', 'Net result', quarter.result)
    return values
  })
}

function betterValue(a: FinancialValue, b: FinancialValue): FinancialValue {
  const rank = PROVENANCE_RANK[a.provenance] - PROVENANCE_RANK[b.provenance]
  if (rank !== 0) return rank > 0 ? a : b
  const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0
  const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0
  return bDate > aDate ? b : a
}

function pickSlot(values: FinancialValue[], slot: FinancialSlot, basis: FinancialBasis[]): FinancialValue | null {
  const candidates = values.filter(value => value.slot === slot && basis.includes(value.basis))
  return candidates.reduce<FinancialValue | null>((best, value) => (best ? betterValue(best, value) : value), null)
}

/**
 * A full-year figure from the quarterly filings when no annual filing exists.
 *
 * NEPSE quarterly profit is the year-to-date figure through that quarter, so a
 * cumulative series needs no summing: the latest available quarter already is
 * the total through that date (Q4 is the full year). Revenue is genuinely
 * per-quarter, so its annual total is the sum of every quarter present. When
 * fewer than four quarters are available the result is marked `approximate`
 * and labelled with how much of the year it covers.
 */
function annualFromQuarters(quarters: FinancialValue[], slot: FinancialSlot, measure: string): FinancialValue | null {
  const byQuarter = new Map<number, FinancialValue>()
  for (const value of quarters.filter(entry => entry.slot === slot && (entry.basis === 'quarter' || entry.basis === 'cumulative'))) {
    const rank = quarterRank(value.period)
    if (rank < 1 || rank > 4) continue
    const existing = byQuarter.get(rank)
    byQuarter.set(rank, existing ? betterValue(existing, value) : value)
  }
  const available = [...byQuarter.values()].sort((a, b) => quarterRank(a.period) - quarterRank(b.period))
  if (!available.length) return null
  const cumulativeRows = available.filter(value => value.basis === 'cumulative')
  const cumulative = cumulativeRows.length > 0
  // A year-to-date series must use its own latest row. Mixing a cumulative Q3
  // with a standalone Q4 would print a three-month figure as the year.
  const latest = cumulative ? cumulativeRows[cumulativeRows.length - 1] : available[available.length - 1]
  const complete = cumulative ? quarterRank(latest.period) === 4 : available.length === 4
  let amount: number | null
  if (cumulative) {
    amount = parseMoney(latest.value)
  } else {
    // A per-quarter series only adds up to a year when all four periods exist.
    const amounts = available.map(value => parseMoney(value.value))
    if (amounts.some(value => value == null)) return null
    amount = amounts.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  }
  if (amount == null) return null
  const label = cumulative
    ? complete ? `${measure} · accumulated Q4` : `${measure} · ${latest.period} year to date`
    : complete ? `${measure} · Q1-Q4 total` : `${measure} · ${available.length} of 4 quarters`
  return {
    ...latest,
    slot,
    label,
    value: amount,
    period: 'Annual',
    basis: 'annual',
    provenance: 'nepse',
    audit: 'unknown',
    source: NEPSE_SOURCE,
    approximate: !complete,
  }
}

function compareFilings(a: FinancialFiling, b: FinancialFiling): number {
  const year = fyStartYear(b.fy) - fyStartYear(a.fy)
  if (year) return year
  const quarter = quarterRank(b.period) - quarterRank(a.period)
  if (quarter) return quarter
  const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0
  const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0
  return bDate - aDate
}

function buildYear(fy: string, bucket: FinancialValue[], filings: FinancialFiling[]): FinancialYear {
  // One row per period and measure. A summary quarter and the matching NEPSE
  // report describe the same number, so the better-sourced copy wins.
  const seen = new Map<string, FinancialValue>()
  for (const value of bucket) {
    if (value.basis !== 'quarter' && value.basis !== 'cumulative') continue
    const key = `${value.slot}:${value.period}`
    const existing = seen.get(key)
    seen.set(key, existing ? betterValue(existing, value) : value)
  }
  const quarters = [...seen.values()].sort((a, b) => quarterRank(a.period) - quarterRank(b.period))
  const annual = bucket.filter(value => value.basis === 'annual' || value.basis === 'balance')
  const inflow = pickSlot(bucket, 'inflow', ['annual'])
  const result = pickSlot(bucket, 'result', ['annual'])
  const assets = pickSlot(bucket, 'assets', ['balance', 'annual'])
  if (!inflow) {
    const total = annualFromQuarters(quarters, 'inflow', 'Revenue / income')
    if (total) annual.push(total)
  }
  if (!result) {
    const total = annualFromQuarters(quarters, 'result', 'Net result')
    if (total) annual.push(total)
  }
  return {
    fy,
    label: fyLabel(fy),
    values: annual,
    quarters,
    filings,
    inflow: inflow ?? pickSlot(annual, 'inflow', ['annual']),
    result: result ?? pickSlot(annual, 'result', ['annual']),
    assets,
    contributions: pickSlot(bucket, 'contributions', ['annual']),
  }
}

/**
 * The single source of truth for a company's financial record.
 *
 * Every surface reads this: the hero headline, the table row, the year list,
 * the quarter detail and the filing archive. Nothing else decides precedence.
 */
export function resolveCompanyFinancials(
  company: FinancialSource,
  liveReports?: FinancialLiveInput,
): CompanyFinancials {
  const kind = entityKind(company)
  const vocabulary = VOCABULARIES[kind]

  const filings = [...curatedFilings(company), ...nepseFilings(liveReports ?? [])]
    .filter(filing => filing.fy)
    .sort(compareFilings)

  const values: FinancialValue[] = [
    ...valueFromSummary(company),
    ...valuesFromAnnual(company),
    ...valuesFromFund(company),
    ...valuesFromQuarters(company),
    // An earlier copy of a filing is on the record for transparency but its
    // figures are not counted: the current copy of the period is the truth.
    ...filings.filter(filing => !filing.superseded).flatMap(filing => filing.metrics),
  ]

  const byFy = new Map<string, FinancialValue[]>()
  for (const value of values) {
    if (!value.fy) continue
    const bucket = byFy.get(value.fy)
    if (bucket) bucket.push(value)
    else byFy.set(value.fy, [value])
  }
  // A filing with no transcribed figures still belongs on the record: the year
  // exists, the document is real, the numbers are simply not in our dataset.
  for (const filing of filings) {
    if (!byFy.has(filing.fy)) byFy.set(filing.fy, [])
  }

  const years = [...byFy.entries()]
    .sort((a, b) => fyStartYear(b[0]) - fyStartYear(a[0]))
    .map(([fy, bucket]) => buildYear(fy, bucket, filings.filter(filing => filing.fy === fy)))

  // The directory shows revenue and result for the same fiscal year, so both
  // values must come from one anchor year. A year assembled from a partial set
  // of quarters is only a fallback: the headline should not jump to a three
  // month figure just because a new fiscal year has started.
  const completeResult = (year: FinancialYear) => Boolean(year.result && !year.result.approximate)
  const completeInflow = (year: FinancialYear) =>
    Boolean((year.inflow && !year.inflow.approximate) || (year.contributions && !year.contributions.approximate))

  const anchor =
    years.find(completeResult) ??
    years.find(completeInflow) ??
    years.find(year => Boolean(year.result)) ??
    years.find(year => Boolean(year.inflow || year.contributions)) ??
    null

  const headline = anchor ? anchor.inflow ?? anchor.contributions ?? null : null
  const result = anchor?.result ?? null

  const latestValuedFiling = filings.find(filing => !filing.superseded && filing.metrics.length > 0) ?? null
  const lastUpdated = filings
    .map(filing => filing.publishedAt)
    .filter((date): date is string => Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date)))
    .sort((a, b) => b.localeCompare(a))[0] ?? null

  return {
    kind,
    vocabulary,
    years,
    headline,
    result,
    latestValuedFiling,
    lastUpdated,
    hasData: years.length > 0 && Boolean(headline || result),
  }
}
