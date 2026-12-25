'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import {
  ArrowUpRight, BookOpen, Building2, ChevronRight, Clock, Compass,
  Database, FileText, Flag, Landmark, Layers, MapPin, Search,
  TrendingUp, Users, X,
} from 'lucide-react'
import { companies, projects, companySlug, projectSlug, sources } from '@/lib/data'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import { FEDERAL_AGENCIES, generateProvincialAgencies } from '@/lib/government-agencies'
import { SITE_PAGES } from '@/lib/site-pages'
import {
  expandQuerySynonyms,
  normalizeSearchText,
  prepareSearchFields,
  rankPreparedFields,
  type PreparedSearchField,
} from '@/lib/search-ranking'

type Kind =
  | 'page'
  | 'leader'
  | 'party'
  | 'agency'
  | 'province'
  | 'district'
  | 'palika'
  | 'stock'
  | 'company'
  | 'project'
  | 'blog'
  | 'dataset'
  | 'source'

type FilterKind = Kind | 'all'

type Hit = {
  id: string
  kind: Kind
  label: string
  sub: string
  href: string
  terms?: string
  external?: boolean
  stock?: { price: string; change: string; turnover: string; positive: boolean }
}

type PreparedHit = {
  hit: Hit
  fields: PreparedSearchField[]
}

const RECENT_KEY = 'drishti:recent-searches:v1'
const MAX_RECENT = 6

const KIND_ICON: Record<Kind, React.ReactNode> = {
  page:     <Layers     size={13} />,
  leader:   <Users      size={13} />,
  party:    <Flag       size={13} />,
  agency:   <Landmark   size={13} />,
  province: <Landmark   size={13} />,
  district: <MapPin     size={13} />,
  palika:   <MapPin     size={13} />,
  stock:    <TrendingUp size={13} />,
  company:  <Building2  size={13} />,
  project:  <Compass    size={13} />,
  blog:     <BookOpen   size={13} />,
  dataset:  <Database   size={13} />,
  source:   <FileText   size={13} />,
}

const KIND_LABEL: Record<Kind, string> = {
  page:     'Page',
  leader:   'Leader',
  party:    'Party',
  agency:   'Agency',
  province: 'Province',
  district: 'District',
  palika:   'Local unit',
  stock:    'NEPSE',
  company:  'Company',
  project:  'Project',
  blog:     'Blog',
  dataset:  'Dataset',
  source:   'Source',
}

const KIND_PLURAL: Record<Kind, string> = {
  page:     'Pages',
  leader:   'Leaders',
  party:    'Parties',
  agency:   'Agencies',
  province: 'Provinces',
  district: 'Districts',
  palika:   'Local units',
  stock:    'Stocks',
  company:  'Companies',
  project:  'Projects',
  blog:     'Blog guides',
  dataset:  'Datasets',
  source:   'Sources',
}

const BENTO_WIDE_KINDS = new Set<Kind>(['page', 'agency', 'leader', 'project', 'blog', 'dataset', 'source'])

const KIND_INTENT_TERMS: Partial<Record<Kind, string[]>> = {
  page:     ['page', 'pages', 'section', 'directory', 'overview', 'dashboard', 'map', 'atlas', 'tracker', 'calendar', 'hierarchy', 'organogram', 'org chart', 'structure', 'chart', 'charts', 'graph', 'graphs', 'power map', 'diagram'],
  leader:   ['leader', 'leaders', 'politician', 'mp', 'mayor', 'chair', 'minister', 'representative', 'elected'],
  party:    ['party', 'parties', 'political party'],
  agency:   ['agency', 'agencies', 'government', 'ministry', 'ministries', 'department', 'office', 'authority', 'dao', 'dpo', 'cdo'],
  province: ['province', 'provinces'],
  district: ['district', 'districts'],
  palika:   ['municipality', 'municipalities', 'metropolitan', 'palika', 'ward', 'local unit', 'rural municipality'],
  stock:    ['stock', 'stocks', 'share', 'shares', 'scrip', 'ticker', 'nepse', 'listed security'],
  company:  ['company', 'companies', 'firm', 'firms', 'business', 'businesses'],
  project:  ['project', 'projects', 'procurement', 'contract', 'contracts', 'development project'],
  blog:     ['blog', 'article', 'articles', 'guide', 'guides', 'explainer'],
  dataset:  ['dataset', 'datasets', 'data', 'csv', 'statistics'],
  source:   ['source', 'sources', 'publisher', 'publishers', 'data source'],
}

