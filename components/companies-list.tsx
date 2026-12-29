'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Eye,
  LayoutGrid,
  List,
  Minus,
  Search,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import { StatusBadge } from '@/components/shared'
import { DetailDrawer } from '@/components/detail-drawer'
import { CompanyLogo } from '@/components/company-logo'
import { companies, slugify } from '@/lib/data'
import { companyProfiles } from '@/lib/company-profiles'
import { COMPANY_CATEGORIES, getCompanyCategory, type CompanyCategory } from '@/lib/company-categories'
import { formatNprAmount } from '@/lib/nepse'
import { formatFiscalYearLabel } from '@/lib/fiscal-year'
import {
  formatCompanyUpdatedDate,
  formatMoney,
  originLabel,
  parseMoney,
  type DirectoryFinancials,
} from '@/lib/financials'
import type { Company } from '@/lib/types'

const OP_FILTERS = ['All', 'Operating', 'Closed'] as const
const RESULT_FILTERS = ['All results', 'Profit', 'Loss', 'Unreported'] as const
const LISTING_FILTERS = ['All', 'NEPSE-listed', 'Unlisted'] as const
type SortKey = 'profit' | 'name' | 'revenue' | 'result' | 'year' | 'status' | 'updated' | 'nepseRank'
type SortDirection = 1 | -1 | 'default'
type ViewMode = 'table' | 'grid'
export type NepseCompanyRank = { rank: number; symbol: string }

function compareAmounts(a: number | null, b: number | null, direction: number) {
  if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1
  return (a - b) * direction
}

function resultTypeOf(summary: DirectoryFinancials | undefined): Company['resultType'] {
  return summary?.result?.type ?? 'unknown'
}

