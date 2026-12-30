'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { companyMessages, companyLabel, companyValue, companyDate } from '@/lib/company-messages'

import { Fragment, createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { TrendingUp, TrendingDown, ExternalLink, Activity, ChevronDown, LineChart as LineChartIcon, Building2, MapPin, Phone, FileText } from 'lucide-react'
import { LineChart } from '@/components/charts'
import { StatusBadge } from '@/components/shared'
import { FilingDocuments } from '@/components/filing-documents'
import { SortableTh } from '@/components/data-table'
import { nextSort, type SortState } from '@/lib/table-sort'
import type { PickerDocument } from '@/components/document-picker-modal'
import { documentName } from '@/lib/nepse-document'
import {
  fetchNepseStocks, fetchNepseCompanyFinancials, fetchNepseCompanyProfiles,
  fetchNepseIndex, fetchLtpRecent, formatNprAmount, formatNumber,
} from '@/lib/nepse'
import { symbolForCompany } from '@/lib/company-symbols'
import { formatNprOrNA } from '@/lib/currency'
import type { NepseStock, NepseCompanyProfile, NepseReport, Company } from '@/lib/types'
import { getCompanyCategory } from '@/lib/company-categories'
import { formatCompanyUpdatedDate } from '@/lib/financials'
import {
  annualChange, auditLabel, buildPeriodTable, formatMoney, formatPercent, formatRatio, fyLabel, latestPeriodValue, originLabel, originOf, parseMoney, previousYear, quarterRank, resolveCompanyFinancials,
  type CompanyFinancials, type FinancialFiling, type FinancialSlot, type FinancialValue, type FinancialYear, type PeriodValue,
} from '@/lib/financials'

export type CompanyMarket = {
  stock: NepseStock | null
  reports: NepseReport[] | null
  profile: NepseCompanyProfile | null
  history: { date: string; close: number }[] | null
  rank: { byTurnover: number; of: number } | null
  indexLine: string | null
  loading: boolean
  notListed: boolean
  financials: CompanyFinancials
}

const CompanyMarketContext = createContext<CompanyMarket | null>(null)

export function CompanyMarketProvider({ company, children }: { company: Company; children: ReactNode }) {
  const market = useCompanyMarket(company.name)
  const financials = useMemo(
    () => resolveCompanyFinancials(company, market.reports),
    [company, market.reports],
  )
  const value = useMemo<CompanyMarket>(() => ({ ...market, financials }), [market, financials])
  return <CompanyMarketContext.Provider value={value}>{children}</CompanyMarketContext.Provider>
}

function useCompanyMarketContext() {
  const market = useContext(CompanyMarketContext)
  if (!market) throw new Error('CompanyMarketProvider is required on company detail pages')
  return market
}

/** Fiscal period of the headline figure. Never renders `company.year` free text. */
export function CompanyFinancialYear({ company }: { company: Company }) {
  const { locale: uiLocale } = useLanguage()
  const { financials } = useCompanyMarketContext()
  const fy = financials.headline?.fy ?? financials.result?.fy ?? financials.years[0]?.fy ?? null
  if (!fy) return <><LocalizedText message={companyMessages["Not filed"]} /></>
  return <><LocalizedText message={companyMessages["FY"]} />{' '}{companyValue(fyLabel(fy), uiLocale)}</>
}

/** Filing publication date, refreshed when the live NEPSE reports load. */
export function CompanyUpdatedDate() {
  const { locale: uiLocale } = useLanguage()
  const { financials } = useCompanyMarketContext()
  return <>{companyDate(formatCompanyUpdatedDate(financials.lastUpdated), uiLocale)}</>
}

/** The inflow card in the hero stats grid. */
export function CompanyRevenue({ company }: { company: Company }) {
  const { locale: uiLocale } = useLanguage()
  const { financials } = useCompanyMarketContext()
  const metric = financials.headline
  const label = metric?.label ?? financials.vocabulary.inflow
  return <>
    <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}>{companyLabel(label, uiLocale)}</span>
    <strong style={{ display: 'block', fontSize: 'var(--type-body)', marginTop: '.15rem', letterSpacing: '-.02em' }}>
      {metric ? companyValue(formatMoney(metric.value), uiLocale) : companyLabel("Not reported", uiLocale)}
    </strong>
    <span className="text-secondary" style={{ fontSize: 'var(--type-caption)' }}>
      {metric ? `${companyValue(fyLabel(metric.fy), uiLocale)} · ${companyLabel(auditLabel(metric.audit), uiLocale)}` : companyLabel("No annual figure published", uiLocale)}
    </span>
  </>
}