const TABS: { key: FilterKind; label: string }[] = [
  { key: 'all',      label: 'All' },
  { key: 'page',     label: 'Pages' },
  { key: 'leader',   label: 'Leaders' },
  { key: 'party',    label: 'Parties' },
  { key: 'agency',   label: 'Agencies' },
  { key: 'province', label: 'Provinces' },
  { key: 'district', label: 'Districts' },
  { key: 'palika',   label: 'Local units' },
  { key: 'stock',    label: 'Stocks' },
  { key: 'company',  label: 'Companies' },
  { key: 'project',  label: 'Projects' },
  { key: 'blog',     label: 'Blog' },
  { key: 'dataset',  label: 'Datasets' },
  { key: 'source',   label: 'Sources' },
]

const SUGGESTIONS: { label: string; kind: Kind | 'query' }[] = [
  { label: 'organogram', kind: 'page'     },
  { label: 'hierarchy',  kind: 'page'     },
  { label: 'map',        kind: 'page'     },
  { label: 'economy',    kind: 'page'     },
  { label: 'Kathmandu',  kind: 'district' },
  { label: 'NABIL',      kind: 'stock'    },
  { label: 'RSP',        kind: 'party'    },
  { label: 'DAO',        kind: 'agency'   },
  { label: 'NEA',        kind: 'company'  },
  { label: 'bills',      kind: 'page'     },
]

const QUICK_PAGES = [
  { title: 'National map',  desc: '2D & 3D atlas, wards and layers', href: '/map' },
  { title: 'Economy',       desc: 'GDP, inflation & IMF forecasts',  href: '/economy' },
  { title: 'NEPSE Market',  desc: 'Stocks, sectors and brokers',     href: '/market' },
  { title: 'Leadership',    desc: 'Elected federal to local reps',   href: '/leadership' },
  { title: 'Bills',         desc: 'Parliament legislative tracker',  href: '/bills' },
  { title: 'Procurement',   desc: 'Government tenders & e-GP',       href: '/procurement' },
  { title: 'Environment',   desc: 'Weather, air, rivers & quakes',   href: '/environment' },
  { title: 'Calendar',      desc: 'Holidays, fiscal dates & IPOs',   href: '/calendar' },
]

const CAT_CARDS: [Kind, string, string, string][] = [
  ['page',     'All pages',           '/about',      `${SITE_PAGES.length} sections on Drishti`],
  ['leader',   'Elected leaders',     '/leadership', 'Federal, provincial & local'],
  ['party',    'Political parties',   '/parties',    'Seats & district strength'],
  ['agency',   'Government agencies', '/agencies',   'Ministries & statutory offices'],
  ['province', 'Provinces',           '/provinces',  `${PROVINCES.length} federal provinces`],
  ['district', 'Districts',           '/districts',  `${DISTRICTS.length} districts`],
  ['palika',   'Local units',         '/districts',  `${LOCAL_UNITS.length.toLocaleString()} units`],
  ['stock',    'NEPSE market',        '/market',     'Listed securities & brokers'],
  ['company',  'Companies',           '/companies',  'State-owned & major firms'],
  ['project',  'Projects',            '/projects',   'Infrastructure tracker'],
]

function normalize(value: string): string {
  return normalizeSearchText(value)
}

function prepareHit(hit: Hit): PreparedHit {
  return {
    hit,
    fields: prepareSearchFields([
      { text: hit.label, weight: hit.kind === 'page' ? 1.25 : 1 },
      { text: `${hit.terms ?? ''} ${hit.sub}`, weight: hit.kind === 'page' ? 0.56 : 0.42 },
    ]),
  }
}

