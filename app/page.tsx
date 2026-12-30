'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CalendarDays, CloudSun, Database, FileText, FolderKanban, Globe2, Landmark, MapPin, Search, TrendingDown, TrendingUp } from 'lucide-react'
import { companies, projects, parseBudgetCr, sources } from '@/lib/data'
import { fetchUsdNprSeries } from '@/lib/nrb'
import { fetchNepseIndex, fetchNepseStocks } from '@/lib/nepse'
import { BS_MONTHS_EN, BS_MONTHS_NE, bsToday, nptTime12 } from '@/lib/calendar'
import { formatNpr, formatNprExact, formatNprRate } from '@/lib/currency'
import { fetchWbProjectCount } from '@/lib/api'
import type { CommodityPrices } from '@/lib/commodity-prices'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { HomeProvinceMap } from '@/components/home-province-map'
import { useLanguage } from '@/components/language-provider'
import { formatLocaleDate, localizeDigits } from '@/lib/i18n'
import { homeMessages as m } from '@/lib/i18n-home'
import { shellMessages as shell } from '@/lib/i18n-shell'

// ── Everything below is computed from tracked records + live feeds. ──
// No hardcoded totals: if the dataset grows, the homepage follows.
const trackedTotal = companies.length + projects.length
const totalBudgetCr = projects.reduce((s, p) => s + (parseBudgetCr(p.budget) ?? 0), 0)

function fmtBudgetCr(cr: number): string {
  return formatNpr(cr * 1e7)
}

const statusCount = (s: string) => projects.filter(p => p.status === s).length
const statusPct = (s: string) => Math.round((statusCount(s) / projects.length) * 100)
const provinceCount = new Set(projects.map(p => p.province).filter(p => p !== 'National')).size

type ProjectStatus = 'Completed' | 'On track' | 'At risk' | 'Delayed'
const projectProgressSegments: { status: ProjectStatus; color: string; className: string }[] = [
  { status: 'Completed', color: 'var(--primary)', className: 'navy' },
  { status: 'On track', color: 'var(--accent)', className: 'green' },
  { status: 'At risk', color: 'var(--warning)', className: 'amber' },
  { status: 'Delayed', color: 'var(--danger)', className: 'red' },
]

const operating = companies.filter(c => c.operatingStatus === 'Operating')
const profitCount = operating.filter(c => c.resultType === 'up').length
const lossCount = operating.filter(c => c.resultType === 'down').length

type HomeSignal = {
  id: string
  title: string
  detail: string
  date: string
  href: string
  kind: string
}

// Donut segments follow the same status counts as the project directory.
let donutCursor = 0
const donutStyle = {
  background: `conic-gradient(${projectProgressSegments.map(segment => {
    const start = donutCursor
    donutCursor += projects.length ? (statusCount(segment.status) / projects.length) * 360 : 0
    return `${segment.color} ${start}deg ${donutCursor}deg`
  }).join(', ')})`,
}

function projectStatusAtPointer(event: ReactMouseEvent<HTMLButtonElement>): ProjectStatus | null {
  const bounds = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - bounds.left - bounds.width / 2
  const y = event.clientY - bounds.top - bounds.height / 2
  const radius = Math.hypot(x, y)
  if (radius < bounds.width * 0.2 || radius > bounds.width / 2) return null

  const angle = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360
  let edge = 0
  for (const segment of projectProgressSegments) {
    edge += projects.length ? (statusCount(segment.status) / projects.length) * 360 : 0
    if (angle < edge) return segment.status
  }
  return projectProgressSegments.at(-1)?.status ?? null
}

type Live = {
  rate: number | null
  ratePct: number | null
  nepse: { v: number; chg: number; pct: number } | null
  breadth: { adv: number; dec: number } | null
  wbCount: number | null
  temp: number | null
  pm25: number | null
  gold: number | null
  goldPct: number | null
  petrol: number | null
  petrolPct: number | null
}

function pctDelta(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null || previous <= 0) return null
  return ((current - previous) / previous) * 100
}

function fmtPctText(pct: number | null): string {
  if (pct == null || !Number.isFinite(pct)) return ''
  if (Math.abs(pct) < 0.005) return '0%'
  return `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`
}

