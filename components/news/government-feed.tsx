'use client'

import { ContentDate, useContentLanguage } from '@/components/content-language'
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { localizeDigits } from '@/lib/i18n'
import { ArrowDown, ArrowUpRight, FileText, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react'
import {
  formatNepalGovDate,
  isNepaliText,
  nepalGovThumbnailUrl,
  type NepalGovSearchResult,
  type NepalGovUpdate,
  type NepalGovUpdatesResponse,
} from '@/lib/nepal-gov-updates'

type Props = { initial: NepalGovUpdatesResponse; initiallyUnavailable: boolean }
type SortMode = 'newest' | 'oldest' | 'liked' | 'title'
type DateWindow = 'all' | '7' | '30'

const TOPIC_RULES: Array<[string, RegExp]> = [
  ['Economy', /econom|budget|tax|revenue|price|trade|industry|investment|finance|bank|रूपैयाँ|अर्थ|बजेट|राजस्व|कर/iu],
  ['Infrastructure', /road|highway|bridge|building|hydropower|electric|airport|rail|construction|infrastructure|सडक|पुल|विद्युत|निर्माण/iu],
  ['Health', /health|hospital|medicine|medical|vaccine|स्वास्थ्य|अस्पताल|औषधि/iu],
  ['Education', /education|school|university|student|शिक्षा|विद्यालय|विश्वविद्यालय|विद्यार्थी/iu],
  ['Environment', /environment|climate|forest|wildlife|pollution|weather|वातावरण|जलवायु|वन|मौसम/iu],
  ['Public services', /service|citizen|license|passport|online|digital|सेवा|नागरिक|राहदानी|अनलाइन/iu],
  ['Governance', /government|ministry|cabinet|policy|law|committee|सरकार|मन्त्रालय|नीति|कानून|समिति/iu],
]

function departmentOf(item: NepalGovUpdate) {
  return item.author?.departmentUnit?.name || item.author?.department || 'Government of Nepal'
}

function tagNames(item: NepalGovUpdate): string[] {
  const labelFrom = (value: unknown, depth = 0): string | null => {
    if (typeof value === 'string') return value.trim() || null
    if (!value || typeof value !== 'object' || depth > 2) return null
    const record = value as Record<string, unknown>
    for (const key of ['name', 'label', 'title', 'tag', 'value', 'category']) {
      const label = labelFrom(record[key], depth + 1)
      if (label) return label
    }
    return null
  }
  if (!Array.isArray(item.tags)) return []
  return item.tags.map(value => labelFrom(value)).filter((value): value is string => Boolean(value))
}

function topicsOf(item: NepalGovUpdate) {
  const tags = tagNames(item)
  if (tags.length) return tags
  const text = `${item.title} ${item.content.slice(0, 1400)}`
  return TOPIC_RULES.filter(([, pattern]) => pattern.test(text)).map(([topic]) => topic)
}

export function GovernmentUpdatesFeed({ initial, initiallyUnavailable }: Props) {
  const { contentT, locale, display, t } = useContentLanguage()
  const [items, setItems] = useState(initial.items)
  const [knownDepartments, setKnownDepartments] = useState(() => [...new Set(initial.items.map(departmentOf).filter(value => value !== 'Government of Nepal'))])
  const [cursor, setCursor] = useState(initial.nextCursor)
  const [department, setDepartment] = useState('')
  const [sort, setSort] = useState<SortMode>('newest')
  const [dateWindow, setDateWindow] = useState<DateWindow>('all')
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<NepalGovSearchResult[] | null>(null)
  const [searchSort, setSearchSort] = useState<'relevance' | 'title'>('relevance')
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [autoLoad, setAutoLoad] = useState(true)
  const [appendError, setAppendError] = useState(false)
  const loadMoreRef = useRef<HTMLButtonElement>(null)
  const busyRef = useRef(false)
  const requestVersion = useRef(0)
  const [error, setError] = useState(initiallyUnavailable ? 'The official feed is temporarily unavailable. Please try again.' : '')
  const departments = useMemo(() => [...new Set([...knownDepartments, ...items.map(departmentOf).filter(value => value !== 'Government of Nepal')])].sort((a, b) => a.localeCompare(b)), [items, knownDepartments])
  const categories = useMemo(() => [...new Set(items.flatMap(topicsOf).filter((value): value is string => typeof value === 'string' && Boolean(value.trim())))].sort((a, b) => a.localeCompare(b)), [items])
  const visibleItems = useMemo(() => {
    const cutoff = dateWindow === 'all' ? 0 : Date.now() - Number(dateWindow) * 86400000
    const filtered = items.filter(item => (!category || topicsOf(item).includes(category)) && (!cutoff || new Date(item.createdAt).getTime() >= cutoff))
    return [...filtered].sort((a, b) => {
      if (sort === 'liked') return b.likes.length - a.likes.length || Date.parse(b.createdAt) - Date.parse(a.createdAt)
      if (sort === 'oldest') return Date.parse(a.createdAt) - Date.parse(b.createdAt)
      if (sort === 'title') return a.title.localeCompare(b.title)
      return Date.parse(b.createdAt) - Date.parse(a.createdAt)
    })
  }, [items, sort, category, dateWindow])
  const visibleSearchResults = useMemo(() => searchSort === 'title' && searchResults
    ? [...searchResults].sort((a, b) => a.title.localeCompare(b.title))
    : searchResults, [searchResults, searchSort])

  const loadFeed = useCallback(async (nextDepartment = department, append = false, refresh = false) => {
    if (append && (!cursor || busyRef.current)) return
    const version = ++requestVersion.current
    busyRef.current = true
    setBusy(true); setLoadingMore(append); setError(''); setAppendError(false)
    try {
      const params = new URLSearchParams()
      if (nextDepartment) params.set('department', nextDepartment)
      if (append && cursor) params.set('cursor', cursor)
      if (refresh) params.set('refresh', '1')
      const response = await fetch(`/api/government-updates?${params}`, refresh ? { cache: 'no-store' } : undefined)
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not load the feed.')
      if (version !== requestVersion.current) return
      const result = payload as NepalGovUpdatesResponse
      setKnownDepartments(current => [...new Set([...current, ...result.items.map(departmentOf).filter(value => value !== 'Government of Nepal')])])
      setItems(current => {
        const seen = new Set<string>()
        return [...(append ? current : []), ...result.items].filter(item => {
          if (seen.has(item.id)) return false
          seen.add(item.id)
          return true
        })
      })
      setCursor(append && result.nextCursor === cursor ? null : result.nextCursor)
      setSearchResults(null)
    } catch (cause) {
      if (version === requestVersion.current) {
        setError(cause instanceof Error ? cause.message : 'Could not load the feed.')
        setAppendError(append)
      }
    } finally {
      if (version === requestVersion.current) {
        busyRef.current = false
        setBusy(false); setLoadingMore(false)
      }
    }
  }, [cursor, department])

  // Auto-append only the chronological feed. Other local filters/sorts retain
  // explicit pagination to avoid continuously fetching or rearranging results.
  const canAutoLoad = !searchResults && !category && dateWindow === 'all' && sort === 'newest'
  useEffect(() => {
    const button = loadMoreRef.current
    if (!autoLoad || !canAutoLoad || !cursor || busy || error || !button || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect()
        void loadFeed(department, true)
      }
    }, { rootMargin: '0px 0px 320px 0px' })
    observer.observe(button)
    return () => observer.disconnect()
  }, [autoLoad, canAutoLoad, cursor, busy, error, department, loadFeed])
  async function submitSearch(event: FormEvent) {
    event.preventDefault()
    if (busyRef.current) return
    if (!query.trim()) { setSearchResults(null); return }
    const version = ++requestVersion.current
    busyRef.current = true
    setBusy(true); setError(''); setAppendError(false)
    try {
      const response = await fetch(`/api/government-updates?q=${encodeURIComponent(query.trim())}`)
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Search is temporarily unavailable.')
      if (version === requestVersion.current) setSearchResults(payload.updates as NepalGovSearchResult[])
    } catch (cause) { if (version === requestVersion.current) setError(cause instanceof Error ? cause.message : 'Search is temporarily unavailable.') }
    finally { if (version === requestVersion.current) { busyRef.current = false; setBusy(false) } }
  }

  return (
    <section className="gov-feed" aria-label={contentT("Government updates feed")}>
      <div className="gov-feed-tools">
        <form className="gov-search" onSubmit={submitSearch}>
          <Search size={17} aria-hidden="true" />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={contentT("Search updates in Nepali or English")} aria-label={contentT("Search government updates")} />
          {query && <button type="button" className="gov-search-clear" aria-label={contentT("Clear search")} onClick={() => { setQuery(''); setSearchResults(null) }}><X size={15} /></button>}
          <button type="submit" disabled={busy}>{contentT("Search")}</button>
        </form>
        <label className="gov-department-filter"><SlidersHorizontal size={15} /><span className="sr-only">{t({ en: 'Filter by department', ne: 'विभागअनुसार छान्नुहोस्' })}</span>
          <select id="gov-department-select" value={department} onChange={event => { const value = event.target.value; setDepartment(value); void loadFeed(value) }}>
            <option value="">{contentT("All departments")}</option>
            {departments.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="gov-department-filter"><span className="sr-only">{t({ en: 'Filter by topic', ne: 'विषयअनुसार छान्नुहोस्' })}</span><select id="gov-topic-select" value={category} onChange={event => setCategory(event.target.value)}><option value="">{contentT("All topics")}</option>{categories.map(value => <option key={value} value={value}>{display(value)}</option>)}</select></label>
        <label className="gov-department-filter"><span className="sr-only">{t({ en: 'Filter by date', ne: 'मितिअनुसार छान्नुहोस्' })}</span><select id="gov-date-select" value={dateWindow} onChange={event => setDateWindow(event.target.value as DateWindow)}><option value="all">{contentT("Any time")}</option><option value="7">{contentT("Past 7 days")}</option><option value="30">{contentT("Past 30 days")}</option></select></label>
        <button type="button" className="gov-refresh-btn" disabled={busy} onClick={() => { setQuery(''); setSearchResults(null); void loadFeed(department, false, true) }}>
          <RefreshCw size={15} className={busy ? 'is-spinning' : ''} /> {busy ? contentT("Refreshing…") : contentT("Refresh")}
        </button>
      </div>

      <p className="[margin:.5rem_0_0] text-text-tertiary text-type-caption">{contentT("Topics use portal tags when available; otherwise, they are inferred from the update text.")}</p>

      <div className="gov-feed-heading"><div><span className="eyebrow">{contentT("PORTAL FEED")}</span><h2>{searchResults ? contentT("Search results") : contentT("Recent publications")}</h2><p>{searchResults ? t({ en: '{count} matches for “{query}”', ne: '“{query}” सँग {count} नतिजा मिले' }, { count: localizeDigits(searchResults.length, locale), query: query.trim() }) : t({ en: '{shown} shown from {loaded} loaded', ne: 'लोड गरिएका {loaded} मध्ये {shown} देखाइएका' }, { shown: localizeDigits(visibleItems.length, locale), loaded: localizeDigits(items.length, locale) })}</p></div>
        {searchResults ? <div className="gov-feed-sort"><label htmlFor="gov-search-sort">{contentT("Sort by")}</label><select id="gov-search-sort" value={searchSort} onChange={event => setSearchSort(event.target.value as 'relevance' | 'title')}><option value="relevance">{contentT("Best match")}</option><option value="title">{contentT("Title A–Z")}</option></select></div> : <div className="gov-feed-sort"><label htmlFor="gov-sort">{contentT("Sort by")}</label><select id="gov-sort" value={sort} onChange={event => setSort(event.target.value as SortMode)}><option value="newest">{contentT("Newest first")}</option><option value="oldest">{contentT("Oldest first")}</option><option value="liked">{contentT("Most liked")}</option><option value="title">{contentT("Title A–Z")}</option></select></div>}
      </div>

      {(category || dateWindow !== 'all' || department) && !searchResults && <div className="gov-active-filters"><span>{contentT("Filtered view")}</span>{department && <button onClick={() => { setDepartment(''); void loadFeed('') }}>{department} <X size={12} /></button>}{category && <button onClick={() => setCategory('')}>{display(category)} <X size={12} /></button>}{dateWindow !== 'all' && <button onClick={() => setDateWindow('all')}>{contentT("Past")} {localizeDigits(dateWindow, locale)} {contentT("days")} <X size={12} /></button>}<button className="gov-clear-filters" onClick={() => { setCategory(''); setDateWindow('all'); if (department) { setDepartment(''); void loadFeed('') } }}>{contentT("Clear all")}</button></div>}

      {error && !appendError && <div className="gov-feed-message" role="status">{display(error)}<button onClick={() => void loadFeed()}>{contentT("Retry")}</button></div>}
      {busy && !loadingMore && <p className="[padding:.7rem_0] text-text-tertiary text-type-support" role="status">{contentT("Loading government updates…")}</p>}
      {!busy && visibleSearchResults && visibleSearchResults.length === 0 && <div className="gov-empty">{contentT("No matching updates were found. Try a different phrase.")}</div>}
      {!busy && visibleSearchResults && visibleSearchResults.length > 0 && (
        <div className="gov-update-list">
          {visibleSearchResults.map(result => (
            <Link className="gov-search-result text-text no-underline" key={result.id} href={`/news/${encodeURIComponent(result.id)}`} aria-labelledby={`search-title-${result.id}`}>
              <div>
                <span className="gov-tag">{contentT("Search match")}</span>
                <h3 id={`search-title-${result.id}`} lang={isNepaliText(result.title) ? 'ne' : 'en'}>{result.title}</h3>
                <p lang={isNepaliText(result.description) ? 'ne' : 'en'}>{result.description}</p>
              </div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
      {!busy && !searchResults && visibleItems.length === 0 && <div className="gov-empty">{contentT("No updates are available for this department right now.")}</div>}
      {!searchResults && <div className="gov-update-list">{visibleItems.map(item => {
        const titleLang = isNepaliText(item.title) ? 'ne' : 'en'
        const summary = item.content.replace(/\s+/g, ' ').trim().slice(0, 300)
        return (
          <Link className="gov-update-card text-text no-underline" key={item.id} href={`/news/${encodeURIComponent(item.id)}`} aria-labelledby={`update-title-${item.id}`}>
            {item.thumbnailFilename && <span className="gov-update-image"><img src={nepalGovThumbnailUrl(item.id)} alt="" loading="lazy" /></span>}
            <div className="flex-1 min-w-0">
              <div className="gov-update-meta">
                <span className="gov-tag">{departmentOf(item) === 'Government of Nepal' ? contentT('Government of Nepal') : departmentOf(item)}</span>
                <time dateTime={item.updatedAt || item.createdAt}><ContentDate iso={item.updatedAt || item.createdAt} fallback={formatNepalGovDate(item.updatedAt || item.createdAt)} /></time>
              </div>
              <h3 id={`update-title-${item.id}`} className="font-bold" lang={titleLang}>{item.title}</h3>
              {summary && <p className="gov-update-summary" lang={isNepaliText(summary) ? 'ne' : 'en'}>{summary}{item.content.length > summary.length ? '…' : ''}</p>}
              <div className="gov-update-footer">
                <span>{item.attachments.length > 0 && <><FileText size={14} aria-hidden="true" /> {localizeDigits(item.attachments.length, locale)} {item.attachments.length === 1 ? contentT("attachment") : contentT("attachments")}</>}</span>
                <div><span className="gov-card-open-hint">{contentT("Read update")} <ArrowUpRight size={13} aria-hidden="true" /></span></div>
              </div>
            </div>
          </Link>
        )
      })}</div>}
      {!searchResults && cursor && <div className="flex flex-wrap items-center justify-center gap-3 py-3">
        {appendError && <p className="w-full text-center text-type-support text-text-secondary" role="status">{display(error)}</p>}
        <button ref={loadMoreRef} className="gov-load-more" disabled={busy} onClick={() => void loadFeed(department, true)}>{busy ? contentT("Loading…") : <>{contentT("Load more")} <ArrowDown size={15} /></>}</button>
        {canAutoLoad && <button type="button" className="text-type-caption text-text-secondary underline underline-offset-2 hover:text-accent" onClick={() => setAutoLoad(value => !value)}>
          {autoLoad ? t({ en: 'Pause automatic loading', ne: 'स्वतः लोड हुने क्रम रोक्नुहोस्' }) : t({ en: 'Resume automatic loading', ne: 'स्वतः लोड हुने क्रम जारी राख्नुहोस्' })}
        </button>}
      </div>}
      {searchResults && <button className="gov-back-feed" onClick={() => { setSearchResults(null); setQuery('') }}>{contentT("Back to recent updates")}</button>}
    </section>
  )
}