/** The hero result card. Reads the resolved record, nothing else. */
export function CompanyLiveResult({ company }: { company: Company }) {
  const { locale: uiLocale } = useLanguage()
  const { financials, loading } = useCompanyMarketContext()
  const result = financials.result
  const resultAmount = result ? parseMoney(result.value) : null
  const positive = resultAmount != null && resultAmount >= 0
  const tint = resultAmount == null ? 'var(--text-secondary)' : positive ? 'var(--primary)' : 'var(--danger)'
  const label = result ? `${result.label} · ${fyLabel(result.fy)}` : financials.vocabulary.result
  const filing = financials.latestValuedFiling

  return <>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-caption)', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: tint }}>
      {result == null ? <FileText size={13} /> : positive ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {companyLabel(label, uiLocale)}
    </span>
    <strong style={{ display: 'block', marginTop: '.35rem', fontSize: 'var(--type-title-lg)', fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1, color: tint }}>
      {result ? companyValue(formatMoney(result.value), uiLocale) : companyLabel("N/A", uiLocale)}
    </strong>
    <span style={{ display: 'block', marginTop: '.35rem', fontSize: 'var(--type-caption)', color: tint, opacity: .8 }}>
      {result
        ? `${companyLabel(auditLabel(result.audit), uiLocale)} · ${result.source}`
        : loading
          ? companyLabel("Checking filings…", uiLocale)
          : companyLabel("Result not reported", uiLocale)}
    </span>
    {filing && (
      <span className="text-secondary" style={{ display: 'block', marginTop: '.45rem', fontSize: 'var(--type-caption)', lineHeight: 1.5 }}><LocalizedText message={companyMessages["Latest figures:"]} />{' '}{companyLabel(filing.period, uiLocale)}{' '}<LocalizedText message={companyMessages["· FY"]} />{' '}{companyValue(fyLabel(filing.fy), uiLocale)}
      </span>
    )}
  </>
}

/** Single NEPSE data load per company: match by name, then filings + profile + index + history. */
export function useCompanyMarket(companyName: string): Omit<CompanyMarket, 'financials'> {
  const [stock, setStock] = useState<NepseStock | null>(null)
  const [reports, setReports] = useState<NepseReport[] | null>(null)
  const [profile, setProfile] = useState<NepseCompanyProfile | null>(null)
  const [history, setHistory] = useState<{ date: string; close: number }[] | null>(null)
  const [rank, setRank] = useState<{ byTurnover: number; of: number } | null>(null)
  const [indexLine, setIndexLine] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [notListed, setNotListed] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        // Exact hand-verified symbol only — no fuzzy guessing. Unmapped or
        // delisted companies show MoF figures with no market section.
        const exact = symbolForCompany(companyName)
        if (!exact) {
          setNotListed(true)
          return
        }
        const stocks = await fetchNepseStocks()
        if (cancelled) return
        const hit = stocks.find(s => s.symbol.toUpperCase() === exact)
        if (!hit) {
          setStock(null)
          setReports(null)
          setNotListed(true)
          return
        }
        setNotListed(false)
        setStock(hit)
        const order = [...stocks].sort((a, b) => (b.turnover ?? 0) - (a.turnover ?? 0))
        const pos = order.findIndex(s => s.symbol === hit.symbol)
        if (pos >= 0) setRank({ byTurnover: pos + 1, of: order.length })
        fetchLtpRecent(hit.symbol).then(h => { if (!cancelled && h.length > 1) setHistory(h) }).catch(() => {})
        try {
          const [allFinancials, allProfiles, ix] = await Promise.all([
            fetchNepseCompanyFinancials(),
            fetchNepseCompanyProfiles(),
            fetchNepseIndex(),
          ])
          if (cancelled) return
          const f = allFinancials.find(x => x.symbol.toLowerCase() === hit.symbol.toLowerCase())
          if (f?.reports.length) setReports(f.reports)
          const p = allProfiles.find(x => x.symbol.toLowerCase() === hit.symbol.toLowerCase()) ?? null
          if (p) setProfile(p)
          if (ix && ix.close > 0) setIndexLine(`NEPSE ${ix.close.toFixed(2)} (${ix.change >= 0 ? '+' : ''}${ix.changePct.toFixed(2)}%)`)
        } catch {
          // filings are supplemental — price display never blocks on them
        }
      } catch {
        if (!cancelled) setNotListed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    const refreshTimer = window.setInterval(() => { void load() }, 60 * 60 * 1000)
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [companyName])

  return { stock, reports, profile, history, rank, indexLine, loading, notListed }
}

