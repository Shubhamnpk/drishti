'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { companyMessages, companyLabel, companyValue, companyDate, companyShortName, companySearchNames } from '@/lib/companies/messages'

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
import { CompanyLogo } from '@/components/companies/logo'
import { companies, slugify } from '@/lib/data'
import { companyProfiles } from '@/lib/companies/profiles'
import { COMPANY_CATEGORIES, getCompanyCategory, type CompanyCategory } from '@/lib/companies/categories'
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
  const { locale: uiLocale } = useLanguage()
  const isProfit = resultType === 'up'
  const isUnknown = resultType === 'unknown'
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold leading-none whitespace-nowrap tabular-nums ${
        compact ? 'px-2 py-1 text-type-caption' : 'px-2.5 py-1 text-type-label'
      } ${
        isUnknown
          ? 'bg-sunken text-secondary border-line-light'
          : isProfit
            ? 'bg-primary-50 text-primary border-primary/20'
            : 'bg-danger-light text-danger border-danger/20'
      }`}
    >
      {isUnknown ? <Minus size={11} /> : isProfit ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {isUnknown ? companyLabel("N/A", uiLocale) : value ? companyValue(formatMoney(value), uiLocale) : companyLabel("N/A", uiLocale)}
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
  const { locale: uiLocale } = useLanguage()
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
    const q = query.normalize('NFC').trim().toLowerCase()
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
        const hay = `${companySearchNames(x.name)} ${x.sector} ${getCompanyCategory(x)} ${companyLabel(x.sector, 'ne')} ${companyLabel(getCompanyCategory(x), 'ne')} ${nepseRanks[x.name]?.symbol ?? ''} ${companyProfiles[x.name]?.ministry ?? ''}`.normalize('NFC').toLowerCase()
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
    const stableName = (a: Company, b: Company) => companyShortName(a.name).localeCompare(companyShortName(b.name)) || a.name.localeCompare(b.name)
    const by: Record<SortKey, (a: Company, b: Company) => number> = {
      profit: (a, b) => {
        const unknown = profitRank(a) === 2 || profitRank(b) === 2
        if (unknown) return profitRank(a) === profitRank(b) ? stableName(a, b) : profitRank(a) === 2 ? 1 : -1
        return (profitRank(a) - profitRank(b)) * dir || stableName(a, b)
      },
      name: (a, b) => stableName(a, b) * dir,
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
          <p className="eyebrow"><LocalizedText message={companyMessages["STATE-OWNED COMPANIES &amp; STATUTORY PUBLIC FUNDS"]} /></p>
          <h1><LocalizedText message={companyMessages["Who runs the nation&apos;s businesses?"]} /></h1>
          <p className="max-w-[56ch] [margin:.8rem_0_0] text-[#d1ddd8] text-type-support leading-[1.7]"><LocalizedText message={companyMessages["Annual and quarterly disclosures where publicly available. Green is profit, red is loss. Open a company for quarters, source evidence, and audit notes."]} /></p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="companies-hero-count">{companyLabel('{count} public enterprises tracked', uiLocale, { count: companyValue(companies.length, uiLocale) })}</span>
            <span className="companies-hero-count">{companyLabel('{count} listed on NEPSE', uiLocale, { count: companyValue(stats.listed, uiLocale) })}</span>
          </div>
        </div>
        <aside className="companies-hero-result" aria-label={companyLabel("Aggregate annual company profit and loss", uiLocale)}>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[#b5c9c1] text-type-caption tracking-[.14em] font-[750]"><LocalizedText message={companyMessages["LATEST ANNUAL RESULTS"]} /></p>
            <strong
              className="block mt-[.32rem] text-[clamp(1.55rem,_2.5vw,_2rem)] leading-[1.2] [overflow-wrap:anywhere]"
              style={{ color: stats.netTotal >= 0 ? '#86efac' : '#fca5a5' }}
            >
              {companyValue(formatNprAmount(stats.netTotal), uiLocale)}
            </strong>
            <span className="block mt-[.2rem] text-[#b5c9c1] text-type-caption leading-[1.5]"><LocalizedText message={companyMessages["Combined net result across available annual figures"]} /></span>
            <div className="grid gap-[.5rem] mt-[.9rem] text-type-label">
              <span className="flex justify-between gap-2">
                <span><LocalizedText message={companyMessages["Profit total"]} /></span>
                <strong style={{ color: '#86efac' }}>{companyValue(formatNprAmount(stats.profitTotal), uiLocale)}</strong>
              </span>
              <span className="flex justify-between gap-2">
                <span><LocalizedText message={companyMessages["Loss total"]} /></span>
                <strong style={{ color: '#fca5a5' }}>{companyValue(formatNprAmount(stats.lossTotal), uiLocale)}</strong>
              </span>
            </div>
            <div
              className="mt-3 flex h-[7px] overflow-hidden rounded-full bg-white/15"
              aria-label={`${stats.profitMagnitudePct.toFixed(0)} percent of combined profit and loss magnitude is profit`}
            >
              <span style={{ width: `${stats.profitMagnitudePct}%`, background: '#4ade80' }} />
              <span style={{ flex: 1, background: '#f87171' }} />
            </div>
            <p className="[margin:.6rem_0_0] text-[#b5c9c1] text-type-caption leading-[1.5]">
              {companyLabel('{visible} of {total} companies', uiLocale, { visible: companyValue(stats.reportedCount, uiLocale), total: companyValue(companies.length, uiLocale) })} · {companyLabel('Latest available annual figures; fiscal years vary', uiLocale)}</p>
          </div>
        </aside>
      </header>

      {/* ── Spotlight: Top profits & biggest losses ── */}
      {(stats.topProfits.length > 0 || stats.topLosses.length > 0) && (
        <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label={companyLabel("Top profits and biggest losses", uiLocale)}>
          <div className="rounded-xl border border-line-light bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow m-0"><LocalizedText message={companyMessages["TOP PERFORMERS"]} /></p>
                <h2 className="m-0 mt-0.5 font-serif text-type-lead font-medium tracking-[-0.02em]"><LocalizedText message={companyMessages["Largest reported profits"]} /></h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResultFilter('Profit')
                  setSortKey('result')
                  setSortDir(-1)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line-light bg-sunken px-2.5 py-1 text-type-caption font-semibold text-secondary hover:border-primary hover:text-primary cursor-pointer transition-colors"
              ><LocalizedText message={companyMessages["All"]} />{' '}{companyValue(stats.profit, uiLocale)} <ArrowRight size={11} aria-hidden="true" />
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
                          <strong title={row.company.name} className="block truncate text-type-support font-semibold text-foreground group-hover:text-primary">
                            {companyShortName(row.company.name)}
                          </strong>
                          <span className="block truncate text-type-caption text-tertiary">
                            {companyLabel(getCompanyCategory(row.company), uiLocale)}
                            {row.summary?.result?.fy ? ` · ${formatFiscalYearLabel(row.summary.result.fy)}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-type-support font-bold text-primary tabular-nums">
                        {companyValue(formatMoney(row.summary?.result?.value ?? String(row.amount)), uiLocale)}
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
                <p className="eyebrow m-0"><LocalizedText message={companyMessages["PRESSURE POINTS"]} /></p>
                <h2 className="m-0 mt-0.5 font-serif text-type-lead font-medium tracking-[-0.02em]"><LocalizedText message={companyMessages["Largest reported losses"]} /></h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResultFilter('Loss')
                  setSortKey('result')
                  setSortDir(1)
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line-light bg-sunken px-2.5 py-1 text-type-caption font-semibold text-secondary hover:border-danger hover:text-danger cursor-pointer transition-colors"
              ><LocalizedText message={companyMessages["All"]} />{' '}{companyValue(stats.loss, uiLocale)} <ArrowRight size={11} aria-hidden="true" />
              </button>
            </div>
            {stats.topLosses.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line-light px-4 py-6 text-center text-type-label text-tertiary"><LocalizedText message={companyMessages["No reported annual losses right now."]} /></p>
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
                            <strong title={row.company.name} className="block truncate text-type-support font-semibold text-foreground group-hover:text-danger">
                              {companyShortName(row.company.name)}
                            </strong>
                            <span className="block truncate text-type-caption text-tertiary">
                              {companyLabel(getCompanyCategory(row.company), uiLocale)}
                              {row.summary?.result?.fy ? ` · ${formatFiscalYearLabel(row.summary.result.fy)}` : ''}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 text-type-support font-bold text-danger tabular-nums">
                          {companyValue(formatMoney(row.summary?.result?.value ?? String(row.amount)), uiLocale)}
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
            <p className="eyebrow m-0"><LocalizedText message={companyMessages["DIRECTORY"]} /></p>
            <h2 className="m-0 mt-0.5 font-serif text-[clamp(1.2rem,2vw,1.55rem)] font-medium tracking-[-0.02em]">{companyLabel('All {count} state-owned companies and statutory funds', uiLocale, { count: companyValue(companies.length, uiLocale) })}</h2>
          </div>

          <div
            className="inline-flex items-center rounded-lg border border-line-light bg-sunken p-0.5"
            role="group"
            aria-label={companyLabel("Directory view", uiLocale)}
          >
            <button
              type="button"
              aria-pressed={view === 'table'}
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-type-label font-semibold cursor-pointer transition-colors ${
                view === 'table'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <List size={13} aria-hidden="true" />{' '}<LocalizedText message={companyMessages["Table"]} /></button>
            <button
              type="button"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-type-label font-semibold cursor-pointer transition-colors ${
                view === 'grid'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <LayoutGrid size={13} aria-hidden="true" />{' '}<LocalizedText message={companyMessages["Cards"]} /></button>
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
              placeholder={companyLabel("Search companies, NEPSE symbols, sectors or ministries...", uiLocale)}
              aria-label={companyLabel("Search companies", uiLocale)}
              className="w-full min-w-0 border-0 bg-transparent text-type-support text-foreground outline-none placeholder:text-tertiary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={companyLabel("Clear search", uiLocale)}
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
            className={`inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-type-support font-semibold cursor-pointer transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-accent bg-accent-light text-accent'
                : 'border-line bg-card text-secondary hover:border-accent hover:text-foreground'
            }`}
          >
            {filtersOpen ? <X size={15} aria-hidden="true" /> : <SlidersHorizontal size={15} aria-hidden="true" />}
            <span>{filtersOpen ? companyLabel("Hide filters", uiLocale) : companyLabel("Filters", uiLocale)}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-type-caption font-bold text-white tabular-nums">
                {companyValue(activeFilterCount, uiLocale)}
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
              <span className="text-type-caption font-bold uppercase tracking-[0.06em] text-tertiary"><LocalizedText message={companyMessages["Operating status"]} /></span>
              <select
                id="operating-status"
                value={opFilter}
                onChange={e => setOpFilter(e.target.value as typeof opFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-type-label text-foreground outline-none focus:border-accent"
              >
                {OP_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All'
                      ? companyLabel("All statuses", uiLocale)
                      : `${companyLabel(value, uiLocale)} (${companyValue(value === 'Operating' ? stats.operating : stats.closed, uiLocale)})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-type-caption font-bold uppercase tracking-[0.06em] text-tertiary"><LocalizedText message={companyMessages["Category"]} /></span>
              <select
                id="company-category"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value as typeof categoryFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-type-label text-foreground outline-none focus:border-accent"
              >
                <option value="All"><LocalizedText message={companyMessages["All categories"]} /></option>
                {COMPANY_CATEGORIES.map(value => (
                  <option key={value} value={value}>
                    {companyLabel(value, uiLocale)} ({companyValue(stats.categoryCounts.get(value) ?? 0, uiLocale)})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-type-caption font-bold uppercase tracking-[0.06em] text-tertiary"><LocalizedText message={companyMessages["Net result"]} /></span>
              <select
                id="company-results"
                value={resultFilter}
                onChange={e => setResultFilter(e.target.value as typeof resultFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-type-label text-foreground outline-none focus:border-accent"
              >
                {RESULT_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All results'
                      ? companyLabel("All results", uiLocale)
                      : value === 'Profit'
                        ? `${companyLabel("Profit", uiLocale)} (${companyValue(stats.profit, uiLocale)})`
                        : value === 'Loss'
                          ? `${companyLabel("Loss", uiLocale)} (${companyValue(stats.loss, uiLocale)})`
                          : `${companyLabel("Unreported", uiLocale)} (${companyValue(stats.unreported, uiLocale)})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-type-caption font-bold uppercase tracking-[0.06em] text-tertiary"><LocalizedText message={companyMessages["Market listing"]} /></span>
              <select
                id="company-listing"
                value={listingFilter}
                onChange={e => setListingFilter(e.target.value as typeof listingFilter)}
                className="h-9 rounded-lg border border-line bg-card px-2.5 text-type-label text-foreground outline-none focus:border-accent"
              >
                {LISTING_FILTERS.map(value => (
                  <option key={value} value={value}>
                    {value === 'All'
                      ? companyLabel("All listings", uiLocale)
                      : value === 'NEPSE-listed'
                        ? `${companyLabel("NEPSE-listed", uiLocale)} (${companyValue(stats.listed, uiLocale)})`
                        : `${companyLabel("Unlisted", uiLocale)} (${companyValue(companies.length - stats.listed, uiLocale)})`}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={!hasActiveFilters}
              onClick={resetFilters}
              className="h-9 rounded-lg border border-line bg-card px-3 text-type-label font-semibold text-secondary cursor-pointer transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
            ><LocalizedText message={companyMessages["Reset all"]} /></button>
          </div>
        )}

        <p className="[margin:.55rem_0_.25rem] text-text-tertiary text-type-caption">
          {companyLabel('{visible} of {total} companies', uiLocale, { visible: companyValue(filtered.length, uiLocale), total: companyValue(companies.length, uiLocale) })}{view === 'table' ? companyLabel(" · Click a table heading to sort", uiLocale) : companyLabel(" · Showing cards", uiLocale)}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-line bg-sunken px-6 py-10 text-center">
            <p className="m-0 text-type-support font-semibold"><LocalizedText message={companyMessages["No companies match this filter."]} /></p>
            <p className="muted mt-1 mb-0"><LocalizedText message={companyMessages["Try adjusting search, operating status, category or listing filters."]} /></p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-[6px] border border-primary bg-card px-3 py-1.5 text-type-label font-semibold text-primary cursor-pointer hover:bg-primary-50 transition-colors"
            ><LocalizedText message={companyMessages["Reset filters"]} /></button>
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
                        <h3 className="m-0 text-type-support font-semibold leading-snug text-foreground">
                          <Link
                            href={`/companies/${slugify(c.name)}`}
                            title={c.name} aria-label={c.name} className="text-inherit no-underline after:absolute after:inset-0 after:z-0 group-hover:text-accent"
                          >
                            {companyShortName(c.name)}
                          </Link>
                        </h3>
                        <p className="m-0 mt-0.5 truncate text-type-caption text-tertiary">
                          {companyLabel(c.entityType ?? getCompanyCategory(c), uiLocale)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={companyLabel('Quick preview {name}', uiLocale, { name: c.name })}
                      title={companyLabel("Quick preview", uiLocale)}
                      onClick={() => setSelected(c)}
                      className="relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-[6px] border border-line-light bg-sunken text-secondary hover:border-accent hover:text-accent cursor-pointer transition-colors"
                    >
                      <Eye size={13} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-line-light bg-sunken/50 p-2.5 text-type-label">
                    <div>
                      <span className="block text-type-caption uppercase tracking-[0.05em] text-tertiary"><LocalizedText message={companyMessages["Revenue"]} /></span>
                      <strong className="mt-0.5 block tabular-nums text-foreground">
                        {summary?.revenue ? companyValue(formatMoney(summary.revenue.value), uiLocale) : companyLabel("N/A", uiLocale)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-type-caption uppercase tracking-[0.05em] text-tertiary"><LocalizedText message={companyMessages["Net result"]} /></span>
                      <div className="mt-0.5">
                        <ResultPill resultType={resultType} value={summary?.result?.value} compact />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-type-caption text-tertiary">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.operatingStatus} />
                      {listing && (
                        <span className="rounded-full border border-line-light bg-sunken px-2 py-0.5 font-semibold text-secondary tabular-nums">
                          #{companyValue(listing.rank, uiLocale)} · {listing.symbol}
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums">
                      {financialYear ? companyValue(formatFiscalYearLabel(financialYear), uiLocale) : companyLabel("FY N/A", uiLocale)}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[var(--radius-lg)] border border-line-light bg-card">
            <table className="w-full min-w-[960px] border-collapse text-type-label">
              <thead>
                <tr className="border-b border-line-light bg-sunken text-left text-type-caption uppercase tracking-[0.06em] text-tertiary">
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
                        aria-label={companyLabel('Sort by {label}', uiLocale, { label: companyLabel(label, uiLocale) })}
                        title={
                          key === 'nepseRank'
                            ? companyLabel('Rank among tracked government companies listed on NEPSE by latest daily turnover', uiLocale)
                            : undefined
                        }
                        className={`inline-flex items-center gap-1 font-inherit uppercase tracking-inherit cursor-pointer ${
                          sortKey === key ? 'text-accent' : 'text-inherit hover:text-foreground'
                        }`}
                      >
                        {companyLabel(label, uiLocale)}
                        <span className={`text-type-caption ${sortKey === key ? 'opacity-100' : 'opacity-35'}`}>
                          {sortKey === key ? (sortDir === 'default' ? '↕' : sortDir === 1 ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    </th>
                  ))}
                  <th className="whitespace-nowrap px-3 py-2.5 font-bold">
                    <button
                      type="button"
                      onClick={() => toggleSort('profit')}
                      aria-label={companyLabel("Sort by company financial health", uiLocale)}
                      title={companyLabel("Profit, loss, and unreported status; cycles ascending, descending, and default order", uiLocale)}
                      className={`inline-flex items-center gap-1 font-inherit uppercase tracking-inherit cursor-pointer ${
                        sortKey === 'profit' ? 'text-accent' : 'text-inherit hover:text-foreground'
                      }`}
                    ><LocalizedText message={companyMessages["Health"]} /><span className={`text-type-caption ${sortKey === 'profit' ? 'opacity-100' : 'opacity-35'}`}>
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
                        <div className="entity min-w-0">
                          <CompanyLogo src={c.logo} alt={c.name} size={34} isProfit={isProfit} rounded={8} />
                          <div className="min-w-0">
                            <Link
                              href={`/companies/${slugify(c.name)}`}
                              onClick={e => e.stopPropagation()}
                              title={c.name} aria-label={c.name} className="block text-type-support font-semibold leading-snug text-foreground hover:text-accent"
                            >
                              {companyShortName(c.name)}
                            </Link>
                            <span className="mt-0.5 block text-type-caption text-tertiary">
                              {companyLabel(c.entityType ?? getCompanyCategory(c), uiLocale)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {nepseRanks[c.name] ? (
                          <>
                            <strong className="block text-type-label tabular-nums">#{companyValue(nepseRanks[c.name].rank, uiLocale)}</strong>
                            <span className="text-type-caption text-tertiary">{nepseRanks[c.name].symbol}</span>
                          </>
                        ) : (
                          <span className="text-type-caption text-tertiary"><LocalizedText message={companyMessages["Unlisted"]} /></span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                        <strong className="font-semibold">
                          {summary?.revenue ? companyValue(formatMoney(summary.revenue.value), uiLocale) : companyLabel("N/A", uiLocale)}
                        </strong>
                        {summary?.revenue && (
                          <span className="mt-0.5 block text-type-micro text-tertiary">
                            {companyLabel(originLabel(summary.revenue.origin, summary.revenue.approximate), uiLocale)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <ResultPill resultType={resultType} value={summary?.result?.value} />
                        {summary?.result && (
                          <span className="mt-0.5 block text-type-micro text-tertiary">
                            {companyLabel(originLabel(summary.result.origin, summary.result.approximate), uiLocale)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-type-caption text-secondary tabular-nums">
                        {financialYear ? companyValue(formatFiscalYearLabel(financialYear), uiLocale) : companyLabel("Not reported", uiLocale)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-type-caption text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} aria-hidden="true" />
                          {companyDate(formatCompanyUpdatedDate(summary?.lastUpdated ?? null), uiLocale)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={c.operatingStatus} />
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 text-type-caption font-bold ${
                          isUnknown ? 'text-secondary' : isProfit ? 'positive' : 'negative'
                        }`}
                      >
                        {isUnknown ? companyLabel("Unreported", uiLocale) : isProfit ? companyLabel("Profit", uiLocale) : companyLabel("Loss", uiLocale)}
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          aria-label={companyLabel('Quick preview {name}', uiLocale, { name: c.name })}
                          title={companyLabel("Quick preview", uiLocale)}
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
