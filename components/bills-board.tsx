'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Check, ChevronRight, ExternalLink, Landmark, ScrollText, X,
} from 'lucide-react'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { CATEGORY_LABEL, HOUSE_LABEL, KIND_LABEL, formatAdDate } from '@/lib/bill-labels'
import type { BillCategory, BillHouse, BillKind, BillStatus, BillSummaryItem } from '@/lib/parliament'

type StatusFilter = 'all' | BillStatus
type HouseFilter = 'all' | BillHouse
type CategoryFilter = 'all' | BillCategory
type KindFilter = 'all' | BillKind
type SortKey = 'newest' | 'oldest' | 'progress' | 'title'

function progressSegments(item: BillSummaryItem): ('done' | 'current' | 'pending')[] {
  return Array.from({ length: item.progressTotal }, (_, i) => {
    if (i < item.progressDone) return 'done'
    if (i === item.progressDone && item.status === 'in_progress') return 'current'
    return 'pending'
  })
}

function BillCard({ item }: { item: BillSummaryItem }) {
  const done = item.status === 'completed'
  return (
    <Link href={`/bills/${item.id}`} className="bill-card">
      <div className="bill-card-top">
        <span className="bill-card-number" title="Registration number">
          {item.registrationNoRaw || item.registrationNo || '—'}
        </span>
        <span className="bill-card-meta">
          {CATEGORY_LABEL[item.category]} · {KIND_LABEL[item.kind]}
        </span>
        <span className={`bill-status-pill${done ? ' is-done' : ''}`}>
          {done ? <Check size={11} /> : <span className="bill-status-dot" aria-hidden="true" />}
          {done ? 'Completed' : 'In progress'}
        </span>
      </div>

      <h3 className="bill-card-title">{item.title}</h3>

      <dl className="bill-card-facts">
        <div>
          <dt>Origin</dt>
          <dd>{HOUSE_LABEL[item.originHouse]}</dd>
        </div>
        {item.sessionLabel && (
          <div>
            <dt>Session</dt>
            <dd>{item.sessionLabel}</dd>
          </div>
        )}
        <div>
          <dt>Registered</dt>
          <dd>{formatAdDate(item.registeredDate)}</dd>
        </div>
        {item.currentHouse && (
          <div>
            <dt>Now in</dt>
            <dd>{HOUSE_LABEL[item.currentHouse].replace('House of Representatives', 'HoR').replace('National Assembly', 'NA')}</dd>
          </div>
        )}
      </dl>

      {item.currentStageLabel && (
        <p className="bill-card-stage">
          <span>Current stage</span>
          <strong>{item.currentStageLabel}</strong>
        </p>
      )}

      <div
        className="bill-progress"
        role="img"
        aria-label={`Legislative progress: ${item.progressDone} of ${item.progressTotal} stages complete`}
      >
        {progressSegments(item).map((seg, i) => (
          <span key={i} className={`bill-progress-seg is-${seg}`} />
        ))}
      </div>

      <span className="bill-card-cta">
        View legislative journey <ChevronRight size={14} />
      </span>
    </Link>
  )
}