/** ── Market performance: price, ranges, history, latest filing ── */
export function MarketSection({ market }: { market: CompanyMarket }) {
  const { locale: uiLocale } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const { stock, history, rank, indexLine, loading, notListed } = market
  if (loading) {
    return (
      <section className="panel">
        <span style={{ fontSize: 'var(--type-label)', display: 'inline-flex', alignItems: 'center', gap: '.35rem' }} className="text-tertiary">
          <Activity size={13} />{' '}<LocalizedText message={companyMessages["Reading live market data…"]} /></span>
      </section>
    )
  }
  if (notListed || !stock) {
    return (
      <section className="panel">
        <p className="eyebrow" style={{ margin: 0 }}><LocalizedText message={companyMessages["MARKET PERFORMANCE"]} /></p>
        <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'var(--type-lead)', margin: '.2rem 0 0' }}><LocalizedText message={companyMessages["No live NEPSE match"]} /></h2>
        <p className="muted" style={{ marginTop: '.4rem' }}><LocalizedText message={companyMessages["No verified symbol currently matches this company in the exact-symbol tracker. It may be unlisted, inactive, or awaiting verification; the published financial record below remains available."]} /></p>
        <a href="https://nepalstock.com" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', marginTop: '.6rem', fontSize: 'var(--type-caption)', fontWeight: 600 }} className="text-primary"><LocalizedText message={companyMessages["Search NEPSE"]} />{' '}<ExternalLink size={12} />
        </a>
      </section>
    )
  }

  const up = (stock.percentChange ?? 0) >= 0
  const dayRange = stock.high > stock.low ? Math.min(100, Math.max(0, ((stock.ltp - stock.low) / (stock.high - stock.low)) * 100)) : null
  const histMin = history?.length ? Math.min(...history.map(h => h.close)) : null
  const histMax = history?.length ? Math.max(...history.map(h => h.close)) : null
  const resolvedResult = market.financials.result
  const resolvedAmount = resolvedResult ? parseMoney(resolvedResult.value) : null

  return (
    <section className="panel" id="market-performance">
      <p className="eyebrow" style={{ margin: 0 }}><LocalizedText message={companyMessages["MARKET PERFORMANCE · NEPSE"]} /></p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', marginTop: '.4rem', flexWrap: 'wrap' }}>
        <div className={up ? 'bg-primary-50 text-primary rounded-[8px]' : 'bg-red-50 text-red-600 rounded-[8px]'} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          {up ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: 0 }}>
            {stock.symbol} · {companyValue(formatNprAmount(stock.ltp), uiLocale)}
          </h2>
          <p className="muted" style={{ margin: '.1rem 0 0' }}>
            {stock.companyName}{rank ? ` · turnover rank #${rank.byTurnover} of ${rank.of}` : ''}{indexLine ? ` · ${indexLine}` : ''}
          </p>
        </div>
        <span style={{ fontSize: 'var(--type-support)', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '.25rem' }} className={up ? 'positive' : 'negative'}>
          {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {up ? '+' : ''}{(stock.percentChange ?? 0).toFixed(2)}%
        </span>
        <a href={`https://nepalstock.com/company/${stock.symbol}`} target="_blank" rel="noreferrer" className="bg-primary-50 text-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold"><LocalizedText message={companyMessages["View"]} />{' '}<ExternalLink size={11} />
        </a>
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)} className="border border-line-light bg-card text-secondary rounded-md px-2 py-1 text-xs font-semibold">
          {expanded ? companyLabel("Hide market details", uiLocale) : companyLabel("Show market details", uiLocale)}
        </button>
      </div>

      {expanded && <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '.5rem', marginTop: '.8rem' }}>
        <div style={{ padding: '.6rem' }} className="bg-sunken rounded-[8px]">
          <span style={{ fontSize: 'var(--type-caption)', letterSpacing: '.06em', textTransform: 'uppercase' }} className="text-tertiary"><LocalizedText message={companyMessages["Day range"]} /></span>
          <strong style={{ display: 'block', fontSize: 'var(--type-support)', marginTop: '.1rem' }}>{stock.low.toLocaleString()} – {stock.high.toLocaleString()}</strong>
          {dayRange != null && (
            <span style={{ display: 'block', height: 5, borderRadius: 99, background: 'var(--border-light)', position: 'relative', marginTop: '.35rem' }}>
              <span style={{ position: 'absolute', left: `calc(${dayRange}% - 5px)`, top: -2.5, width: 10, height: 10, borderRadius: '50%', background: up ? 'var(--primary)' : 'var(--danger)', border: '2px solid var(--bg-elevated)' }} />
            </span>
          )}
        </div>
        <div style={{ padding: '.6rem' }} className="bg-sunken rounded-[8px]">
          <span style={{ fontSize: 'var(--type-caption)', letterSpacing: '.06em', textTransform: 'uppercase' }} className="text-tertiary"><LocalizedText message={companyMessages["Volume / Turnover"]} /></span>
          <strong style={{ display: 'block', fontSize: 'var(--type-support)', marginTop: '.1rem' }}>{companyValue(formatNumber(stock.volume), uiLocale)}</strong>
          <span style={{ fontSize: 'var(--type-caption)' }} className="text-secondary">{companyValue(formatNprAmount(stock.turnover), uiLocale)}</span>
        </div>
        <div style={{ padding: '.6rem' }} className="bg-sunken rounded-[8px]">
          <span style={{ fontSize: 'var(--type-caption)', letterSpacing: '.06em', textTransform: 'uppercase' }} className="text-tertiary"><LocalizedText message={companyMessages["Latest annual result"]} /></span>
          <strong style={{ display: 'block', fontSize: 'var(--type-support)', marginTop: '.1rem' }} className={resolvedAmount == null ? 'text-tertiary' : resolvedAmount >= 0 ? 'positive' : 'negative'}>
            {resolvedResult ? companyValue(formatMoney(resolvedResult.value), uiLocale) : companyLabel("N/A", uiLocale)}
          </strong>
          <span style={{ fontSize: 'var(--type-caption)' }} className="text-secondary">{resolvedResult ? `${companyLabel(resolvedResult.label, uiLocale)} · ${companyLabel("FY", uiLocale)} ${companyValue(fyLabel(resolvedResult.fy), uiLocale)}` : companyLabel("No full-year figure yet", uiLocale)}</span>
        </div>
      </div>

      {history && (
        <div style={{ marginTop: '.7rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '.25rem' }}>
            <span style={{ fontSize: 'var(--type-caption)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 600 }} className="text-tertiary"><LocalizedText message={companyMessages["Price · recent sessions"]} /></span>
            <span style={{ fontSize: 'var(--type-caption)' }} className="text-tertiary">{history[0]?.date} → {history[history.length - 1]?.date}</span>
          </div>
          <LineChart data={history.map(h => ({ year: h.date.slice(5), value: h.close }))} color={up ? 'var(--primary)' : 'var(--danger)'} height={110} formatValue={formatNprAmount} />
          {histMin != null && histMax != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-caption)', marginTop: '.2rem' }} className="text-tertiary">
              <span><LocalizedText message={companyMessages["Period low"]} />{' '}{companyValue(formatNprAmount(histMin), uiLocale)}</span>
              <span><LocalizedText message={companyMessages["Period high"]} />{' '}{companyValue(formatNprAmount(histMax), uiLocale)}</span>
            </div>
          )}
        </div>
      )}
      </div>}
    </section>
  )
}