function scorePreparedHit(
  entry: PreparedHit,
  normalizedQuery: string,
  queryTokens: Set<string>,
  synonyms: string[],
): number {
  const relevance = rankPreparedFields(normalizedQuery, entry.fields, synonyms)
  if (relevance === 0) return 0
  const expressesKind = (KIND_INTENT_TERMS[entry.hit.kind] ?? []).some(term => {
    const normalizedTerm = normalize(term)
    return normalizedTerm.includes(' ')
      ? normalizedQuery.includes(normalizedTerm)
      : queryTokens.has(normalizedTerm)
  })
  const pageBonus = entry.hit.kind === 'page' ? 95 : 0
  return relevance + (expressesKind ? 180 : 0) + pageBonus
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = useMemo(
    () => Array.from(new Set(query.trim().split(/\s+/).filter(t => t.length >= 2))).sort((a, b) => b.length - a.length),
    [query],
  )
  if (!tokens.length) return <>{text}</>
  const regex = new RegExp(`(${tokens.map(escapeRegex).join('|')})`, 'gi')
  const parts = text.split(regex)
  if (parts.length <= 1) return <>{text}</>
  const tokenSet = new Set(tokens.map(t => t.toLowerCase()))
  return (
    <>
      {parts.map((part, idx) =>
        tokenSet.has(part.toLowerCase())
          ? <mark key={idx} className="sp-mark">{part}</mark>
          : <span key={idx}>{part}</span>,
      )}
    </>
  )
}

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

function writeRecent(items: string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(items.slice(0, MAX_RECENT)))
  } catch {
    // ignore storage errors
  }
}

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="content-wrap"><p className="muted">Loading...</p></main>}>
      <SearchInner />
    </Suspense>
  )
}