function ResultPill({
  resultType,
  value,
  compact = false,
}: {
  resultType: Company['resultType']
  value: string | number | null | undefined
  compact?: boolean
}) {
  const isProfit = resultType === 'up'
  const isUnknown = resultType === 'unknown'
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold leading-none whitespace-nowrap tabular-nums ${
        compact ? 'px-2 py-1 text-[0.68rem]' : 'px-2.5 py-1 text-[0.72rem]'
      } ${
        isUnknown
          ? 'bg-sunken text-secondary border-line-light'
          : isProfit
            ? 'bg-primary-50 text-primary border-primary/20'
            : 'bg-danger-light text-danger border-danger/20'
      }`}
    >
      {isUnknown ? <Minus size={11} /> : isProfit ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {isUnknown ? 'N/A' : value ? formatMoney(value) : 'N/A'}
    </span>
  )
}

export function CompaniesList({
  companyFinancials,
  nepseRanks,
}: {
  companyFinancials: Record<string, DirectoryFinancials>
  nepseRanks: Record<string, NepseCompanyRank>
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [opFilter, setOpFilter] = useState<(typeof OP_FILTERS)[number]>('All')
  const [categoryFilter, setCategoryFilter] = useState<'All' | CompanyCategory>('All')
  const [resultFilter, setResultFilter] = useState<(typeof RESULT_FILTERS)[number]>('All results')
  const [listingFilter, setListingFilter] = useState<(typeof LISTING_FILTERS)[number]>('All')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDirection>('default')
  const [view, setView] = useState<ViewMode>('table')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selected, setSelected] = useState<Company | null>(null)

  // Seed the search box from ?q= after hydration. Reading search params during
  // render would opt this whole directory out of server rendering, which is
  // exactly the content crawlers need to see.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setQuery(q)
  }, [])

  const toggleSort = (key: SortKey) => {
    if (sortKey !== key) {
      setSortKey(key)
      setSortDir(1)
    } else if (sortDir === 1) {
      setSortDir(-1)
    } else if (sortDir === -1) {
      setSortDir('default')
    } else {
      setSortDir(1)
    }
  }

  const resetFilters = () => {
    setQuery('')
    setOpFilter('All')
    setCategoryFilter('All')
    setResultFilter('All results')
    setListingFilter('All')
  }

  const activeFilterCount =
    Number(opFilter !== 'All') +
    Number(categoryFilter !== 'All') +
    Number(resultFilter !== 'All results') +
    Number(listingFilter !== 'All')

  const hasActiveFilters = Boolean(query.trim()) || activeFilterCount > 0

  const stats = useMemo(() => {
    let operating = 0
    let closed = 0
    let profit = 0
    let loss = 0
    let unreported = 0
    let listed = 0
    let profitTotal = 0
    let lossTotal = 0
    const categoryCounts = new Map<CompanyCategory, number>()

    for (const c of companies) {
      if (c.operatingStatus === 'Operating') operating++
      else closed++
      if (nepseRanks[c.name]) listed++

      const cat = getCompanyCategory(c)
      categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1)

      const summary = companyFinancials[c.name]
      const rt = resultTypeOf(summary)
      if (rt === 'up') profit++
      else if (rt === 'down') loss++
      else unreported++

      const val = parseMoney(summary?.result?.value)
      if (val != null) {
        if (val >= 0) profitTotal += val
        else lossTotal += val
      }
    }

    const reportedCount = profit + loss
    const netTotal = profitTotal + lossTotal
    const profitMagnitudePct =
      profitTotal + Math.abs(lossTotal) > 0
        ? (profitTotal / (profitTotal + Math.abs(lossTotal))) * 100
        : 50

    const ranked: { company: Company; amount: number; summary: DirectoryFinancials | undefined }[] = []
    for (const c of companies) {
      const summary = companyFinancials[c.name]
      const amount = parseMoney(summary?.result?.value)
      if (amount != null) ranked.push({ company: c, amount, summary })
    }

    const topProfits = [...ranked]
      .filter(r => r.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3)

    const topLosses = [...ranked]
      .filter(r => r.amount < 0)
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 3)

    return {
      operating,
      closed,
      profit,
      loss,
      unreported,
      listed,
      profitTotal,
      lossTotal,
      netTotal,
      reportedCount,
      profitMagnitudePct,
      topProfits,
      topLosses,
      categoryCounts,
    }
  }, [companyFinancials, nepseRanks])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = companies.filter(x => {
      if (opFilter !== 'All' && x.operatingStatus !== opFilter) return false
      if (categoryFilter !== 'All' && getCompanyCategory(x) !== categoryFilter) return false
      if (
        resultFilter !== 'All results' &&
        resultTypeOf(companyFinancials[x.name]) !==
          ({ Profit: 'up', Loss: 'down', Unreported: 'unknown' } as const)[resultFilter]
      ) {
        return false
      }
      if (listingFilter === 'NEPSE-listed' && !nepseRanks[x.name]) return false
      if (listingFilter === 'Unlisted' && nepseRanks[x.name]) return false
      if (q) {
        const hay = `${x.name} ${x.sector} ${getCompanyCategory(x)} ${nepseRanks[x.name]?.symbol ?? ''} ${companyProfiles[x.name]?.ministry ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const dir = sortDir === -1 ? -1 : 1
    const missingLast = (a: string | null, b: string | null) => {
      const aEmpty = a == null || !a.trim() || /^(?:-|—|n\/a|not reported|unavailable|not applicable)$/i.test(a.trim())
      const bEmpty = b == null || !b.trim() || /^(?:-|—|n\/a|not reported|unavailable|not applicable)$/i.test(b.trim())
      if (aEmpty) return bEmpty ? 0 : 1
      if (bEmpty) return -1
      return 0
    }
    const yearValue = (c: Company) => companyFinancials[c.name]?.result?.fy ?? companyFinancials[c.name]?.revenue?.fy ?? null
    const textCompare = (a: string | null, b: string | null) =>
      missingLast(a, b) || (a == null || b == null ? 0 : a.localeCompare(b, undefined, { numeric: true })) * dir
    const profitRank = (company: Company) => {
      const result = resultTypeOf(companyFinancials[company.name])
      return result === 'up' ? 0 : result === 'down' ? 1 : 2
    }
    const stableName = (a: Company, b: Company) => a.name.localeCompare(b.name)
    const by: Record<SortKey, (a: Company, b: Company) => number> = {
      profit: (a, b) => {
        const unknown = profitRank(a) === 2 || profitRank(b) === 2
        if (unknown) return profitRank(a) === profitRank(b) ? stableName(a, b) : profitRank(a) === 2 ? 1 : -1
        return (profitRank(a) - profitRank(b)) * dir || stableName(a, b)
      },
      name: stableName,
      revenue: (a, b) =>
        compareAmounts(
          parseMoney(companyFinancials[a.name]?.revenue?.value),
          parseMoney(companyFinancials[b.name]?.revenue?.value),
          dir,
        ) || stableName(a, b),
      result: (a, b) =>
        compareAmounts(
          parseMoney(companyFinancials[a.name]?.result?.value),
          parseMoney(companyFinancials[b.name]?.result?.value),
          dir,
        ) || stableName(a, b),
      year: (a, b) => textCompare(yearValue(a), yearValue(b)) || stableName(a, b),
      updated: (a, b) =>
        textCompare(companyFinancials[a.name]?.lastUpdated, companyFinancials[b.name]?.lastUpdated) || stableName(a, b),
      nepseRank: (a, b) =>
        compareAmounts(nepseRanks[a.name]?.rank ?? null, nepseRanks[b.name]?.rank ?? null, dir) || stableName(a, b),
      status: (a, b) => textCompare(a.operatingStatus || null, b.operatingStatus || null) || stableName(a, b),
    }
    const activeComparator = sortDir === 'default' ? by.name : by[sortKey]
    return [...base].sort(activeComparator)
  }, [query, opFilter, categoryFilter, resultFilter, listingFilter, sortKey, sortDir, companyFinancials, nepseRanks])

  const maxProfit = stats.topProfits[0]?.amount ?? 1
  const maxLoss = Math.abs(stats.topLosses[0]?.amount ?? 1)

  return (
    <div className="content-wrap">
      {/* ── Hero ── */}
      <header className="companies-hero">
        <div className="companies-hero-copy">
          <p className="eyebrow">STATE-OWNED COMPANIES &amp; STATUTORY PUBLIC FUNDS</p>
          <h1>Who runs the nation&apos;s businesses?</h1>
          <p className="max-w-[56ch] [margin:.8rem_0_0] text-[#d1ddd8] text-[.82rem] leading-[1.7]">
            Annual and quarterly disclosures where publicly available. Green is profit, red is loss.
            Open a company for quarters, source evidence, and audit notes.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="companies-hero-count">{companies.length} public enterprises tracked</span>
            <span className="companies-hero-count">{stats.listed} listed on NEPSE</span>
          </div>
        </div>
        <aside className="companies-hero-result" aria-label="Aggregate annual company profit and loss">
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[#b5c9c1] text-[.6rem] tracking-[.14em] font-[750]">LATEST ANNUAL RESULTS</p>
            <strong
              className="block mt-[.32rem] text-[clamp(1.55rem,_2.5vw,_2rem)] leading-[1.2] [overflow-wrap:anywhere]"
              style={{ color: stats.netTotal >= 0 ? '#86efac' : '#fca5a5' }}
            >
              {formatNprAmount(stats.netTotal)}
            </strong>
            <span className="block mt-[.2rem] text-[#b5c9c1] text-[.66rem] leading-[1.5]">
              Combined net result across available annual figures
            </span>
            <div className="grid gap-[.5rem] mt-[.9rem] text-[.7rem]">
              <span className="flex justify-between gap-2">
                <span>Profit total</span>
                <strong style={{ color: '#86efac' }}>{formatNprAmount(stats.profitTotal)}</strong>
              </span>
              <span className="flex justify-between gap-2">
                <span>Loss total</span>
                <strong style={{ color: '#fca5a5' }}>{formatNprAmount(stats.lossTotal)}</strong>
              </span>
            </div>
            <div
              className="mt-3 flex h-[7px] overflow-hidden rounded-full bg-white/15"
              aria-label={`${stats.profitMagnitudePct.toFixed(0)} percent of combined profit and loss magnitude is profit`}
            >
              <span style={{ width: `${stats.profitMagnitudePct}%`, background: '#4ade80' }} />
              <span style={{ flex: 1, background: '#f87171' }} />
            </div>
            <p className="[margin:.6rem_0_0] text-[#b5c9c1] text-[.6rem] leading-[1.5]">
              {stats.reportedCount} of {companies.length} companies · latest available annual figures; fiscal years vary
            </p>
          </div>
        </aside>
      </header>

      {/* ── Spotlight: Top profits & biggest losses ── */}
      {(stats.topProfits.length > 0 || stats.topLosses.length > 0) && (
        <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="Top profits and biggest losses">
          <div className="rounded-xl border border-line-light bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow m-0">TOP PERFORMERS</p>
                <h2 className="m-0 mt-0.5 font-serif text-[1.08rem] font-medium tracking-[-0.02em]">
                  Largest reported profits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResultFilter('Profit')
                  setSortKey('result')
                  setSortDir(-1)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line-light bg-sunken px-2.5 py-1 text-[0.66rem] font-semibold text-secondary hover:border-primary hover:text-primary cursor-pointer transition-colors"
              >
                All {stats.profit} <ArrowRight size={11} aria-hidden="true" />
              </button>
            </div>
            <ul className="m-0 list-none space-y-2 p-0">
              {stats.topProfits.map(row => (
                <li key={row.company.name}>
                  <Link
                    href={`/companies/${slugify(row.company.name)}`}
                    className="group block rounded-lg border border-line-light bg-sunken/50 px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary-50/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CompanyLogo src={row.company.logo} alt={row.company.name} size={28} isProfit rounded={7} />
                        <div className="min-w-0">
                          <strong className="block truncate text-[0.78rem] font-semibold text-foreground group-hover:text-primary">
                            {row.company.name}
                          </strong>
                          <span className="block truncate text-[0.62rem] text-tertiary">
                            {getCompanyCategory(row.company)}
                            {row.summary?.result?.fy ? ` · ${formatFiscalYearLabel(row.summary.result.fy)}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[0.78rem] font-bold text-primary tabular-nums">
                        {formatMoney(row.summary?.result?.value ?? String(row.amount))}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-light/70" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(8, (row.amount / maxProfit) * 100)}%` }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line-light bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow m-0">PRESSURE POINTS</p>
                <h2 className="m-0 mt-0.5 font-serif text-[1.08rem] font-medium tracking-[-0.02em]">
                  Largest reported losses
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResultFilter('Loss')
                  setSortKey('result')
                  setSortDir(1)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line-light bg-sunken px-2.5 py-1 text-[0.66rem] font-semibold text-secondary hover:border-danger hover:text-danger cursor-pointer transition-colors"
              >
                All {stats.loss} <ArrowRight size={11} aria-hidden="true" />
              </button>
            </div>
            {stats.topLosses.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line-light px-4 py-6 text-center text-[0.74rem] text-tertiary">
                No reported annual losses right now.
              </p>
            ) : (
              <ul className="m-0 list-none space-y-2 p-0">
                {stats.topLosses.map(row => (
                  <li key={row.company.name}>
                    <Link
                      href={`/companies/${slugify(row.company.name)}`}
                      className="group block rounded-lg border border-line-light bg-sunken/50 px-3 py-2.5 transition-colors hover:border-danger/40 hover:bg-danger-light/40"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CompanyLogo src={row.company.logo} alt={row.company.name} size={28} isProfit={false} rounded={7} />
                          <div className="min-w-0">
                            <strong className="block truncate text-[0.78rem] font-semibold text-foreground group-hover:text-danger">
                              {row.company.name}
                            </strong>
                            <span className="block truncate text-[0.62rem] text-tertiary">
                              {getCompanyCategory(row.company)}
                              {row.summary?.result?.fy ? ` · ${formatFiscalYearLabel(row.summary.result.fy)}` : ''}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 text-[0.78rem] font-bold text-danger tabular-nums">
                          {formatMoney(row.summary?.result?.value ?? String(row.amount))}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-light/70" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-danger"
                          style={{ width: `${Math.max(8, (Math.abs(row.amount) / maxLoss) * 100)}%` }}
                        />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ── Directory ── */}
      <section className="full-panel panel mt-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow m-0">DIRECTORY</p>
            <h2 className="m-0 mt-0.5 font-serif text-[clamp(1.2rem,2vw,1.55rem)] font-medium tracking-[-0.02em]">
              All {companies.length} state-owned companies and statutory funds
            </h2>
          </div>

          <div
            className="inline-flex items-center rounded-lg border border-line-light bg-sunken p-0.5"
            role="group"
            aria-label="Directory view"
          >
            <button
              type="button"
              aria-pressed={view === 'table'}
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.7rem] font-semibold cursor-pointer transition-colors ${
                view === 'table'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <List size={13} aria-hidden="true" /> Table
            </button>
            <button
              type="button"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.7rem] font-semibold cursor-pointer transition-colors ${
                view === 'grid'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <LayoutGrid size={13} aria-hidden="true" /> Cards
            </button>
          </div>
        </div>

        {/* Big search bar + single Filters toggle on the same row */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-line bg-sunken px-3.5 py-2.5 transition-colors focus-within:border-accent focus-within:bg-card">
            <Search size={17} className="shrink-0 text-tertiary" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search companies, NEPSE symbols, sectors or ministries..."
              aria-label="Search companies"
              className="w-full min-w-0 border-0 bg-transparent text-[0.86rem] text-foreground outline-none placeholder:text-tertiary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-0 bg-card text-tertiary hover:text-foreground cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </label>

          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="company-filters-panel"
            onClick={() => setFiltersOpen(open => !open)}
            className={`inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-[0.78rem] font-semibold cursor-pointer transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-accent bg-accent-light text-accent'
                : 'border-line bg-card text-secondary hover:border-accent hover:text-foreground'
            }`}
          >
            {filtersOpen ? <X size={15} aria-hidden="true" /> : <SlidersHorizontal size={15} aria-hidden="true" />}
            <span>{filtersOpen ? 'Hide filters' : 'Filters'}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[0.62rem] font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible filters row directly beneath the search bar */}
        {filtersOpen && (
          <div
            id="company-filters-panel"
            className="mt-2.5 grid grid-cols-1 gap-2.5 rounded-xl border border-line-light bg-sunken/60 p-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-tertiary">
                Operating status
              </span>
              <select
                id="operating-status"
                value={opFilter}
                onChange={e => setOpFilter(e.target.value as typeof opFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-[0.76rem] text-foreground outline-none focus:border-accent"
              >
                {OP_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All'
                      ? 'All statuses'
                      : `${value} (${value === 'Operating' ? stats.operating : stats.closed})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-tertiary">
                Category
              </span>
              <select
                id="company-category"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value as typeof categoryFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-[0.76rem] text-foreground outline-none focus:border-accent"
              >
                <option value="All">All categories</option>
                {COMPANY_CATEGORIES.map(value => (
                  <option key={value} value={value}>
                    {value} ({stats.categoryCounts.get(value) ?? 0})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-tertiary">
                Net result
              </span>
              <select
                id="company-results"
                value={resultFilter}
                onChange={e => setResultFilter(e.target.value as typeof resultFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-[0.76rem] text-foreground outline-none focus:border-accent"
              >
                {RESULT_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All results'
                      ? 'All results'
                      : value === 'Profit'
                        ? `Profit (${stats.profit})`
                        : value === 'Loss'
                          ? `Loss (${stats.loss})`
                          : `Unreported (${stats.unreported})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-tertiary">
                Market listing
              </span>
              <select
                id="company-listing"
                value={listingFilter}
                onChange={e => setListingFilter(e.target.value as typeof listingFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-[0.76rem] text-foreground outline-none focus:border-accent"
              >
                {LISTING_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All'
                      ? 'All listings'
                      : value === 'NEPSE-listed'
                        ? `NEPSE-listed (${stats.listed})`
                        : `Unlisted (${companies.length - stats.listed})`}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={!hasActiveFilters}
              onClick={resetFilters}
              className="h-9 rounded-lg border border-line bg-card px-3 text-[0.74rem] font-semibold text-secondary cursor-pointer transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              Reset all
            </button>
          </div>
        )}

        <p className="[margin:.55rem_0_.25rem] text-text-tertiary text-[.67rem]">
          {filtered.length} of {companies.length} companies
          {view === 'table' ? ' · Click a table heading to sort' : ' · Showing cards'}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-line bg-sunken px-6 py-10 text-center">
            <p className="m-0 text-[0.85rem] font-semibold">No companies match this filter.</p>
            <p className="muted mt-1 mb-0">
              Try adjusting search, operating status, category or listing filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-[6px] border border-primary bg-card px-3 py-1.5 text-[0.72rem] font-semibold text-primary cursor-pointer hover:bg-primary-50 transition-colors"
            >
              Reset filters
            </button>
          </div>
        ) : view === 'grid' ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map(c => {
              const summary = companyFinancials[c.name]
              const resultType = resultTypeOf(summary)
              const isProfit = resultType === 'up'
              const financialYear = summary?.result?.fy ?? summary?.revenue?.fy ?? null
              const listing = nepseRanks[c.name]
              return (
                <article
                  key={c.name}
                  className="group relative flex flex-col gap-3 rounded-xl border border-line-light bg-card p-4 transition-colors hover:border-accent"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <CompanyLogo src={c.logo} alt={c.name} size={38} isProfit={isProfit} rounded={9} />
                      <div className="min-w-0">
                        <h3 className="m-0 text-[0.86rem] font-semibold leading-snug text-foreground">
                          <Link
                            href={`/companies/${slugify(c.name)}`}
                            className="text-inherit no-underline after:absolute after:inset-0 after:z-0 group-hover:text-accent"
                          >
                            {c.name}
                          </Link>
                        </h3>
                        <p className="m-0 mt-0.5 truncate text-[0.65rem] text-tertiary">
                          {c.entityType ?? getCompanyCategory(c)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Quick preview ${c.name}`}
                      title="Quick preview"
                      onClick={() => setSelected(c)}
                      className="relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-[6px] border border-line-light bg-sunken text-secondary hover:border-accent hover:text-accent cursor-pointer transition-colors"
                    >
                      <Eye size={13} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-line-light bg-sunken/50 p-2.5 text-[0.7rem]">
                    <div>
                      <span className="block text-[0.58rem] uppercase tracking-[0.05em] text-tertiary">Revenue</span>
                      <strong className="mt-0.5 block tabular-nums text-foreground">
                        {summary?.revenue ? formatMoney(summary.revenue.value) : 'N/A'}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[0.58rem] uppercase tracking-[0.05em] text-tertiary">Net result</span>
                      <div className="mt-0.5">
                        <ResultPill resultType={resultType} value={summary?.result?.value} compact />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[0.64rem] text-tertiary">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.operatingStatus} />
                      {listing && (
                        <span className="rounded-full border border-line-light bg-sunken px-2 py-0.5 font-semibold text-secondary tabular-nums">
                          #{listing.rank} · {listing.symbol}
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums">
                      {financialYear ? formatFiscalYearLabel(financialYear) : 'FY N/A'}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[var(--radius-lg)] border border-line-light bg-card">
            <table className="w-full min-w-[1060px] border-collapse text-[0.76rem]">
              <thead>
                <tr className="border-b border-line-light bg-sunken text-left text-[0.62rem] uppercase tracking-[0.06em] text-tertiary">
                  {(
                    [
                      ['Company', 'name'],
                      ['Gov NEPSE rank', 'nepseRank'],
                      ['Revenue', 'revenue'],
                      ['Net result', 'result'],
                      ['Fiscal year', 'year'],
                      ['Last updated', 'updated'],
                      ['Status', 'status'],
                    ] as [string, SortKey][]
                  ).map(([label, key]) => (
                    <th key={key} className="whitespace-nowrap px-3 py-2.5 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleSort(key)}
                        aria-label={`Sort by ${label}`}
                        title={
                          key === 'nepseRank'
                            ? 'Rank among tracked government companies listed on NEPSE by latest daily turnover'
                            : undefined
                        }
                        className={`inline-flex items-center gap-1 font-inherit uppercase tracking-inherit cursor-pointer ${
                          sortKey === key ? 'text-accent' : 'text-inherit hover:text-foreground'
                        }`}
                      >
                        {label}
                        <span className={`text-[0.6rem] ${sortKey === key ? 'opacity-100' : 'opacity-35'}`}>
                          {sortKey === key ? (sortDir === 'default' ? '↕' : sortDir === 1 ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    </th>
                  ))}
                  <th className="whitespace-nowrap px-3 py-2.5 font-bold">
                    <button
                      type="button"
                      onClick={() => toggleSort('profit')}
                      aria-label="Sort by company financial health"
                      title="Profit, loss, and unreported status; cycles ascending, descending, and default order"
                      className={`inline-flex items-center gap-1 font-inherit uppercase tracking-inherit cursor-pointer ${
                        sortKey === 'profit' ? 'text-accent' : 'text-inherit hover:text-foreground'
                      }`}
                    >
                      Health
                      <span className={`text-[0.6rem] ${sortKey === 'profit' ? 'opacity-100' : 'opacity-35'}`}>
                        {sortKey === 'profit' ? (sortDir === 'default' ? '↕' : sortDir === 1 ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th className="w-10" />
                  <th className="w-7" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const summary = companyFinancials[c.name]
                  const resultType = resultTypeOf(summary)
                  const isProfit = resultType === 'up'
                  const isUnknown = resultType === 'unknown'
                  const financialYear = summary?.result?.fy ?? summary?.revenue?.fy ?? null
                  return (
                    <tr
                      key={c.name}
                      onClick={() => router.push(`/companies/${slugify(c.name)}`)}
                      className="cursor-pointer border-t border-line-light transition-colors hover:bg-sunken/70"
                    >
                      <td className="px-3 py-2.5">
                        <div className="entity">
                          <CompanyLogo src={c.logo} alt={c.name} size={34} isProfit={isProfit} rounded={8} />
                          <div className="min-w-0">
                            <Link
                              href={`/companies/${slugify(c.name)}`}
                              onClick={e => e.stopPropagation()}
                              className="block text-[0.8rem] font-semibold leading-snug text-foreground hover:text-accent"
                            >
                              {c.name}
                            </Link>
                            <span className="mt-0.5 block text-[0.62rem] text-tertiary">
                              {c.entityType ?? getCompanyCategory(c)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {nepseRanks[c.name] ? (
                          <>
                            <strong className="block text-[0.75rem] tabular-nums">#{nepseRanks[c.name].rank}</strong>
                            <span className="text-[0.6rem] text-tertiary">{nepseRanks[c.name].symbol}</span>
                          </>
                        ) : (
                          <span className="text-[0.65rem] text-tertiary">Unlisted</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                        <strong className="font-semibold">
                          {summary?.revenue ? formatMoney(summary.revenue.value) : 'N/A'}
                        </strong>
                        {summary?.revenue && (
                          <span className="mt-0.5 block text-[0.57rem] text-tertiary">
                            {originLabel(summary.revenue.origin, summary.revenue.approximate)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <ResultPill resultType={resultType} value={summary?.result?.value} />
                        {summary?.result && (
                          <span className="mt-0.5 block text-[0.57rem] text-tertiary">
                            {originLabel(summary.result.origin, summary.result.approximate)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[0.68rem] text-secondary tabular-nums">
                        {financialYear ? formatFiscalYearLabel(financialYear) : 'Not reported'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[0.68rem] text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} aria-hidden="true" />
                          {formatCompanyUpdatedDate(summary?.lastUpdated ?? null)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={c.operatingStatus} />
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 text-[0.68rem] font-bold ${
                          isUnknown ? 'text-secondary' : isProfit ? 'positive' : 'negative'
                        }`}
                      >
                        {isUnknown ? 'Unreported' : isProfit ? 'Profit' : 'Loss'}
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          aria-label={`Quick preview ${c.name}`}
                          title="Quick preview"
                          onClick={e => {
                            e.stopPropagation()
                            setSelected(c)
                          }}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] border border-line-light bg-sunken text-secondary hover:border-accent hover:text-accent cursor-pointer transition-colors"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-tertiary">
                        <ChevronRight size={16} aria-hidden="true" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && <DetailDrawer selected={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
