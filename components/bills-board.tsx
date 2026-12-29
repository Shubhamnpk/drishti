'use client'

import { HoverTooltip } from './chart-tooltip'
import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Building2, Check, Clock, ExternalLink, Landmark, ScrollText, X,
} from 'lucide-react'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { PublisherRanking } from './publisher-ranking'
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
import { billActualUpdateDate, billLatestActivityDate, billRegistrationAge, sortBills, validBillDate, type BillSortKey as SortKey } from '@/lib/bill-sorting'
import type { BillCategory, BillHouse, BillKind, BillStatus, BillSummaryItem } from '@/lib/parliament'

type StatusFilter = 'all' | BillStatus
type HouseFilter = 'all' | BillHouse
type CategoryFilter = 'all' | BillCategory
type KindFilter = 'all' | BillKind
function progressSegments(item: BillSummaryItem): ('done' | 'current' | 'pending')[] {
  return Array.from({ length: item.progressTotal }, (_, i) => {
    if (i < item.progressDone) return 'done'
    if (i === item.progressDone && item.status === 'in_progress') return 'current'
    return 'pending'
  })
}

function BillCard({
  item,
  now,
  onOpenOrg,
}: {
  item: BillSummaryItem
  now: Date
  onOpenOrg: (orgKey: string) => void
}) {
  const done = item.status === 'completed'
  const actualUpdate = billActualUpdateDate(item)
  const registrationAge = billRegistrationAge(item, now)
  const registration = validBillDate(item.registeredDate)
  const orgName = item.ministry ? normalizeBillOrg(item.ministry) : null
  const orgKey = item.ministry ? billOrgKeyOf(item.ministry) : null
  return (
    <article className={(`bill-card relative${done ? ' is-done' : ''}`) + " flex flex-col gap-[0.55rem] h-full [padding:.9rem_1rem_1rem] bg-elevated [border:1px_solid_var(--border-light)] rounded-md [box-shadow:var(--shadow-sm)] no-underline text-text [transition:box-shadow_.16s_ease,_border-color_.16s_ease] [background-image:linear-gradient(180deg,_var(--warning-light)_0%,_transparent_62%)] [&.is-done]:[background-image:linear-gradient(180deg,_var(--accent-light)_0%,_transparent_62%)] [&:hover]:[box-shadow:var(--shadow-md)] [&:hover]:[border-color:var(--accent)] [&.is-done_.bill-card-status]:text-accent [&:hover_.bill-card-go]:text-accent"}>
      <div className="bill-card-head flex items-center justify-between gap-[.6rem]">
        <span className="bill-card-no [font-family:var(--font-serif)] text-[.95rem] font-semibold leading-[1] text-text-secondary tabular-nums" title="Registration number">
          {item.registrationNoRaw || item.registrationNo || '—'}
        </span>
        <span className="bill-card-status inline-flex items-center gap-[.3rem] text-[.6rem] font-bold tracking-[.06em] uppercase text-warning">
          {done ? <Check size={11} aria-hidden="true" /> : <span className="bill-card-status-dot w-[6px] h-[6px] rounded-[50%] bg-current" aria-hidden="true" />}
          {done ? 'Completed' : 'In progress'}
        </span>
      </div>

      {registrationAge && <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border-light bg-sunken px-2 py-0.5 text-[.65rem] font-semibold tabular-nums text-secondary" title={formatAdDate(registration)}><Clock size={12} aria-hidden="true" className="text-accent" />{registrationAge}</span>}

      <h3 className="bill-card-title [font-family:var(--font-serif)] [font-weight:550] text-[1rem] leading-[1.38] tracking-[-.01em] [margin:.1rem_0_0] flex-1 [display:-webkit-box] [-webkit-line-clamp:3] [-webkit-box-orient:vertical] overflow-hidden">
        <Link
          href={`/bills/${item.id}`}
          className="text-inherit no-underline after:absolute after:inset-0 after:z-0"
        >
          {item.title}
        </Link>
      </h3>

      <p className="bill-card-meta m-0 text-[.66rem] leading-[1.5] text-text-tertiary [display:-webkit-box] [-webkit-line-clamp:1] [-webkit-box-orient:vertical] overflow-hidden">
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
        <p className="bill-card-stage m-0 text-[.73rem] font-semibold leading-[1.4] text-text [display:-webkit-box] [-webkit-line-clamp:1] [-webkit-box-orient:vertical] overflow-hidden">
          <span className="text-[.54rem] tracking-[0.1em] uppercase font-extrabold text-warning mr-[.35rem] [vertical-align:1px]">Now</span> {item.currentStageLabel}
        </p>
      )}

      <div
        className="bill-progress flex gap-[3px] mt-[.1rem]"
        role="img"
        aria-label={`Legislative progress: ${item.progressDone} of ${item.progressTotal} stages complete`}
      >
        {progressSegments(item).map((seg, i) => (
          <span key={i} className={(`bill-progress-seg is-${seg}`) + " flex-1 h-[4px] rounded-[3px] bg-border-light [&.is-done]:bg-accent [&.is-current]:[background:var(--warning)]"} />
        ))}
      </div>

      <div className="bill-card-foot flex items-baseline justify-between gap-[.5rem] text-[.63rem] text-text-tertiary tabular-nums">
        {actualUpdate ? (
          <span
            className="inline-flex items-center gap-1"
            title={
              registration
                ? `Latest stage: ${item.lastUpdatedStage ?? item.currentStageLabel ?? 'Update'} · Registered ${formatAdDate(registration)}`
                : undefined
            }
          >
            <Clock size={11} className="text-accent" aria-hidden="true" />
            <span>
              Updated {formatAdDate(actualUpdate)}
              {registration && (
                <span className="text-tertiary"> · reg {formatAdDate(registration)}</span>
              )}
            </span>
          </span>
        ) : (
          <span>{registration ? <>Registered {formatAdDate(registration)}</> : 'Registration not recorded'}</span>
        )}
        <span className="bill-card-go text-text-tertiary font-bold [transition:color_0.15s_ease]">Journey →</span>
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
  if (groups.length === 0) return null

  const visibleGroups = groups.slice(0, 10)
  const activeGroup = selectedKey !== 'all' ? groups.find(g => g.key === selectedKey) : null

  return (
    <section
      className="my-4 rounded-xl border border-line-light bg-card p-3 sm:p-4"
      aria-label="Bill presenter rankings"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-sm font-semibold">Top bill presenters</h2>
        <PublisherRanking kind="bills" onSelect={onSelect} rows={groups.map(group => ({
          id: group.key, name: group.name, count: group.total, aliases: group.variants,
          detail: `${group.inProgress} in progress · ${group.completed} certified`,
        }))} />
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 md:grid-flow-col md:grid-rows-[repeat(5,auto)]">
        {visibleGroups.map((group, idx) => {
          const active = selectedKey === group.key
          const barPct = maxTotal > 0 ? Math.max(6, (group.total / maxTotal) * 100) : 0
          const certifiedPct = group.total ? (group.completed / group.total) * 100 : 0
          const rank = idx + 1
          return (
            <HoverTooltip key={group.key} content={<>
                <span className="block font-semibold">{group.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-accent" />{group.completed} certified</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-warning/80" />{group.inProgress} in progress</span>
                </span>
            </>}>
              {bindings => (
                <button
                  {...bindings}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(group.key)}
                  className={`${idx >= 5 ? 'hidden md:flex' : 'flex'} min-w-0 cursor-pointer items-center gap-2 border-t border-line-light py-2 text-left hover:text-accent ${active ? 'text-accent' : ''}`}
                >
                  <span className="w-5 shrink-0 text-center text-xs tabular-nums text-tertiary">{rank}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{group.name}</span>
                    <span className="mt-1 block h-1.5 rounded-full bg-sunken" aria-hidden>
                      <span className="flex h-full overflow-hidden rounded-full bg-warning/80" style={{ width: `${barPct}%` }}>
                        <span className="bg-accent" style={{ width: `${certifiedPct}%` }} />
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {group.total} {group.total === 1 ? 'bill' : 'bills'}
                  </span>
                </button>
              )}
            </HoverTooltip>
          )
        })}
      </div>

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
  const [sort, setSort] = useState<SortKey>('latest')
  const now = new Date()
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
    progressedAfterReg: bills.filter(b => billActualUpdateDate(b) !== null).length,
  }), [bills])

  // The hero uses the same registration-or-progress chronology as Latest.
  const recent = useMemo(
    () => sortBills(bills.filter(b => b.status === 'in_progress'), 'latest').slice(0, 3),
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
    return sortBills(out, sort)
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
            <p className="flex items-center gap-[.4rem] text-[.6rem] tracking-[.16em] font-bold opacity-[.75] m-0">
              <ScrollText size={13} aria-hidden="true" /> FEDERAL PARLIAMENT · LEGISLATIVE TRACKER
            </p>
            <h1 className="[font-family:var(--font-serif)] font-medium tracking-[-0.03em] leading-[1.06] text-[clamp(1.9rem,_3.4vw,_2.8rem)] [margin:.45rem_0_.5rem]">Every bill, from registration to certification.</h1>
            <p className="text-[.82rem] leading-[1.6] opacity-[.88] m-0 max-w-[52ch]">
              Both houses, with the record behind every stage.
            </p>
            <Link href="/blog/nepal-parliament-bill-tracker" className="text-button mt-2">
              How to find a bill and its official documents
            </Link>
            <div className="bills-hero-stats flex gap-[1.6rem] mt-5 flex-wrap" aria-label="Bill totals">
              <div>
                <span className="block text-[.55rem] opacity-[.62] uppercase tracking-[0.1em] font-bold">Bills tracked</span>
                <strong className="block text-[1.4rem] tracking-[-0.03em] mt-[.12rem]">{counts.total}</strong>
              </div>
              <div>
                <span className="block text-[.55rem] opacity-[.62] uppercase tracking-[0.1em] font-bold">In progress</span>
                <strong className="block text-[1.4rem] tracking-[-0.03em] mt-[.12rem]">{counts.inProgress}</strong>
              </div>
              <div>
                <span className="block text-[.55rem] opacity-[.62] uppercase tracking-[0.1em] font-bold">In committee</span>
                <strong className="block text-[1.4rem] tracking-[-0.03em] mt-[.12rem]">{counts.inCommittee}</strong>
              </div>
              <div>
                <span className="block text-[.55rem] opacity-[.62] uppercase tracking-[0.1em] font-bold">Certified</span>
                <strong className="block text-[1.4rem] tracking-[-0.03em] mt-[.12rem]">{counts.completed}</strong>
              </div>
            </div>
          </div>

          <aside className="bills-hero-recent" aria-label="Most recent activity on bills in progress">
            <p className="flex items-center gap-[.4rem] [margin:0_0_.7rem] text-[.58rem] tracking-[.12em] uppercase font-bold opacity-[.75]">
              <Landmark size={13} aria-hidden="true" /> Latest activity, in progress
            </p>
            <ul className="[list-style:none] m-0 p-0 flex flex-col gap-[0.55rem]">
              {recent.map(bill => {
                const actualUpdate = billActualUpdateDate(bill)
                const stage = bill.lastUpdatedStage ?? bill.currentStageLabel ?? 'In progress'
                const when = billLatestActivityDate(bill)
                return (
                  <li key={bill.id}>
                    <Link href={`/bills/${bill.id}`} className="flex flex-col gap-[.12rem] [padding:.6rem_.7rem] rounded-[10px] [background:rgba(255,255,255,.05)] [transition:background_.15s_ease] [&:hover]:[background:rgba(255,255,255,.12)]">
                      <span className="line-clamp-2 font-[family-name:var(--font-serif)] text-[.88rem] leading-[1.3]">{bill.title}</span>
                      <span className="bills-hero-recent-meta text-[0.64rem] opacity-70">
                        {stage} · {actualUpdate ? `updated ${formatAdDate(when)}` : when ? `registered ${formatAdDate(when)}` : 'Date not recorded'}
                      </span>
                    </Link>
                  </li>
                )
              })}
              {recent.length === 0 && <li className="bills-hero-recent-meta text-[0.64rem] opacity-70">No bills in progress right now.</li>}
            </ul>
          </aside>

          <div className="bills-hero-source">
            <span>
              Source ·{' '}
              <a href="https://digital.parliament.gov.np/bills" target="_blank" rel="noreferrer" className="text-white font-bold underline [text-decoration-color:rgba(255,255,255,.45)] [text-underline-offset:2px] inline-flex items-center gap-[0.2rem] [&:hover]:[text-decoration-color:#fff]">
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
            <h2 className="[font-family:var(--font-serif)] font-medium text-[clamp(1.25rem,_2vw,_1.6rem)] tracking-[-0.02em] [margin:.15rem_0_0]">
              {orgFilter !== 'all'
                ? `${orgGroups.find(g => g.key === orgFilter)?.name ?? 'Organization'} (${filtered.length})`
                : `All ${counts.total} bills on record`}
            </h2>
          </div>
          <p className="text-[.72rem] text-text-tertiary tabular-nums m-0" aria-live="polite">
            {filtered.length} of {counts.total} bills
            {sort === 'updated' ? ' · actual updates first' : ''}
          </p>
        </div>

        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search bill titles, ministries, presenters, stages or sessions"
          className="bills-search-filter [&_.search-filter-input]:[grid-column:1_/_-1]"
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
                { value: 'latest', label: 'Latest' },
                { value: 'updated', label: 'Latest updated' },
                { value: 'newest', label: 'Newest registered' },
                { value: 'oldest', label: 'Oldest registered' },
                { value: 'progress', label: 'Furthest progressed' },
                { value: 'title', label: 'Title A–Z' },
              ],
            },
          ]}
        />

        <div className="bills-status-chips [&_button.selected]:bg-accent-light [&_button.selected]:[border-color:var(--accent)] [&_button.selected]:text-accent [&_button.selected_span]:text-accent [&_button.selected_span]:[border-color:var(--accent)]" role="group" aria-label="Filter bills by status and update">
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
              className={(statusFilter === value ? 'selected' : '') + " inline-flex items-center gap-[0.4rem] text-[0.7rem] [font-weight:650] [padding:.42rem_.75rem] rounded-[20px] bg-sunken [border:1px_solid_var(--border-light)] text-text-secondary [transition:border-color_.15s_ease,_color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:text-text"}
              onClick={() => setStatusFilter(value)}
            >
              {label}
              <span className="text-[0.62rem] tabular-nums [padding:.05rem_.4rem] rounded-[12px] bg-elevated [border:1px_solid_var(--border-light)] text-text-tertiary">{count}</span>
            </button>
          ))}
          <button
            type="button"
            aria-pressed={sort === 'updated'}
            className={(sort === 'updated' ? 'selected' : '') + " inline-flex items-center gap-[0.4rem] text-[0.7rem] [font-weight:650] [padding:.42rem_.75rem] rounded-[20px] bg-sunken [border:1px_solid_var(--border-light)] text-text-secondary [transition:border-color_.15s_ease,_color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:text-text"}
            onClick={() => setSort(prev => (prev === 'updated' ? 'latest' : 'updated'))}
            title="Show dated legislative updates first; bills without a confirmed update follow"
          >
            Latest updated
            <span className="text-[0.62rem] tabular-nums [padding:.05rem_.4rem] rounded-[12px] bg-elevated [border:1px_solid_var(--border-light)] text-text-tertiary">{counts.progressedAfterReg}</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="bills-empty mt-5 [padding:2.5rem_1.5rem] text-center bg-sunken [border:1px_dashed_var(--border)] rounded-lg">
            <p className="m-0 [font-weight:650] text-[0.85rem]">No bills match this filter.</p>
            <span className="block mt-[0.3rem] text-[0.75rem] text-text-tertiary">Change a filter or try another search term to see more bills.</span>
          </div>
        ) : (
          <div className="bill-grid">
            {filtered.map(item => (
              <BillCard
                key={item.id}
                item={item}
                now={now}
                onOpenOrg={key => setActiveOrgKey(key)}
              />
            ))}
          </div>
        )}

        <p className="[margin:1.25rem_0_0] text-[.68rem] leading-[1.55] text-text-tertiary">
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