function SearchInner() {
  const sp = useSearchParams()
  const router = useRouter()
  const urlQuery = sp.get('q') ?? ''

  const [q, setQ] = useState(urlQuery)
  const [tab, setTab] = useState<FilterKind>('all')
  const [remoteHits, setRemoteHits] = useState<Hit[]>([])
  const [remotePartial, setRemotePartial] = useState(false)
  const [searching, setSearching] = useState(false)
  const [focused, setFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [recent, setRecent] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  /* load recent searches on mount */
  useEffect(() => {
    setRecent(readRecent())
  }, [])

  /* sync when header search updates ?q= */
  useEffect(() => {
    if (urlQuery !== q) {
      setQ(urlQuery)
      setActiveIndex(-1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery])

  /* reflect typed query into URL without spamming history */
  useEffect(() => {
    const trimmed = q.trim()
    const timer = window.setTimeout(() => {
      const next = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search'
      if (`${window.location.pathname}${window.location.search}` !== next) {
        window.history.replaceState(null, '', next)
      }
    }, 220)
    return () => window.clearTimeout(timer)
  }, [q])

  const recordRecent = useCallback((term: string) => {
    const clean = term.trim()
    if (clean.length < 2) return
    setRecent(prev => {
      const next = [clean, ...prev.filter(item => item.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT)
      writeRecent(next)
      return next
    })
  }, [])

  const removeRecent = useCallback((term: string) => {
    setRecent(prev => {
      const next = prev.filter(item => item !== term)
      writeRecent(next)
      return next
    })
  }, [])

  const clearAllRecent = useCallback(() => {
    setRecent([])
    writeRecent([])
  }, [])

  /* "/" to focus */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement !== inputRef.current &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        inputRef.current?.focus()
      }
      if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        if (q) {
          setQ('')
          setActiveIndex(-1)
        } else {
          inputRef.current?.blur()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q])

  /* in-memory index (instant) */
  const index = useMemo(() => {
    const districtByName = new Map(DISTRICTS.map(d => [d.name, d]))
    const out: Hit[] = []

    for (const page of SITE_PAGES) {
      out.push({
        id: `page:${page.id}`,
        kind: 'page',
        label: page.title,
        sub: `${page.section} · ${page.desc}`,
        terms: `${page.keywords} ${page.href.replace(/\//g, ' ')} page section`,
        href: page.href,
      })
    }

    for (const p of PROVINCES) {
      out.push({
        id: `province:${p.slug}`,
        kind: 'province',
        label: p.name,
        sub: 'Federal province of Nepal',
        href: `/provinces/${p.slug}`,
      })
    }

    for (const d of DISTRICTS) {
      out.push({
        id: `district:${d.slug}`,
        kind: 'district',
        label: d.name,
        sub: `${d.province} Province · District`,
        href: `/districts/${d.slug}`,
      })
    }

    for (const u of LOCAL_UNITS) {
      const district = districtByName.get(u.district)
      if (!district) continue
      out.push({
        id: `palika:${district.slug}:${u.slug}`,
        kind: 'palika',
        label: u.name,
        sub: `${u.district} · ${u.province} · ${u.kind.replace(/_/g, ' ')}`,
        terms: `${u.slug.replace(/-/g, ' ')} local unit municipality rural palika`,
        href: `/districts/${district.slug}/${u.slug}`,
      })
    }

    for (const c of companies) {
      out.push({
        id: `company:${companySlug(c)}`,
        kind: 'company',
        label: c.name,
        sub: c.sector,
        terms: `${c.ownership ?? ''} ${c.operatingStatus} ${c.note}`,
        href: `/companies/${companySlug(c)}`,
      })
    }

    for (const p of projects) {
      out.push({
        id: `project:${projectSlug(p)}`,
        kind: 'project',
        label: p.name,
        sub: `${p.location} · ${p.category} · ${p.status}`,
        terms: `${p.ministry} ${p.description ?? ''} ${p.source}`,
        href: `/projects/${projectSlug(p)}`,
      })
    }

    for (const s of sources) {
      out.push({
        id: `source:${s.title}:${s.url}`,
        kind: 'source',
        label: s.title,
        sub: `${s.publisher} · ${s.type} · ${s.date}`,
        href: s.url,
        terms: `${s.publisher} ${s.type} ${s.url}`,
        external: true,
      })
    }

    for (const ag of FEDERAL_AGENCIES) {
      out.push({
        id: `agency:${ag.id}`,
        kind: 'agency',
        label: `${ag.name}${ag.acronym ? ` (${ag.acronym})` : ''}`,
        sub: `${ag.categoryLabel} · ${ag.level} · ${ag.address}`,
        terms: `${ag.nameNe} ${ag.acronym ?? ''} ${ag.services.join(' ')} ${ag.description} government agency ministry`,
        href: `/agencies?q=${encodeURIComponent(ag.acronym || ag.name)}`,
      })
    }

    for (const prov of PROVINCES) {
      for (const ag of generateProvincialAgencies(prov.name)) {
        out.push({
          id: `agency:${ag.id}`,
          kind: 'agency',
          label: ag.name,
          sub: `${ag.categoryLabel} · ${ag.province} Province`,
          terms: `${ag.nameNe} ${ag.services.join(' ')} government office ministry provincial`,
          href: `/agencies?q=${encodeURIComponent(ag.name)}`,
        })
      }
    }

    for (const d of DISTRICTS) {
      out.push({
        id: `agency:${d.slug}-dao`,
        kind: 'agency',
        label: `District Administration Office (DAO), ${d.name}`,
        sub: `Civil administration & passport/citizenship · ${d.province}`,
        terms: `DAO CDO जिल्ला प्रशासन कार्यालय citizenship passport ${d.name}`,
        href: `/districts/${d.slug}`,
      })
      out.push({
        id: `agency:${d.slug}-dpo`,
        kind: 'agency',
        label: `District Police Office (DPO), ${d.name}`,
        sub: `Law enforcement & emergency 100 · ${d.province}`,
        terms: `DPO police प्रहरी 100 crime safety ${d.name}`,
        href: `/districts/${d.slug}`,
      })
    }

    return out.map(prepareHit)
  }, [])

  const preparedRemote = useMemo(() => remoteHits.map(prepareHit), [remoteHits])

  /* debounced remote fetch (stocks, datasets, agencies, organogram, leaders, parties, blog) */
  useEffect(() => {
    const query = q.trim()
    if (normalize(query).length < 2) {
      setRemoteHits([])
      setRemotePartial(false)
      setSearching(false)
      return
    }
    const ctrl = new AbortController()
    setSearching(true)
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        if (!res.ok) throw new Error('unavailable')
        const data = await res.json() as { hits?: Hit[]; partial?: boolean }
        setRemoteHits(data.hits ?? [])
        setRemotePartial(Boolean(data.partial))
      } catch {
        if (!ctrl.signal.aborted) {
          setRemoteHits([])
          setRemotePartial(true)
        }
      } finally {
        if (!ctrl.signal.aborted) setSearching(false)
      }
    }, 180)
    return () => { window.clearTimeout(timer); ctrl.abort() }
  }, [q])

  /* single-pass scoring: every hit is scored exactly once per query change */
  const scoredAll = useMemo(() => {
    const query = normalize(q)
    if (!query) return [] as { hit: Hit; score: number }[]
    const queryTokens = new Set(query.split(' ').filter(Boolean))
    const synonyms = expandQuerySynonyms(query)
    const byId = new Map<string, { hit: Hit; score: number }>()
    for (const entry of [...index, ...preparedRemote]) {
      const score = scorePreparedHit(entry, query, queryTokens, synonyms)
      if (score <= 0) continue
      const existing = byId.get(entry.hit.id)
      if (!existing || score > existing.score) {
        byId.set(entry.hit.id, { hit: entry.hit, score })
      }
    }
    return [...byId.values()].sort(
      (a, b) => b.score - a.score || a.hit.label.localeCompare(b.hit.label),
    )
  }, [index, preparedRemote, q])

  /* per-kind counts derived in O(n) with zero re-scoring */
  const counts = useMemo(() => {
    const rec: Record<string, number> = { all: scoredAll.length }
    for (const row of scoredAll) {
      rec[row.hit.kind] = (rec[row.hit.kind] ?? 0) + 1
    }
    return rec as Record<FilterKind, number>
  }, [scoredAll])

  /* filtered & capped results */
  const filteredScored = useMemo(() => {
    const rows = tab === 'all' ? scoredAll : scoredAll.filter(row => row.hit.kind === tab)
    return rows.slice(0, 80)
  }, [scoredAll, tab])

  const results = useMemo(() => filteredScored.map(row => row.hit), [filteredScored])

  /* visible tabs: when searching, hide empty tabs so the bar stays uncluttered */
  const visibleTabs = useMemo(() => {
    if (!q.trim()) return TABS
    return TABS.filter(item => item.key === 'all' || item.key === tab || (counts[item.key] ?? 0) > 0)
  }, [counts, q, tab])

  /* grouped for "all" tab (keeps best score per group) */
  const grouped = useMemo(() => {
    if (tab !== 'all') return null
    const groups = new Map<Kind, { hits: Hit[]; bestScore: number }>()
    for (const row of filteredScored.slice(1)) {
      const existing = groups.get(row.hit.kind)
      if (!existing) {
        groups.set(row.hit.kind, { hits: [row.hit], bestScore: row.score })
      } else {
        existing.hits.push(row.hit)
      }
    }
    return [...groups.entries()].sort(([kindA, a], [kindB, b]) => {
      const scoreDiff = b.bestScore - a.bestScore
      const wideDiff = Number(BENTO_WIDE_KINDS.has(kindB)) - Number(BENTO_WIDE_KINDS.has(kindA))
      return scoreDiff || wideDiff
    })
  }, [filteredScored, tab])

  const query = q.trim()
  const displayQuery = normalize(q)
  const handleClear = useCallback(() => {
    setQ('')
    setTab('all')
    setActiveIndex(-1)
    inputRef.current?.focus()
  }, [])

  const applyQuery = useCallback((term: string) => {
    setQ(term)
    setTab('all')
    setActiveIndex(-1)
    recordRecent(term)
    inputRef.current?.focus()
  }, [recordRecent])

  /* keyboard navigation inside input */
  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(prev => (prev + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(prev => (prev <= 0 ? results.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault()
      const hit = results[activeIndex]!
      recordRecent(query)
      if (hit.external) {
        window.open(hit.href, '_blank', 'noreferrer')
      } else {
        router.push(hit.href)
      }
    }
  }

  return (
    <main className="sp-root">

      {/* ── hero (desktop only) ── */}
      <div className="sp-hero content-wrap">
        <p className="eyebrow">Global search</p>
        <h1 className="sp-hero-title">Find anything on Drishti</h1>
        <p className="sp-hero-sub">
          Jump straight to {SITE_PAGES.length} pages, {PROVINCES.length} provinces, {DISTRICTS.length} districts,{' '}
          {LOCAL_UNITS.length.toLocaleString()} local units, elected leaders, political parties, agencies,
          NEPSE stocks, companies, projects, blog guides and open datasets.
        </p>
      </div>

      {/* ── sticky search bar ── */}
      <div className={`sp-bar${focused ? ' is-focused' : ''}`}>
        <div className="sp-bar-inner content-wrap">

          <div className="sp-input-row">
            <label className="sp-input-wrap">
              <span className="sp-input-icon">
                {searching
                  ? <span className="sp-spinner" aria-hidden="true" />
                  : <Search size={18} />}
              </span>
              <input
                ref={inputRef}
                className="sp-input"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                aria-label="Search Drishti"
                placeholder="Search pages, places, leaders, stocks, agencies..."
                value={q}
                onChange={e => { setQ(e.target.value); setActiveIndex(-1) }}
                onKeyDown={onInputKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
              {q ? (
                <button type="button" className="sp-clear" onClick={handleClear} aria-label="Clear search">
                  <X size={14} />
                </button>
              ) : (
                <kbd className="sp-kbd" aria-hidden="true">/</kbd>
              )}
            </label>
            <div className="sp-shortcuts" aria-hidden="true">
              <span><kbd>↑↓</kbd> move</span>
              <span><kbd>↵</kbd> open</span>
              <span><kbd>esc</kbd> clear</span>
            </div>
          </div>

          <div className="sp-tabs" role="tablist" aria-label="Filter results">
            {visibleTabs.map(item => {
              const count = counts[item.key]
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={`sp-tab${tab === item.key ? ' is-active' : ''}`}
                  onClick={() => { setTab(item.key); setActiveIndex(-1) }}
                >
                  {item.label}
                  {query && count != null && count > 0 && (
                    <span className="sp-tab-badge">{count > 99 ? '99+' : count}</span>
                  )}
                </button>
              )
            })}
          </div>

        </div>
      </div>

      {/* ── body ── */}
      <div className="content-wrap sp-body">
        {!query ? (

          /* landing */
          <div className="sp-landing">

            {recent.length > 0 && (
              <section className="sp-block">
                <div className="sp-section-head">
                  <p className="sp-section-label"><Clock size={11} /> Recent searches</p>
                  <button type="button" className="sp-text-btn" onClick={clearAllRecent}>Clear</button>
                </div>
                <div className="sp-chips">
                  {recent.map(item => (
                    <span key={item} className="sp-recent-chip">
                      <button type="button" className="sp-recent-btn" onClick={() => applyQuery(item)}>
                        <Clock size={12} />
                        {item}
                      </button>
                      <button
                        type="button"
                        className="sp-recent-del"
                        onClick={() => removeRecent(item)}
                        aria-label={`Remove ${item} from recent searches`}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="sp-block">
              <p className="sp-section-label">Try searching</p>
              <div className="sp-chips">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s.label}
                    type="button"
                    className={`sp-chip sp-chip-${s.kind}`}
                    onClick={() => applyQuery(s.label)}
                  >
                    <span className="sp-chip-icon">{KIND_ICON[s.kind as Kind] ?? <Search size={12} />}</span>
                    {s.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="sp-block">
              <p className="sp-section-label">Jump to a page</p>
              <div className="sp-quick-pages">
                {QUICK_PAGES.map(page => (
                  <Link key={page.href} href={page.href} className="sp-quick-card">
                    <span className="sp-quick-icon"><Layers size={14} /></span>
                    <span className="sp-quick-body">
                      <strong>{page.title}</strong>
                      <small>{page.desc}</small>
                    </span>
                    <ChevronRight size={13} className="sp-cat-arrow" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="sp-block">
              <p className="sp-section-label">Browse by category</p>
              <div className="sp-cats">
                {CAT_CARDS.map(([kind, label, href, note]) => (
                  <Link key={kind} href={href} className={`sp-cat sp-cat-${kind}`}>
                    <span className="sp-cat-icon">{KIND_ICON[kind]}</span>
                    <span className="sp-cat-body">
                      <strong>{label}</strong>
                      <small>{note}</small>
                    </span>
                    <ChevronRight size={14} className="sp-cat-arrow" />
                  </Link>
                ))}
              </div>
            </section>
          </div>

        ) : (

          /* results */
          <div className="sp-results-wrap">

            {/* meta bar */}
            <div className="sp-meta">
              <span className="sp-meta-text">
                {searching ? (
                  <span className="sp-meta-searching">
                    Searching live indexes{results.length > 0 ? ` (${results.length} local matches)` : '...'}
                  </span>
                ) : (
                  <>
                    <strong>{results.length}</strong>
                    {' '}result{results.length !== 1 ? 's' : ''} for{' '}
                    <span className="sp-meta-query">&ldquo;{query}&rdquo;</span>
                    {tab !== 'all' && <span> in {KIND_PLURAL[tab]}</span>}
                    {remotePartial && (
                      <span className="sp-meta-partial"> · Live feeds delayed, showing instant results</span>
                    )}
                  </>
                )}
              </span>
              {tab !== 'all' && (
                <button type="button" className="sp-filter-clear" onClick={() => setTab('all')}>
                  × Show all
                </button>
              )}
            </div>

            {/* zero state */}
            {results.length === 0 ? (
              <div className="sp-empty">
                <div className="sp-empty-glyph" aria-hidden="true"><Search size={26} /></div>
                <p className="sp-empty-title">
                  {searching ? 'Searching...' : `No results for \u201c${query}\u201d`}
                </p>
                {!searching && (
                  <>
                    <p className="sp-empty-hint">
                      Try a page name (map, economy, bills), district, leader, political party, NEPSE symbol or agency.
                    </p>
                    <div className="sp-chips sp-chips-sm">
                      {SUGGESTIONS.slice(0, 6).map(s => (
                        <button key={s.label} type="button" className="sp-chip sp-chip-query" onClick={() => applyQuery(s.label)}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : tab === 'all' && grouped ? (
              <div className="sp-bento-results">
                <section className="sp-bento-best">
                  <header className="sp-all-section-head">
                    <span className="sp-best-mark"><Search size={12} /> Best match</span>
                    <span>Closest result to your search</span>
                  </header>
                  <ul className="sp-list">
                    <HitRow
                      hit={results[0]!}
                      query={displayQuery}
                      featured
                      active={activeIndex === 0}
                      onSelect={() => recordRecent(query)}
                    />
                  </ul>
                </section>
                {grouped.map(([kind, { hits }]) => (
                  <section key={kind} className={`sp-bento-card sp-bento-${kind}`}>
                    <header className="sp-group-head">
                      <span className={`sp-group-dot sp-dot-${kind}`} aria-hidden="true" />
                      <span className="sp-group-label">{KIND_PLURAL[kind]}</span>
                      <span className="sp-group-count">{hits.length}</span>
                    </header>
                    <ul className="sp-list">
                      {hits.slice(0, 4).map(hit => (
                        <HitRow
                          key={hit.id}
                          hit={hit}
                          query={displayQuery}
                          active={activeIndex >= 0 && results[activeIndex]?.id === hit.id}
                          onSelect={() => recordRecent(query)}
                        />
                      ))}
                    </ul>
                    {hits.length > 4 && (
                      <button type="button" className="sp-bento-more" onClick={() => setTab(kind)}>
                        See all {KIND_PLURAL[kind].toLowerCase()} <span>({hits.length})</span><ChevronRight size={13} />
                      </button>
                    )}
                  </section>
                ))}
              </div>
            ) : (
              /* flat */
              <ul className="sp-list">
                {results.map((hit, idx) => (
                  <HitRow
                    key={hit.id}
                    hit={hit}
                    query={displayQuery}
                    active={activeIndex === idx}
                    onSelect={() => recordRecent(query)}
                  />
                ))}
              </ul>
            )}

          </div>
        )}
      </div>
    </main>
  )
}

function HitRow({
  hit,
  query,
  featured = false,
  active = false,
  onSelect,
}: {
  hit: Hit
  query: string
  featured?: boolean
  active?: boolean
  onSelect: () => void
}) {
  const cls = `sp-hit sp-hit-${hit.kind}${hit.stock ? ' has-stock' : ''}${hit.external ? ' is-ext' : ''}${featured ? ' is-featured' : ''}${active ? ' is-kb-active' : ''}`

  const inner = (
    <>
      <span className={`sp-kind kind-${hit.kind}`}>
        {KIND_ICON[hit.kind]}
        <span>{KIND_LABEL[hit.kind]}</span>
      </span>
      <span className="sp-hit-body">
        <strong className="sp-hit-label"><Highlight text={hit.label} query={query} /></strong>
        <small className="sp-hit-sub">{hit.sub}</small>
      </span>
      {hit.stock ? (
        <span className="sp-stock" aria-label={`Price ${hit.stock.price}, change ${hit.stock.change}`}>
          <strong className="sp-stock-price">{hit.stock.price}</strong>
          <span className={hit.stock.positive ? 'sp-pos' : 'sp-neg'}>{hit.stock.change}</span>
          <small className="sp-stock-vol">{hit.stock.turnover}</small>
        </span>
      ) : (
        <span className="sp-hit-caret" aria-hidden="true">
          {hit.external ? <ArrowUpRight size={14} /> : <ChevronRight size={14} />}
        </span>
      )}
    </>
  )

  return (
    <li>
      {hit.external
        ? <a href={hit.href} target="_blank" rel="noreferrer" className={cls} onClick={onSelect}>{inner}</a>
        : <Link href={hit.href} className={cls} onClick={onSelect}>{inner}</Link>}
    </li>
  )
}
