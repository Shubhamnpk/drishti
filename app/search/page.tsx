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
import { placeIntentHits, placeSearchAliases, unitLabelsNe } from '@/lib/place-search'
import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'
import { useLanguage, LocalizedText } from '@/components/language-provider'
import { formatLocaleNumber, localizeDigits, type Message } from '@/lib/i18n'
import { searchMessages as m } from '@/lib/search-i18n'
import { highwayRegister, highwayMapHref } from '@/lib/highway-register'
import { coordinateMapHref, isCoordinateQuery, parseCoordinateQuery } from '@/lib/coordinate-search'
import styles from './search-mobile.module.css'
import {
  expandQuerySynonyms,
  normalizeSearchText,
  prepareSearchFields,
  createSearchRanker,
  relatedSearchSuggestions,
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
  labelNe?: string
  subNe?: string
  aliases?: readonly string[]
  href: string
  terms?: string
  external?: boolean
  map?: boolean
  stock?: { price: string; change: string; turnover: string; positive: boolean }
}

type PreparedHit = {
  hit: Hit
  fields: PreparedSearchField[]
}

// All local entries are bundled/static; reuse their prepared fields across
// remounts instead of rebuilding and normalizing the same geography index.
let cachedLocalIndex: PreparedHit[] | null = null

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

const KIND_LABEL: Record<Kind, Message> = {
  page: { en: 'Page', ne: 'पृष्ठ' },
  leader: { en: 'Leader', ne: 'जनप्रतिनिधि' },
  party: { en: 'Party', ne: 'दल' },
  agency: { en: 'Agency', ne: 'निकाय' },
  province: { en: 'Province', ne: 'प्रदेश' },
  district: { en: 'District', ne: 'जिल्ला' },
  palika: { en: 'Local unit', ne: 'स्थानीय तह' },
  stock: { en: 'NEPSE', ne: 'नेप्से' },
  company: { en: 'Company', ne: 'कम्पनी' },
  project: { en: 'Project', ne: 'आयोजना' },
  blog: { en: 'Blog', ne: 'ब्लग' },
  dataset: { en: 'Dataset', ne: 'तथ्याङ्क सङ्ग्रह' },
  source: { en: 'Source', ne: 'स्रोत' },
}