function fmtPct(pct: number | null): string {
  const text = fmtPctText(pct)
  return text ? ` (${text})` : ''
}

function pctDirection(pct: number | null): boolean | undefined {
  if (pct == null || Math.abs(pct) < 0.005) return undefined
  return pct > 0
}

export default function HomePage() {
  const router = useRouter()
  const { locale, t } = useLanguage()
  const n = (value: number | string) => localizeDigits(value, locale)
  const budget = (cr: number) => {
    const value = fmtBudgetCr(cr)
    return locale === 'ne' ? n(value.replace(/Kharab/g, 'खर्ब').replace(/Arba/g, 'अर्ब').replace(/Crore/g, 'करोड').replace(/Lakh/g, 'लाख')) : value
  }
  const signalKind = (kind: string) => kind === 'Government update' || kind === 'Bill' || kind === 'Project' || kind === 'Company' ? t(m[kind]) : kind
  const [live, setLive] = useState<Live>({
    rate: null,
    ratePct: null,
    nepse: null,
    breadth: null,
    wbCount: null,
    temp: null,
    pm25: null,
    gold: null,
    goldPct: null,
    petrol: null,
    petrolPct: null,
  })
  const [now, setNow] = useState(() => new Date())
  const [signals, setSignals] = useState<HomeSignal[]>([])
  const [hoveredProjectStatus, setHoveredProjectStatus] = useState<ProjectStatus | null>(null)
  const nepaliToday = bsToday()

  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date())
    }, 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    let cancelled = false
    const loadSignals = async () => {
      try {
        const response = await fetch('/api/home-signals')
        if (!response.ok) return
        const payload = await response.json() as { signals?: HomeSignal[] }
        if (!cancelled && Array.isArray(payload.signals)) setSignals(payload.signals)
      } catch {
        // Keep the section quiet if a public source is unavailable.
      }
    }
    void loadSignals()
    const timer = setInterval(() => { void loadSignals() }, 300_000)
    return () => { cancelled = true; clearInterval(timer) }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [rateSeries, ix, stocks, wb, wx, pm, commodities] = await Promise.all([
        fetchUsdNprSeries(10).catch(() => []),
        fetchNepseIndex().catch(() => null),
        fetchNepseStocks().catch(() => []),
        fetchWbProjectCount().catch(() => 0),
        fetchCurrentWeather().catch(() => null),
        fetchCurrentPm25().catch(() => null),
        fetch('/api/commodity-prices')
          .then(res => (res.ok ? (res.json() as Promise<CommodityPrices>) : null))
          .catch(() => null),
      ])
      if (cancelled) return
      const v = ix?.close ?? 0
      const chg = ix?.change ?? 0
      const pct = ix?.changePct ?? 0
      const adv = stocks.filter(s => (s.percentChange ?? 0) > 0).length
      const dec = stocks.filter(s => (s.percentChange ?? 0) < 0).length

      const gold = commodities?.metals?.goldLatest ?? commodities?.metals?.gold?.at(-1)?.value ?? null
      const goldSeries = commodities?.metals?.gold ?? []
      const goldPrev = commodities?.metals?.goldPrevious && commodities.metals.goldPrevious > 0
        ? commodities.metals.goldPrevious
        : goldSeries.length >= 2 ? goldSeries[goldSeries.length - 2].value : null

      const petrolSeries = commodities?.fuel?.petrol ?? []
      const petrol = petrolSeries.at(-1)?.value ?? null
      const petrolPrev = petrolSeries.length >= 2 ? petrolSeries[petrolSeries.length - 2].value : null

      const rateLatest = rateSeries.at(-1)?.value ?? null
      const ratePrev = rateSeries.length >= 2 ? rateSeries[rateSeries.length - 2].value : null

      setLive({
        rate: rateLatest,
        ratePct: pctDelta(rateLatest, ratePrev),
        nepse: v > 0 ? { v, chg, pct } : null,
        breadth: stocks.length ? { adv, dec } : null,
        wbCount: wb > 0 ? wb : null,
        temp: (wx as CurrentWeather | null)?.temperature_2m ?? null,
        pm25: pm,
        gold,
        goldPct: pctDelta(gold, goldPrev),
        petrol,
        petrolPct: pctDelta(petrol, petrolPrev),
      })
    }
    load()
    return () => { cancelled = true }
  }, [])

  const tape: { label: string; value: string; href: string; up?: boolean }[] = []
  if (live.nepse) tape.push({ label: t(m["NEPSE"]), value: `${live.nepse.v.toFixed(2)}${fmtPct(live.nepse.pct)}`, href: '/market', up: pctDirection(live.nepse.pct) })
  if (live.rate) tape.push({ label: 'USD/NPR', value: `${formatNprRate(live.rate)}${fmtPct(live.ratePct)}`, href: '/economy#prices', up: pctDirection(live.ratePct) })
  if (live.gold != null) tape.push({ label: t(m["Gold/tola"]), value: `${formatNprExact(live.gold)}${fmtPct(live.goldPct)}`, href: '/economy#everyday', up: pctDirection(live.goldPct) })
  if (live.petrol != null) tape.push({ label: t(m["Petrol/L"]), value: `${formatNprExact(live.petrol)}${fmtPct(live.petrolPct)}`, href: '/economy#everyday', up: pctDirection(live.petrolPct) })
  if (live.breadth) {
    tape.push({ label: t(m["Advances"]), value: String(live.breadth.adv), href: '/market#market-table', up: true })
    tape.push({ label: t(m["Declines"]), value: String(live.breadth.dec), href: '/market#market-table', up: false })
  }
  if (live.temp != null) tape.push({ label: t(m["Kathmandu"]), value: `${live.temp.toFixed(1)}°C`, href: '/environment' })
  if (live.pm25 != null) tape.push({ label: 'PM2.5', value: `${live.pm25.toFixed(1)}`, href: '/environment', up: live.pm25 < 35.5 })
  tape.push({ label: t(m["Entities tracked"]), value: String(trackedTotal), href: '/companies' })
  tape.push({ label: t(m["Project value"]), value: budget(totalBudgetCr), href: '/projects' })
  // short tapes leave a blank gap on wide screens - repeat until the track overflows
  const loop = tape.length < 6 ? [...tape, ...tape, ...tape, ...tape] : [...tape, ...tape]

  return (
    <div className="content-wrap">
      {/* ── Discover Nepal ── */}
      <section className="home-hero">
        <div className="min-w-0">
          <p className="home-hero-kicker">{t(m["Public data, made clear"])}</p>
          <h1>{t(m["Understand Nepal through public data."])}</h1>
          <p className="max-w-[570px] [margin:.9rem_0_0] text-text-secondary text-[clamp(.9rem,_1.2vw,_1rem)] leading-[1.65]">{t(m["Explore the places, public decisions, projects, markets, and environmental signals shaping the country."])}</p>
          <form className="home-hero-search" action="/search" role="search">
            <Search size={19} aria-hidden="true" />
            <input type="search" name="q" aria-label={t(m["Search Drishti"])} placeholder={t(m['Search places, agencies, projects, companies…'])} />
            <button type="submit">{t(shell.Search)} <ArrowRight size={15} /></button>
          </form>
          <nav className="home-hero-topics" aria-label={t(m["Explore Drishti"])}>
            <Link href="/provinces"><MapPin size={15} /> {t(shell.Places)}</Link>
            <Link href="/agencies"><Landmark size={15} /> {t(shell.Government)}</Link>
            <Link href="/projects"><FolderKanban size={15} /> {t(shell.Projects)}</Link>
            <Link href="/environment"><CloudSun size={15} /> {t(shell.Environment)}</Link>
            <Link href="/economy"><Globe2 size={15} /> {t(shell.Economy)}</Link>
          </nav>
          <div className="home-hero-meta">
            <Link href="/calendar" className="hero-date-link" aria-label={t(m["Open Nepali calendar"])}>
              <CalendarDays size={13} aria-hidden="true" />
              <strong>{locale === 'ne' ? `वि.सं. ${n(nepaliToday.y)} ${BS_MONTHS_NE[nepaliToday.m]} ${n(nepaliToday.d)}` : `${nepaliToday.y} ${BS_MONTHS_EN[nepaliToday.m]} ${nepaliToday.d} BS`}</strong>
              <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
            <span className="text-text-tertiary">{locale === 'ne' ? `${formatLocaleDate(now, locale, { hour: 'numeric', minute: '2-digit', hour12: true })} नेपाल समय` : `${nptTime12(now)} NPT`}</span>
          </div>
        </div>

        <aside className="home-hero-snapshot" aria-label={t(m["A snapshot of Nepal today"])}>
          <HomeProvinceMap />
          <div className="home-map-record">
            <div className="home-map-story">
              <span className="text-text-tertiary text-type-micro font-[750] tracking-[.1em]">{t(m["LATEST PUBLIC RECORD"])}</span>
              {signals[0] ? (
                <Link href={signals[0].href} className="home-snapshot-story">
                  <strong>{signals[0].title}</strong>
                  <span>{signalKind(signals[0].kind)} · {signals[0].detail}</span>
                </Link>
              ) : (
                <Link href="/news" className="home-snapshot-story">
                  <strong>{t(m["Follow the latest from Nepal's public institutions"])}</strong>
                  <span>{t(m["Government updates, legislation, and public projects"])}</span>
                </Link>
              )}
            </div>
            <div className="home-map-now">
              <Link href="/environment" aria-label={t(m['Kathmandu weather, {value}'], { value: live.temp != null ? t(m['{value} degrees'], { value: n(live.temp.toFixed(1)) }) : t(m['latest conditions']) })}>
                <CloudSun size={16} /><span><small>{t(m.Kathmandu).toLocaleUpperCase()}</small><strong>{live.temp != null ? `${n(live.temp.toFixed(1))}°` : t(m.Weather)}</strong></span>
              </Link>
              <Link href="/market" aria-label={t(m['NEPSE market index, {value}'], { value: live.nepse ? n(live.nepse.v.toFixed(2)) : t(m['latest data']) })}>
                <TrendingUp size={16} /><span><small>{t(m.NEPSE)}</small><strong>{live.nepse ? n(live.nepse.v.toFixed(2)) : t(shell.Market)}</strong></span>
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {/* ── Live figures ── */}
      {tape.length > 0 && (
        <div className="ticker" aria-label={t(m["Live and recently published figures"])}>
          <div className="ticker-track">
            {loop.map((t, i) => (
              <Link key={i} href={t.href} className="ticker-item">
                <span className="text-text-tertiary text-type-caption tracking-[.1em] uppercase font-bold">{t.label}</span>
                <strong className={t.up === undefined ? '' : t.up ? 'ticker-up' : 'ticker-down'}>{n(t.value)}</strong>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── KPI cards ── */}
      <section className="metric-grid">
        <Link href="/companies" className="metric-card accent no-underline text-inherit">
          <Database size={18} /><p>{t(m['Entities tracked'])}</p><strong>{n(trackedTotal)}</strong><span>{t(m['{enterprises} enterprises · {projects} projects'], { enterprises: n(companies.length), projects: n(projects.length) })}</span>
        </Link>
        <Link href="/projects" className="metric-card no-underline text-inherit">
          <FolderKanban size={18} /><p>{t(m['Project value tracked'])}</p><strong>{budget(totalBudgetCr)}</strong>
          <span className="positive"><TrendingUp size={14} /> {live.wbCount ? t(m['{count} World Bank projects co-financed'], { count: n(live.wbCount) }) : t(m['Sum of published budgets'])}</span>
        </Link>
        <Link href="/market" className="metric-card no-underline text-inherit">
          <Landmark size={18} /><p>{t(m['NEPSE index'])}</p><strong>{live.nepse ? n(live.nepse.v.toFixed(2)) : '-'}</strong>
          {live.nepse
            ? <span className={live.nepse.chg >= 0 ? 'positive' : 'negative'}>{live.nepse.chg >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {t(m['{change} today'], { change: n(`${live.nepse.chg >= 0 ? '+' : ''}${live.nepse.chg.toFixed(2)}`) })}</span>
            : <span>{t(m['Live when market feeds answer'])}</span>}
        </Link>
        <Link href="/economy#prices" className="metric-card no-underline text-inherit">
          <Globe2 size={18} /><p>{t(m['Dollar rate today'])}</p><strong>{live.rate ? n(formatNprRate(live.rate)) : '-'}</strong>
          <span>{t(live.rate ? m['NRB official fixing'] : m['Fetching NRB feed…'])}</span>
        </Link>
      </section>

      {/* ── Trend + Signals ── */}
      <section className="feature-grid">
        <div className="grid content-start gap-3 min-w-0">
        <article className="panel">
          <div className="panel-head">
            <div><p className="eyebrow">{t(m['COMPANY FINANCES'])}</p><h3>{t(m['Who reported a profit?'])}</h3><p className="muted">{t(m['{count} operating enterprises · latest published results'], { count: n(operating.length) })}</p></div>
          </div>
          <div style={{ marginTop: '.75rem' }}>
            <strong style={{ fontSize: 'var(--type-title-md)', letterSpacing: '-.04em' }}>{t(m['{count} profitable'], { count: n(profitCount) })}</strong>
            <span style={{ marginLeft: '.5rem', fontSize: 'var(--type-label)', color: 'var(--text-secondary)' }}>{t(m['of {count} operating'], { count: n(operating.length) })}</span>
          </div>
          <div style={{ marginTop: '.75rem', display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
            {[
              { label: t(m.Profit), n: profitCount, color: 'var(--primary)', bg: 'var(--primary-50)' },
              { label: t(m.Loss), n: lossCount, color: 'var(--danger)', bg: 'var(--danger-light)' },
            ].map(r => (
              <div key={r.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-caption)', marginBottom: '.2rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{r.label}</span>
                  <strong>{n(r.n)}</strong>
                </div>
                <div style={{ height: 10, borderRadius: 6, background: r.bg, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${operating.length ? (r.n / operating.length) * 100 : 0}%`, background: r.color, borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '.6rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
            {t(m['Closed and pre-operation enterprises excluded - see Companies. Source: MoF PE reviews, annual reports.'])}
          </div>
        </article>

        <article className="panel">
          <div className="section-heading">
            <div><p className="eyebrow">{t(m['PUBLIC PROJECTS'])}</p><h2>{t(m['Progress at a glance'])}</h2></div>
            <Link href="/projects" className="text-button">{t(m['All projects'])} <ArrowUpRight size={14} /></Link>
          </div>
          <div className="home-project-progress flex items-center gap-[1.5rem] mt-[1rem]">
            <button
              type="button"
              className={`donut${hoveredProjectStatus ? ' is-hovered' : ''}`}
              style={donutStyle}
              onPointerMove={event => setHoveredProjectStatus(projectStatusAtPointer(event))}
              onPointerLeave={() => setHoveredProjectStatus(null)}
              onClick={event => {
                const status = projectStatusAtPointer(event)
                if (status) router.push(`/projects?status=${encodeURIComponent(status)}#tracker`)
              }}
              aria-label={hoveredProjectStatus
                ? t(m['{status}: {count} projects, {percent} percent. Click to filter the project directory.'], { status: t(m[hoveredProjectStatus]), count: n(statusCount(hoveredProjectStatus)), percent: n(statusPct(hoveredProjectStatus)) })
                : t(m['Project status chart. Hover a segment to see its count, then click to filter the project directory.'])}
              title={hoveredProjectStatus
                ? t(m['{status} · {count} projects · click to filter'], { status: t(m[hoveredProjectStatus]), count: n(statusCount(hoveredProjectStatus)) })
                : t(m['Hover a segment for its status and click to open matching projects'])}
            >
              <span aria-hidden="true">
                <strong>{n(hoveredProjectStatus ? statusCount(hoveredProjectStatus) : projects.length)}</strong>
                <small>{t(m[hoveredProjectStatus ?? 'projects'])}</small>
              </span>
            </button>
            <div className="progress-list">
              {projectProgressSegments.map(segment => (
                <Link
                  key={segment.status}
                  href={`/projects?status=${encodeURIComponent(segment.status)}#tracker`}
                  className="flex items-center justify-between gap-6 no-underline text-inherit"
                  onMouseEnter={() => setHoveredProjectStatus(segment.status)}
                  onMouseLeave={() => setHoveredProjectStatus(null)}
                >
                  <span><i className={`legend-dot ${segment.className}`} />{t(m[segment.status])}</span>
                  <strong>{n(statusCount(segment.status))} <small>{n(statusPct(segment.status))}%</small></strong>
                </Link>
              ))}
            </div>
          </div>
          <div className="location-strip"><Globe2 size={16} /><span>{t(m['Projects across'])} <strong>{t(m['{count} provinces'], { count: n(provinceCount) })}</strong></span><Link href="/projects">{t(m['Explore tracker'])} <ArrowUpRight size={13} /></Link></div>
        </article>
        </div>

        <article className="panel">
          <div className="panel-head">
            <div><p className="eyebrow">{t(m['RECENT ACTIVITY'])}</p><h3>{t(m['What changed'])}</h3></div>
            <Activity style={{ color: 'var(--accent)' }} size={20} />
          </div>
          {signals.length ? signals.slice(0, 4).map(signal => {
            const date = new Date(signal.date)
            const dateLabel = Number.isFinite(date.getTime())
              ? formatLocaleDate(date, locale, { month: 'short', day: 'numeric' })
              : signal.date
            const inner = <><div className="signal-number" aria-hidden="true">{signalKind(signal.kind).slice(0, 1)}</div><div><strong>{signal.title}</strong><p>{signal.detail}</p><small className="text-tertiary">{signalKind(signal.kind)} · {dateLabel}</small></div></>
            return signal.href.startsWith('http')
              ? <a className="signal no-underline text-inherit" key={signal.id} href={signal.href} target="_blank" rel="noreferrer">{inner}</a>
              : <Link className="signal no-underline text-inherit" key={signal.id} href={signal.href}>{inner}</Link>
          }) : <p className="muted" style={{ margin: '.8rem 0 1rem', fontSize: 'var(--type-label)' }}>{t(m['Checking government updates, bills and tracked records…'])}</p>}
          <Link href="/news" className="panel-link">{t(m['Browse recent news and records'])} <ArrowUpRight size={14} /></Link>
        </article>
      </section>

      {/* ── Environment + Sources ── */}
      <section className="lower-grid">
        <article className="panel sky-panel">
          <div className="section-heading">
            <div><p className="eyebrow">{t(m['LIVE ENVIRONMENT'])}</p><h2>{t(m['Sky over Kathmandu'])}</h2></div>
            <Link href="/environment" className="text-button">{t(m['Full picture'])} <ArrowUpRight size={14} /></Link>
          </div>
          <div className="sky-now">
            <CloudSun size={30} />
            <strong>{live.temp != null ? `${n(live.temp.toFixed(1))}°C` : '-'}</strong>
            <span>{live.pm25 != null ? `PM2.5 ${n(live.pm25.toFixed(1))} µg/m³` : t(m['Reading sensors…'])}</span>
          </div>
          <p className="muted">{t(m['Monsoon floods and winter smog move budgets. Weather, air and Earthquake sit beside every project.'])}</p>
        </article>

        <article className="panel">
          <div className="section-heading">
            <div><p className="eyebrow">{t(m['RECENTLY PUBLISHED'])}</p><h2>{t(m['Latest source updates'])}</h2></div>
            <Link href="/sources" className="text-button">{t(m['All sources'])} <ArrowUpRight size={14} /></Link>
          </div>
          {sources.slice(0, 3).map(s => (
            <a className="source-row" key={s.title} href={s.url} target="_blank" rel="noreferrer">
              <div className="w-[32px] h-[32px] grid place-items-center bg-sunken rounded-[8px] text-accent shrink-0"><FileText size={16} /></div>
              <div><strong>{s.title}</strong><p>{s.publisher} · {s.date}</p></div>
              <ArrowUpRight size={14} />
            </a>
          ))}
        </article>
      </section>
    </div>
  )
}