export function BillsBoard({ bills }: { bills: BillSummaryItem[] }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [houseFilter, setHouseFilter] = useState<HouseFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [sort, setSort] = useState<SortKey>('newest')

  const counts = useMemo(() => ({
    total: bills.length,
    inProgress: bills.filter(b => b.status === 'in_progress').length,
    completed: bills.filter(b => b.status === 'completed').length,
    inCommittee: bills.filter(b => /committee/i.test(b.currentStageLabel ?? '')).length,
    finance: bills.filter(b => b.category === 'finance').length,
    naOrigin: bills.filter(b => b.originHouse === 'na').length,
  }), [bills])

  const recent = useMemo(
    () =>
      [...bills]
        .filter(b => b.status === 'in_progress')
        .sort((a, b) => (b.registeredDate ?? '').localeCompare(a.registeredDate ?? ''))
        .slice(0, 3),
    [bills],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const out = bills.filter(
      b =>
        (statusFilter === 'all' || b.status === statusFilter) &&
        (houseFilter === 'all' || b.originHouse === houseFilter) &&
        (categoryFilter === 'all' || b.category === categoryFilter) &&
        (kindFilter === 'all' || b.kind === kindFilter) &&
        (!q ||
          `${b.title} ${b.currentStageLabel ?? ''} ${b.sessionLabel ?? ''} ${HOUSE_LABEL[b.originHouse]} ${CATEGORY_LABEL[b.category]} ${KIND_LABEL[b.kind]}`
            .toLowerCase()
            .includes(q)),
    )
    const byDate = (a: BillSummaryItem, b: BillSummaryItem) =>
      (a.registeredDate ?? '').localeCompare(b.registeredDate ?? '')
    switch (sort) {
      case 'oldest':
        return [...out].sort(byDate)
      case 'progress':
        return [...out].sort(
          (a, b) =>
            b.progressDone / Math.max(1, b.progressTotal) - a.progressDone / Math.max(1, a.progressTotal) ||
            byDate(b, a),
        )
      case 'title':
        return [...out].sort((a, b) => a.title.localeCompare(b.title))
      default:
        return [...out].sort((a, b) => byDate(b, a))
    }
  }, [bills, query, statusFilter, houseFilter, categoryFilter, kindFilter, sort])

  const hasActiveFilters =
    Boolean(query.trim()) ||
    statusFilter !== 'all' ||
    houseFilter !== 'all' ||
    categoryFilter !== 'all' ||
    kindFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setHouseFilter('all')
    setCategoryFilter('all')
    setKindFilter('all')
  }

  return (
    <div className="content-wrap">
      {/* ── Hero ── */}
      <header className="bills-hero">
        <div className="bills-hero-grid">
          <div className="bills-hero-copy">
            <p className="bills-hero-eyebrow">
              <ScrollText size={13} aria-hidden="true" /> FEDERAL PARLIAMENT · LEGISLATIVE TRACKER
            </p>
            <h1>Every bill, from registration to certification.</h1>
            <p className="bills-hero-intro">
              Follow federal bills through both houses of Nepal&apos;s parliament: committee scrutiny,
              clause-by-clause debate, messages between houses, and the official PDF record at every step.
            </p>
            <div className="bills-hero-stats" aria-label="Bill totals">
              <div>
                <span>Bills tracked</span>
                <strong>{counts.total}</strong>
              </div>
              <div>
                <span>In progress</span>
                <strong>{counts.inProgress}</strong>
              </div>
              <div>
                <span>In committee</span>
                <strong>{counts.inCommittee}</strong>
              </div>
              <div>
                <span>Certified</span>
                <strong>{counts.completed}</strong>
              </div>
            </div>
          </div>

          <aside className="bills-hero-recent" aria-label="Most recently registered bills in progress">
            <p className="bills-hero-recent-label">
              <Landmark size={13} aria-hidden="true" /> Latest registered, in progress
            </p>
            <ul>
              {recent.map(bill => (
                <li key={bill.id}>
                  <Link href={`/bills/${bill.id}`}>
                    <span className="bills-hero-recent-title">{bill.title}</span>
                    <span className="bills-hero-recent-meta">
                      {bill.currentStageLabel ?? 'In progress'} · {formatAdDate(bill.registeredDate)}
                    </span>
                  </Link>
                </li>
              ))}
              {recent.length === 0 && <li className="bills-hero-recent-meta">No bills in progress right now.</li>}
            </ul>
          </aside>

          <div className="bills-hero-source">
            <span>
              Source ·{' '}
              <a href="https://digital.parliament.gov.np/bills" target="_blank" rel="noreferrer">
                digital.parliament.gov.np <ExternalLink size={11} aria-hidden="true" />
              </a>
            </span>
            <span>Refreshed hourly</span>
          </div>
        </div>
      </header>

      {/* ── Directory ── */}
      <section className="bills-directory" aria-label="Bill directory">
        <div className="bills-directory-head">
          <div>
            <p className="eyebrow">BILL DIRECTORY</p>
            <h2>All {counts.total} bills on record</h2>
          </div>
          <p className="bills-result-count" aria-live="polite">
            {filtered.length} of {counts.total} bills
          </p>
        </div>

        <div className="bills-status-chips" role="group" aria-label="Filter by status">
          {(
            [
              ['all', 'All bills', counts.total],
              ['in_progress', 'In progress', counts.inProgress],
              ['completed', 'Completed', counts.completed],
            ] as [StatusFilter, string, number][]
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              className={statusFilter === value ? 'selected' : ''}
              onClick={() => setStatusFilter(value)}
            >
              {label}
              <span>{count}</span>
            </button>
          ))}
        </div>

        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search bill titles (Nepali), stages or sessions"
          filters={[
            {
              id: 'bill-house',
              label: 'Origin house',
              value: houseFilter,
              onChange: value => setHouseFilter(value as HouseFilter),
              options: [
                { value: 'all', label: 'Both houses' },
                { value: 'hor', label: `House of Representatives (${counts.total - counts.naOrigin})` },
                { value: 'na', label: `National Assembly (${counts.naOrigin})` },
              ],
            },
            {
              id: 'bill-category',
              label: 'Category',
              value: categoryFilter,
              onChange: value => setCategoryFilter(value as CategoryFilter),
              options: [
                { value: 'all', label: 'All categories' },
                { value: 'ordinary', label: 'Ordinary Bill' },
                { value: 'finance', label: `Finance Bill (${counts.finance})` },
              ],
            },
            {
              id: 'bill-kind',
              label: 'Kind',
              value: kindFilter,
              onChange: value => setKindFilter(value as KindFilter),
              options: [
                { value: 'all', label: 'Original & amendment' },
                { value: 'original', label: 'Original Bill' },
                { value: 'amendment', label: 'Amendment Bill' },
              ],
            },
            {
              id: 'bill-sort',
              label: 'Sort',
              value: sort,
              onChange: value => setSort(value as SortKey),
              options: [
                { value: 'newest', label: 'Newest registered' },
                { value: 'oldest', label: 'Oldest registered' },
                { value: 'progress', label: 'Furthest progressed' },
                { value: 'title', label: 'Title A–Z' },
              ],
            },
          ]}
          hasActiveFilters={hasActiveFilters}
          onClear={clearFilters}
        />

        {filtered.length === 0 ? (
          <div className="bills-empty">
            <p>No bills match this filter.</p>
            <span>Try a different search term, or clear the filters to see the full record.</span>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters}>
                <X size={13} aria-hidden="true" /> Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="bill-grid">
            {filtered.map(item => (
              <BillCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <p className="bills-directory-foot">
          Bill titles, ministries and presenter names are published in Nepali by the Parliament portal and
          shown as-is. Registration dates and stage labels are shown in English. Numbers repeat across
          houses and sessions — each bill&apos;s permanent id is its own record page.
        </p>
      </section>
    </div>
  )
}
