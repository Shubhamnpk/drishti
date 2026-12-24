'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, CircleAlert, CloudSun, Coins, Database, FileText, FolderKanban, Fuel, Globe2, Landmark, TrendingDown, TrendingUp } from 'lucide-react'
import { StatusBadge } from '@/components/shared'
import { companies, projects, parseBudgetCr, projectProgressLabel, sources } from '@/lib/data'
import { fetchUsdNprSeries } from '@/lib/nrb'
import { fetchNepseIndex, fetchNepseStocks } from '@/lib/nepse'
import { BS_MONTHS_EN, bsToday, nptTime12 } from '@/lib/calendar'
import { isNptDay } from '@/lib/time'
import { formatNpr, formatNprExact, formatNprRate, formatNprText } from '@/lib/currency'
import { fetchWbProjectCount } from '@/lib/api'
import type { CommodityPrices } from '@/lib/commodity-prices'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'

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

const operating = companies.filter(c => c.operatingStatus === 'Operating')
const profitCount = operating.filter(c => c.resultType === 'up').length
const lossCount = operating.filter(c => c.resultType === 'down').length

const signalProject = projects.find(p => p.status === 'Delayed')
const signalCompany = companies.find(c => c.operatingStatus === 'Operating' && c.resultType === 'down')

// Donut segments (degrees) from live status shares: completed+on-track, at-risk, delayed
const donutA = ((statusCount('Completed') + statusCount('On track')) / projects.length) * 360
const donutB = donutA + (statusCount('At risk') / projects.length) * 360
const donutStyle = {
  background: `conic-gradient(var(--accent) 0deg ${donutA}deg, var(--warning) ${donutA}deg ${donutB}deg, var(--danger) ${donutB}deg 360deg)`,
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

function ChipPct({ pct }: { pct: number | null }) {
  const text = fmtPctText(pct)
  if (!text) return null
  const dir = pctDirection(pct)
  const cls = dir === undefined ? '' : dir ? ' is-up' : ' is-down'
  return <span className={`chip-pct${cls}`}>{text}</span>
}

const STARS = [
  { l: '6%', t: '12%', s: 2, d: '0s' }, { l: '16%', t: '30%', s: 1.5, d: '-.8s' },
  { l: '28%', t: '10%', s: 2.5, d: '-1.6s' }, { l: '40%', t: '24%', s: 1.5, d: '-.4s' },
  { l: '52%', t: '8%', s: 2, d: '-2.1s' }, { l: '64%', t: '28%', s: 1.5, d: '-1.2s' },
  { l: '76%', t: '12%', s: 2, d: '-.6s' }, { l: '86%', t: '34%', s: 1.5, d: '-1.9s' },
  { l: '12%', t: '52%', s: 1.5, d: '-1s' }, { l: '34%', t: '44%', s: 2, d: '-2.4s' },
  { l: '58%', t: '52%', s: 1.5, d: '-.2s' }, { l: '80%', t: '58%', s: 2, d: '-1.5s' },
]

export default function HomePage() {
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
  const [isDay, setIsDay] = useState(true)
  const [now, setNow] = useState(() => new Date())
  const nepaliToday = bsToday()

  useEffect(() => {
    setIsDay(isNptDay())
    const t = setInterval(() => {
      setIsDay(isNptDay())
      setNow(new Date())
    }, 30000)
    return () => clearInterval(t)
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
      {/* ── Live ticker tape ── */}
      {tape.length > 0 && (
        <div className="ticker" aria-hidden={false}>
          <div className="ticker-track">
            {loop.map((t, i) => (
              <Link key={i} href={t.href} className="ticker-item">
                <span className="ticker-label">{t.label}</span>
                <strong className={t.up === undefined ? '' : t.up ? 'ticker-up' : 'ticker-down'}>{t.value}</strong>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Hero ── */}
      <section className="hero">
        <div>
          <p className="eyebrow">NEPAL · PUBLIC DATA, MADE CLEAR</p>
          <h1>Where does the nation&apos;s money go?</h1>
          <p className="lede">
            Drishti follows every rupee through Nepal&apos;s government-owned companies and public
            infrastructure - from annual reports to live markets, weather to Earthquake.
          </p>
          <div className="hero-cta">
            <Link href="/companies" className="cta-primary">Explore companies <ArrowRight size={15} /></Link>
            <Link href="/projects" className="cta-ghost">Track projects <ArrowUpRight size={15} /></Link>
          </div>
          <div className="hero-meta">
            <span className="live-dot" />
            <strong>{nptTime12(now)} NPT</strong>
            <span>·</span>
            <Link href="/calendar" className="hero-date-link" aria-label="Open Nepali calendar">
              <CalendarDays size={13} aria-hidden="true" />
              <strong>{nepaliToday.y} {BS_MONTHS_EN[nepaliToday.m]} {nepaliToday.d} BS</strong>
              <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
            <span>·</span>
            <span>Source publication dates are shown on the registry</span>
            <span>·</span>
            <span>Official sources indexed · tape figures are live where marked</span>
          </div>
        </div>
        <aside className={`hero-visual${isDay ? '' : ' night'}`} aria-label="Live Nepal snapshot">
          {isDay ? (
            <div className="sun" />
          ) : (
            <>
              <div className="moon" />
              {STARS.map((s, i) => (
                <span key={i} className="star" style={{ left: s.l, top: s.t, width: s.s, height: s.s, animationDelay: s.d }} />
              ))}
            </>
          )}
          <svg className="ridge" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,90 L50,55 L95,78 L150,35 L210,70 L265,30 L320,66 L370,45 L400,60 L400,120 L0,120 Z" fill="rgba(6,40,32,.55)" />
            <path d="M0,100 L70,72 L140,92 L220,60 L300,88 L400,74 L400,120 L0,120 Z" fill="rgba(4,26,21,.7)" />
          </svg>
          <Link href="/market" className="chip chip-1" aria-label="NEPSE index — open market board">
            <TrendingUp size={16} style={{ color: 'var(--accent)' }} />
            <div>
              <small>NEPSE</small>
              <span className="chip-val">
                <strong>{live.nepse ? live.nepse.v.toFixed(2) : '-'}</strong>
                {live.nepse && <ChipPct pct={live.nepse.pct} />}
              </span>
            </div>
          </Link>
          <Link href="/economy#prices" className="chip chip-2" aria-label="USD to NPR exchange rate — open economy prices section">
            <Globe2 size={16} style={{ color: 'var(--accent)' }} />
            <div>
              <small>USD / NPR · NRB</small>
              <span className="chip-val">
                <strong>{live.rate ? formatNprRate(live.rate) : '-'}</strong>
                {live.rate != null && <ChipPct pct={live.ratePct} />}
              </span>
            </div>
          </Link>
          <Link href="/economy#everyday" className="chip chip-4" aria-label="Gold price per tola — open everyday prices section">
            <Coins size={16} style={{ color: '#c8952a' }} />
            <div>
              <small>Gold · Tola</small>
              <span className="chip-val">
                <strong>{live.gold != null ? formatNprExact(live.gold) : '-'}</strong>
                {live.gold != null && <ChipPct pct={live.goldPct} />}
              </span>
            </div>
          </Link>
          <Link href="/economy#everyday" className="chip chip-5" aria-label="Petrol price per litre — open everyday prices section">
            <Fuel size={16} style={{ color: '#e11d48' }} />
            <div>
              <small>Petrol · Litre</small>
              <span className="chip-val">
                <strong>{live.petrol != null ? formatNprExact(live.petrol) : '-'}</strong>
                {live.petrol != null && <ChipPct pct={live.petrolPct} />}
              </span>
            </div>
          </Link>
          <Link href="/environment" className="chip chip-3" aria-label="Kathmandu weather and PM2.5 — open environment page">
            <CloudSun size={16} style={{ color: 'var(--accent)' }} />
            <div><small>Kathmandu · PM2.5</small><strong>{live.temp != null ? `${live.temp.toFixed(1)}°C` : '-'}{live.pm25 != null ? ` · ${live.pm25.toFixed(0)}` : ''}</strong></div>
          </Link>
        </aside>
      </section>

      {/* ── KPI cards ── */}
      <section className="metric-grid">
        <article className="metric-card accent">
          <Database size={18} /><p>Entities tracked</p><strong>{trackedTotal}</strong><span>{companies.length} enterprises · {projects.length} projects</span>
        </article>
        <article className="metric-card">
          <FolderKanban size={18} /><p>Project value tracked</p><strong>{fmtBudgetCr(totalBudgetCr)}</strong>
          <span className="positive"><TrendingUp size={14} /> {live.wbCount ? `${live.wbCount} World Bank projects co-financed` : 'Sum of published budgets'}</span>
        </article>
        <article className="metric-card">
          <Landmark size={18} /><p>NEPSE index</p><strong>{live.nepse ? live.nepse.v.toFixed(2) : '-'}</strong>
          {live.nepse
            ? <span className={live.nepse.chg >= 0 ? 'positive' : 'negative'}>{live.nepse.chg >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {live.nepse.chg >= 0 ? '+' : ''}{live.nepse.chg.toFixed(2)} today</span>
            : <span>Live when market feeds answer</span>}
        </article>
        <article className="metric-card">
          <Globe2 size={18} /><p>Dollar rate today</p><strong>{live.rate ? formatNprRate(live.rate) : '-'}</strong>
          <span>{live.rate ? 'NRB official fixing' : 'Fetching NRB feed…'}</span>
        </article>
      </section>

      {/* ── Trend + Signals ── */}
      <section className="feature-grid">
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
          <div className="panel-head">
            <div><p className="eyebrow">WHAT NEEDS A CLOSER LOOK</p><h3>Signals from the latest records</h3></div>
            <CircleAlert style={{ color: 'var(--danger)' }} size={20} />
          </div>
          {signalProject && (
            <div className="signal"><div className="signal-number">01</div><div><strong>{signalProject.name}</strong><p>Physical progress {projectProgressLabel(signalProject)} · target {formatNprText(signalProject.target)}.</p><StatusBadge status={signalProject.status} /></div></div>
          )}
          {signalCompany && (
            <div className="signal"><div className="signal-number">02</div><div><strong>{signalCompany.name}</strong><p>{formatNprText(signalCompany.result)} · {signalCompany.year}.</p><StatusBadge status={signalCompany.operatingStatus} /></div></div>
          )}
          <Link href="/projects" className="panel-link">See all signals <ArrowUpRight size={14} /></Link>
        </article>
      </section>

      {/* ── Projects + Environment + Sources ── */}
      <section className="lower-grid-3">
        <article className="panel">
          <div className="section-heading">
            <div><p className="eyebrow">PUBLIC PROJECTS</p><h2>Progress at a glance</h2></div>
            <Link href="/projects" className="text-button">All projects <ArrowUpRight size={14} /></Link>
          </div>
          <div className="progress-overview">
            <div className="donut" style={donutStyle}><span><strong>{projects.length}</strong><small>projects</small></span></div>
            <div className="progress-list">
              <div><span><i className="legend-dot navy" />Completed</span><strong>{statusCount('Completed')} <small>{statusPct('Completed')}%</small></strong></div>
              <div><span><i className="legend-dot green" />On track</span><strong>{statusCount('On track')} <small>{statusPct('On track')}%</small></strong></div>
              <div><span><i className="legend-dot amber" />At risk</span><strong>{statusCount('At risk')} <small>{statusPct('At risk')}%</small></strong></div>
              <div><span><i className="legend-dot red" />Delayed</span><strong>{statusCount('Delayed')} <small>{statusPct('Delayed')}%</small></strong></div>
            </div>
          </div>
          <div className="location-strip"><Globe2 size={16} /><span>Projects across <strong>{provinceCount} provinces</strong></span><Link href="/projects">Explore tracker <ArrowUpRight size={13} /></Link></div>
        </article>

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
              <div className="file-icon"><FileText size={16} /></div>
              <div><strong>{s.title}</strong><p>{s.publisher} · {s.date}</p></div>
              <ArrowUpRight size={14} />
            </a>
          ))}
        </article>
      </section>
    </div>
  )
}
