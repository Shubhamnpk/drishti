'use client'
import { formatLocaleDate, localizeDigits, normalizeNepaliDigits, type Locale } from '@/lib/i18n'
import { procurementMessages, procurementMessage, procurementNumberMessage, procurementDateMessage, procurementStatusMessage } from '@/lib/procurement-messages'
import { useLanguage, LocalizedText } from '@/components/language-provider'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import Link from 'next/link'
import { Building2, CalendarDays, Download, ExternalLink, FileText, LoaderCircle, MapPin, RefreshCw, Search, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { EgpAmendment, EgpDocument, EgpEvent, EgpNotice, EgpTender, EgpTenderDetail } from '@/lib/egp'
import { egpAgencySlug, egpEventUrl, egpProjectUrl } from '@/lib/egp'
import { slugify } from '@/lib/data'
import { tenderDeadline } from '@/lib/tender-deadline'
import { formatNepalDate } from '@/lib/time'

const PAGE_SIZE = 20

function formatUpdatedAt(iso: string, locale: Locale) {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return iso
  if (locale === 'ne') return formatLocaleDate(date, locale, { day:'numeric',month:'short',hour:'numeric',minute:'2-digit' })
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short',
    hour: 'numeric', minute: '2-digit',
  }).format(date)
}

function DeadlinePill({ info }: { info: ReturnType<typeof tenderDeadline> }) {
  const { t, locale } = useLanguage()
  const { days, urgent, soon } = info
  if (info.label) {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '.25rem',
        padding: '.18rem .5rem', borderRadius: 99, fontSize: 'var(--type-caption)', fontWeight: 600,
        background: 'var(--bg-sunken)', color: 'var(--text-tertiary)',
      }}>
        <CalendarDays size={9} /> {t(procurementMessage(info.label))}
      </span>
    )
  }
  const bg = urgent ? 'rgba(220,38,38,.12)' : soon ? 'rgba(217,119,6,.12)' : 'rgba(22,163,74,.12)'
  const color = urgent ? '#dc2626' : soon ? '#d97706' : '#16a34a'
  const label=t(procurementMessages[urgent ? '{count}d - Urgent' : '{count}d'],{count:localizeDigits(days??0,locale)})
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '.25rem',
      padding: '.18rem .5rem', borderRadius: 99, fontSize: 'var(--type-caption)', fontWeight: 600,
      background: bg, color,
    }}>
      <CalendarDays size={9} /> {label}
    </span>
  )
}

function CategoryBadge({ category }: { category: string | null | undefined }) {
  const { t, locale } = useLanguage()
  if (!category) return null
  const c = category.toLowerCase()
  const isWorks = c.includes('work')
  const isGoods = c.includes('good')
  const isConsult = c.includes('consult')
  const bg = isWorks ? 'rgba(124,58,237,.12)' : isGoods ? 'rgba(22,163,74,.12)' : isConsult ? 'rgba(217,119,6,.12)' : 'var(--bg-sunken)'
  const color = isWorks ? '#7c3aed' : isGoods ? '#16a34a' : isConsult ? '#d97706' : 'var(--text-secondary)'
  return (
    <span style={{
      display: 'inline-block', padding: '.15rem .45rem', borderRadius: 6,
      fontSize: 'var(--type-caption)', fontWeight: 650, background: bg, color, whiteSpace: 'nowrap',
    }}>
      {t(procurementMessage(category))}
    </span>
  )
}

// Stats computed from tenders
function useStats(tenders: EgpTender[], now: number) {
  return useMemo(() => {
    const agencyMap = new Map<string, number>()
    let works = 0, goods = 0, consultancy = 0, others = 0
    let urgent = 0, soon = 0, nextChange = Infinity

    for (const t of tenders) {
      const agency = t.office_name || 'Unknown'
      agencyMap.set(agency, (agencyMap.get(agency) ?? 0) + 1)

      const cat = (t.category_name || t.category || '').toLowerCase()
      if (cat.includes('work')) works++
      else if (cat.includes('good')) goods++
      else if (cat.includes('consult')) consultancy++
      else others++

      const info = tenderDeadline(t, now)
      nextChange = Math.min(nextChange, info.nextChange)
      if (info.urgent) urgent++
      else if (info.soon) soon++
    }

    const topAgencies = Array.from(agencyMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }))

    return { topAgencies, works, goods, consultancy, others, urgent, soon, nextChange }
  }, [tenders, now])
}

