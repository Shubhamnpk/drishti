'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CalendarDays, CloudSun, Database, FileText, FolderKanban, Globe2, Landmark, MapPin, Search, TrendingDown, TrendingUp } from 'lucide-react'
import { companies, projects, parseBudgetCr, sources } from '@/lib/data'
import { fetchUsdNprSeries } from '@/lib/nrb'
import { fetchNepseIndex, fetchNepseStocks } from '@/lib/nepse'
import { BS_MONTHS_EN, bsToday, nptTime12 } from '@/lib/calendar'
import { formatNpr, formatNprExact, formatNprRate } from '@/lib/currency'
import { fetchWbProjectCount } from '@/lib/api'
import type { CommodityPrices } from '@/lib/commodity-prices'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { HomeProvinceMap } from '@/components/home-province-map'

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
  if (live.nepse) tape.push({ label: 'NEPSE', value: `${live.nepse.v.toFixed(2)}${fmtPct(live.nepse.pct)}`, href: '/market', up: pctDirection(live.nepse.pct) })
  if (live.rate) tape.push({ label: 'USD/NPR', value: `${formatNprRate(live.rate)}${fmtPct(live.ratePct)}`, href: '/economy#prices', up: pctDirection(live.ratePct) })
  if (live.gold != null) tape.push({ label: 'Gold/tola', value: `${formatNprExact(live.gold)}${fmtPct(live.goldPct)}`, href: '/economy#everyday', up: pctDirection(live.goldPct) })
  if (live.petrol != null) tape.push({ label: 'Petrol/L', value: `${formatNprExact(live.petrol)}${fmtPct(live.petrolPct)}`, href: '/economy#everyday', up: pctDirection(live.petrolPct) })
  if (live.breadth) {
    tape.push({ label: 'Advances', value: String(live.breadth.adv), href: '/market#market-table', up: true })
    tape.push({ label: 'Declines', value: String(live.breadth.dec), href: '/market#market-table', up: false })
  }
  if (live.temp != null) tape.push({ label: 'Kathmandu', value: `${live.temp.toFixed(1)}°C`, href: '/environment' })
  if (live.pm25 != null) tape.push({ label: 'PM2.5', value: `${live.pm25.toFixed(1)}`, href: '/environment', up: live.pm25 < 35.5 })
  tape.push({ label: 'Entities tracked', value: String(trackedTotal), href: '/companies' })
  tape.push({ label: 'Project value', value: fmtBudgetCr(totalBudgetCr), href: '/projects' })
  // short tapes leave a blank gap on wide screens - repeat until the track overflows
  const loop = tape.length < 6 ? [...tape, ...tape, ...tape, ...tape] : [...tape, ...tape]

  return (
    <div className="content-wrap">
      {/* ── Discover Nepal ── */}
      <section className="home-hero">
        <div className="min-w-0">
          <p className="home-hero-kicker">Public data, made clear</p>
          <h1>Understand Nepal through public data.</h1>
          <p className="max-w-[570px] [margin:.9rem_0_0] text-text-secondary text-[clamp(.9rem,_1.2vw,_1rem)] leading-[1.65]">Explore the places, public decisions, projects, markets, and environmental signals shaping the country.</p>
          <form className="home-hero-search" action="/search" role="search">
            <Search size={19} aria-hidden="true" />
            <input type="search" name="q" aria-label="Search Drishti" placeholder="Search places, agencies, projects, companies…" />
            <button type="submit">Search <ArrowRight size={15} /></button>
          </form>
          <nav className="home-hero-topics" aria-label="Explore Drishti">
            <Link href="/provinces"><MapPin size={15} /> Places</Link>
            <Link href="/agencies"><Landmark size={15} /> Government</Link>
            <Link href="/projects"><FolderKanban size={15} /> Projects</Link>
            <Link href="/environment"><CloudSun size={15} /> Environment</Link>
            <Link href="/economy"><Globe2 size={15} /> Economy</Link>
          </nav>
          <div className="home-hero-meta">
            <Link href="/calendar" className="hero-date-link" aria-label="Open Nepali calendar">
              <CalendarDays size={13} aria-hidden="true" />
              <strong>{nepaliToday.y} {BS_MONTHS_EN[nepaliToday.m]} {nepaliToday.d} BS</strong>
              <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
            <span className="text-text-tertiary">{nptTime12(now)} NPT</span>
          </div>
        </div>

        <aside className="home-hero-snapshot" aria-label="A snapshot of Nepal today">
          <HomeProvinceMap />
          <div className="home-map-record">
            <div className="home-map-story">
              <span className="text-text-tertiary text-[.52rem] font-[750] tracking-[.1em]">LATEST PUBLIC RECORD</span>
              {signals[0] ? (
                <Link href={signals[0].href} className="home-snapshot-story">
                  <strong>{signals[0].title}</strong>
                  <span>{signals[0].kind} · {signals[0].detail}</span>
                </Link>
              ) : (
                <Link href="/news" className="home-snapshot-story">
                  <strong>Follow the latest from Nepal&apos;s public institutions</strong>
                  <span>Government updates, legislation, and public projects</span>
                </Link>
              )}
            </div>
            <div className="home-map-now">
              <Link href="/environment" aria-label={`Kathmandu weather, ${live.temp != null ? `${live.temp.toFixed(1)} degrees` : 'latest conditions'}`}>
                <CloudSun size={16} /><span><small>KATHMANDU</small><strong>{live.temp != null ? `${live.temp.toFixed(1)}°` : 'Weather'}</strong></span>
              </Link>
              <Link href="/market" aria-label={`NEPSE market index, ${live.nepse ? live.nepse.v.toFixed(2) : 'latest data'}`}>
                <TrendingUp size={16} /><span><small>NEPSE</small><strong>{live.nepse ? live.nepse.v.toFixed(2) : 'Market'}</strong></span>
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {/* ── Live figures ── */}
      {tape.length > 0 && (
        <div className="ticker" aria-label="Live and recently published figures">
          <div className="ticker-track">
            {loop.map((t, i) => (
              <Link key={i} href={t.href} className="ticker-item">
                <span className="text-text-tertiary text-[.6rem] tracking-[.1em] uppercase font-bold">{t.label}</span>
                <strong className={t.up === undefined ? '' : t.up ? 'ticker-up' : 'ticker-down'}>{t.value}</strong>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── KPI cards ── */}
      <section className="metric-grid">
        <Link href="/companies" className="metric-card accent no-underline text-inherit">
          <Database size={18} /><p>Entities tracked</p><strong>{trackedTotal}</strong><span>{companies.length} enterprises · {projects.length} projects</span>
        </Link>
        <Link href="/projects" className="metric-card no-underline text-inherit">
          <FolderKanban size={18} /><p>Project value tracked</p><strong>{fmtBudgetCr(totalBudgetCr)}</strong>
          <span className="positive"><TrendingUp size={14} /> {live.wbCount ? `${live.wbCount} World Bank projects co-financed` : 'Sum of published budgets'}</span>
        </Link>
        <Link href="/market" className="metric-card no-underline text-inherit">
          <Landmark size={18} /><p>NEPSE index</p><strong>{live.nepse ? live.nepse.v.toFixed(2) : '-'}</strong>
          {live.nepse
            ? <span className={live.nepse.chg >= 0 ? 'positive' : 'negative'}>{live.nepse.chg >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {live.nepse.chg >= 0 ? '+' : ''}{live.nepse.chg.toFixed(2)} today</span>
            : <span>Live when market feeds answer</span>}
        </Link>
        <Link href="/economy#prices" className="metric-card no-underline text-inherit">
          <Globe2 size={18} /><p>Dollar rate today</p><strong>{live.rate ? formatNprRate(live.rate) : '-'}</strong>
          <span>{live.rate ? 'NRB official fixing' : 'Fetching NRB feed…'}</span>
        </Link>
      </section>

      {/* ── Trend + Signals ── */}
      <section className="feature-grid">
        <div className="grid content-start gap-3 min-w-0">
        <article className="panel">
          <div className="panel-head">
            <div><p className="eyebrow">COMPANY FINANCES</p><h3>Who reported a profit?</h3><p className="muted">{operating.length} operating enterprises · latest published results</p></div>
          </div>
          <div style={{ marginTop: '.75rem' }}>
            <strong style={{ fontSize: '1.5rem', letterSpacing: '-.04em' }}>{profitCount} profitable</strong>
            <span style={{ marginLeft: '.5rem', fontSize: '.72rem', color: 'var(--text-secondary)' }}>of {operating.length} operating</span>
          </div>
          <div style={{ marginTop: '.75rem', display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
            {[
              { label: 'Profit', n: profitCount, color: 'var(--primary)', bg: 'var(--primary-50)' },
              { label: 'Loss', n: lossCount, color: 'var(--danger)', bg: 'var(--danger-light)' },
            ].map(r => (
              <div key={r.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.68rem', marginBottom: '.2rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{r.label}</span>
                  <strong>{r.n}</strong>
                </div>
                <div style={{ height: 10, borderRadius: 6, background: r.bg, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${operating.length ? (r.n / operating.length) * 100 : 0}%`, background: r.color, borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '.6rem', fontSize: '.62rem', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
            Closed and pre-operation enterprises excluded - see Companies. Source: MoF PE reviews, annual reports.
          </div>
        </article>

        <article className="panel">
          <div className="section-heading">
            <div><p className="eyebrow">PUBLIC PROJECTS</p><h2>Progress at a glance</h2></div>
            <Link href="/projects" className="text-button">All projects <ArrowUpRight size={14} /></Link>
          </div>
          <div className="flex items-center gap-[1.5rem] mt-[1rem]">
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
                ? `${hoveredProjectStatus}: ${statusCount(hoveredProjectStatus)} projects, ${statusPct(hoveredProjectStatus)} percent. Click to filter the project directory.`
                : 'Project status chart. Hover a segment to see its count, then click to filter the project directory.'}
              title={hoveredProjectStatus
                ? `${hoveredProjectStatus} · ${statusCount(hoveredProjectStatus)} projects · click to filter`
                : 'Hover a segment for its status and click to open matching projects'}
            >
              <span aria-hidden="true">
                <strong>{hoveredProjectStatus ? statusCount(hoveredProjectStatus) : projects.length}</strong>
                <small>{hoveredProjectStatus ?? 'projects'}</small>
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
                  <span><i className={`legend-dot ${segment.className}`} />{segment.status}</span>
                  <strong>{statusCount(segment.status)} <small>{statusPct(segment.status)}%</small></strong>
                </Link>
              ))}
            </div>
          </div>
          <div className="location-strip"><Globe2 size={16} /><span>Projects across <strong>{provinceCount} provinces</strong></span><Link href="/projects">Explore tracker <ArrowUpRight size={13} /></Link></div>
        </article>
        </div>

        <article className="panel">
          <div className="panel-head">
            <div><p className="eyebrow">RECENT ACTIVITY</p><h3>What changed</h3></div>
            <Activity style={{ color: 'var(--accent)' }} size={20} />
          </div>
          {signals.length ? signals.slice(0, 4).map(signal => {
            const date = new Date(signal.date)
            const dateLabel = Number.isFinite(date.getTime())
              ? new Intl.DateTimeFormat('en-NP', { month: 'short', day: 'numeric', timeZone: 'Asia/Kathmandu' }).format(date)
              : signal.date
            const inner = <><div className="signal-number" aria-hidden="true">{signal.kind.slice(0, 1)}</div><div><strong>{signal.title}</strong><p>{signal.detail}</p><small className="text-tertiary">{signal.kind} · {dateLabel}</small></div></>
            return signal.href.startsWith('http')
              ? <a className="signal no-underline text-inherit" key={signal.id} href={signal.href} target="_blank" rel="noreferrer">{inner}</a>
              : <Link className="signal no-underline text-inherit" key={signal.id} href={signal.href}>{inner}</Link>
          }) : <p className="muted" style={{ margin: '.8rem 0 1rem', fontSize: '.75rem' }}>Checking government updates, bills and tracked records…</p>}
          <Link href="/news" className="panel-link">Browse recent news and records <ArrowUpRight size={14} /></Link>
        </article>
      </section>

      {/* ── Environment + Sources ── */}
      <section className="lower-grid">
        <article className="panel sky-panel">
          <div className="section-heading">
            <div><p className="eyebrow">LIVE ENVIRONMENT</p><h2>Sky over Kathmandu</h2></div>
            <Link href="/environment" className="text-button">Full picture <ArrowUpRight size={14} /></Link>
          </div>
          <div className="sky-now">
            <CloudSun size={30} />
            <strong>{live.temp != null ? `${live.temp.toFixed(1)}°C` : '-'}</strong>
            <span>{live.pm25 != null ? `PM2.5 ${live.pm25.toFixed(1)} µg/m³` : 'Reading sensors…'}</span>
          </div>
          <p className="muted">Monsoon floods and winter smog move budgets. Weather, air and Earthquake sit beside every project.</p>
        </article>

        <article className="panel">
          <div className="section-heading">
            <div><p className="eyebrow">RECENTLY PUBLISHED</p><h2>Latest source updates</h2></div>
            <Link href="/sources" className="text-button">All sources <ArrowUpRight size={14} /></Link>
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
