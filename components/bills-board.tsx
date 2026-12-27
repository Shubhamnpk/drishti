'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Building2, Check, Clock, ExternalLink, Landmark, ScrollText, X,
} from 'lucide-react'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { BillMinistryModal } from '@/components/bill-ministry-modal'
import {
  CATEGORY_LABEL,
  HOUSE_LABEL,
  KIND_LABEL,
  billOrgKeyOf,
  buildBillOrgDirectory,
  formatAdDate,
  normalizeBillOrg,
  type BillOrgGroup,
} from '@/lib/bill-labels'
import type { BillCategory, BillHouse, BillKind, BillStatus, BillSummaryItem } from '@/lib/parliament'

type StatusFilter = 'all' | BillStatus
type HouseFilter = 'all' | BillHouse
type CategoryFilter = 'all' | BillCategory
type KindFilter = 'all' | BillKind
type SortKey = 'updated' | 'newest' | 'oldest' | 'progress' | 'title'

function hasNewerUpdate(item: BillSummaryItem): boolean {
  return Boolean(
    item.lastUpdatedDate &&
      item.registeredDate &&
      item.lastUpdatedDate > item.registeredDate,
  )
}

function progressSegments(item: BillSummaryItem): ('done' | 'current' | 'pending')[] {
  return Array.from({ length: item.progressTotal }, (_, i) => {
    if (i < item.progressDone) return 'done'
    if (i === item.progressDone && item.status === 'in_progress') return 'current'
    return 'pending'
  })
}