function ProcurementFilterSelect({ label, ariaLabel, value, onChange, children }: {
  label: string
  ariaLabel: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-type-caption font-semibold uppercase tracking-[.05em] text-tertiary">{label}</span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={event => onChange(event.target.value)}
        className="min-h-[40px] w-full min-w-0 cursor-pointer rounded-lg border border-line-light bg-elevated px-2 py-2 text-type-support font-semibold text-text hover:border-border focus:border-accent focus:outline-none"
      >
        {children}
      </select>
    </label>
  )
}

export function LiveProcurementTable({
  tenders,
  total,
  updatedAt,
  complete = true,
  initialAgency,
  hideTopAgencies = false,
}: {
  tenders: EgpTender[]
  total: number
  updatedAt: string
  complete?: boolean
  initialAgency?: string
  hideTopAgencies?: boolean
}) {
  const { t, locale } = useLanguage()
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'works' | 'goods' | 'consultancy' | 'others'>('all')
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent' | 'soon'>('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'newest' | 'deadline' | 'title'>('newest')
  const [agencyFilter, setAgencyFilter] = useState<string | null>(initialAgency ?? null)
  const router = useRouter()
  const statusOptions = useMemo(() => [...new Set(tenders.map(tender => tender.status.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [tenders])

  const [now, setNow] = useState(Date.now)
  const stats = useStats(tenders, now)
  useEffect(() => {
    if (!Number.isFinite(stats.nextChange)) return
    const update = () => setNow(Date.now())
    const timer = window.setTimeout(update, Math.max(1, stats.nextChange - Date.now()))
    window.addEventListener('focus', update)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', update)
    }
  }, [stats.nextChange, now])

  const filtered = useMemo(() => {
    const q = normalizeNepaliDigits(query.trim()).normalize('NFC').toLowerCase()
    return tenders.filter(t => {
      // Category filter
      if (categoryFilter !== 'all') {
        const cat = (t.category_name || t.category || '').toLowerCase()
        if (categoryFilter === 'works' && !cat.includes('work')) return false
        if (categoryFilter === 'goods' && !cat.includes('good')) return false
        if (categoryFilter === 'consultancy' && !cat.includes('consult')) return false
        if (categoryFilter === 'others' && (cat.includes('work') || cat.includes('good') || cat.includes('consult'))) return false
      }

      // Urgency filter
      if (urgencyFilter !== 'all' && !tenderDeadline(t, now)[urgencyFilter]) return false

      // Agency filter
      if (agencyFilter && t.office_name !== agencyFilter) {
        return false
      }

      if (statusFilter !== 'all' && t.status.toLowerCase() !== statusFilter.toLowerCase()) return false

      // Text query
      if (q) {
        const match = normalizeNepaliDigits(`${t.title} ${t.office_name} ${t.reference} ${t.location} ${t.category_name} ${t.method} ${procurementMessage(t.category_name || t.category || '').ne} ${procurementStatusMessage(t.status).ne}`).normalize('NFC').toLowerCase().includes(q)
        if (!match) return false
      }

      return true
    })
  }, [tenders, query, categoryFilter, urgencyFilter, agencyFilter, statusFilter, now])

  const sorted = useMemo(() => {
    const rows = [...filtered]
    if (sortBy === 'deadline') {
      rows.sort((a, b) => tenderDeadline(a, now).sortTime - tenderDeadline(b, now).sortTime)
    } else if (sortBy === 'title') {
      rows.sort((a, b) => a.title.localeCompare(b.title))
    } else {
      rows.sort((a, b) => Date.parse(b.publish_at ?? '') - Date.parse(a.publish_at ?? ''))
    }
    return rows
  }, [filtered, sortBy, now])

  const shown = sorted.slice(0, visible)

  function handleRefresh() {
    setRefreshing(true)
    router.refresh()
    setTimeout(() => setRefreshing(false), 1500)
  }

  function clearAllFilters() {
    setCategoryFilter('all')
    setUrgencyFilter('all')
    setStatusFilter('all')
    setSortBy('newest')
    setAgencyFilter(null)
    setQuery('')
    setVisible(PAGE_SIZE)
  }

  const hasActiveFilters = categoryFilter !== 'all' || urgencyFilter !== 'all' || statusFilter !== 'all' || sortBy !== 'newest' || Boolean(agencyFilter) || Boolean(query)
  const maxCount = stats.topAgencies[0]?.count ?? 1

  return (
    <div>
      {/* Top agencies stay separate from the search controls. */}
      <div className="mt-3">
        {/* Top agencies leaderboard strip */}
        {!hideTopAgencies && stats.topAgencies.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 .4rem' }}>
              <p className="eyebrow" style={{ margin: 0, fontSize: 'var(--type-caption)' }}>{t(procurementMessages["TOP PROCURING AGENCIES · CLICK TO FILTER OR VISIT PROFILE"])}</p>
              {agencyFilter && (
                <button
                  type="button"
                  onClick={() => { setAgencyFilter(null); setVisible(PAGE_SIZE) }}
                  style={{
                    fontSize: 'var(--type-caption)', fontWeight: 700, color: 'var(--primary)',
                    background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  }}
                >
                  {t(procurementMessages["Clear agency filter"])}{' '}</button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '.5rem', overflowX: 'auto', paddingBottom: '.4rem' }}>
              {stats.topAgencies.map((agency, i) => {
                const isSelected = agencyFilter === agency.name
                const agencySlug = slugify(agency.name)
                return (
                  <div
                    key={agency.name}
                    className="bg-card rounded-lg shadow-sm"
                    style={{
                      minWidth: 185, maxWidth: 220, padding: '.65rem .75rem', flexShrink: 0,
                      border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                      background: isSelected ? 'rgba(13,124,95,.04)' : 'var(--bg-card)',
                      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                      transition: 'border-color .15s ease',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.35rem' }}>
                        <span style={{
                          width: 20, height: 20, borderRadius: '50%', display: 'grid', placeItems: 'center',
                          fontSize: 'var(--type-caption)', fontWeight: 700, flexShrink: 0,
                          background: isSelected || i === 0 ? 'rgba(13,124,95,.15)' : 'var(--bg-sunken)',
                          color: isSelected || i === 0 ? 'var(--primary)' : 'var(--text-tertiary)',
                        }}>
                          {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAgencyFilter(cur => (cur === agency.name ? null : agency.name))
                            setVisible(PAGE_SIZE)
                          }}
                          title={`Filter by ${agency.name}`}
                          style={{
                            fontSize: 'var(--type-caption)', fontWeight: isSelected ? 700 : 600, lineHeight: 1.3,
                            overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                            color: isSelected ? 'var(--primary)' : 'var(--text)',
                            background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1,
                          }}
                        >
                          {agency.name}
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                        <strong style={{ fontSize: 'var(--type-lead)', fontWeight: 700, letterSpacing: '-.02em', color: 'var(--text)' }}>
                          {t(procurementNumberMessage(agency.count))}
                          <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', fontWeight: 400, marginLeft: '.25rem' }}>{t(procurementMessages["notices"])}</span>
                        </strong>
                        <Link
                          href={`/procurement/agencies/${agencySlug}`}
                          title={`Open ${agency.name} dedicated page`}
                          className="text-primary"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '.15rem',
                            fontSize: 'var(--type-caption)', fontWeight: 700, textDecoration: 'none',
                          }}
                        >
                          {t(procurementMessages["Profile"])}{' '}<ExternalLink size={9} />
                        </Link>
                      </div>
                    </div>

                    <div style={{ marginTop: '.45rem' }}>
                      <div style={{ height: 4, background: 'var(--bg-sunken)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', borderRadius: 99,
                          width: `${Math.round((agency.count / maxCount) * 100)}%`,
                          background: isSelected || i === 0 ? 'var(--primary)' : i === 1 ? 'var(--accent)' : 'var(--text-tertiary)',
                        }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Agency-directory pattern: one generous search row, compact filters below. */}
      <section aria-label={t(procurementMessages["Search and filter live notices"])} className="mt-3 overflow-hidden rounded-[16px] border border-line-light bg-elevated shadow-sm">
        <div className="flex min-h-[52px] items-center gap-3 px-4 text-text-tertiary focus-within:text-accent">
          <Search size={20} className="shrink-0" aria-hidden="true" />
          <input
            type="search"
            aria-label={t(procurementMessages["Search live procurement notices"])}
            placeholder={t(procurementMessages["Search work, office, location, or reference"])}
            className="min-w-0 flex-1 border-0 bg-transparent py-3 text-base text-text outline-none placeholder:text-text-tertiary sm:text-type-copy [&::-webkit-search-cancel-button]:appearance-none"
            value={query}
            onChange={event => { setQuery(event.target.value); setVisible(PAGE_SIZE) }}
          />
          {query && (
            <button
              type="button"
              aria-label={t(procurementMessages["Clear search"])}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-transparent text-tertiary hover:bg-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => { setQuery(''); setVisible(PAGE_SIZE) }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line-light bg-[color-mix(in_srgb,var(--bg-sunken)_55%,var(--bg-elevated))] px-4 py-3 lg:grid-cols-4">
          <ProcurementFilterSelect label={t(procurementMessages["Category"])} ariaLabel={t(procurementMessages["Filter notices by category"])} value={categoryFilter} onChange={value => { setCategoryFilter(value as typeof categoryFilter); setVisible(PAGE_SIZE) }}>
            <option value="all">{t(procurementMessages["All categories"])}</option>
            <option value="works">{t(procurementMessages["Works ("])}{t(procurementNumberMessage(stats.works))})</option>
            <option value="goods">{t(procurementMessages["Goods ("])}{t(procurementNumberMessage(stats.goods))})</option>
            <option value="consultancy">{t(procurementMessages["Consultancy ("])}{t(procurementNumberMessage(stats.consultancy))})</option>
            <option value="others">{t(procurementMessages["Others ("])}{t(procurementNumberMessage(stats.others))})</option>
          </ProcurementFilterSelect>
          <ProcurementFilterSelect label={t(procurementMessages["Deadline"])} ariaLabel={t(procurementMessages["Filter notices by deadline"])} value={urgencyFilter} onChange={value => { setUrgencyFilter(value as typeof urgencyFilter); setVisible(PAGE_SIZE) }}>
            <option value="all">{t(procurementMessages["Any deadline"])}</option>
            <option value="urgent">{t(procurementMessages["Within 7 days ("])}{t(procurementNumberMessage(stats.urgent))})</option>
            <option value="soon">{t(procurementMessages["Within 30 days ("])}{t(procurementNumberMessage(stats.urgent+stats.soon))})</option>
          </ProcurementFilterSelect>
          <ProcurementFilterSelect label={t(procurementMessages["Status"])} ariaLabel={t(procurementMessages["Filter notices by status"])} value={statusFilter} onChange={value => { setStatusFilter(value); setVisible(PAGE_SIZE) }}>
            <option value="all">{t(procurementMessages["All statuses"])}</option>
            {statusOptions.map(status => <option key={status} value={status}>{t(procurementStatusMessage(status))}</option>)}
          </ProcurementFilterSelect>
          <ProcurementFilterSelect label={t(procurementMessages["Sort"])} ariaLabel={t(procurementMessages["Sort live procurement notices"])} value={sortBy} onChange={value => { setSortBy(value as typeof sortBy); setVisible(PAGE_SIZE) }}>
            <option value="newest">{t(procurementMessages["Newest first"])}</option>
            <option value="deadline">{t(procurementMessages["Deadline soonest"])}</option>
            <option value="title">{t(procurementMessages["Title A-Z"])}</option>
          </ProcurementFilterSelect>
          {hasActiveFilters && (
            <div className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line-light pt-2">
              <span className="min-w-0 text-xs text-secondary">
                {agencyFilter ? <>{t(procurementMessages["Publishing office:"])}{' '}<strong className="break-words font-semibold text-text">{agencyFilter}</strong></> : t(procurementMessages["Filters applied"])}
              </span>
              <button type="button" onClick={clearAllFilters} className="ml-auto inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-accent hover:bg-accent-light focus-visible:outline-2 focus-visible:outline-accent">
                {t(procurementMessages["Clear filters"])}{' '}<X size={14} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 text-xs leading-relaxed text-secondary" role="status">
          {t(procurementMessages["Showing"])}{' '}<strong className="font-semibold text-text">{t(procurementNumberMessage(shown.length))} {t(procurementMessages["of"])}{' '}{t(procurementNumberMessage(sorted.length))}</strong> {t(procurementMessages["matches ·"])}{' '}{complete ? t(procurementMessages['all {count} e-GP notices loaded'],{count:t(procurementNumberMessage(total))}) : t(procurementMessages['{shown} of {total} e-GP notices loaded'],{shown:t(procurementNumberMessage(tenders.length)),total:t(procurementNumberMessage(total))})}
        </span>
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
          <span className="text-type-caption text-tertiary">{t(procurementMessages["Last refreshed:"])}{' '}{formatUpdatedAt(updatedAt,locale)}</span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-busy={refreshing}
            aria-label={t(procurementMessages["Refresh procurement data"])}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-line-light bg-card px-3 text-xs font-semibold text-secondary hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-70"
          >
            <RefreshCw size={14} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? t(procurementMessages["Refreshing"]) : t(procurementMessages["Refresh"])}
          </button>
        </div>
      </div>

      {/* Tender list */}
      {!shown.length ? (
        <div className="bg-sunken rounded-lg border border-dashed border-line" style={{ marginTop: '.9rem', padding: '2rem', textAlign: 'center' }}>
          <p style={{ margin: 0, fontWeight: 600, fontSize: 'var(--type-support)' }}>{t(procurementMessages["No live notices match your current filters."])}</p>
          <p className="muted" style={{ margin: '.3rem 0 0' }}>{t(procurementMessages["Try clearing filters or using a broader keyword."])}</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="outline-button"
              style={{ marginTop: '.75rem', fontSize: 'var(--type-caption)' }}
            >
              {t(procurementMessages["Reset filters"])}{' '}</button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-[.55rem] mt-[.8rem]">
          {shown.map(tender => {
            const info = tenderDeadline(tender, now)
            const { urgent, soon } = info
            const borderColor = urgent ? 'rgba(220,38,38,.35)' : soon ? 'rgba(217,119,6,.3)' : 'var(--border-light)'
            const agencySlug = egpAgencySlug(tender.office_name, tender.office_code)
            return (
              <article
                key={tender.id}
                className="bg-card rounded-lg shadow-sm live-tender-card"
                style={{
                  border: `1px solid ${borderColor}`,
                }}
              >
                <div className="min-w-0">
                  <div className="live-tender-card-heading">
                    <button
                      type="button"
                      onClick={() => setSelectedId(tender.id)}
                      className="text-primary live-tender-title"
                      aria-label={t(procurementMessages['Open tender details: {title}'],{title:tender.title})}
                    >
                      {tender.title}
                    </button>
                    <div className="live-tender-deadline">
                      <DeadlinePill info={info} />
                      {tender.deadline && <span className="text-tertiary">{t(procurementDateMessage(tender.deadline))}</span>}
                    </div>
                  </div>
                  <div className="live-tender-office-line">
                    <Link
                      href={`/procurement/agencies/${agencySlug}`}
                      title={`View ${tender.office_name} profile`}
                      className="live-tender-agency"
                    >
                      <Building2 size={13} className="text-primary" />
                      <span>{tender.office_name}</span>
                    </Link>
                    {tender.location && (
                      <span className="inline-flex items-center gap-[.25rem] text-text-tertiary text-type-caption">
                        <MapPin size={12} /> {tender.location}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-[.3rem] mt-[.55rem]">
                    <CategoryBadge category={tender.category_name || tender.category} />
                    {tender.status && <span className="live-tender-status">{t(procurementStatusMessage(tender.status))}</span>}
                    {tender.method && (
                      <span className="live-tender-method">{tender.method}</span>
                    )}
                    {tender.reference && <span className="live-tender-reference">{t(procurementMessages["Ref"])}{' '}{tender.reference}</span>}
                  </div>
                </div>
              </article>
            )
          })}
          {visible < filtered.length && (
            <button onClick={() => setVisible(count => count + PAGE_SIZE)} className="outline-button" style={{ marginTop: '.5rem', width: '100%', justifyContent: 'center' }}>
              {t(procurementMessages['Show more ({count} remaining)'],{count:t(procurementNumberMessage(filtered.length-visible))})}{' '}</button>
          )}
        </div>
      )}
      {selectedId && <TenderDetailsDialog id={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  )
}

function TenderDetailsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { t, locale } = useLanguage()
  const [detail, setDetail] = useState<EgpTenderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    setDetail(null)
    fetch(`/api/egp/tenders/${encodeURIComponent(id)}`)
      .then(response => {
        if (!response.ok) throw new Error('Tender detail request failed')
        return response.json() as Promise<EgpTenderDetail>
      })
      .then(data => { if (active) setDetail(data) })
      .catch(() => { if (active) setError(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  useEscapeScrollLock(true, onClose)

  const sourceUrl = egpProjectUrl(id)

  return (
    <div onMouseDown={event => { if (event.target === event.currentTarget) onClose() }} style={{ position: 'fixed', inset: 0, zIndex: 120, background: 'rgba(8, 15, 25, .58)', display: 'flex', justifyContent: 'flex-end', backdropFilter: 'blur(3px)' }}>
      <aside role="dialog" aria-modal="true" aria-labelledby="egp-detail-title" style={{ width: 'min(760px, 100%)', height: '100%', overflowY: 'auto', background: 'var(--bg-elevated)', color: 'var(--text-primary)', padding: 'clamp(1.1rem, 4vw, 2rem)', boxShadow: 'var(--shadow-lg)' }}>
        <button type="button" onClick={onClose} aria-label={t(procurementMessages["Close tender details"])} className="drawer-close" style={{ position: 'sticky', float: 'right', top: '.25rem', zIndex: 2 }}><X size={19} /></button>
        {loading && <div style={{ minHeight: '55vh', display: 'grid', placeContent: 'center', textAlign: 'center', gap: '.75rem' }}><LoaderCircle size={25} className="text-primary" style={{ margin: 'auto', animation: 'spin 1s linear infinite' }} /><p className="muted" style={{ margin: 0 }}>{t(procurementMessages["Loading the full tender record..."])}</p></div>}
        {error && !loading && <div style={{ paddingTop: '3rem' }}><p className="eyebrow">{t(procurementMessages["E-GP RECORD"])}</p><h2 id="egp-detail-title">{t(procurementMessages["Tender details unavailable"])}</h2><p className="muted">{t(procurementMessages["The detail service did not return a record. You can still open the official e-GP page."])}</p><a className="text-primary" href={sourceUrl} target="_blank" rel="noreferrer">{t(procurementMessages["Open official record"])}{' '}<ExternalLink size={13} /></a></div>}
        {detail && !loading && <TenderDetailContent detail={detail} sourceUrl={sourceUrl} />}
      </aside>
    </div>
  )
}

function TenderDetailContent({ detail, sourceUrl }: { detail: EgpTenderDetail; sourceUrl: string }) {
  const {t,locale}=useLanguage()
  const fields = [
    ['Procuring entity', detail.office_name],
    ['Entity address', detail.office_address],
    ['Reference number', detail.reference],
    ['Category', detail.category_name || detail.category],
    ['Procurement method', detail.method],
    ['Contract type', detail.contract_type_name],
    ['Fiscal year', detail.fiscal_year],
    ['Project type', detail.project_type],
    ['Submission format', detail.envelope_mode],
    ['Current status', detail.status],
    ['Opening stage', detail.opening_stage],
  ].filter(([, value]) => Boolean(value)) as [string, string][]

  return (
    <>
      <p className="eyebrow" style={{ marginTop: '.5rem' }}><LocalizedText message={procurementMessages["LIVE E-GP TENDER RECORD"]}/></p>
      <h2 id="egp-detail-title" style={{ clear: 'both', fontFamily: 'var(--font-serif)', fontSize: 'var(--type-title-md)', lineHeight: 1.2, fontWeight: 500, margin: '.35rem 0 .55rem' }}>{detail.title}</h2>
      {detail.location && <p className="drawer-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '.3rem' }}><MapPin size={14} />{detail.location}</p>}
      <a href={sourceUrl} target="_blank" rel="noreferrer" className="outline-button" style={{ textDecoration: 'none', fontSize: 'var(--type-label)', margin: '.2rem 0 1rem' }}>
        <LocalizedText message={procurementMessages["Open official e-GP record"]}/>{' '}<ExternalLink size={12} />
      </a>

      <section style={{ marginTop: '.75rem' }}>
        <h3 className="checklist-title"><LocalizedText message={procurementMessages["Tender information"]}/></h3>
        <div className="grid-2" style={{ gap: '.3rem .9rem' }}>
          {fields.map(([label, value]) => <DetailValue key={label} label={label} value={value} />)}
          <DetailValue label="Published" value={t(procurementDateMessage(detail.publish_at))} />
          <DetailValue label="Pre-bid meeting" value={detail.prebid_at ? t(procurementDateMessage(detail.prebid_at)) : null} />
          <DetailValue label="Bid submission deadline" value={t(procurementDateMessage(detail.deadline))} />
          <DetailValue label="Bid opening" value={t(procurementDateMessage(detail.opens_at))} />
          <DetailValue label="Financial opening" value={detail.financial_opens_at ? t(procurementDateMessage(detail.financial_opens_at)) : null} />
        </div>
      </section>

      {detail.description && <section style={{ marginTop: '1.1rem' }}><h3 className="checklist-title"><LocalizedText message={procurementMessages["Description"]}/></h3><p className="muted" style={{ fontSize: 'var(--type-label)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{detail.description}</p></section>}

      {detail.price_schedule?.items?.length ? (
        <section style={{ marginTop: '1.1rem' }}>
          <h3 className="checklist-title"><LocalizedText message={procurementMessages["Price schedule / bill of quantities"]}/></h3>
          <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.2rem 0 .6rem' }}>
            {detail.price_schedule.kind || 'Schedule'}{detail.price_schedule.currency ? ` · ${detail.price_schedule.currency}` : ''}{detail.price_schedule.vat_percent ? ` · VAT ${detail.price_schedule.vat_percent}%` : ''}
          </p>
          <div style={{ overflowX: 'auto', border: '1px solid var(--border-light)', borderRadius: 10 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--type-caption)', minWidth: 540 }}>
              <thead><tr style={{ background: 'var(--bg-sunken)', textAlign: 'left' }}>{['Item', 'Description', 'Quantity', 'Unit', 'Rate'].map(label => <th key={label} style={{ padding: '.55rem', borderBottom: '1px solid var(--border-light)' }}>{t(procurementMessage(label))}</th>)}</tr></thead>
              <tbody>{detail.price_schedule.items.map(item => <tr key={item.id}>
                <td style={{ padding: '.55rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-light)', whiteSpace: 'nowrap' }}>{item.number}</td>
                <td style={{ padding: '.55rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-light)', minWidth: 220 }}>{item.description}{item.section && <span className="text-tertiary" style={{ display: 'block', marginTop: '.15rem' }}>{item.section}</span>}</td>
                <td style={{ padding: '.55rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-light)', whiteSpace: 'nowrap' }}>{item.quantity || '-'}</td>
                <td style={{ padding: '.55rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-light)' }}>{item.unit || '-'}</td>
                <td style={{ padding: '.55rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-light)', whiteSpace: 'nowrap' }}>{item.fixed_rate || '-'}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>
      ) : null}

      {detail.amendments?.length ? <section style={{ marginTop: '1.1rem' }}><h3 className="checklist-title"><LocalizedText message={procurementMessages["Amendments ("]}/>{localizeDigits(detail.amendments.length,locale)})</h3><div style={{ display: 'grid', gap: '.5rem' }}>{detail.amendments.map((amendment, index) => <AmendmentCard key={amendment.id || index} amendment={amendment} index={index} />)}</div></section> : null}

      {detail.cancellation_note && <section style={{ marginTop: '1rem' }}><h3 className="checklist-title"><LocalizedText message={procurementMessages["Cancellation notice"]}/></h3><p className="muted" style={{ fontSize: 'var(--type-label)', lineHeight: 1.6 }}>{detail.cancellation_note}</p></section>}

      <section style={{ marginTop: '1.1rem' }}>
        <h3 className="checklist-title"><LocalizedText message={procurementMessages["Documents ("]}/>{localizeDigits(detail.documents?.length||0,locale)})</h3>
        {detail.documents?.length ? <div style={{ display: 'grid', gap: '.45rem' }}>{detail.documents.map(document => <DocumentLink key={document.id} document={document} />)}</div> : <p className="muted" style={{ fontSize: 'var(--type-label)' }}><LocalizedText message={procurementMessages["No public documents were listed in the detail record."]}/></p>}
      </section>
      <p className="text-tertiary" style={{ marginTop: '1rem', fontSize: 'var(--type-caption)' }}><LocalizedText message={procurementMessages["Official e-GP data. Dates are displayed in Nepal time (NPT); the e-GP record is authoritative."]}/></p>
    </>
  )
}

function DetailValue({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return <div className="drawer-stat" style={{ display: 'block', padding: '.55rem 0' }}><span style={{ display: 'block', fontSize: 'var(--type-caption)' }}><LocalizedText message={procurementMessage(label)}/></span><strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.16rem', overflowWrap: 'anywhere' }}>{value}</strong></div>
}

function AmendmentCard({ amendment, index }: { amendment: EgpAmendment; index: number }) {
  const label = amendment.amendment_number ? `Amendment ${amendment.amendment_number}` : `Amendment ${index + 1}`
  return <div className="bg-sunken rounded-lg" style={{ padding: '.7rem .8rem' }}><strong style={{ fontSize: 'var(--type-label)' }}>{amendment.title || label}</strong>{amendment.description && <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.25rem 0 0', lineHeight: 1.5 }}>{amendment.description}</p>}{amendment.reason && <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.25rem 0 0' }}><LocalizedText message={procurementMessages["Reason:"]}/>{' '}{amendment.reason}</p>}<p className="text-tertiary" style={{ fontSize: 'var(--type-caption)', margin: '.25rem 0 0' }}><LocalizedText message={procurementDateMessage(amendment.publish_at || amendment.created_at)}/></p></div>
}

function DocumentLink({ document }: { document: EgpDocument }) {
  const rawUrl = typeof document.url === 'string' ? document.url.trim() : ''
  const href = rawUrl
    ? /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://bolpatra.gov.np${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
    : null
  const docTitle = document.title || document.kind || 'Procurement document'
  if (!href) {
    return (
      <div className="bg-sunken rounded-lg" style={{ display: 'flex', alignItems: 'center', gap: '.55rem', padding: '.65rem .75rem', opacity: .75 }}>
        <FileText size={15} className="text-tertiary" />
        <span style={{ minWidth: 0, flex: 1 }}>
          <strong className="text-secondary" style={{ display: 'block', fontSize: 'var(--type-label)' }}>{docTitle}</strong>
          <small className="text-tertiary"><LocalizedText message={procurementMessages["File link not provided by the e-GP source"]}/></small>
        </span>
      </div>
    )
  }
  return (
    <a
      href={href}
      data-doc="true"
      data-title={docTitle}
      target="_blank"
      rel="noreferrer"
      className="bg-sunken rounded-lg"
      style={{ display: 'flex', alignItems: 'center', gap: '.55rem', padding: '.65rem .75rem', textDecoration: 'none' }}
    >
      <FileText size={15} className="text-primary" />
      <span style={{ minWidth: 0, flex: 1 }}>
        <strong className="text-primary" style={{ display: 'block', fontSize: 'var(--type-label)' }}>{document.title || document.kind}</strong>
        <small className="text-tertiary">{document.kind}{document.size ? ` · ${(document.size / 1024 / 1024).toFixed(1)} MB` : ''}</small>
      </span>
      <ExternalLink size={12} className="text-tertiary" />
    </a>
  )
}

function EventList({ title, items, empty, notices = false }: { title: string; items: (EgpEvent | EgpNotice)[]; empty: string; notices?: boolean }) {
  return (
    <section className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
      <p className="eyebrow" style={{ margin: 0 }}>{title}</p>
      {items.length ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem', marginTop: '.7rem' }}>
          {items.slice(0, 5).map(item => (
            <div key={item.id} style={{ borderTop: '1px solid var(--border)', paddingTop: '.55rem' }}>
              <a href={egpEventUrl(item.href)} target="_blank" rel="noreferrer" className="text-primary" style={{ fontSize: 'var(--type-label)', fontWeight: 650, lineHeight: 1.45 }}>
                {item.title} <ExternalLink size={10} style={{ display: 'inline', verticalAlign: 'middle' }} />
              </a>
              <p className="text-secondary" style={{ fontSize: 'var(--type-caption)', margin: '.2rem 0 0' }}>
                {notices ? (item as EgpNotice).kind : (item as EgpEvent).kind} · <LocalizedText message={procurementDateMessage(item.at)}/> · {item.office_name}
              </p>
            </div>
          ))}
        </div>
      ) : <p className="muted" style={{ fontSize: 'var(--type-label)', margin: '.7rem 0 0' }}>{empty}</p>}
    </section>
  )
}

export function ProcurementHighlights({ events, notices }: { events: EgpEvent[]; notices: EgpNotice[] }) {
  const { t, locale } = useLanguage()
  return (
    <div className="grid-2" style={{ marginTop: '.75rem', marginBottom: '.75rem' }}>
      <EventList title={t(procurementMessages["UPCOMING DEADLINES AND OPENINGS"])} items={events} empty={t(procurementMessages["No upcoming dates were returned by e-GP."])} />
      <EventList title={t(procurementMessages["RECENT ADDENDA AND NOTICES"])} items={notices} empty={t(procurementMessages["No recent notices were returned by e-GP."])} notices />
    </div>
  )
}