function ValueChip({ value }: { value: FinancialValue }) {
  const { locale: uiLocale } = useLanguage()
  return (
    <span className="bg-card rounded-[7px]" style={{ display: 'grid', gap: '.12rem', padding: '.42rem .52rem' }}>
      <small className="text-tertiary" style={{ fontSize: 'var(--type-micro)' }}>{companyLabel(value.label, uiLocale)}</small>
      <strong style={{ fontSize: 'var(--type-label)', fontVariantNumeric: 'tabular-nums' }}>{companyValue(formatMoney(value.value), uiLocale)}</strong>
    </span>
  )
}

/** Every PDF for a filing, as the picker expects it. */
function filingDocuments(filing: FinancialFiling): PickerDocument[] {
  const documents = filing.documents?.length ? filing.documents : [{ url: filing.sourceUrl, submittedDate: undefined }]
  return documents.map(document => ({
    url: document.url,
    name: documentName(document.url),
    submittedDate: document.submittedDate,
  }))
}

function FilingCard({ filing }: { filing: FinancialFiling }) {
  const { locale: uiLocale } = useLanguage()
  return (
    <article className="bg-sunken border border-line-light rounded-[9px]" style={{ padding: '.7rem .8rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '.6rem', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 'var(--type-label)' }}>{filing.title}</strong>
          <span className="text-tertiary" style={{ display: 'block', marginTop: '.15rem', fontSize: 'var(--type-caption)' }}>
            {companyLabel(filing.period, uiLocale)}{filing.fy ? ` · FY ${fyLabel(filing.fy)}` : ''} · {filing.source}
            {filing.publishedAt ? ` · Published ${filing.publishedAt}` : companyLabel(" · Date not published", uiLocale)}
          </span>
        </div>
        {filing.statusLabel && (
          <span className="bg-card border border-line-light rounded-[20px] text-secondary" style={{ padding: '.18rem .45rem', fontSize: 'var(--type-caption)', whiteSpace: 'nowrap' }}>{filing.statusLabel}</span>
        )}
      </div>
      {filing.metrics.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '.4rem', marginTop: '.55rem' }}>
          {filing.metrics.map((metric, index) => <ValueChip key={`${metric.slot}-${metric.label}-${index}`} value={metric} />)}
        </div>
      )}
      {filing.note && <p className="text-secondary" style={{ margin: '.45rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.5 }}>{filing.note}</p>}
      <div style={{ marginTop: '.4rem' }}>
        <FilingDocuments documents={filingDocuments(filing)} title={filing.title} label={companyLabel("Open report", uiLocale)} />
      </div>
    </article>
  )
}

function ChangeBadge({ percent, compact }: { percent: number | null; compact?: boolean }) {
  const { locale: uiLocale } = useLanguage()
  if (percent == null) return <span className="text-tertiary">-</span>
  const up = percent >= 0
  return (
    <span
      className={up ? 'positive' : 'negative'}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '.15rem', fontSize: compact ? '.57rem' : undefined, fontVariantNumeric: 'tabular-nums', fontWeight: 600, whiteSpace: 'nowrap' }}
    >
      {up ? <TrendingUp size={compact ? 9 : 10} /> : <TrendingDown size={compact ? 9 : 10} />}
      {companyValue(formatPercent(percent), uiLocale)}
    </span>
  )
}

type QuarterColumn = {
  slot: FinancialSlot
  label: string
  kind: 'money' | 'ratio'
  digits?: number
  colored?: boolean
  /** Balance-sheet snapshots swing with the reporting date, not with the quarter's trading. */
  showChange?: boolean
}

const QUARTER_COLUMNS: QuarterColumn[] = [
  { slot: 'inflow', label: 'Revenue', kind: 'money' },
  { slot: 'result', label: 'Net result', kind: 'money', colored: true },
  { slot: 'eps', label: 'EPS', kind: 'ratio', digits: 2 },
  { slot: 'pe', label: 'P/E', kind: 'ratio', digits: 1 },
  { slot: 'netWorthPerShare', label: 'Net worth / sh', kind: 'ratio', digits: 1, showChange: false },
  { slot: 'paidUpCapital', label: 'Paid-up capital', kind: 'money', showChange: false },
]

