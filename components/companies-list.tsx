'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight, TrendingUp, TrendingDown, Minus, Eye, CalendarDays } from 'lucide-react'
import { StatusBadge } from '@/components/shared'
import { DetailDrawer } from '@/components/detail-drawer'
import { CompanyLogo } from '@/components/company-logo'
import { NepseTicker } from '@/components/nepse-panel'
import { companies, slugify } from '@/lib/data'
import { companyProfiles } from '@/lib/company-profiles'
import { COMPANY_CATEGORIES, getCompanyCategory, type CompanyCategory } from '@/lib/company-categories'
import { formatNprAmount } from '@/lib/nepse'
import { formatFiscalYearLabel } from '@/lib/fiscal-year'
import {
  formatCompanyUpdatedDate, formatMoney, originLabel, parseMoney,
  type DirectoryFinancials,
} from '@/lib/financials'
import { SearchFilterBar } from '@/components/search-filter-bar'
import type { Company } from '@/lib/types'

const OP_FILTERS = ['All', 'Operating', 'Closed'] as const
const RESULT_FILTERS = ['All results', 'Profit', 'Loss', 'Unreported'] as const
type SortKey = 'profit' | 'name' | 'revenue' | 'result' | 'year' | 'status' | 'updated' | 'nepseRank'
type SortDirection = 1 | -1 | 'default'
export type NepseCompanyRank = { rank: number; symbol: string }

function compareAmounts(a: number | null, b: number | null, direction: number) {
  if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1
  return (a - b) * direction
}

function resultTypeOf(summary: DirectoryFinancials | undefined): Company['resultType'] {
  return summary?.result?.type ?? 'unknown'
}