const KIND_PLURAL: Record<Kind, Message> = {
  page: { en: 'Pages', ne: 'पृष्ठहरू' },
  leader: { en: 'Leaders', ne: 'जनप्रतिनिधिहरू' },
  party: { en: 'Parties', ne: 'दलहरू' },
  agency: { en: 'Agencies', ne: 'निकायहरू' },
  province: { en: 'Provinces', ne: 'प्रदेशहरू' },
  district: { en: 'Districts', ne: 'जिल्लाहरू' },
  palika: { en: 'Local units', ne: 'स्थानीय तहहरू' },
  stock: { en: 'Stocks', ne: 'सेयरहरू' },
  company: { en: 'Companies', ne: 'कम्पनीहरू' },
  project: { en: 'Projects', ne: 'आयोजनाहरू' },
  blog: { en: 'Blog guides', ne: 'ब्लग लेखहरू' },
  dataset: { en: 'Datasets', ne: 'तथ्याङ्क सङ्ग्रहहरू' },
  source: { en: 'Sources', ne: 'स्रोतहरू' },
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

const TABS: { key: FilterKind; label: Message }[] = [
  { key: 'all', label: { en: 'All', ne: 'सबै' } },
  ...(Object.keys(KIND_PLURAL) as Kind[]).map(key => ({ key, label: key === 'blog' ? KIND_LABEL.blog : KIND_PLURAL[key] })),
]

const SUGGESTIONS: { label: Message; kind: Kind | 'query' }[] = [
  { label: { en: 'organogram', ne: 'सङ्गठन संरचना' }, kind: 'page' },
  { label: { en: 'hierarchy', ne: 'संरचना' }, kind: 'page' },
  { label: { en: 'map', ne: 'नक्सा' }, kind: 'page' },
  { label: { en: 'economy', ne: 'अर्थतन्त्र' }, kind: 'page' },
  { label: { en: 'Kathmandu', ne: districtNameNe('Kathmandu') ?? 'Kathmandu' }, kind: 'district' },
  { label: { en: 'NABIL', ne: 'NABIL' }, kind: 'stock' },
  { label: { en: 'RSP', ne: 'RSP' }, kind: 'party' },
  { label: { en: 'DAO', ne: 'जिल्ला प्रशासन कार्यालय' }, kind: 'agency' },
  { label: { en: 'NEA', ne: 'NEA' }, kind: 'company' },
  { label: { en: 'bills', ne: 'विधेयक' }, kind: 'page' },
]

const QUICK_PAGES = [
  { title: 'National map', desc: '2D & 3D atlas, wards and layers', href: '/map' },
  { title: 'Economy', desc: 'GDP, inflation & IMF forecasts', href: '/economy' },
  { title: 'NEPSE Market', desc: 'Stocks, sectors and brokers', href: '/market' },
  { title: 'Leadership', desc: 'Elected federal to local reps', href: '/leadership' },
  { title: 'Bills', desc: 'Parliament legislative tracker', href: '/bills' },
  { title: 'Procurement', desc: 'Government tenders & e-GP', href: '/procurement' },
  { title: 'Environment', desc: 'Weather, air, rivers & quakes', href: '/environment' },
  { title: 'Calendar', desc: 'Holidays, fiscal dates & IPOs', href: '/calendar' },
].map(item => {
  const page = SITE_PAGES.find(p => p.href === item.href)
  return { ...item, titleNe: page?.titleNe ?? item.title, descNe: page?.descNe ?? item.desc }
})

const CAT_CARDS: [Kind, Message, string, Message][] = [
  ['page', { en: 'All pages', ne: 'सबै पृष्ठ' }, '/about', { en: `${SITE_PAGES.length} sections on Drishti`, ne: `दृष्टिका ${localizeDigits(SITE_PAGES.length, 'ne')} पृष्ठ` }],
  ['leader', { en: 'Elected leaders', ne: 'निर्वाचित जनप्रतिनिधि' }, '/leadership', { en: 'Federal, provincial & local', ne: 'सङ्घीय, प्रादेशिक र स्थानीय' }],
  ['party', { en: 'Political parties', ne: 'राजनीतिक दल' }, '/parties', { en: 'Seats & district strength', ne: 'सिट सङ्ख्या र जिल्लागत प्रतिनिधित्व' }],
  ['agency', { en: 'Government agencies', ne: 'सरकारी निकाय' }, '/agencies', { en: 'Ministries & statutory offices', ne: 'मन्त्रालय र कानुनी निकाय' }],
  ['province', KIND_PLURAL.province, '/provinces', { en: `${PROVINCES.length} federal provinces`, ne: `${localizeDigits(PROVINCES.length, 'ne')} प्रदेश` }],
  ['district', KIND_PLURAL.district, '/districts', { en: `${DISTRICTS.length} districts`, ne: `${localizeDigits(DISTRICTS.length, 'ne')} जिल्ला` }],
  ['palika', KIND_PLURAL.palika, '/districts', { en: `${LOCAL_UNITS.length.toLocaleString()} units`, ne: `${localizeDigits(LOCAL_UNITS.length, 'ne')} स्थानीय तह` }],
  ['stock', { en: 'NEPSE market', ne: 'नेप्से बजार' }, '/market', { en: 'Listed securities & brokers', ne: 'सूचीकृत धितोपत्र र दलाल' }],
  ['company', KIND_PLURAL.company, '/companies', { en: 'State-owned & major firms', ne: 'सरकारी र प्रमुख कम्पनीहरू' }],
  ['project', KIND_PLURAL.project, '/projects', { en: 'Infrastructure tracker', ne: 'पूर्वाधार आयोजनाको विवरण' }],
]

function normalize(value: string): string {
  return normalizeSearchText(value)
}

function prepareHit(hit: Hit): PreparedHit {
  return {
    hit,
    fields: prepareSearchFields([
      { text: hit.label, weight: hit.kind === 'page' ? 1.25 : 1 },
      ...(hit.labelNe ? [{ text: hit.labelNe, weight: hit.kind === 'page' ? 1.25 : 1 }] : []),
      ...(hit.aliases ?? []).filter(name => name !== hit.label).map(text => ({ text, weight: 1 })),
      { text: `${hit.terms ?? ''} ${hit.sub} ${hit.subNe ?? ''}`, weight: hit.kind === 'page' ? 0.56 : 0.42 },
    ]),
  }
}

function scorePreparedHit(
  entry: PreparedHit,
  rank: ReturnType<typeof createSearchRanker>,
  expressedKinds: ReadonlySet<Kind>,
): number {
  const relevance = rank(entry.fields)
  if (relevance === 0) return 0
  const pageBonus = entry.hit.kind === 'page' ? 95 : 0
  return relevance + (expressedKinds.has(entry.hit.kind) ? 180 : 0) + pageBonus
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
    <Suspense fallback={<main className="content-wrap"><p className="muted"><LocalizedText message={m.loading} /></p></main>}>
      <SearchInner />
    </Suspense>
  )
}