function PeriodCell({ entry, column }: { entry?: PeriodValue; column: QuarterColumn }) {
  const { locale: uiLocale } = useLanguage()
  if (!entry) return <span className="text-tertiary">-</span>
  const amount = parseMoney(entry.value.value)
  const className = column.colored && amount != null ? (amount >= 0 ? 'positive' : 'negative') : undefined
  // A year-to-date figure is printed as filed; the change under it compares
  // the quarter-only amounts, so the marker explains why the two can differ.
  const derived = entry.periodAmount != null && amount != null && Math.abs(entry.periodAmount - amount) > 0.5
  return (
    <div
      style={{ display: 'grid', gap: '.05rem', justifyItems: 'end' }}
      title={derived ? `Reported year to date. This quarter alone: ${formatMoney(entry.periodAmount!)}` : undefined}
    >
      <span className={className} style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
        {column.kind === 'money' ? companyValue(formatMoney(entry.value.value), uiLocale) : companyValue(formatRatio(entry.value.value, column.digits), uiLocale)}
        {derived ? ' *' : ''}
      </span>
      {column.showChange !== false && entry.changePercent != null && <ChangeBadge percent={entry.changePercent} compact />}
    </div>
  )
}

function YearRow({ year, financials }: { year: FinancialYear; financials: CompanyFinancials }) {
  const { locale: uiLocale } = useLanguage()
  const inflow = year.inflow ?? year.contributions
  const extraValues = year.values.filter(value => value.slot !== 'inflow' && value.slot !== 'result')
  const result = year.result
  const amount = result ? parseMoney(result.value) : null
  const previous = previousYear(financials.years, year)
  // A year built from a partial set of quarters is not comparable with a full
  // year, so its change badges are withheld rather than printing a misleading
  // jump against twelve months.
  const inflowChange = inflow?.approximate ? null : annualChange(inflow, previous?.inflow ?? previous?.contributions ?? null)
  const resultChange = result?.approximate ? null : annualChange(result, previous?.result ?? null)
  const inflowOrigin = originOf(inflow)
  const resultOrigin = originOf(result)
  const latestEps = latestPeriodValue(year, 'eps')
  const epsChange = previous ? annualChange(latestEps, latestPeriodValue(previous, 'eps')) : null
  // One row per period, with the measures NEPSE publishes side by side and a
  // quarter-on-quarter change under each one. Newest quarter first, so Q4 comes
  // before Q3 and the latest filing is the first thing in the year.
  const periodTable = buildPeriodTable(year.quarters)
  const columns = QUARTER_COLUMNS.filter(column => year.quarters.some(value => value.slot === column.slot))
  const periods = [...periodTable.keys()]
    .filter(period => columns.some(column => periodTable.get(period)!.has(column.slot)))
    .sort((a, b) => quarterRank(b) - quarterRank(a))
  const [openPeriod, setOpenPeriod] = useState<string | null>(null)
  const [periodSort, setPeriodSort] = useState<SortState<string>>({ key: 'period', dir: 0 })
  const periodValue = (period: string) =>
    periodSort.key === 'period'
      ? quarterRank(period)
      : parseMoney(periodTable.get(period)?.get(periodSort.key as FinancialSlot)?.value.value)
  const sortedPeriods = periodSort.dir === 0 ? periods : [...periods].sort((a, b) => {
    const av = periodValue(a)
    const bv = periodValue(b)
    if (av == null && bv == null) return 0
    if (av == null) return 1
    if (bv == null) return -1
    return (av - bv) * periodSort.dir
  })
  const filingsFor = (period: string) => year.filings.filter(filing => filing.quarter === period)
  const sourcesFor = (period: string) => {
    const seen = new Map<string, FinancialValue>()
    for (const value of year.quarters) {
      if (value.period !== period || seen.has(value.sourceUrl)) continue
      seen.set(value.sourceUrl, value)
    }
    return [...seen.values()]
  }
  const shownFilingIds = new Set(periods.flatMap(period => filingsFor(period).map(filing => filing.id)))
  const otherFilings = year.filings.filter(filing => !shownFilingIds.has(filing.id))
  const currentFilings = year.filings.filter(filing => !filing.superseded).length
  const earlierCopies = year.filings.length - currentFilings
  return (
    <details className="border border-line-light rounded-[8px]" style={{ marginTop: '.55rem' }}>
      <summary style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', cursor: 'pointer', listStyle: 'none', padding: '.7rem .8rem', background: 'var(--bg-sunken)' }}>
        <strong style={{ minWidth: 140, fontSize: 'var(--type-label)' }}><LocalizedText message={companyMessages["FY"]} />{' '}{year.label}</strong>
        <span style={{ display: 'grid', gap: '.12rem', fontSize: 'var(--type-caption)' }}>
          <small className="text-tertiary">{companyLabel((inflow?.label ?? financials.vocabulary.inflow).split(' · ')[0], uiLocale)}</small>
          <strong>{inflow ? companyValue(formatMoney(inflow.value), uiLocale) : companyLabel("N/A", uiLocale)}</strong>
          {inflowChange != null && <ChangeBadge percent={inflowChange} />}
          {inflowOrigin && <small className="text-tertiary" style={{ fontSize: 'var(--type-micro)' }}>{companyLabel(originLabel(inflowOrigin, inflow?.approximate), uiLocale)}</small>}
        </span>
        <span style={{ display: 'grid', gap: '.12rem', fontSize: 'var(--type-caption)' }}>
          <small className="text-tertiary">{financials.vocabulary.result}</small>
          <strong className={amount == null ? 'text-tertiary' : amount >= 0 ? 'positive' : 'negative'}>{result ? companyValue(formatMoney(result.value), uiLocale) : companyLabel("N/A", uiLocale)}</strong>
          {resultChange != null && <ChangeBadge percent={resultChange} />}
          {resultOrigin && <small className="text-tertiary" style={{ fontSize: 'var(--type-micro)' }}>{companyLabel(originLabel(resultOrigin, result?.approximate), uiLocale)}</small>}
        </span>
        {latestEps && (
          <span style={{ display: 'grid', gap: '.12rem', fontSize: 'var(--type-caption)' }}>
            <small className="text-tertiary"><LocalizedText message={companyMessages["EPS"]} /></small>
            <strong>{companyValue(formatRatio(latestEps.value), uiLocale)}</strong>
            {epsChange != null && <ChangeBadge percent={epsChange} />}
          </span>
        )}
        <span className="text-tertiary" style={{ marginLeft: 'auto', fontSize: 'var(--type-caption)' }}>
          {currentFilings}{' '}<LocalizedText message={companyMessages["filing"]} />{currentFilings === 1 ? '' : 's'}
          {earlierCopies ? ` · ${earlierCopies} earlier cop${earlierCopies === 1 ? 'y' : 'ies'}` : ''}
          {periods.length ? ` · ${periods.length} quarter${periods.length === 1 ? '' : 's'}` : ''}{' '}<LocalizedText message={companyMessages["· click to expand"]} /></span>
      </summary>
      <div style={{ padding: '.25rem .8rem .8rem' }}>
        {extraValues.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '.4rem', marginTop: '.4rem' }}>
            {extraValues.map((value, index) => <ValueChip key={`${value.slot}-${value.label}-${index}`} value={value} />)}
          </div>
        )}
        {columns.length > 0 && periods.length > 0 && (
          <div style={{ overflowX: 'auto', marginTop: '.6rem' }}>
            <table className="quarter-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--type-label)' }}>
              <thead>
                <tr className="text-tertiary" style={{ textAlign: 'left', fontSize: 'var(--type-caption)', letterSpacing: '.06em', textTransform: 'uppercase' }}>
                  <SortableTh label={companyLabel("Period", uiLocale)} column="period" sort={periodSort} onSort={key => setPeriodSort(current => nextSort(current, key, 'number'))} align="left" />
                  {columns.map(column => (
                    <SortableTh key={column.slot} label={companyLabel(column.label, uiLocale)} column={column.slot} sort={periodSort} onSort={key => setPeriodSort(current => nextSort(current, key, 'number'))} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedPeriods.map(period => {
                  const cells = periodTable.get(period)!
                  const filings = filingsFor(period)
                  const sources = sourcesFor(period)
                  const open = openPeriod === period
                  const yearToDate = year.quarters.some(value => value.period === period && value.basis === 'cumulative')
                  return (
                    <Fragment key={period}>
                      <tr
                        role="button"
                        tabIndex={0}
                        aria-expanded={open}
                        onClick={() => setOpenPeriod(open ? null : period)}
                        onKeyDown={event => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setOpenPeriod(open ? null : period)
                          }
                        }}
                        style={{ borderTop: '1px solid var(--border-light)', cursor: 'pointer' }}
                      >
                        <td style={{ padding: '.4rem .55rem', fontWeight: 600, whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem' }}>
                            <ChevronDown
                              size={10}
                              style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s', color: 'var(--text-tertiary)' }}
                            />
                            {period}
                          </span>
                        </td>
                        {columns.map(column => (
                          <td key={column.slot} style={{ padding: '.4rem .55rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                            <PeriodCell entry={cells.get(column.slot)} column={column} />
                          </td>
                        ))}
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan={columns.length + 1} style={{ padding: '0 .55rem .6rem' }}>
                            <div style={{ display: 'grid', gap: '.4rem' }}>
                              {filings.length > 0 ? filings.map(filing => (
                                <FilingCard key={filing.id} filing={filing} />
                              )) : sources.map(source => (
                                <div
                                  key={source.sourceUrl}
                                  className="bg-sunken border border-line-light rounded-[8px]"
                                  style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', flexWrap: 'wrap', padding: '.5rem .6rem', fontSize: 'var(--type-caption)' }}
                                >
                                  <span className="text-tertiary"><LocalizedText message={companyMessages["Source"]} /></span>
                                  <strong>{source.source}</strong>
                                  <span className="text-tertiary">{companyLabel(auditLabel(source.audit), uiLocale)}</span>
                                  <a href={source.sourceUrl} target="_blank" rel="noreferrer" className="text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', fontWeight: 650 }}><LocalizedText message={companyMessages["Open source"]} />{' '}<ExternalLink size={10} />
                                  </a>
                                </div>
                              ))}
                              {yearToDate && (
                                <p className="text-tertiary" style={{ margin: 0, fontSize: 'var(--type-micro)', lineHeight: 1.45 }}><LocalizedText message={companyMessages["This filing reports profit year to date. The change column compares the quarter-only amount, that total minus the previous quarter's running total."]} /></p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
            <p className="text-tertiary" style={{ margin: '.35rem 0 0', fontSize: 'var(--type-micro)', lineHeight: 1.45 }}><LocalizedText message={companyMessages["Click a quarter to see its source and filing, or click a column heading to sort. Where a change is shown, it compares that measure with the previous quarter. A figure marked * is reported year to date; its change uses the quarter-only amount, that total minus the previous quarter's running total."]} /></p>
          </div>
        )}
        {otherFilings.length > 0 && (
          <div style={{ display: 'flex', gap: '.55rem', flexWrap: 'wrap', alignItems: 'baseline', marginTop: '.55rem', fontSize: 'var(--type-caption)' }}>
            <span className="text-tertiary"><LocalizedText message={companyMessages["Annual and other filings"]} /></span>
            {otherFilings.map(filing => (
              <FilingDocuments
                key={filing.id}
                documents={filingDocuments(filing)}
                title={`${filing.title} · FY ${fyLabel(filing.fy)}`}
                label={`${filing.title} · FY ${fyLabel(filing.fy)}${filing.superseded ? ' · earlier copy' : ''}`}
                style={{ fontWeight: 650 }}
              />
            ))}
          </div>
        )}
        {extraValues.length === 0 && periods.length === 0 && year.filings.length === 0 && (
          <p className="text-tertiary" style={{ margin: '.4rem 0 0', fontSize: 'var(--type-caption)' }}><LocalizedText message={companyMessages["No detail published for this year."]} /></p>
        )}
      </div>
    </details>
  )
}

/** ── Annual results, quarters and filings, all from one resolved record ── */
export function FilingsSection({ company }: { company: Company }) {
  const { locale: uiLocale } = useLanguage()
  const { financials } = useCompanyMarketContext()
  const filingCount = financials.years.reduce((sum, year) => sum + year.filings.filter(filing => !filing.superseded).length, 0)

  if (!financials.years.length) {
    return (
      <section className="panel">
        <p className="eyebrow" style={{ margin: 0 }}><LocalizedText message={companyMessages["FINANCIAL RECORDS"]} /></p>
        <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'var(--type-lead)', margin: '.2rem 0 0' }}><LocalizedText message={companyMessages["No published financial record"]} /></h2>
        <p className="muted" style={{ marginTop: '.25rem' }}><LocalizedText message={companyMessages["No annual statement, quarterly filing or audited report has been linked for"]} />{' '}{company.name}{' '}<LocalizedText message={companyMessages["yet."]} /></p>
      </section>
    )
  }

  return (
    <section className="panel">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
        <span className="bg-primary-50 text-primary grid place-items-center rounded-[7px]" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><LineChartIcon size={12} /></span>
        <p className="eyebrow" style={{ margin: 0 }}><LocalizedText message={companyMessages["FINANCIAL RECORDS"]} /></p>
      </div>
      <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'var(--type-lead)', margin: '.3rem 0 0' }}><LocalizedText message={companyMessages["Annual results and filings"]} /><small style={{ fontSize: 'var(--type-caption)', fontFamily: 'var(--font)', marginLeft: '.4rem' }} className="text-tertiary">
          {financials.years.length}{' '}<LocalizedText message={companyMessages["fiscal year"]} />{financials.years.length === 1 ? '' : 's'} · {filingCount}{' '}<LocalizedText message={companyMessages["filing"]} />{filingCount === 1 ? '' : 's'}
        </small>
      </h2>
      <p className="muted" style={{ marginTop: '.25rem' }}><LocalizedText message={companyMessages["Every figure below comes from one record per entity."]} />{' '}{financials.kind === 'company' ? companyLabel("Revenue and profit use filed annual figures first, then the accumulated Q4 figure from quarterly filings.", uiLocale) : companyLabel("Fund income and surplus are fund measures, not company sales and profit.", uiLocale)}
      </p>

      {financials.latestValuedFiling && (
        <div className="bg-sunken border border-line-light rounded-[10px]" style={{ marginTop: '.7rem', padding: '.75rem .85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '.75rem', flexWrap: 'wrap' }}>
            <div>
              <strong style={{ display: 'block', fontSize: 'var(--type-label)' }}><LocalizedText message={companyMessages["Latest figures ·"]} />{' '}{financials.latestValuedFiling.title}</strong>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)' }}>
                {companyLabel(financials.latestValuedFiling.period, uiLocale)}{' '}<LocalizedText message={companyMessages["· FY"]} />{' '}{companyValue(fyLabel(financials.latestValuedFiling.fy), uiLocale)} · {companyLabel(auditLabel(financials.latestValuedFiling.audit), uiLocale)}
              </span>
            </div>
            <a href={financials.latestValuedFiling.sourceUrl} target="_blank" rel="noreferrer" className="text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', fontSize: 'var(--type-caption)', fontWeight: 650 }}><LocalizedText message={companyMessages["Filing source"]} />{' '}<ExternalLink size={11} />
            </a>
          </div>
          {financials.latestValuedFiling.metrics.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '.45rem', marginTop: '.6rem' }}>
              {financials.latestValuedFiling.metrics.map((metric, index) => <ValueChip key={`${metric.slot}-${index}`} value={metric} />)}
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: '.5rem' }}>
        {financials.years.map(year => <YearRow key={year.fy} year={year} financials={financials} />)}
      </div>

      <p style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.5 }} className="text-tertiary"><LocalizedText message={companyMessages["Annual figures are preferred over quarterly filings. NEPSE reports profit as a year-to-date figure, so the Q4 value is the full-year total and earlier quarters are running totals. Where the source lists the same filing twice, both copies stay visible and the most complete one is used for the figures. Every figure links back to the document it came from."]} /></p>
    </section>
  )
}

/** ── Company information: registry profile + market facts ── */
export function CompanyInfoSection({ company }: { company: Company }) {
  const { locale: uiLocale } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const { profile, stock, rank, financials } = useCompanyMarketContext()
  const latest = financials.latestValuedFiling
  const about = profile?.profile?.trim() ?? ''
  const long = about.length > 280
  const eps = latest?.metrics.find(metric => metric.slot === 'eps')
  const pe = latest?.metrics.find(metric => metric.slot === 'pe')
  const paidUp = latest?.metrics.find(metric => metric.slot === 'paidUpCapital')

  return (
    <section className="panel">
      <p className="eyebrow" style={{ margin: 0 }}><LocalizedText message={companyMessages["COMPANY INFORMATION"]} /></p>
      <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'var(--type-lead)', margin: '.2rem 0 0' }}><LocalizedText message={companyMessages["What this company is"]} /></h2>
      {about && (
        <div style={{ marginTop: '.6rem' }}>
          <p className="text-secondary" style={{ fontSize: 'var(--type-support)', lineHeight: 1.65, margin: 0 }}>
            {long && !expanded ? `${about.slice(0, 280)}…` : about}
          </p>
          {long && (
            <button onClick={() => setExpanded(!expanded)} style={{ marginTop: '.35rem', color: 'var(--accent)', fontSize: 'var(--type-label)', fontWeight: 700 }}>
              {expanded ? companyLabel("Show less", uiLocale) : companyLabel("Read full profile", uiLocale)}
            </button>
          )}
        </div>
      )}
      {(profile?.address || profile?.phone || profile?.email) && (
        <div style={{ marginTop: '.7rem', display: 'flex', flexDirection: 'column', gap: '.3rem', fontSize: 'var(--type-label)' }} className="text-secondary">
          {profile.address && <span style={{ display: 'flex', gap: '.4rem', alignItems: 'flex-start' }}><MapPin size={13} style={{ flexShrink: 0, marginTop: '.15rem' }} /> {profile.address}</span>}
          {(profile.phone || profile.email) && (
            <span style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}><Phone size={13} style={{ flexShrink: 0 }} /> {[profile.phone, profile.email].filter(Boolean).join(' · ')}{profile.contact_person ? ` (${profile.contact_person})` : ''}</span>
          )}
        </div>
      )}
      {latest && (
        <div className="bg-sunken border border-line-light rounded-[9px]" style={{ marginTop: '.75rem', padding: '.65rem .75rem' }}>
          <strong style={{ display: 'block', fontSize: 'var(--type-label)' }}><LocalizedText message={companyMessages["Latest filed document ·"]} />{' '}{latest.title}</strong>
          <span className="text-tertiary" style={{ display: 'block', marginTop: '.15rem', fontSize: 'var(--type-caption)' }}>
            {companyLabel(latest.period, uiLocale)}{' '}<LocalizedText message={companyMessages["· FY"]} />{' '}{companyValue(fyLabel(latest.fy), uiLocale)} · {latest.source}
            {financials.lastUpdated ? ` · Published ${financials.lastUpdated}` : ''}
          </span>
          {latest.metrics.length > 0 && (
            <div style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap', marginTop: '.4rem', fontSize: 'var(--type-caption)' }}>
              {latest.metrics.slice(0, 4).map((metric, index) => (
                <span key={`${metric.slot}-${index}`}>{companyLabel(metric.label, uiLocale)} <strong>{companyValue(formatMoney(metric.value), uiLocale)}</strong></span>
              ))}
            </div>
          )}
          <a href={latest.sourceUrl} target="_blank" rel="noreferrer" className="text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', marginTop: '.35rem', fontSize: 'var(--type-caption)' }}><LocalizedText message={companyMessages["Open source filing"]} />{' '}<ExternalLink size={10} />
          </a>
        </div>
      )}
      <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginTop: '.8rem' }}>
        {[
          getCompanyCategory(company),
          company.operatingStatus,
          stock ? `${stock.symbol} · ${formatNprAmount(stock.ltp)}` : 'Unlisted on NEPSE',
          rank ? `Turnover #${rank.byTurnover}/${rank.of}` : '',
          pe ? `P/E ${formatNumber(pe.value)}` : '',
          eps ? `EPS ${formatNumber(eps.value)}` : '',
          paidUp ? `Paid-up ${formatMoney(paidUp.value)}` : '',
        ].filter(Boolean).map(chip => (
          <span key={chip as string} style={{ fontSize: 'var(--type-caption)', padding: '.3rem .55rem', display: 'inline-flex', alignItems: 'center', gap: '.3rem' }} className="bg-sunken rounded-[20px] text-secondary">
            <Building2 size={11} /> {chip}
          </span>
        ))}
      </div>
    </section>
  )
}

/** Client sections for the (server) company detail page. */
export function CompanyMarketSections({ company }: { company: Company }) {
  const market = useCompanyMarketContext()
  return (
    <>
      <MarketSection market={market} />
      <FilingsSection company={company} />
      <CompanyInfoSection company={company} />
    </>
  )
}