function BillCard({
  item,
  sort,
  onOpenOrg,
}: {
  item: BillSummaryItem
  sort: SortKey
  onOpenOrg: (orgKey: string) => void
}) {
  const done = item.status === 'completed'
  const updatedNewer = hasNewerUpdate(item)
  const orgName = item.ministry ? normalizeBillOrg(item.ministry) : null
  const orgKey = item.ministry ? billOrgKeyOf(item.ministry) : null
  const showUpdatedDate = (sort === 'updated' && item.lastUpdatedDate) || updatedNewer
  return (
    <article className={`bill-card relative${done ? ' is-done' : ''}`}>
      <div className="bill-card-head">
        <span className="bill-card-no" title="Registration number">
          {item.registrationNoRaw || item.registrationNo || '—'}
        </span>
        <span className="bill-card-status">
          {done ? <Check size={11} aria-hidden="true" /> : <span className="bill-card-status-dot" aria-hidden="true" />}
          {done ? 'Completed' : 'In progress'}
        </span>
      </div>

      <h3 className="bill-card-title">
        <Link
          href={`/bills/${item.id}`}
          className="text-inherit no-underline after:absolute after:inset-0 after:z-0"
        >
          {item.title}
        </Link>
      </h3>

      <p className="bill-card-meta">
        {CATEGORY_LABEL[item.category]} · {KIND_LABEL[item.kind]} ·{' '}
        {item.originHouse === 'na' ? 'NA' : 'HoR'} origin
        {item.sessionLabel ? ` · Session ${item.sessionLabel}` : ''}
      </p>

      {orgName && orgKey && (
        <button
          type="button"
          onClick={() => onOpenOrg(orgKey)}
          title={`View ${orgName} details and bills`}
          className="relative z-10 m-0 inline-flex max-w-full items-center gap-1.5 self-start rounded-md border-0 bg-transparent px-1 py-0.5 -mx-1 text-left text-[0.68rem] text-secondary hover:bg-accent-light hover:text-accent cursor-pointer transition-colors"
        >
          <Building2 size={11} className="shrink-0 text-tertiary" aria-hidden="true" />
          <span className="truncate underline decoration-dotted underline-offset-2">{orgName}</span>
        </button>
      )}

      {!done && item.currentStageLabel && (
        <p className="bill-card-stage">
          <span>Now</span> {item.currentStageLabel}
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

      <div className="bill-card-foot">
        {showUpdatedDate && item.lastUpdatedDate ? (
          <span
            className="inline-flex items-center gap-1"
            title={
              item.registeredDate
                ? `Latest stage: ${item.lastUpdatedStage ?? item.currentStageLabel ?? 'Update'} · Registered ${formatAdDate(item.registeredDate)}`
                : undefined
            }
          >
            <Clock size={11} className="text-accent" aria-hidden="true" />
            <span>
              Updated {formatAdDate(item.lastUpdatedDate)}
              {updatedNewer && item.registeredDate && (
                <span className="text-tertiary"> · reg {formatAdDate(item.registeredDate)}</span>
              )}
            </span>
          </span>
        ) : (
          <span>{formatAdDate(item.registeredDate)}</span>
        )}
        <span className="bill-card-go">Journey →</span>
      </div>
    </article>
  )
}

function OrgDirectorySection({
  groups,
  selectedKey,
  maxTotal,
  onSelect,
  onClear,
}: {
  groups: BillOrgGroup[]
  selectedKey: string
  maxTotal: number
  onSelect: (key: string) => void
  onClear: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  if (groups.length === 0) return null

  const highVolume = groups.filter(g => g.total >= 3)
  const visibleGroups = expanded ? groups : groups.slice(0, 8)
  const hiddenCount = Math.max(0, groups.length - visibleGroups.length)
  const activeGroup = selectedKey !== 'all' ? groups.find(g => g.key === selectedKey) : null

  return (
    <section
      className="mt-6 rounded-xl border border-line-light bg-card p-4 sm:p-5"
      aria-label="Presenting ministries and organizations dictionary"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <p className="eyebrow">MINISTRY &amp; ORGANIZATION DICTIONARY</p>
          <h2 className="m-0 font-serif text-[clamp(1.15rem,1.8vw,1.45rem)] font-medium tracking-[-0.02em]">
            Who presents the most bills
          </h2>
          <p className="mt-1 mb-0 text-[0.72rem] text-secondary">
            {groups.length} organizations grouped by bill count
            {highVolume.length > 0 ? ` · ${highVolume.length} with 3+ bills` : ''}.
            Click any ministry to open its full details and laws on this page.
          </p>
        </div>
        {activeGroup && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-light px-3 py-1 text-[0.68rem] font-semibold text-accent cursor-pointer"
          >
            <X size={12} aria-hidden="true" />
            Clear: {activeGroup.name}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {visibleGroups.map((group, idx) => {
          const active = selectedKey === group.key
          const barPct = maxTotal > 0 ? Math.max(6, (group.total / maxTotal) * 100) : 0
          const doneShare = group.total > 0 ? (group.completed / group.total) * 100 : 0
          const rank = idx + 1
          return (
            <button
              key={group.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(group.key)}
              className={`group flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-accent bg-accent-light'
                  : 'border-line-light bg-sunken/60 hover:border-accent hover:bg-card'
              }`}
              title={
                group.variants.length > 0
                  ? `Merged portal spellings: ${group.variants.join(' · ')}`
                  : group.name
              }
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <span className="flex items-start gap-2 min-w-0">
                  <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-card px-1 text-[0.62rem] font-bold text-tertiary border border-line-light tabular-nums">
                    {rank}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.76rem] font-semibold leading-snug text-foreground">
                      {group.name}
                    </span>
                    <span className="block text-[0.63rem] text-tertiary mt-0.5">
                      {group.inProgress} in progress · {group.completed} certified
                      {group.latestDate ? ` · updated ${formatAdDate(group.latestDate)}` : ''}
                      {group.variants.length > 0 ? ` · ${group.variants.length + 1} portal spellings merged` : ''}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <strong className={`block text-[0.95rem] leading-none ${active ? 'text-accent' : 'text-foreground'}`}>
                    {group.total}
                  </strong>
                  <span className="text-[0.58rem] uppercase tracking-[0.06em] text-tertiary">
                    {group.total === 1 ? 'bill' : 'bills'}
                  </span>
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-border-light/70 overflow-hidden" aria-hidden="true">
                <div
                  className="flex h-full rounded-full overflow-hidden"
                  style={{ width: `${barPct}%` }}
                >
                  {doneShare > 0 && (
                    <span className="h-full bg-accent" style={{ width: `${doneShare}%` }} />
                  )}
                  <span
                    className="h-full bg-warning/80"
                    style={{ width: `${100 - doneShare}%` }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {groups.length > 8 && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded(prev => !prev)}
            className="rounded-full border border-line-light bg-card px-3.5 py-1.5 text-[0.7rem] font-semibold text-secondary hover:border-accent hover:text-foreground cursor-pointer transition-colors"
          >
            {expanded ? 'Show top 8 organizations' : `Show all ${groups.length} organizations (+${hiddenCount} more)`}
          </button>
        </div>
      )}
    </section>
  )
}

export function BillsBoard({ bills }: { bills: BillSummaryItem[] }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [houseFilter, setHouseFilter] = useState<HouseFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [orgFilter, setOrgFilter] = useState<string>('all')
  const [activeOrgKey, setActiveOrgKey] = useState<string | null>(null)
  const [sort, setSort] = useState<SortKey>('updated')
  const directoryRef = useRef<HTMLElement>(null)

  const orgGroups = useMemo(() => buildBillOrgDirectory(bills), [bills])
  const activeOrgGroup = useMemo(
    () => (activeOrgKey ? orgGroups.find(g => g.key === activeOrgKey) ?? null : null),
    [activeOrgKey, orgGroups],
  )
  const activeOrgBills = useMemo(
    () => (activeOrgKey ? bills.filter(b => billOrgKeyOf(b.ministry) === activeOrgKey) : []),
    [activeOrgKey, bills],
  )
  const maxOrgTotal = useMemo(
    () => orgGroups.reduce((max, g) => Math.max(max, g.total), 0),
    [orgGroups],
  )
  const hasOrgData = useMemo(() => bills.some(b => Boolean(b.ministry)), [bills])

  const counts = useMemo(() => ({
    total: bills.length,
    inProgress: bills.filter(b => b.status === 'in_progress').length,
    completed: bills.filter(b => b.status === 'completed').length,
    inCommittee: bills.filter(b => /committee/i.test(b.currentStageLabel ?? '')).length,
    finance: bills.filter(b => b.category === 'finance').length,
    naOrigin: bills.filter(b => b.originHouse === 'na').length,
    progressedAfterReg: bills.filter(hasNewerUpdate).length,
  }), [bills])

  // Hero rail shows the latest *updated* (progressed) bills in progress,
  // not just the most recently registered ones.
  const recent = useMemo(
    () =>
      [...bills]
        .filter(b => b.status === 'in_progress')
        .sort(
          (a, b) =>
            (b.lastUpdatedDate ?? b.registeredDate ?? '').localeCompare(
              a.lastUpdatedDate ?? a.registeredDate ?? '',
            ) ||
            (b.registeredDate ?? '').localeCompare(a.registeredDate ?? ''),
        )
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
        (orgFilter === 'all' || billOrgKeyOf(b.ministry) === orgFilter) &&
        (!q ||
          `${b.title} ${b.ministry ?? ''} ${normalizeBillOrg(b.ministry)} ${b.presenter ?? ''} ${b.currentStageLabel ?? ''} ${b.sessionLabel ?? ''} ${HOUSE_LABEL[b.originHouse]} ${CATEGORY_LABEL[b.category]} ${KIND_LABEL[b.kind]}`
            .toLowerCase()
            .includes(q)),
    )
    const byRegDate = (a: BillSummaryItem, b: BillSummaryItem) =>
      (a.registeredDate ?? '').localeCompare(b.registeredDate ?? '')
    const byUpdatedDate = (a: BillSummaryItem, b: BillSummaryItem) =>
      (b.lastUpdatedDate ?? b.registeredDate ?? '').localeCompare(
        a.lastUpdatedDate ?? a.registeredDate ?? '',
      ) ||
      b.progressDone / Math.max(1, b.progressTotal) - a.progressDone / Math.max(1, a.progressTotal) ||
      byRegDate(b, a)
    switch (sort) {
      case 'updated':
        return [...out].sort(byUpdatedDate)
      case 'oldest':
        return [...out].sort(byRegDate)
      case 'progress':
        return [...out].sort(
          (a, b) =>
            b.progressDone / Math.max(1, b.progressTotal) - a.progressDone / Math.max(1, a.progressTotal) ||
            byUpdatedDate(a, b),
        )
      case 'title':
        return [...out].sort((a, b) => a.title.localeCompare(b.title))
      default:
        return [...out].sort((a, b) => byRegDate(b, a))
    }
  }, [bills, query, statusFilter, houseFilter, categoryFilter, kindFilter, orgFilter, sort])

  const handleOrgSelect = (key: string) => {
    setOrgFilter(key)
    if (key !== 'all') {
      directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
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
              Both houses, with the record behind every stage.
            </p>
            <Link href="/blog/nepal-parliament-bill-tracker" className="text-button mt-2">
              How to find a bill and its official documents
            </Link>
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

          <aside className="bills-hero-recent" aria-label="Most recently updated bills in progress">
            <p className="bills-hero-recent-label">
              <Landmark size={13} aria-hidden="true" /> Latest updated, in progress
            </p>
            <ul>
              {recent.map(bill => {
                const updatedNewer = hasNewerUpdate(bill)
                const stage = bill.lastUpdatedStage ?? bill.currentStageLabel ?? 'In progress'
                const when = bill.lastUpdatedDate ?? bill.registeredDate
                return (
                  <li key={bill.id}>
                    <Link href={`/bills/${bill.id}`}>
                      <span className="bills-hero-recent-title">{bill.title}</span>
                      <span className="bills-hero-recent-meta">
                        {stage} · {updatedNewer ? `updated ${formatAdDate(when)}` : formatAdDate(when)}
                      </span>
                    </Link>
                  </li>
                )
              })}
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

      {/* ── Presenting ministries & organizations dictionary (same page) ── */}
      {hasOrgData && (
        <OrgDirectorySection
          groups={orgGroups}
          selectedKey={orgFilter}
          maxTotal={maxOrgTotal}
          onSelect={key => setActiveOrgKey(key)}
          onClear={() => setOrgFilter('all')}
        />
      )}

      {/* ── Directory ── */}
      <section ref={directoryRef} id="bill-directory" className="bills-directory" aria-label="Bill directory">
        <div className="bills-directory-head">
          <div>
            <p className="eyebrow">BILL DIRECTORY</p>
            <h2>
              {orgFilter !== 'all'
                ? `${orgGroups.find(g => g.key === orgFilter)?.name ?? 'Organization'} (${filtered.length})`
                : `All ${counts.total} bills on record`}
            </h2>
          </div>
          <p className="bills-result-count" aria-live="polite">
            {filtered.length} of {counts.total} bills
            {sort === 'updated' ? ' · sorted by latest progress' : ''}
          </p>
        </div>

        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search bill titles, ministries, presenters, stages or sessions"
          className="bills-search-filter"
          filters={[
            ...(hasOrgData
              ? [
                  {
                    id: 'bill-org',
                    label: 'Organization',
                    value: orgFilter,
                    onChange: (value: string) => setOrgFilter(value),
                    options: [
                      { value: 'all', label: `All organizations (${orgGroups.length})` },
                      ...orgGroups.map(group => ({
                        value: group.key,
                        label: `${group.name} (${group.total})`,
                      })),
                    ],
                  },
                ]
              : []),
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
                { value: 'updated', label: 'Latest updated (progressed)' },
                { value: 'newest', label: 'Newest registered' },
                { value: 'oldest', label: 'Oldest registered' },
                { value: 'progress', label: 'Furthest progressed' },
                { value: 'title', label: 'Title A–Z' },
              ],
            },
          ]}
        />

        <div className="bills-status-chips" role="group" aria-label="Filter bills by status and update">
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
          <button
            type="button"
            aria-pressed={sort === 'updated'}
            className={sort === 'updated' ? 'selected' : ''}
            onClick={() => setSort(prev => (prev === 'updated' ? 'newest' : 'updated'))}
            title="Show bills with the most recent legislative step first, even if registered earlier"
          >
            Latest updated
            <span>{counts.progressedAfterReg}</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="bills-empty">
            <p>No bills match this filter.</p>
            <span>Change a filter or try another search term to see more bills.</span>
          </div>
        ) : (
          <div className="bill-grid">
            {filtered.map(item => (
              <BillCard
                key={item.id}
                item={item}
                sort={sort}
                onOpenOrg={key => setActiveOrgKey(key)}
              />
            ))}
          </div>
        )}

        <p className="bills-directory-foot">
          Bill titles, ministries and presenter names are published in Nepali by the Parliament portal and
          shown as-is. Registration dates and stage labels are shown in English. Numbers repeat across
          houses and sessions (each bill&apos;s permanent id is its own record page).
        </p>
      </section>

      <BillMinistryModal
        group={activeOrgGroup}
        bills={activeOrgBills}
        onClose={() => setActiveOrgKey(null)}
        onFilterDirectory={handleOrgSelect}
      />
    </div>
  )
}