function SearchInner() {
  const { locale, t } = useLanguage()
  const countLabel = (count: number) => formatLocaleNumber(count, locale)
  const sp = useSearchParams()
  const router = useRouter()
  const urlQuery = sp.get('q') ?? ''

  const [q, setQ] = useState(urlQuery)
  const [tab, setTab] = useState<FilterKind>('all')
  const [remoteHits, setRemoteHits] = useState<Hit[]>([])
  const [remoteQuery, setRemoteQuery] = useState('')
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
      setTab('all')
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
    if (cachedLocalIndex) return cachedLocalIndex
    const districtByName = new Map(DISTRICTS.map(d => [d.name, d]))
    const out: Hit[] = []

    for (const page of SITE_PAGES) {
      out.push({
        id: `page:${page.id}`,
        kind: 'page',
        label: page.title,
        labelNe: page.titleNe,
        sub: `${page.section} · ${page.desc}`,
        subNe: `${page.sectionNe} · ${localizeDigits(page.descNe, 'ne')}`,
        terms: `${page.keywords} ${page.keywordsNe} ${page.href.replace(/\//g, ' ')} page section`,
        href: page.href,
      })
    }

    for (const p of PROVINCES) {
      out.push({
        id: `province:${p.slug}`,
        kind: 'province',
        label: p.name,
        labelNe: provinceNameNe(p.name),
        sub: 'Federal province of Nepal',
        subNe: 'नेपालको सङ्घीय प्रदेश',
        href: `/provinces/${p.slug}`,
      })
    }

    for (const d of DISTRICTS) {
      out.push({
        id: `district:${d.slug}`,
        kind: 'district',
        label: d.name,
        labelNe: districtNameNe(d.name),
        aliases: placeSearchAliases(`district:${d.slug}`),
        sub: `${d.province} Province · District`,
        subNe: `${provinceNameNe(d.province) ?? d.province} प्रदेश · जिल्ला`,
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
        labelNe: palikaNameNe(u.district, u.slug),
        aliases: placeSearchAliases(`palika:${district.slug}:${u.slug}`),
        sub: `${u.district} · ${u.province} · ${u.kind.replace(/_/g, ' ')}`,
        subNe: `${districtNameNe(u.district) ?? u.district} · ${provinceNameNe(u.province) ?? u.province} · ${unitLabelsNe[u.kind]}`,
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

    for (const highway of highwayRegister) {
      const href = highwayMapHref(highway.ref)
      if (!href) continue
      // Only localize a registered proper name using an existing Nepali alias,
      // not a section-specific alias of an otherwise unnamed route.
      const nameNe = highway.name ? highway.aliases.find(alias => /\p{Script=Devanagari}/u.test(alias)) : undefined
      out.push({
        id: 'highway:' + highway.ref,
        kind: 'page',
        label: (highway.name ?? highway.route ?? 'Highway') + ' (' + highway.ref + ')',
        labelNe: nameNe ? `${nameNe} (${highway.ref})` : undefined,
        sub: highway.name && highway.route ? highway.route : 'National highway · Department of Roads',
        subNe: highway.name && highway.route ? highway.route : 'राष्ट्रिय राजमार्ग · सडक विभाग',
        href,
        map: true,
        terms: [highway.ref, highway.ref.replace(/^NH0*/, 'NH'), highway.route, ...highway.aliases, 'highway', 'rajmarg'].filter(Boolean).join(' '),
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
        labelNe: ag.nameNe ? `${ag.nameNe}${ag.acronym ? ` (${ag.acronym})` : ''}` : undefined,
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
          labelNe: ag.nameNe,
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
        labelNe: `जिल्ला प्रशासन कार्यालय, ${districtNameNe(d.name) ?? d.name} (DAO)`,
        sub: `Civil administration & passport/citizenship · ${d.province}`,
        subNe: `नागरिक प्रशासन, राहदानी र नागरिकता · ${provinceNameNe(d.province) ?? d.province}`,
        terms: `DAO CDO जिल्ला प्रशासन कार्यालय citizenship passport ${d.name}`,
        href: `/districts/${d.slug}`,
      })
      out.push({
        id: `agency:${d.slug}-dpo`,
        kind: 'agency',
        label: `District Police Office (DPO), ${d.name}`,
        labelNe: `जिल्ला प्रहरी कार्यालय, ${districtNameNe(d.name) ?? d.name} (DPO)`,
        sub: `Law enforcement & emergency 100 · ${d.province}`,
        subNe: `कानुन कार्यान्वयन र आपत्कालीन सेवा १०० · ${provinceNameNe(d.province) ?? d.province}`,
        terms: `DPO police प्रहरी 100 crime safety ${d.name}`,
        href: `/districts/${d.slug}`,
      })
    }

    cachedLocalIndex = out.map(prepareHit)
    return cachedLocalIndex
  }, [])

  const preparedRemote = useMemo(() => remoteQuery === q.trim() ? remoteHits.map(prepareHit) : [], [remoteHits, remoteQuery, q])
  const coordinateIntent = useMemo(() => ({
    point: parseCoordinateQuery(q),
    requested: isCoordinateQuery(q),
  }), [q])

  /* debounced remote fetch (stocks, datasets, agencies, organogram, leaders, parties, blog) */
  useEffect(() => {
    const query = q.trim()
    if (normalize(query).length < 2 || coordinateIntent.requested) {
      setRemoteHits([])
      setRemotePartial(false)
      setSearching(false)
      return
    }
    const ctrl = new AbortController()
    setRemoteHits([])
    setRemotePartial(false)
    setSearching(true)
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        if (!res.ok) throw new Error('unavailable')
        const data = await res.json() as { hits?: Hit[]; partial?: boolean }
        if (ctrl.signal.aborted) return
        setRemoteQuery(query)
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
  }, [q, coordinateIntent.requested])

  // Query setup is shared between local and live result passes. Only local
  // input changes rescore the large static index; arrival of a small remote
  // response never repeats that work.
  const ranking = useMemo(() => {
    const query = normalize(q)
    const queryTokens = new Set(query.split(' ').filter(Boolean))
    const expressedKinds = new Set<Kind>()
    for (const [kind, terms] of Object.entries(KIND_INTENT_TERMS)) {
      const kindTerms = [...(terms ?? []), KIND_LABEL[kind as Kind].ne, KIND_PLURAL[kind as Kind].ne]
      if (kindTerms.some(term => {
        const normalizedTerm = normalize(term)
        return normalizedTerm.includes(' ') ? query.includes(normalizedTerm) : queryTokens.has(normalizedTerm)
      })) expressedKinds.add(kind as Kind)
    }
    return { query, expressedKinds, rank: createSearchRanker(query, expandQuerySynonyms(query)) }
  }, [q])

  const localScored = useMemo(() => {
    if (coordinateIntent.requested) {
      const point = coordinateIntent.point
      if (!point) return [] as { hit: Hit; score: number }[]
      const hit: Hit = {
        id: 'map:coordinate', kind: 'page', map: true,
        label: `Coordinates: ${point.lat}, ${point.lng}`,
        labelNe: `निर्देशाङ्क: ${localizeDigits(point.lat, 'ne')}, ${localizeDigits(point.lng, 'ne')}`,
        sub: 'Open this exact latitude and longitude in the atlas',
        subNe: 'नक्सामा यही अक्षांश र देशान्तर खोल्नुहोस्',
        href: coordinateMapHref(point),
      }
      return [{ hit, score: 100_000 }]
    }
    if (!ranking.query) return []
    const byId = new Map<string, { hit: Hit; score: number }>()
    for (const entry of index) {
      const score = scorePreparedHit(entry, ranking.rank, ranking.expressedKinds)
      const existing = byId.get(entry.hit.id)
      if (score > 0 && (!existing || score > existing.score)) byId.set(entry.hit.id, { hit: entry.hit, score })
    }
    // Explicit place requests outrank generic map/page or remote matches.
    // The corresponding profile immediately follows its map.
    placeIntentHits(ranking.query).forEach((hit, index) => {
      byId.set(hit.id, { hit, score: 100_000 - index })
    })
    return [...byId.values()]
  }, [index, ranking, coordinateIntent])

  const remoteScored = useMemo(() => {
    if (!ranking.query || coordinateIntent.requested) return []
    return preparedRemote.flatMap(entry => {
      const score = scorePreparedHit(entry, ranking.rank, ranking.expressedKinds)
      return score > 0 ? [{ hit: entry.hit, score }] : []
    })
  }, [preparedRemote, ranking, coordinateIntent.requested])

  const scoredAll = useMemo(() => {
    const byId = new Map(localScored.map(row => [row.hit.id, row]))
    for (const row of remoteScored) {
      const existing = byId.get(row.hit.id)
      if (!existing || row.score > existing.score) byId.set(row.hit.id, row)
    }
    return [...byId.values()].sort((a, b) => b.score - a.score || a.hit.label.localeCompare(b.hit.label))
  }, [localScored, remoteScored])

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

  // Keyboard navigation follows the actually visible bento rows, not
  // off-screen results hidden behind each group's "See all" link.
  const keyboardResults = useMemo(() => tab === 'all' && grouped && results.length
    ? [results[0]!, ...grouped.flatMap(([, group]) => group.hits.slice(0, 4))]
    : results, [tab, grouped, results])
  const recoveryQueries = useMemo(() => !searching && !coordinateIntent.requested && !results.length && !scoredAll.length
    ? relatedSearchSuggestions(q, index.flatMap(entry => [entry.hit.label, ...(entry.hit.labelNe ? [entry.hit.labelNe] : [])]))
    : [], [searching, coordinateIntent.requested, results.length, scoredAll.length, q, index])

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
    if (e.key === 'Enter' && activeIndex < 0) {
      recordRecent(query)
      inputRef.current?.blur()
      return
    }
    if (!keyboardResults.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(prev => (prev + 1) % keyboardResults.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(prev => (prev <= 0 ? keyboardResults.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0 && keyboardResults[activeIndex]) {
      e.preventDefault()
      const hit = keyboardResults[activeIndex]!
      recordRecent(query)
      if (hit.external) {
        window.open(hit.href, '_blank', 'noreferrer')
      } else {
        router.push(hit.href)
      }
    }
  }

  return (
    <main className={`sp-root ${styles.mobileSearch}`}>

      {/* ── hero (desktop only) ── */}
      <div className="sp-hero content-wrap">
        <p className="eyebrow">{t(m.global)}</p>
        <h1 className="sp-hero-title [font-family:var(--font-serif)] font-medium text-[clamp(2rem,_3.8vw,_3rem)] leading-[1.05] tracking-[-0.04em] [margin:0.2rem_0_0.55rem] text-text min-[701px]:[margin:0_0_.72rem] min-[701px]:text-[clamp(2.8rem,_5vw,_4.4rem)] min-[701px]:tracking-[-.055em]">{t(m.hero)}</h1>
        <p className="sp-hero-sub text-text-secondary text-type-support leading-[1.65] max-w-[680px] m-0 min-[701px]:max-w-[720px] min-[701px]:text-type-copy">
          {t(m.heroSub, { pages: countLabel(SITE_PAGES.length), provinces: countLabel(PROVINCES.length), districts: countLabel(DISTRICTS.length), locals: countLabel(LOCAL_UNITS.length) })}
        </p>
      </div>

      {/* ── sticky search bar ── */}
      <div className={`sp-bar${focused ? ' is-focused' : ''}`}>
        <div className="sp-bar-inner content-wrap">

          <div className="sp-input-row">
            <label className="sp-input-wrap">
              <span className="sp-input-icon flex items-center justify-center text-text-tertiary shrink-0 [transition:color_0.15s_ease]">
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
                enterKeyHint="search"
                aria-label={t(m.search)}
                placeholder={t(m.placeholder)}
                value={q}
                onChange={e => { setQ(e.target.value); setActiveIndex(-1); if (isCoordinateQuery(e.target.value)) setTab('all') }}
                onKeyDown={onInputKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
              {q ? (
                <button type="button" className="sp-clear" onClick={handleClear} aria-label={t(m.clearSearch)}>
                  <X size={14} />
                </button>
              ) : (
                <kbd className="inline-flex items-center justify-center min-w-[20px] h-[20px] [padding:0_0.35rem] [border:1px_solid_var(--border)] rounded-[5px] bg-sunken text-text-tertiary [font-family:inherit] text-type-caption font-semibold tracking-[0.02em] [box-shadow:0_1px_0_var(--border)] shrink-0" aria-hidden="true">/</kbd>
              )}
            </label>
            <div className="sp-shortcuts" aria-hidden="true">
              <span><kbd>↑↓</kbd> {t(m.move)}</span>
              <span><kbd>↵</kbd> {t(m.open)}</span>
              <span><kbd>esc</kbd> {t(m.clear)}</span>
            </div>
          </div>

          <div className="sp-tabs" role="tablist" aria-label={t(m.filter)}>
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
                  {t(item.label)}
                  {query && count != null && count > 0 && (
                    <span className="sp-tab-badge inline-flex items-center justify-center min-w-[17px] h-[16px] [padding:0_0.28rem] rounded-[999px] bg-sunken text-text-secondary text-type-caption font-bold tabular-nums [transition:background_0.12s_ease,_color_0.12s_ease]">{count > 99 ? `${countLabel(99)}+` : countLabel(count)}</span>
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
          <div className="sp-landing max-w-[780px] min-[701px]:max-w-[none]">

            {recent.length > 0 && (
              <section className="sp-block">
                <div className="sp-section-head flex items-center justify-between gap-[0.75rem] mb-[0.65rem]">
                  <p className="sp-section-label [margin:0_0_0.65rem] text-text-tertiary text-type-caption font-bold tracking-[0.08em] uppercase min-[701px]:mb-[.8rem] min-[701px]:text-type-label"><Clock size={11} /> {t(m.recent)}</p>
                  <button type="button" className="sp-text-btn" onClick={clearAllRecent}>{t(m.clear)}</button>
                </div>
                <div className="sp-chips flex flex-wrap gap-[0.45rem] min-[701px]:gap-[.55rem]">
                  {recent.map(item => (
                    <span key={item} className="sp-recent-chip inline-flex items-center [border:1px_solid_var(--border)] rounded-[999px] bg-elevated overflow-hidden [transition:border-color_0.14s_ease,_background_0.14s_ease]">
                      <button type="button" className="sp-recent-btn" onClick={() => applyQuery(item)}>
                        <Clock size={12} />
                        {item}
                      </button>
                      <button
                        type="button"
                        className="sp-recent-del"
                        onClick={() => removeRecent(item)}
                        aria-label={t(m.removeRecent, { item })}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="sp-block">
              <p className="sp-section-label [margin:0_0_0.65rem] text-text-tertiary text-type-caption font-bold tracking-[0.08em] uppercase min-[701px]:mb-[.8rem] min-[701px]:text-type-label">{t(m.trySearching)}</p>
              <div className="sp-chips flex flex-wrap gap-[0.45rem] min-[701px]:gap-[.55rem]">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s.label.en}
                    type="button"
                    className={`sp-chip sp-chip-${s.kind}`}
                    onClick={() => applyQuery(t(s.label))}
                  >
                    <span className="sp-chip-icon flex items-center opacity-[0.75]">{KIND_ICON[s.kind as Kind] ?? <Search size={12} />}</span>
                    {t(s.label)}
                  </button>
                ))}
              </div>
            </section>

            <section className="sp-block">
              <p className="sp-section-label [margin:0_0_0.65rem] text-text-tertiary text-type-caption font-bold tracking-[0.08em] uppercase min-[701px]:mb-[.8rem] min-[701px]:text-type-label">{t(m.jump)}</p>
              <div className="sp-quick-pages">
                {QUICK_PAGES.map(page => (
                  <Link key={page.href} href={page.href} className="sp-quick-card">
                    <span className="flex items-center justify-center w-[28px] h-[28px] rounded-[7px] [background:color-mix(in_srgb,_#0f766e_12%,_var(--bg-sunken))] text-[#0f766e] shrink-0"><Layers size={14} /></span>
                    <span className="sp-quick-body">
                      <strong>{locale === 'ne' ? page.titleNe : page.title}</strong>
                      <small>{locale === 'ne' ? page.descNe : page.desc}</small>
                    </span>
                    <ChevronRight size={13} className="sp-cat-arrow text-text-tertiary shrink-0 opacity-[0.5] [transition:opacity_0.14s_ease,_transform_0.14s_ease]" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="sp-block">
              <p className="sp-section-label [margin:0_0_0.65rem] text-text-tertiary text-type-caption font-bold tracking-[0.08em] uppercase min-[701px]:mb-[.8rem] min-[701px]:text-type-label">{t(m.browseCategory)}</p>
              <div className="sp-cats grid [grid-template-columns:repeat(auto-fill,_minmax(220px,_1fr))] gap-[0.65rem] max-[700.01px]:[grid-template-columns:1fr_1fr] max-[700.01px]:gap-[0.5rem] max-[420.01px]:grid-cols-[1fr] min-[701px]:grid-cols-3 min-[701px]:gap-[.8rem]">
                {CAT_CARDS.map(([kind, label, href, note]) => (
                  <Link key={kind} href={href} className={`sp-cat sp-cat-${kind}`}>
                    <span className="sp-cat-icon flex items-center justify-center w-[32px] h-[32px] rounded-[8px] bg-sunken text-text-secondary shrink-0 [transition:background_0.15s_ease,_color_0.15s_ease] min-[701px]:w-[38px] min-[701px]:h-[38px] min-[701px]:rounded-[11px]">{KIND_ICON[kind]}</span>
                    <span className="sp-cat-body">
                      <strong>{t(label)}</strong>
                      <small>{t(note)}</small>
                    </span>
                    <ChevronRight size={14} className="sp-cat-arrow text-text-tertiary shrink-0 opacity-[0.5] [transition:opacity_0.14s_ease,_transform_0.14s_ease]" />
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
                    {results.length > 0
                      ? t(results.length === 1 ? m.instantOne : m.instantMany, { count: countLabel(results.length) })
                      : t(m.searchingLive)}
                  </span>
                ) : (
                  <>
                    <strong>{countLabel(results.length)}</strong>
                    {' '}{t(results.length === 1 ? m.resultOne : m.resultMany)}{' '}
                    <span className="text-accent font-semibold">&ldquo;{query}&rdquo;</span>
                    {tab !== 'all' && <span>{t(m.inKind, { kind: t(KIND_PLURAL[tab]) })}</span>}
                    {remotePartial && (
                      <span className="text-text-tertiary text-type-label">{t(m.partial)}</span>
                    )}
                  </>
                )}
              </span>
              {tab !== 'all' && (
                <button type="button" className="sp-filter-clear" onClick={() => setTab('all')}>
                  × {t(m.showAll)}
                </button>
              )}
            </div>

            {/* zero state */}
            {results.length === 0 ? (
              <div className="flex flex-col items-center [padding:3.5rem_1rem_4.5rem] text-center gap-[0.65rem]">
                <div className="flex items-center justify-center w-[58px] h-[58px] rounded-[50%] bg-sunken text-text-tertiary mb-[0.35rem]" aria-hidden="true"><Search size={26} /></div>
                <p className="text-type-copy font-semibold text-text m-0">
                  {searching ? t(m.searching) : coordinateIntent.requested ? t(m.checkCoord) : t(m.noResults, { query })}
                </p>
                {!searching && (
                  <>
                    <p className="text-text-secondary text-type-support m-0 max-w-[420px] leading-[1.6]">
                      {coordinateIntent.requested
                        ? t(m.coordHelp)
                        : tab !== 'all' && scoredAll.length > 0
                          ? t(m.otherMatches, { count: countLabel(scoredAll.length) })
                          : t(m.retry)}
                    </p>
                    {coordinateIntent.requested ? (
                      <button type="button" className="sp-chip sp-chip-query" onClick={() => applyQuery(localizeDigits('27.7172, 85.3240', locale))}>{t(m.tryCoord)}</button>
                    ) : tab !== 'all' && scoredAll.length > 0 ? (
                      <button type="button" className="sp-chip sp-chip-query" onClick={() => { setTab('all'); setActiveIndex(-1) }}>{t(m.allMatches)}</button>
                    ) : (
                      <>
                        {recoveryQueries.length > 0 && <p className="text-text-secondary font-semibold text-type-label m-0">{t(m.related)}</p>}
                        <div className="sp-chips flex flex-wrap gap-[0.45rem] min-[701px]:gap-[.55rem] sp-chips-sm">
                          {(recoveryQueries.length ? recoveryQueries : SUGGESTIONS.slice(0, 6).map(s => t(s.label))).map(label => (
                            <button key={label} type="button" className="sp-chip sp-chip-query" onClick={() => applyQuery(label)}>{label}</button>
                          ))}
                        </div>
                      </>
                    )}
                    <div className="sp-chips flex flex-wrap gap-[0.45rem] min-[701px]:gap-[.55rem] sp-chips-sm justify-center mt-2">
                      <Link href="/places" className="sp-chip sp-chip-query"><MapPin size={14} aria-hidden="true" /> {t(m.browsePlaces)}</Link>
                      <Link href="/map" className="sp-chip sp-chip-query"><Layers size={14} aria-hidden="true" /> {t(m.openAtlas)}</Link>
                    </div>
                  </>
                )}
              </div>
            ) : tab === 'all' && grouped ? (
              <div className="sp-bento-results grid [grid-template-columns:minmax(0,_1fr)] [grid-auto-flow:dense] gap-[.75rem] min-[701px]:grid-cols-2 min-[701px]:gap-[.8rem] min-[701px]:items-stretch min-[1100px]:grid-cols-4">
                <section className="sp-bento-best">
                  <header className="flex items-center justify-between gap-[.5rem] [margin:0_0_.55rem] text-text-tertiary text-type-caption">
                    <span className="inline-flex items-center gap-[.3rem] text-accent text-type-label font-[750]"><Search size={12} /> {t(m.best)}</span>
                    <span>{t(m.closest)}</span>
                  </header>
                  <ul className="sp-list flex flex-col gap-[0.38rem] m-0 p-0 list-none min-[701px]:gap-[.45rem]">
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
                    <header className="sp-group-head flex items-center gap-[0.5rem] [margin:0_0_0.65rem]">
                      <span className={`sp-group-dot sp-dot-${kind}`} aria-hidden="true" />
                      <span className="text-text text-type-label font-bold tracking-[0.05em] uppercase">{t(KIND_PLURAL[kind])}</span>
                      <span className="[padding:0.08rem_0.42rem] rounded-full bg-sunken text-text-tertiary text-type-caption font-bold tabular-nums">{countLabel(hits.length)}</span>
                    </header>
                    <ul className="sp-list flex flex-col gap-[0.38rem] m-0 p-0 list-none min-[701px]:gap-[.45rem]">
                      {hits.slice(0, 4).map(hit => (
                        <HitRow
                          key={hit.id}
                          hit={hit}
                          query={displayQuery}
                          active={activeIndex >= 0 && keyboardResults[activeIndex]?.id === hit.id}
                          onSelect={() => recordRecent(query)}
                        />
                      ))}
                    </ul>
                    {hits.length > 4 && (
                      <button type="button" className="sp-bento-more" onClick={() => setTab(kind)}>
                        {t(m.seeAll, { kind: locale === 'ne' ? t(KIND_PLURAL[kind]) : t(KIND_PLURAL[kind]).toLowerCase() })} <span>({countLabel(hits.length)})</span><ChevronRight size={13} />
                      </button>
                    )}
                  </section>
                ))}
              </div>
            ) : (
              /* flat */
              <ul className="sp-list flex flex-col gap-[0.38rem] m-0 p-0 list-none min-[701px]:gap-[.45rem]">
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
  const { locale, t } = useLanguage()
  const label = locale === 'ne' ? hit.labelNe ?? hit.label : hit.label
  const sub = locale === 'ne' ? hit.subNe ?? hit.sub : hit.sub
  const cls = `sp-hit sp-hit-${hit.kind}${hit.stock ? ' has-stock' : ''}${hit.external ? ' is-ext' : ''}${featured ? ' is-featured' : ''}${active ? ' is-kb-active' : ''}`

  const inner = (
    <>
      <span className={`sp-kind kind-${hit.kind}`}>
        {hit.map ? <MapPin size={13} /> : KIND_ICON[hit.kind]}
        <span>{hit.map ? t(m.map) : t(KIND_LABEL[hit.kind])}</span>
      </span>
      <span className="sp-hit-body flex flex-col min-w-0 gap-[0.08rem] max-[700.01px]:[grid-column:1] max-[700.01px]:[grid-row:2]">
        <strong className="sp-hit-label"><Highlight text={label} query={query} /></strong>
        <small className="sp-hit-sub">{sub}</small>
      </span>
      {hit.stock ? (
        <span className="sp-stock flex flex-col items-end gap-[0.08rem] min-w-[104px] tabular-nums text-right max-[700.01px]:[grid-column:2] max-[700.01px]:[grid-row:1_/_span_2] max-[700.01px]:min-w-[80px]" aria-label={t(m.stockPrice, { price: localizeDigits(hit.stock.price, locale), change: localizeDigits(hit.stock.change, locale) })}>
          <strong className="sp-stock-price text-type-support font-bold text-text max-[700.01px]:text-type-support">{localizeDigits(hit.stock.price, locale)}</strong>
          <span className={hit.stock.positive ? 'sp-pos' : 'sp-neg'}>{localizeDigits(hit.stock.change, locale)}</span>
          <small className="sp-stock-vol text-text-tertiary text-type-caption max-[700.01px]:text-type-micro">{localizeDigits(hit.stock.turnover, locale)}</small>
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