export function CompaniesList({ companyFinancials, nepseRanks }: { companyFinancials: Record<string, DirectoryFinancials>; nepseRanks: Record<string, NepseCompanyRank> }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [opFilter, setOpFilter] = useState<(typeof OP_FILTERS)[number]>('All')
  const [categoryFilter, setCategoryFilter] = useState<'All' | CompanyCategory>('All')
  const [resultFilter, setResultFilter] = useState<(typeof RESULT_FILTERS)[number]>('All results')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDirection>('default')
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

  const filtered = useMemo(() => {
    const base = companies.filter(
      x =>
        (opFilter === 'All' || x.operatingStatus === opFilter) &&
        (categoryFilter === 'All' || getCompanyCategory(x) === categoryFilter) &&
        (resultFilter === 'All results' || resultTypeOf(companyFinancials[x.name]) === ({ Profit: 'up', Loss: 'down', Unreported: 'unknown' } as const)[resultFilter]) &&
        `${x.name} ${x.sector} ${getCompanyCategory(x)} ${companyProfiles[x.name]?.ministry ?? ''}`.toLowerCase().includes(query.toLowerCase())
    )
    const dir = sortDir === -1 ? -1 : 1
    const missingLast = (a: string | null, b: string | null) => {
      if (a == null || !a.trim() || /^(?:-|—|n\/a|not reported|unavailable|not applicable)$/i.test(a.trim())) return b == null || !b.trim() || /^(?:-|—|n\/a|not reported|unavailable|not applicable)$/i.test(b.trim()) ? 0 : 1
      if (b == null || !b.trim() || /^(?:-|—|n\/a|not reported|unavailable|not applicable)$/i.test(b.trim())) return -1
      return 0
    }
    const yearValue = (c: Company) => companyFinancials[c.name]?.result?.fy ?? companyFinancials[c.name]?.revenue?.fy ?? null
    const textCompare = (a: string | null, b: string | null) => missingLast(a, b) || (a == null || b == null ? 0 : a.localeCompare(b, undefined, { numeric: true })) * dir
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
      revenue: (a, b) => compareAmounts(parseMoney(companyFinancials[a.name]?.revenue?.value), parseMoney(companyFinancials[b.name]?.revenue?.value), dir) || stableName(a, b),
      result: (a, b) => compareAmounts(parseMoney(companyFinancials[a.name]?.result?.value), parseMoney(companyFinancials[b.name]?.result?.value), dir) || stableName(a, b),
      year: (a, b) => textCompare(yearValue(a), yearValue(b)) || stableName(a, b),
      updated: (a, b) => textCompare(companyFinancials[a.name]?.lastUpdated, companyFinancials[b.name]?.lastUpdated) || stableName(a, b),
      nepseRank: (a, b) => compareAmounts(nepseRanks[a.name]?.rank ?? null, nepseRanks[b.name]?.rank ?? null, dir) || stableName(a, b),
      status: (a, b) => textCompare(a.operatingStatus || null, b.operatingStatus || null) || stableName(a, b),
    }
    const activeComparator = sortDir === 'default' ? by.name : by[sortKey]
    return [...base].sort(activeComparator)
  }, [query, opFilter, categoryFilter, resultFilter, sortKey, sortDir, companyFinancials, nepseRanks])

  const annualAmounts = companies.map(company => {
    const annualResult = parseMoney(companyFinancials[company.name]?.result?.value)
    return annualResult ?? 0
  })
  const annualProfitTotal = annualAmounts.reduce((sum, amount) => sum + Math.max(0, amount), 0)
  const annualLossTotal = annualAmounts.reduce((sum, amount) => sum + Math.min(0, amount), 0)
  const annualNetTotal = annualProfitTotal + annualLossTotal
  const annualReportedCount = companies.filter(company => parseMoney(companyFinancials[company.name]?.result?.value) != null).length
  const profitMagnitudePct = annualProfitTotal + Math.abs(annualLossTotal) > 0
    ? (annualProfitTotal / (annualProfitTotal + Math.abs(annualLossTotal))) * 100
    : 50

  return (
    <div className="content-wrap">
      {/* ── Hero ── */}
      <header className="companies-hero">
        <div className="companies-hero-copy">
        <p className="eyebrow">STATE-OWNED COMPANIES &amp; STATUTORY PUBLIC FUNDS</p>
        <h1>
          Who runs the nation&apos;s businesses?
        </h1>
        <p className="companies-hero-intro">
          Annual and quarterly disclosures where publicly available. Green is profit, red is loss.
          Open a company for quarters, source evidence, and audit notes.
        </p>
        <span className="companies-hero-count">{companies.length} public enterprises tracked</span>
        </div>
          <aside className="companies-hero-result" aria-label="Aggregate annual company profit and loss">
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="companies-hero-result-label">LATEST ANNUAL RESULTS</p>
              <strong className="companies-hero-total" style={{ color: annualNetTotal >= 0 ? '#86efac' : '#fca5a5' }}>{formatNprAmount(annualNetTotal)}</strong>
              <span className="companies-hero-result-note">Combined net result across available annual figures</span>
              <div className="companies-hero-result-breakdown">
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}><span>Profit total</span><strong style={{ color: '#86efac' }}>{formatNprAmount(annualProfitTotal)}</strong></span>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}><span>Loss total</span><strong style={{ color: '#fca5a5' }}>{formatNprAmount(annualLossTotal)}</strong></span>
              </div>
              <div style={{ display: 'flex', height: 7, borderRadius: 99, overflow: 'hidden', marginTop: '.7rem', background: 'rgba(255,255,255,.15)' }} aria-label={`${profitMagnitudePct.toFixed(0)} percent of combined profit and loss magnitude is profit`}>
                <span style={{ width: `${profitMagnitudePct}%`, background: '#4ade80' }} />
                <span style={{ flex: 1, background: '#f87171' }} />
              </div>
              <p className="companies-hero-result-footnote">{annualReportedCount} of {companies.length} companies · latest available annual figures; fiscal years vary</p>
            </div>
          </aside>
      </header>

      <section className="full-panel panel">
        <p className="eyebrow" style={{ margin: 0 }}>DIRECTORY</p>
        <h2 className="font-serif" style={{ fontWeight: 500, fontSize: 'clamp(1.2rem, 2vw, 1.55rem)', letterSpacing: '-.02em', margin: '.2rem 0 .35rem' }}>
          All {companies.length} state owned companies and statutory funds
        </h2>
        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search companies, sectors or ministries"
          filters={[
            { id: 'operating-status', label: 'Operating status', value: opFilter, onChange: value => setOpFilter(value as typeof opFilter), options: OP_FILTERS.map(value => ({ value, label: value === 'All' ? 'All statuses' : `${value} (${companies.filter(c => c.operatingStatus === value).length})` })) },
            { id: 'company-category', label: 'Category', value: categoryFilter, onChange: value => setCategoryFilter(value as typeof categoryFilter), options: [{ value: 'All', label: 'All categories' }, ...COMPANY_CATEGORIES.map(value => ({ value, label: value }))] },
            { id: 'company-results', label: 'Net result', value: resultFilter, onChange: value => setResultFilter(value as typeof resultFilter), options: RESULT_FILTERS.map(value => ({ value, label: value })) },
          ]}
          hasActiveFilters={Boolean(query.trim()) || opFilter !== 'All' || categoryFilter !== 'All' || resultFilter !== 'All results'}
          onClear={() => { setQuery(''); setOpFilter('All'); setCategoryFilter('All'); setResultFilter('All results') }}
        />
        <p className="companies-sort-hint">{filtered.length} of {companies.length} companies · Click a table heading to sort</p>

        {filtered.length === 0 ? (
          <div
            className="bg-sunken rounded-lg border border-dashed border-line"
            style={{
              marginTop: '1.5rem',
              padding: '2.5rem 1.5rem',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: 0, fontWeight: 600, fontSize: '.85rem' }}>No companies match this filter.</p>
            <p className="muted" style={{ margin: '.3rem 0 0' }}>
              Try adjusting search, operating status, or category filters.
            </p>
            <button
              onClick={() => {
                setQuery('')
                setOpFilter('All')
                setCategoryFilter('All')
                setResultFilter('All results')
              }}
              className="text-primary bg-card rounded-[6px] border border-primary"
              style={{
                marginTop: '.75rem',
                fontSize: '.72rem',
                fontWeight: 600,
                padding: '.4rem .75rem',
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', marginTop: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-elevated)' }}>
            <table style={{ width: '100%', minWidth: 1060, borderCollapse: 'collapse', fontSize: '.76rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-tertiary)', fontSize: '.62rem', letterSpacing: '.06em', textTransform: 'uppercase', borderBottom: '1px solid var(--border-light)', background: 'var(--bg-sunken)' }}>
                  {([
                    ['Company', 'name'],
                    ['Gov NEPSE rank', 'nepseRank'],
                    ['Revenue', 'revenue'],
                    ['Net result', 'result'],
                    ['Fiscal year', 'year'],
                    ['Last updated', 'updated'],
                    ['Status', 'status'],
                  ] as [string, SortKey][]).map(([label, key]) => (
                    <th key={key} style={{ padding: '.55rem .7rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => toggleSort(key)}
                        aria-label={`Sort by ${label}`}
                        title={key === 'nepseRank' ? 'Rank among tracked government companies listed on NEPSE by latest daily turnover' : undefined}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', color: sortKey === key ? 'var(--accent)' : 'inherit', font: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit', cursor: 'pointer' }}
                      >
                        {label}
                        <span style={{ fontSize: '.6rem', opacity: sortKey === key ? 1 : .35 }}>
                          {sortKey === key ? (sortDir === 'default' ? '↕' : sortDir === 1 ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    </th>
                  ))}
                  <th style={{ padding: '.55rem .7rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <button
                      onClick={() => toggleSort('profit')}
                      aria-label="Sort by company financial health"
                      title="Profit, loss, and unreported status; cycles ascending, descending, and default order"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', color: sortKey === 'profit' ? 'var(--accent)' : 'inherit', font: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit', cursor: 'pointer' }}
                    >
                      Health
                      <span style={{ fontSize: '.6rem', opacity: sortKey === 'profit' ? 1 : .35 }}>{sortKey === 'profit' ? (sortDir === 'default' ? '↕' : sortDir === 1 ? '▲' : '▼') : '↕'}</span>
                    </button>
                  </th>
                  <th style={{ width: 40 }} />
                  <th style={{ width: 28 }} />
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
                      style={{ borderTop: '1px solid var(--border-light)', cursor: 'pointer' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-sunken)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <td style={{ padding: '.6rem .7rem' }}>
                        <div className="entity">
                          <CompanyLogo src={c.logo} alt={c.name} size={34} isProfit={isProfit} rounded={8} />
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '.8rem', lineHeight: 1.25 }}>{c.name}</strong>
                            <span className="text-tertiary" style={{ display: 'block', fontSize: '.62rem', marginTop: '.1rem' }}>
                              {c.entityType ?? getCompanyCategory(c)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '.6rem .7rem', whiteSpace: 'nowrap' }}>
                        {nepseRanks[c.name] ? <>
                          <strong style={{ display: 'block', fontSize: '.75rem' }}>#{nepseRanks[c.name].rank}</strong>
                          <span className="text-tertiary" style={{ fontSize: '.6rem' }}>{nepseRanks[c.name].symbol}</span>
                        </> : <span className="text-tertiary" style={{ fontSize: '.65rem' }}>Unlisted</span>}
                      </td>
                      <td style={{ padding: '.6rem .7rem', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        <strong style={{ fontWeight: 650 }}>{summary?.revenue ? formatMoney(summary.revenue.value) : 'N/A'}</strong>
                        {summary?.revenue && <span className="text-tertiary" style={{ display: 'block', fontSize: '.57rem', marginTop: '.16rem' }}>{originLabel(summary.revenue.origin, summary.revenue.approximate)}</span>}
                      </td>
                      <td style={{ padding: '.6rem .7rem' }}>
                        <span
                          className={`${isUnknown ? 'text-secondary' : isProfit ? 'positive' : 'negative'} rounded-[20px]`}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '.28rem', padding: '.22rem .5rem',
                            fontSize: '.72rem', fontWeight: 700, whiteSpace: 'nowrap',
                            background: isUnknown ? 'var(--bg-sunken)' : isProfit ? 'var(--primary-50)' : 'var(--danger-light)',
                            border: `1px solid ${isUnknown ? 'var(--border-light)' : isProfit ? 'rgba(13,124,95,.12)' : 'rgba(196,55,58,.12)'}`,
                            lineHeight: 1,
                          }}
                        >
                          {isUnknown ? <Minus size={12} /> : isProfit ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                          {isUnknown ? 'N/A' : summary?.result ? formatMoney(summary.result.value) : 'N/A'}
                        </span>
                        {summary?.result && <span className="text-tertiary" style={{ display: 'block', fontSize: '.57rem', marginTop: '.18rem' }}>
                          {originLabel(summary.result.origin, summary.result.approximate)}
                        </span>}
                      </td>
                      <td style={{ padding: '.6rem .7rem', fontSize: '.68rem', whiteSpace: 'nowrap' }} className="text-secondary">{financialYear ? formatFiscalYearLabel(financialYear) : 'Not reported'}</td>
                      <td style={{ padding: '.6rem .7rem', fontSize: '.68rem', whiteSpace: 'nowrap' }} className="text-secondary">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}><CalendarDays size={12} />{formatCompanyUpdatedDate(summary?.lastUpdated ?? null)}</span>
                      </td>
                      <td style={{ padding: '.6rem .7rem' }}>
                        <StatusBadge status={c.operatingStatus} />
                      </td>
                      <td style={{ padding: '.6rem .7rem', fontSize: '.68rem', fontWeight: 700, whiteSpace: 'nowrap' }} className={isUnknown ? 'text-secondary' : isProfit ? 'positive' : 'negative'}>
                        {isUnknown ? 'Unreported' : isProfit ? 'Profit' : 'Loss'}
                      </td>
                      <td style={{ padding: '.6rem .7rem' }}>
                        <button
                          type="button"
                          aria-label={`Quick preview ${c.name}`}
                          title="Quick preview"
                          onClick={e => {
                            e.stopPropagation()
                            setSelected(c)
                          }}
                          className="bg-sunken text-secondary border border-line-light rounded-[6px]"
                          style={{ width: 28, height: 28, display: 'grid', placeItems: 'center', flexShrink: 0 }}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td style={{ padding: '.6rem .7rem' }} className="text-tertiary">
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <DetailDrawer selected={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
