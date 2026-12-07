'use client'

import Link from 'next/link'
import { useEffect, useState, useCallback } from 'react'
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, BarChart3, Users, Zap, Globe2, Heart, GraduationCap, Leaf, Landmark, Banknote, ChartLine, Info, Maximize2 } from 'lucide-react'
import { BarChart, LineChart } from '@/components/charts'
import { EconomyModal, type EconomyModalData } from '@/components/economy-modal'
import { EverydayPrices } from '@/components/everyday-prices'
import {
  fetchEconomyCore,
  fetchEconomyGrowth,
  fetchEconomyPeople,
  fetchEconomyPrices,
  fetchEconomyStructure,
  pctChange,
  type EconomyCoreData,
  type EconomyData,
  type EconomyGrowthData,
  type EconomyPeopleData,
  type EconomyPricesData,
  type EconomyStructureData,
  type WbDataPoint,
} from '@/lib/api'
import { formatNpr, formatNprRate, formatFxPair, formatNum, formatUsd, NPR_SYMBOL, USD_SYMBOL } from '@/lib/currency'
import { getNrbUsdRate } from '@/lib/nrb'
import type { NepseMarketPulse } from '@/lib/types'

const CURRENT_YEAR = String(new Date().getFullYear())

/**
 * Split point for actual vs forecast. The user-facing "current year" is the
 * boundary: anything before it is history, it onward is projection. The WEO
 * vintage (e.g. 2025-04) only labels the source; it must not move the split
 * back to 2024/2025 while we are already past it.
 */
const FORECAST_START = Number(CURRENT_YEAR)

/** Current-year point if present, else the latest actual ≤ this year. */
function pickCurrent(arr: WbDataPoint[]): WbDataPoint | null {
  const clean = arr.filter(d => d.value != null)
  return clean.find(d => d.year === CURRENT_YEAR)
    ?? [...clean].reverse().find(d => Number(d.year) <= Number(CURRENT_YEAR))
    ?? clean[clean.length - 1]
    ?? null
}

/** The point for the year immediately before `year`. */
function pickPrev(arr: WbDataPoint[], year: string): WbDataPoint | null {
  return arr.find(d => d.year === String(Number(year) - 1) && d.value != null) ?? null
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatSessionDate(iso?: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return match ? `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}` : (iso ?? '')
}

function signed(n: number, digits = 2): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}`
}

/** IMF WEO nominal GDP is published in billions; World Bank GDP is in dollars. */
function imfGdpUsd(valueInBillions: number): number {
  return valueInBillions * 1_000_000_000
}

function formatImfGdp(valueInBillions: number): string {
  return formatUsd(imfGdpUsd(valueInBillions))
}

function formatTrendTooltip(value: number, label: string, unit?: string, displayValue?: string): string {
  if (label === 'GDP, nominal') return formatImfGdp(value)
  if (displayValue?.includes('%') || /%|of GDP|of total|of population|of labor force|net rate/i.test(unit ?? '')) {
    return `${value.toFixed(1)}%`
  }
  if (displayValue?.includes('yrs')) return `${value.toFixed(1)} yrs`
  if (displayValue?.includes('‰')) return `${value.toFixed(1)}‰`
  if (label === 'Mobile subscriptions') return `${value.toFixed(1)} per 100 people`
  if (label === 'Energy use pc') return `${value.toFixed(0)} kg oil eq.`
  if (label === 'GDP per capita' || label.includes('PPP')) return formatUsd(value)
  if (label === 'GINI inequality') return value.toFixed(1)
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function Stat({ icon: Icon, label, value, change, color, sparkData, sparkForecastFrom, onExpand }: {
  icon: React.ElementType; label: string; value: string; change?: number; color?: string; sparkData?: WbDataPoint[]; sparkForecastFrom?: number; onExpand?: () => void
}) {
  const up = (change ?? 0) >= 0
  return (
    <div onClick={onExpand} style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)',
      padding: '1.1rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '.35rem',
      boxShadow: 'var(--shadow-sm)', position: 'relative', overflow: 'hidden',
      cursor: onExpand ? 'pointer' : undefined, transition: 'box-shadow .15s, border-color .15s',
    }}
      onMouseEnter={e => { if (onExpand) { e.currentTarget.style.borderColor = color || 'var(--primary)'; e.currentTarget.style.boxShadow = `0 4px 16px ${color || 'var(--primary)'}15` } }}
      onMouseLeave={e => { if (onExpand) { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)' } }}
    >
      {onExpand && <Maximize2 size={11} style={{ position: 'absolute', top: '.7rem', right: '.7rem', color: 'var(--text-tertiary)' }} />}
      <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
        <Icon size={15} style={{ color: color || 'var(--primary)' }} />
        <span style={{ fontSize: '.7rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
      </div>
      <strong style={{ fontSize: '1.25rem', letterSpacing: '-.04em', lineHeight: 1.1 }}>{value}</strong>
      {change !== undefined && (
        <span style={{ fontSize: '.62rem', color: up ? 'var(--primary)' : 'var(--danger)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '.15rem' }}>
          {up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
          {Math.abs(change).toFixed(1)}% vs prev year
        </span>
      )}
      {sparkData && sparkData.length > 1 && (
        <div style={{ marginTop: '.3rem', opacity: .55 }}>
          <LineChart data={sparkData} color={color || 'var(--primary)'} height={30} showArea forecastFrom={sparkForecastFrom} formatValue={() => ''} />
        </div>
      )}
    </div>
  )
}

function TrendCard({ icon: Icon, label, value, unit, data, color, wide, onExpand, delta, spark, forecastFrom, previewYears = 5, showYAxis = false }: {
  icon: React.ElementType; label: string; value: string; unit?: string; data: WbDataPoint[]; color: string; wide?: boolean; onExpand?: () => void; delta?: number; spark?: WbDataPoint[]; forecastFrom?: number; previewYears?: number; showYAxis?: boolean
}) {
  const series = spark && spark.length > 1 ? spark : data
  const view = forecastFrom == null
    ? series.slice(-previewYears)
    : series.filter(point => Number(point.year) >= forecastFrom - 3 && Number(point.year) <= forecastFrom + 1).slice(-5)
  const first = data[0]?.value ?? 0
  const last = data[data.length - 1]?.value ?? 0
  const change = delta ?? pctChange(last, first)
  const up = change >= 0
  return (
    <div onClick={onExpand} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1rem 1.1rem', boxShadow: 'var(--shadow-sm)', cursor: onExpand ? 'pointer' : undefined, transition: 'box-shadow .15s, border-color .15s', position: 'relative' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.boxShadow = `0 4px 16px ${color}15` }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)' }}
    >
      {onExpand && <Maximize2 size={12} style={{ position: 'absolute', top: '.7rem', right: '.7rem', color: 'var(--text-tertiary)' }} />}
      <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.45rem' }}>
        <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: `${color}15`, display: 'grid', placeItems: 'center' }}>
          <Icon size={15} style={{ color }} />
        </div>
        <span style={{ fontSize: '.72rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem' }}>
        <strong style={{ fontSize: '1.3rem', letterSpacing: '-.03em' }}>{value}</strong>
        {unit && <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>{unit}</span>}
      </div>
      <div style={{ marginTop: '.5rem' }}>
        {view.length > 0 ? (
          <LineChart data={view} color={color} height={wide ? 85 : 72} showArea forecastFrom={forecastFrom} yAxis={showYAxis} formatValue={v => formatTrendTooltip(v, label, unit, value)} />
        ) : (
          <div style={{ height: wide ? 85 : 72, display: 'grid', placeItems: 'center', color: 'var(--text-tertiary)', fontSize: '.62rem' }}>
            Data unavailable
          </div>
        )}
      </div>
      {view.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.52rem', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
            <span>{view[0]?.year}</span>
            <span>{view[view.length - 1]?.year}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.52rem', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
            <span style={{ color: up ? 'var(--primary)' : 'var(--danger)', fontWeight: 600 }}>
              {up ? '↑' : '↓'} {Math.abs(change).toFixed(1)}% {delta != null ? 'vs prev year' : 'over period'}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function HeroSkeleton() {
  return (
    <div className="eco-hero" aria-busy="true" aria-label="Loading headline economy figures">
      <div className="eco-hero-grid">
        <div>
          <span className="sk" style={{ width: 150, height: 11, background: 'rgba(255,255,255,.2)' }} />
          <span className="sk" style={{ width: '65%', height: 46, margin: '.55rem 0', background: 'rgba(255,255,255,.2)' }} />
          <span className="sk" style={{ width: '85%', height: 13, background: 'rgba(255,255,255,.15)' }} />
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.15rem', flexWrap: 'wrap' }}>
            {[0, 1, 2, 3].map(i => <span key={i} className="sk" style={{ width: 72, height: 36, background: 'rgba(255,255,255,.15)' }} />)}
          </div>
        </div>
        <div>
          <span className="sk" style={{ width: 140, height: 11, marginBottom: '.5rem', background: 'rgba(255,255,255,.15)' }} />
          <span className="sk" style={{ width: '100%', height: 150, background: 'rgba(255,255,255,.12)' }} />
        </div>
      </div>
    </div>
  )
}

function StatSkeleton() {
  return (
    <article className="panel" style={{ padding: '1.1rem 1.2rem' }} aria-hidden="true">
      <span className="sk" style={{ width: 110, height: 11, marginBottom: '.6rem' }} />
      <span className="sk" style={{ width: 90, height: 26, marginBottom: '.6rem' }} />
      <span className="sk" style={{ width: '100%', height: 30 }} />
    </article>
  )
}

function SectionSkeleton({ eyebrow, title, cards = 4 }: { eyebrow: string; title: string; cards?: number }) {
  return (
    <article className="panel" style={{ marginBottom: '1rem' }} aria-busy="true" aria-label={`Loading ${title}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>{title}</h3>
      <span className="sk" style={{ width: '60%', height: 12, margin: '.55rem 0 .9rem' }} />
      <div className="grid-auto" style={{ marginBottom: 0 }}>
        {Array.from({ length: cards }, (_, i) => (
          <span key={i} className="sk" style={{ display: 'block', width: '100%', height: 155, borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
    </article>
  )
}

function MarketSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading NEPSE snapshot">
      <div className="grid-4" style={{ marginTop: '.3rem', marginBottom: 0 }}>
        {[0, 1, 2, 3].map(i => (
          <span key={i} className="sk" style={{ display: 'block', width: '100%', height: 108, borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
      <div className="grid-2" style={{ marginTop: '.7rem', marginBottom: 0 }}>
        <span className="sk" style={{ display: 'block', width: '100%', height: 170, borderRadius: 'var(--radius-lg)' }} />
        <span className="sk" style={{ display: 'block', width: '100%', height: 170, borderRadius: 'var(--radius-lg)' }} />
      </div>
    </div>
  )
}

export default function EconomyPage() {
  const [core, setCore] = useState<EconomyCoreData | null>(null)
  const [growth, setGrowth] = useState<EconomyGrowthData | null>(null)
  const [prices, setPrices] = useState<EconomyPricesData | null>(null)
  const [people, setPeople] = useState<EconomyPeopleData | null>(null)
  const [structure, setStructure] = useState<EconomyStructureData | null>(null)
  const [imfData, setImfData] = useState<Partial<EconomyData> | null>(null)
  const [imfLoading, setImfLoading] = useState(true)
  const [modal, setModal] = useState<EconomyModalData | null>(null)
  const [liveNrb, setLiveNrb] = useState<number | null>(null)
  const [imfSource, setImfSource] = useState<string | null>(null)
  const [market, setMarket] = useState<NepseMarketPulse | null>(null)
  const [marketError, setMarketError] = useState(false)

  useEffect(() => {
    let cancelled = false

    fetchEconomyCore().then(res => { if (!cancelled) setCore(res) }).catch(() => { if (!cancelled) setCore({ gdp: [], gdpGrowth: [], gdpPerCapita: [], gdpPpp: [], inflation: [], exports: [], unemployment: [], exchangeRate: [] }) })
    fetchEconomyGrowth().then(res => { if (!cancelled) setGrowth(res) }).catch(() => { if (!cancelled) setGrowth({ investment: [], fdi: [], educationSpending: [], healthSpending: [] }) })
    fetchEconomyPrices().then(res => { if (!cancelled) setPrices(res) }).catch(() => { if (!cancelled) setPrices({ imports: [], remittances: [], debt: [], govtRevenue: [], tradeOpenness: [] }) })
    fetchEconomyPeople().then(res => { if (!cancelled) setPeople(res) }).catch(() => { if (!cancelled) setPeople({ population: [], lifeExpectancy: [], infantMortality: [], maternalMortality: [], fertility: [], literacy: [] }) })
    fetchEconomyStructure().then(res => { if (!cancelled) setStructure(res) }).catch(() => { if (!cancelled) setStructure({ agriculture: [], industry: [], services: [], gini: [], poverty: [], urbanPopulation: [], internetUsers: [], mobileSubs: [], primaryEnrollment: [], electricityAccess: [], renewableEnergy: [], forestArea: [], energyUse: [] }) })

    fetch('/api/imf?nominal-gdp-unit=billions-v2', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() as Promise<{ series?: Partial<EconomyData>; version?: string | null }> : null))
      .then(imf => {
        if (cancelled) return
        if (imf?.version) setImfSource(`IMF WEO ${imf.version}`)
        setImfData(imf?.series ?? null)
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setImfLoading(false) })

    getNrbUsdRate().then(r => { if (!cancelled && r) setLiveNrb(r) }).catch(() => {})
    fetch('/api/market')
      .then(r => {
        if (!r.ok) throw new Error('Market snapshot unavailable')
        return r.json() as Promise<NepseMarketPulse>
      })
      .then(payload => { if (!cancelled) setMarket(payload) })
      .catch(() => { if (!cancelled) setMarketError(true) })

    return () => { cancelled = true }
  }, [])

  const latest = (arr: WbDataPoint[]) => arr[arr.length - 1]
  const prev = (arr: WbDataPoint[]) => arr.length >= 2 ? arr[arr.length - 2] : null
  const openModal = useCallback((m: EconomyModalData) => {
    setModal(m)
  }, [])

  const gdpL = core ? latest(core.gdp) : undefined
  const gdpGrL = core ? latest(core.gdpGrowth) : undefined
  const gdpPcL = core ? latest(core.gdpPerCapita) : undefined
  const gdpPppL = core ? latest(core.gdpPpp) : undefined
  const inflL = core ? latest(core.inflation) : undefined
  const expL = core ? latest(core.exports) : undefined
  const unempL = core ? latest(core.unemployment) : undefined
  const popL = people ? latest(people.population) : undefined
  const impL = prices ? latest(prices.imports) : undefined
  const remL = prices ? latest(prices.remittances) : undefined
  const fdiL = growth ? latest(growth.fdi) : undefined
  const debtL = prices ? latest(prices.debt) : undefined
  const elecL = structure ? latest(structure.electricityAccess) : undefined
  const renewL = structure ? latest(structure.renewableEnergy) : undefined
  const lifeL = people ? latest(people.lifeExpectancy) : undefined
  const infantL = people ? latest(people.infantMortality) : undefined
  const healthL = growth ? latest(growth.healthSpending) : undefined
  const eduL = growth ? latest(growth.educationSpending) : undefined

  const tradeBalance = (expL?.value ?? 0) - (impL?.value ?? 0)
  const liveNprRate = core?.exchangeRate.length ? (latest(core.exchangeRate)?.value ?? 133.5) : 133.5
  const exchangeChartData = !core
    ? []
    : liveNrb == null
      ? core.exchangeRate
      : [...core.exchangeRate, { year: String(new Date().getFullYear()), label: 'NRB', value: liveNrb }]
  const imfNominalGdp = imfData?.imfNominalGdp ?? []
  const imfGdpGrowth = imfData?.imfGdpGrowth ?? []
  const gdpForecastPoints = imfNominalGdp.flatMap(point => {
    const year = Number(point.year)
    return point.value != null && year >= FORECAST_START && year <= FORECAST_START + 1
      ? [{ year: point.year, value: imfGdpUsd(point.value) }]
      : []
  })
  const gdpHeroChart = core
    ? [
        ...core.gdp.filter(point => point.value != null && Number(point.year) < FORECAST_START),
        ...gdpForecastPoints,
      ].sort((a, b) => Number(a.year) - Number(b.year))
    : []

  const summary = market?.summary ?? null
  const headline = market?.headline ?? null
  const indexMove = headline ? headline.close - headline.previousClose : 0
  const indexPct = headline && headline.previousClose ? (indexMove / headline.previousClose) * 100 : 0
  const indexRange = headline ? headline.high52 - headline.low52 : 0
  const indexRangePos = headline && indexRange > 0
    ? Math.min(100, Math.max(0, ((headline.close - headline.low52) / indexRange) * 100))
    : 50
  const breadth = market?.breadth
  const breadthTotal = Math.max(1, breadth?.total ?? 0)
  const advanceWidth = ((breadth?.advances ?? 0) / breadthTotal) * 100
  const declineWidth = ((breadth?.declines ?? 0) / breadthTotal) * 100
  const topSectors = market?.topSectors ?? []
  const bottomSectors = market?.bottomSectors ?? []
  const maxSectorMove = Math.max(0.01, ...topSectors.map(s => Math.abs(s.avg)), ...bottomSectors.map(s => Math.abs(s.avg)))

  // World Outlook - every IMF WEO series we have. A series the source can't
  // supply is simply absent from /api/imf, so its card is never rendered.
  const fmtPct = (v: number) => `${v.toFixed(1)}%`
  const outlookCards: { icon: React.ElementType; label: string; d: WbDataPoint[]; color: string; fmt: (v: number) => string; unit: string }[] = [
    { icon: TrendingUp, label: 'Real GDP growth', d: imfGdpGrowth, color: 'var(--primary)', fmt: fmtPct, unit: 'annual %' },
    { icon: Globe2, label: 'GDP, nominal', d: imfNominalGdp, color: '#6366f1', fmt: formatImfGdp, unit: 'US$ billions, current prices' },
    { icon: Users, label: 'GDP per capita', d: imfData?.imfGdpPerCapita ?? [], color: '#3b82f6', fmt: formatUsd, unit: 'US$ per person' },
    { icon: Globe2, label: 'GDP (PPP)', d: imfData?.imfGdpPpp ?? [], color: '#8b5cf6', fmt: formatUsd, unit: 'international $, PPP' },
    { icon: Users, label: 'GDP per capita (PPP)', d: imfData?.imfPppPerCapita ?? [], color: '#8b5cf6', fmt: formatUsd, unit: 'int$ PPP per person' },
    { icon: BarChart3, label: 'Inflation', d: imfData?.imfInflation ?? [], color: 'var(--warning)', fmt: fmtPct, unit: 'average consumer prices' },
    { icon: Users, label: 'Unemployment', d: imfData?.imfUnemployment ?? [], color: 'var(--danger)', fmt: fmtPct, unit: '% of labor force' },
    { icon: Globe2, label: 'Current account', d: imfData?.imfCurrentAccount ?? [], color: '#6366f1', fmt: fmtPct, unit: '% of GDP' },
    { icon: Banknote, label: 'Investment', d: imfData?.imfInvestment ?? [], color: '#3b82f6', fmt: fmtPct, unit: '% of GDP' },
    { icon: Landmark, label: 'Govt revenue', d: imfData?.imfGovtRevenue ?? [], color: '#16a34a', fmt: fmtPct, unit: '% of GDP' },
    { icon: Landmark, label: 'Govt expenditure', d: imfData?.imfGovtExpenditure ?? [], color: '#e0a351', fmt: fmtPct, unit: '% of GDP' },
    { icon: Landmark, label: 'Govt gross debt', d: imfData?.imfGrossDebt ?? [], color: '#e11d48', fmt: fmtPct, unit: '% of GDP' },
    { icon: Landmark, label: 'Govt net debt', d: imfData?.imfGovtDebt ?? [], color: '#6366f1', fmt: fmtPct, unit: '% of GDP' },
    { icon: Banknote, label: 'Fiscal balance', d: imfData?.imfFiscalBalance ?? [], color: 'var(--warning)', fmt: fmtPct, unit: '% of GDP (negative = deficit)' },
  ]
  // Forecast cards track the *current* year, not the far-year projection, and
  // compare it with the previous year so the % is a real year-on-year move.
  const outlook = outlookCards.filter(c => c.d.length > 0).map(c => {
    const cur = pickCurrent(c.d)
    const pv = cur ? pickPrev(c.d, cur.year) : null
    const delta = cur && pv && pv.value ? pctChange(cur.value ?? 0, pv.value) : undefined
    return { ...c, cur, delta }
  })
  const outlookYear = outlook.length ? String(Math.max(...outlook.map(c => Number(c.d[c.d.length - 1]?.year ?? 0)))) : ''

  const imfCur = pickCurrent(imfGdpGrowth)
  const imfPrev = imfCur ? pickPrev(imfGdpGrowth, imfCur.year) : null

  return (
    <>
      <div className="content-wrap">
        {/* ─── HERO ─── */}
        {core ? (
          <div className="eco-hero">
            <div className="eco-hero-grid">
              <div>
                <p style={{ fontSize: '.6rem', letterSpacing: '.16em', fontWeight: 700, opacity: .7, margin: 0 }}>NEPAL ECONOMY · LIVE DATA</p>
                <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 500, letterSpacing: '-.04em', margin: '.3rem 0 .4rem', lineHeight: 1.02 }}>
                  {gdpL?.value != null ? formatUsd(gdpL.value) : 'N/A'}
                </h1>
                <p style={{ fontSize: '.8rem', opacity: .85, margin: 0 }}>
                  Gross Domestic Product · {gdpL?.year ?? 'latest'} estimate · {gdpL?.value != null ? formatNpr(gdpL.value * (liveNrb ?? liveNprRate)) : 'N/A'} at {liveNrb ? 'today’s NRB rate' : 'official rate'}
                </p>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.1rem', flexWrap: 'wrap' }}>
                  {[
                    { label: 'Growth', val: gdpGrL?.value != null ? `${gdpGrL.value.toFixed(1)}%` : 'N/A' },
                    { label: 'Per capita', val: gdpPcL?.value != null ? formatUsd(gdpPcL.value) : 'N/A' },
                    { label: 'PPP per capita', val: gdpPppL?.value != null ? formatUsd(gdpPppL.value) : 'N/A' },
                    { label: 'Inflation', val: inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A' },
                  ].map(item => (
                    <div key={item.label}>
                      <span style={{ fontSize: '.55rem', opacity: .6, textTransform: 'uppercase', letterSpacing: '.1em' }}>{item.label}</span>
                      <strong style={{ display: 'block', fontSize: '1.15rem', letterSpacing: '-.03em' }}>{item.val}</strong>
                    </div>
                  ))}
                </div>
                {liveNrb && (
                  <div style={{ display: 'inline-block', marginTop: '1rem', background: 'rgba(255,255,255,.14)', borderRadius: 20, padding: '.35rem .8rem', fontSize: '.7rem', fontWeight: 700 }}>
                    Live NRB fixing today: {formatFxPair(liveNrb)}
                  </div>
                )}
              </div>
              <div>
                <p style={{ fontSize: '.55rem', opacity: .6, textTransform: 'uppercase', letterSpacing: '.1em', margin: '0 0 .3rem' }}>Nominal GDP · current US$</p>
                <LineChart
                  data={gdpHeroChart}
                  color="#ffffff"
                  height={150}
                  showArea
                  showForecastDots={gdpForecastPoints.length > 0}
                  showForecastChange
                  tickColor="rgba(255,255,255,.76)"
                  forecastFrom={gdpForecastPoints.length ? FORECAST_START : undefined}
                  formatValue={v => formatUsd(v)}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', marginTop: '.1rem', color: 'rgba(255,255,255,.65)', fontSize: '.52rem' }}>
                  <span>World Bank actuals</span>
                  <span>
                    {imfLoading
                      ? 'Loading IMF projections…'
                      : gdpForecastPoints.length
                        ? `IMF projections · ${gdpForecastPoints.map(point => point.year).join(' · ')}`
                        : 'IMF projections unavailable'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <HeroSkeleton />
        )}

        {/* ─── SECTION NAV ─── */}
        <nav className="eco-nav" aria-label="Economy sections">
          <a href="#growth">01 · Growth</a>
          <a href="#prices">02 · Prices & money</a>
          <a href="#people">03 · People</a>
          <a href="#structure">04 · Structure</a>
          <a href="#market">05 · Nepali market</a>
          <a href="#everyday">06 · Everyday prices</a>
          <a href="#outlook">07 · World outlook</a>
        </nav>

        {/* ─── PULSE ─── */}
        <section className="grid-auto" style={{ marginBottom: '1rem' }}>
          {core ? (
            <>
              <Stat icon={TrendingUp} label="GDP growth" value={gdpGrL?.value != null ? `${gdpGrL.value.toFixed(1)}%` : 'N/A'} change={gdpGrL && core.gdpGrowth.length >= 2 ? pctChange(gdpGrL.value ?? 0, (prev(core.gdpGrowth)?.value ?? 0)) : undefined} color="var(--primary)" sparkData={core.gdpGrowth} onExpand={() => openModal({ label: 'GDP growth', value: gdpGrL?.value != null ? `${gdpGrL.value.toFixed(1)}%` : 'N/A', unit: 'annual %', data: core.gdpGrowth, color: 'var(--primary)', icon: TrendingUp })} />
              <Stat icon={BarChart3} label="Inflation (CPI)" value={inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A'} change={inflL && core.inflation.length >= 2 ? -(pctChange(inflL.value ?? 0, (prev(core.inflation)?.value ?? 0))) : undefined} color="var(--warning)" sparkData={core.inflation} onExpand={() => openModal({ label: 'Inflation (CPI)', value: inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A', unit: 'annual %', data: core.inflation, color: 'var(--warning)', icon: BarChart3 })} />
              <Stat icon={Globe2} label="Exports" value={expL?.value != null ? formatUsd(expL.value) : 'N/A'} change={expL && core.exports.length >= 2 ? pctChange(expL.value ?? 0, (prev(core.exports)?.value ?? 0)) : undefined} color="var(--primary)" sparkData={core.exports} onExpand={() => openModal({ label: 'Exports', value: expL?.value != null ? formatUsd(expL.value) : 'N/A', data: core.exports, color: 'var(--primary)', icon: Globe2 })} />
              <Stat icon={Users} label="Unemployment" value={unempL?.value != null ? `${unempL.value.toFixed(1)}%` : 'N/A'} color="var(--danger)" sparkData={core.unemployment} onExpand={() => openModal({ label: 'Unemployment', value: unempL?.value != null ? `${unempL.value.toFixed(1)}%` : 'N/A', unit: 'of labor force', data: core.unemployment, color: 'var(--danger)', icon: Users })} />
            </>
          ) : (
            [0, 1, 2, 3].map(i => <StatSkeleton key={i} />)
          )}
          {imfLoading ? (
            <StatSkeleton />
          ) : imfCur && (
            <Stat icon={ChartLine} label={`GDP forecast · ${imfCur.year}`} value={`${(imfCur.value ?? 0).toFixed(1)}%`} change={imfPrev && imfPrev.value ? pctChange(imfCur.value ?? 0, imfPrev.value) : undefined} color="#6366f1" sparkData={imfGdpGrowth.slice(-16)} sparkForecastFrom={FORECAST_START} onExpand={() => openModal({ label: 'Real GDP growth (IMF forecast)', value: `${(imfCur.value ?? 0).toFixed(1)}%`, unit: `annual %, solid = actual · dashed = forecast to ${outlookYear}`, data: imfGdpGrowth, color: '#6366f1', icon: ChartLine, forecastFrom: FORECAST_START })} />
          )}
        </section>

        {/* ─── 01 GROWTH ─── */}
        <section id="growth" className="eco-section">
          {core && growth ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">01 · GROWTH</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>How fast Nepal grows</h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}>Annual growth, investment appetite, and what funds the state. Hover any chart for exact values.</p>
              <BarChart data={core.gdpGrowth} height={170} color="var(--primary)" formatValue={v => `${v.toFixed(1)}%`} />
              <div style={{ marginTop: '.6rem', padding: '.65rem', background: 'var(--bg-sunken)', borderRadius: '8px', fontSize: '.7rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                Nepal grew {(gdpGrL?.value ?? 0).toFixed(1)}% in {gdpGrL?.year ?? 'the latest year'}.
                {inflL && (inflL.value ?? 0) < 5 ? ` Inflation eased to ${(inflL.value ?? 0).toFixed(1)}%.` : inflL ? ` Inflation stood at ${(inflL.value ?? 0).toFixed(1)}%.` : ''}
                {gdpPcL?.value != null ? ` GDP per capita reached ${formatUsd(gdpPcL.value)}.` : ''}
              </div>
              <div className="grid-4" style={{ marginTop: '.7rem', marginBottom: 0 }}>
                <TrendCard icon={Banknote} label="Investment" value={growth.investment.length ? `${(latest(growth.investment)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={growth.investment.length ? `of GDP · ${latest(growth.investment)?.year}` : undefined} data={growth.investment} color="#3b82f6" onExpand={() => openModal({ label: 'Investment (% of GDP)', value: `${(latest(growth.investment)?.value ?? 0).toFixed(1)}%`, unit: 'gross capital formation', data: growth.investment, color: '#3b82f6', icon: Banknote })} />
                <TrendCard icon={TrendingUp} label="FDI" value={fdiL ? `${(fdiL.value ?? 0).toFixed(2)}%` : 'N/A'} unit={fdiL ? `of GDP · ${fdiL.year}` : undefined} data={growth.fdi} color="#8b5cf6" onExpand={() => openModal({ label: 'FDI (% of GDP)', value: fdiL ? `${(fdiL.value ?? 0).toFixed(2)}%` : 'N/A', data: growth.fdi, color: '#8b5cf6', icon: TrendingUp })} />
                <TrendCard icon={GraduationCap} label="Education spend" value={eduL ? `${(eduL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={eduL ? `of GDP · ${eduL.year}` : undefined} data={growth.educationSpending} color="#3b82f6" onExpand={() => openModal({ label: 'Education spending', value: eduL ? `${(eduL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of GDP', data: growth.educationSpending, color: '#3b82f6', icon: GraduationCap })} />
                <TrendCard icon={Heart} label="Health spend" value={healthL ? `${(healthL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={healthL ? `of GDP · ${healthL.year}` : undefined} data={growth.healthSpending} color="#e11d48" onExpand={() => openModal({ label: 'Health spending', value: healthL ? `${(healthL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of GDP', data: growth.healthSpending, color: '#e11d48', icon: Heart })} />
              </div>
              <div style={{ marginTop: '.4rem', fontSize: '.58rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                SDG targets: 4–6% of GDP on education, 5% on health. FDI remains among the lowest in South Asia.
              </div>
            </article>
          ) : (
            <SectionSkeleton eyebrow="01 · GROWTH" title="How fast Nepal grows" />
          )}
        </section>

        {/* ─── 02 PRICES & MONEY ─── */}
        <section id="prices" className="eco-section">
          {core && prices ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">02 · PRICES & MONEY</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>What money buys, and where it comes from</h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}>Inflation, the rupee, remittances that fund a third of the economy, and the trade gap they cover.</p>
              <div className="grid-auto">
                <TrendCard icon={BarChart3} label="Inflation rate" value={inflL ? `${(inflL.value ?? 0).toFixed(1)}%` : 'N/A'} unit="annual %" data={core.inflation} color="var(--warning)" onExpand={() => openModal({ label: 'Inflation rate', value: `${(inflL?.value ?? 0).toFixed(1)}%`, unit: 'annual %', data: core.inflation, color: 'var(--warning)', icon: BarChart3 })} />
                <TrendCard icon={Banknote} label="Remittances" value={remL?.value != null ? formatUsd(remL.value) : 'N/A'} data={prices.remittances} color="#8b5cf6" onExpand={() => openModal({ label: 'Remittances', value: formatUsd(remL?.value ?? 0), data: prices.remittances, color: '#8b5cf6', icon: Banknote })} />
                <TrendCard icon={Landmark} label="Govt debt" value={debtL ? `${(debtL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={debtL ? `of GDP · ${debtL.year}` : undefined} data={prices.debt} color="#6366f1" onExpand={() => openModal({ label: 'Govt debt (% GDP)', value: debtL ? `${(debtL.value ?? 0).toFixed(1)}%` : 'N/A', data: prices.debt, color: '#6366f1', icon: Landmark })} />
                <TrendCard icon={Banknote} label="Govt revenue" value={prices.govtRevenue.length ? `${(latest(prices.govtRevenue)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={prices.govtRevenue.length ? `of GDP · ${latest(prices.govtRevenue)?.year}` : undefined} data={prices.govtRevenue} color="#16a34a" onExpand={() => openModal({ label: 'Govt revenue', value: `${(latest(prices.govtRevenue)?.value ?? 0).toFixed(1)}%`, unit: '% of GDP, excl. grants', data: prices.govtRevenue, color: '#16a34a', icon: Banknote })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.6rem', marginTop: '.6rem', marginBottom: '.6rem' }}>
                <div style={{ padding: '.7rem', background: 'var(--primary-50)', borderRadius: '10px' }}>
                  <span style={{ fontSize: '.6rem', color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>Exports ({expL?.year ?? 'N/A'})</span>
                  <strong style={{ display: 'block', fontSize: '1.1rem', margin: '.2rem 0 0' }}>{expL?.value != null ? formatUsd(expL.value) : 'N/A'}</strong>
                </div>
                <div style={{ padding: '.7rem', background: 'var(--danger-light)', borderRadius: '10px' }}>
                  <span style={{ fontSize: '.6rem', color: 'var(--danger)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>Imports ({impL?.year ?? 'N/A'})</span>
                  <strong style={{ display: 'block', fontSize: '1.1rem', margin: '.2rem 0 0' }}>{impL?.value != null ? formatUsd(impL.value) : 'N/A'}</strong>
                </div>
                <div style={{ padding: '.7rem', background: tradeBalance >= 0 ? 'var(--primary-50)' : 'var(--danger-light)', borderRadius: '10px' }}>
                  <span style={{ fontSize: '.6rem', color: tradeBalance >= 0 ? 'var(--primary)' : 'var(--danger)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>Trade balance</span>
                  <strong style={{ display: 'block', fontSize: '1.1rem', margin: '.2rem 0 0', color: tradeBalance >= 0 ? 'var(--primary)' : 'var(--danger)' }}>{formatUsd(tradeBalance)}</strong>
                </div>
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: '.55rem' }}>EXPORTS VS IMPORTS</p>
                  <LineChart data={core.exports} color="var(--primary)" height={110} title="Exports over time" />
                  <div style={{ marginTop: '.4rem' }}>
                    <LineChart data={prices.imports} color="var(--danger)" height={110} title="Imports over time" />
                  </div>
                </div>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: '.55rem' }}>{NPR_SYMBOL} PER US DOLLAR</p>
                  {core.exchangeRate.length ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem' }}>
                        <strong style={{ fontSize: '1.3rem', letterSpacing: '-.03em' }}>{formatNprRate(latest(core.exchangeRate)?.value ?? 0)}</strong>
                        <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>{USD_SYMBOL}1 · {latest(core.exchangeRate)?.year}</span>
                      </div>
                      <div style={{ marginTop: '.4rem' }}>
                        <LineChart
                          data={exchangeChartData}
                          color="#e0a351"
                          height={110}
                          formatValue={v => formatNprRate(v)}
                          title="Exchange rate trend"
                          highlightLastColor={liveNrb == null ? undefined : '#0d7c5f'}
                        />
                        {liveNrb != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem', marginTop: '.15rem', color: 'var(--text-tertiary)', fontSize: '.56rem' }}>
                            <i style={{ width: 7, height: 7, borderRadius: '50%', background: '#0d7c5f', display: 'inline-block' }} />
                            NRB live fixing today · {formatNprRate(liveNrb)}
                          </div>
                        )}
                      </div>
                      {liveNrb && (
                        <div style={{ marginTop: '.4rem', padding: '.5rem .65rem', background: 'var(--primary-50)', borderRadius: 8, fontSize: '.68rem', fontWeight: 700, color: 'var(--primary)' }}>
                          Live NRB fixing today: {formatNprRate(liveNrb)}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="muted">Exchange rate data unavailable.</p>
                  )}
                  <div style={{ marginTop: '.5rem' }}>
                    <LineChart data={prices.tradeOpenness} color="#8b5cf6" height={80} formatValue={v => `${v.toFixed(1)}%`} title="Trade openness (% of GDP)" />
                  </div>
                </div>
              </div>
            </article>
          ) : (
            <SectionSkeleton eyebrow="02 · PRICES & MONEY" title="What money buys, and where it comes from" />
          )}
        </section>

        {/* ─── 03 PEOPLE ─── */}
        <section id="people" className="eco-section">
          {core && people ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">03 · PEOPLE</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>Who the economy serves</h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}>Population, health, learning and work. Click any card for the full series.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start', marginTop: '.6rem', marginBottom: '.7rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginBottom: '.5rem' }}>
                    <strong style={{ fontSize: '1.6rem', letterSpacing: '-.04em' }}>{popL?.value != null ? formatNum(popL.value) : 'N/A'}</strong>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>{popL?.year}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.35rem' }}>
                    {[
                      { label: 'Per capita GDP', val: gdpPcL?.value != null ? formatUsd(gdpPcL.value) : 'N/A' },
                      { label: 'Per capita PPP', val: gdpPppL?.value != null ? formatUsd(gdpPppL.value) : 'N/A' },
                      { label: 'Unemployment', val: unempL?.value != null ? `${unempL.value.toFixed(1)}%` : 'N/A' },
                      { label: 'Life expectancy', val: lifeL ? `${(lifeL.value ?? 0).toFixed(1)} yrs` : '-' },
                    ].map(item => (
                      <div key={item.label} style={{ padding: '.4rem', background: 'var(--bg-sunken)', borderRadius: '6px' }}>
                        <span style={{ fontSize: '.52rem', color: 'var(--text-tertiary)' }}>{item.label}</span>
                        <strong style={{ display: 'block', fontSize: '.75rem' }}>{item.val}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: '.55rem' }}>POPULATION TREND</p>
                  <LineChart data={people.population} color="#3b82f6" height={120} title="Population trend" formatValue={v => formatNum(v)} />
                </div>
              </div>
              <div className="grid-auto">
                <TrendCard icon={Heart} label="Life expectancy" value={lifeL ? `${(lifeL.value ?? 0).toFixed(1)} yrs` : 'N/A'} data={people.lifeExpectancy} color="#e11d48" onExpand={() => openModal({ label: 'Life expectancy', value: lifeL ? `${(lifeL.value ?? 0).toFixed(1)} yrs` : 'N/A', data: people.lifeExpectancy, color: '#e11d48', icon: Heart })} />
                <TrendCard icon={TrendingDown} label="Infant mortality" value={infantL ? `${(infantL.value ?? 0).toFixed(1)}‰` : 'N/A'} unit="per 1,000 live births" data={people.infantMortality} color="var(--primary)" onExpand={() => openModal({ label: 'Infant mortality', value: infantL ? `${(infantL.value ?? 0).toFixed(1)}‰` : 'N/A', unit: 'per 1,000 live births', data: people.infantMortality, color: 'var(--primary)', icon: TrendingDown })} />
                <TrendCard icon={Heart} label="Maternal mortality" value={people.maternalMortality.length ? `${(latest(people.maternalMortality)?.value ?? 0).toFixed(0)}` : 'N/A'} unit={people.maternalMortality.length ? `per 100k births · ${latest(people.maternalMortality)?.year}` : undefined} data={people.maternalMortality} color="#e11d48" onExpand={() => openModal({ label: 'Maternal mortality', value: people.maternalMortality.length ? `${(latest(people.maternalMortality)?.value ?? 0).toFixed(0)}` : 'N/A', unit: 'maternal deaths per 100,000 live births', data: people.maternalMortality, color: '#e11d48', icon: Heart })} />
                <TrendCard icon={Users} label="Fertility rate" value={people.fertility.length ? `${(latest(people.fertility)?.value ?? 0).toFixed(1)}` : 'N/A'} unit={people.fertility.length ? `births/woman · ${latest(people.fertility)?.year}` : undefined} data={people.fertility} color="var(--warning)" onExpand={() => openModal({ label: 'Fertility rate', value: people.fertility.length ? `${(latest(people.fertility)?.value ?? 0).toFixed(1)}` : 'N/A', unit: 'total births per woman', data: people.fertility, color: 'var(--warning)', icon: Users })} />
                <TrendCard icon={GraduationCap} label="Literacy rate" value={latest(people.literacy) ? `${(latest(people.literacy).value ?? 0).toFixed(1)}%` : 'N/A'} data={people.literacy} color="#3b82f6" onExpand={() => openModal({ label: 'Literacy rate', value: latest(people.literacy) ? `${(latest(people.literacy).value ?? 0).toFixed(1)}%` : 'N/A', data: people.literacy, color: '#3b82f6', icon: GraduationCap })} />
                <TrendCard icon={Users} label="Unemployment" value={unempL ? `${(unempL.value ?? 0).toFixed(1)}%` : 'N/A'} unit="of labor force" data={core.unemployment} color="var(--danger)" onExpand={() => openModal({ label: 'Unemployment', value: `${(unempL?.value ?? 0).toFixed(1)}%`, unit: '% of labor force', data: core.unemployment, color: 'var(--danger)', icon: Users })} />
              </div>
            </article>
          ) : (
            <SectionSkeleton eyebrow="03 · PEOPLE" title="Who the economy serves" cards={6} />
          )}
        </section>

        {/* ─── 04 STRUCTURE ─── */}
        <section id="structure" className="eco-section">
          {structure ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">04 · STRUCTURE</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>What Nepal makes, and how it connects</h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}>Sector shares, fairness, energy and the digital leap.</p>
              <div className="grid-auto">
                <TrendCard icon={Leaf} label="Agriculture" value={structure.agriculture.length ? `${(latest(structure.agriculture)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.agriculture.length ? `of GDP · ${latest(structure.agriculture)?.year}` : undefined} data={structure.agriculture} color="#16a34a" onExpand={() => openModal({ label: 'Agriculture (% of GDP)', value: `${(latest(structure.agriculture)?.value ?? 0).toFixed(1)}%`, unit: '% of GDP', data: structure.agriculture, color: '#16a34a', icon: Leaf })} />
                <TrendCard icon={Zap} label="Industry" value={structure.industry.length ? `${(latest(structure.industry)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.industry.length ? `of GDP · ${latest(structure.industry)?.year}` : undefined} data={structure.industry} color="#e0a351" onExpand={() => openModal({ label: 'Industry (% of GDP)', value: `${(latest(structure.industry)?.value ?? 0).toFixed(1)}%`, unit: '% of GDP', data: structure.industry, color: '#e0a351', icon: Zap })} />
                <TrendCard icon={ChartLine} label="Services" value={structure.services.length ? `${(latest(structure.services)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.services.length ? `of GDP · ${latest(structure.services)?.year}` : undefined} data={structure.services} color="#8b5cf6" onExpand={() => openModal({ label: 'Services (% of GDP)', value: `${(latest(structure.services)?.value ?? 0).toFixed(1)}%`, unit: '% of GDP', data: structure.services, color: '#8b5cf6', icon: ChartLine })} />
                <TrendCard icon={BarChart3} label="GINI inequality" value={structure.gini.length ? `${(latest(structure.gini)?.value ?? 0).toFixed(1)}` : 'N/A'} unit={structure.gini.length ? `0=equal · ${latest(structure.gini)?.year}` : undefined} data={structure.gini} color="var(--warning)" onExpand={() => openModal({ label: 'GINI index', value: `${(latest(structure.gini)?.value ?? 0).toFixed(1)}`, unit: '0 = perfectly equal, 100 = unequal', data: structure.gini, color: 'var(--warning)', icon: BarChart3 })} />
                <TrendCard icon={Users} label="Poverty headcount" value={structure.poverty.length ? `${(latest(structure.poverty)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.poverty.length ? `under $2.15/day · ${latest(structure.poverty)?.year}` : undefined} data={structure.poverty} color="var(--danger)" onExpand={() => openModal({ label: 'Poverty headcount', value: `${(latest(structure.poverty)?.value ?? 0).toFixed(1)}%`, unit: 'share under $2.15/day', data: structure.poverty, color: 'var(--danger)', icon: Users })} />
                <TrendCard icon={Landmark} label="Urban population" value={structure.urbanPopulation.length ? `${(latest(structure.urbanPopulation)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.urbanPopulation.length ? `of total · ${latest(structure.urbanPopulation)?.year}` : undefined} data={structure.urbanPopulation} color="#6366f1" onExpand={() => openModal({ label: 'Urban population', value: `${(latest(structure.urbanPopulation)?.value ?? 0).toFixed(1)}%`, unit: '% of population', data: structure.urbanPopulation, color: '#6366f1', icon: Landmark })} />
                <TrendCard icon={Zap} label="Internet users" value={structure.internetUsers.length ? `${(latest(structure.internetUsers)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.internetUsers.length ? `of population · ${latest(structure.internetUsers)?.year}` : undefined} data={structure.internetUsers} color="var(--primary)" onExpand={() => openModal({ label: 'Internet users', value: `${(latest(structure.internetUsers)?.value ?? 0).toFixed(1)}%`, unit: '% of population', data: structure.internetUsers, color: 'var(--primary)', icon: Zap })} />
                <TrendCard icon={Globe2} label="Mobile subscriptions" value={structure.mobileSubs.length ? `${(latest(structure.mobileSubs)?.value ?? 0).toFixed(0)}` : 'N/A'} unit={structure.mobileSubs.length ? `per 100 people · ${latest(structure.mobileSubs)?.year}` : undefined} data={structure.mobileSubs} color="#3b82f6" onExpand={() => openModal({ label: 'Mobile subscriptions', value: `${(latest(structure.mobileSubs)?.value ?? 0).toFixed(0)}`, unit: 'subscriptions per 100 people', data: structure.mobileSubs, color: '#3b82f6', icon: Globe2 })} />
                <TrendCard icon={GraduationCap} label="Primary enrollment" value={structure.primaryEnrollment.length ? `${(latest(structure.primaryEnrollment)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.primaryEnrollment.length ? `net rate · ${latest(structure.primaryEnrollment)?.year}` : undefined} data={structure.primaryEnrollment} color="#16a34a" onExpand={() => openModal({ label: 'Primary enrollment', value: `${(latest(structure.primaryEnrollment)?.value ?? 0).toFixed(1)}%`, unit: '% net enrollment rate, primary', data: structure.primaryEnrollment, color: '#16a34a', icon: GraduationCap })} />
                <TrendCard icon={Zap} label="Electricity access" value={elecL ? `${(elecL.value ?? 0).toFixed(1)}%` : 'N/A'} unit="% of population" data={structure.electricityAccess} color="var(--primary)" onExpand={() => openModal({ label: 'Electricity access', value: elecL ? `${(elecL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of population', data: structure.electricityAccess, color: 'var(--primary)', icon: Zap })} />
                <TrendCard icon={Leaf} label="Renewable energy" value={renewL ? `${(renewL.value ?? 0).toFixed(1)}%` : 'N/A'} unit="% of total energy" data={structure.renewableEnergy} color="#16a34a" onExpand={() => openModal({ label: 'Renewable energy', value: renewL ? `${(renewL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of total energy consumption', data: structure.renewableEnergy, color: '#16a34a', icon: Leaf })} />
                <TrendCard icon={Leaf} label="Forest area" value={structure.forestArea.length ? `${(latest(structure.forestArea)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={structure.forestArea.length ? `% of land · ${latest(structure.forestArea)?.year}` : undefined} data={structure.forestArea} color="#16a34a" onExpand={() => openModal({ label: 'Forest area', value: structure.forestArea.length ? `${(latest(structure.forestArea)?.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of land area', data: structure.forestArea, color: '#16a34a', icon: Leaf })} />
                <TrendCard icon={Zap} label="Energy use pc" value={structure.energyUse.length ? `${(latest(structure.energyUse)?.value ?? 0).toFixed(0)}` : 'N/A'} unit={structure.energyUse.length ? `kg oil eq. · ${latest(structure.energyUse)?.year}` : undefined} data={structure.energyUse} color="#e0a351" onExpand={() => openModal({ label: 'Energy use per capita', value: structure.energyUse.length ? `${(latest(structure.energyUse)?.value ?? 0).toFixed(0)}` : 'N/A', unit: 'kg of oil equivalent per person', data: structure.energyUse, color: '#e0a351', icon: Zap })} />
              </div>
            </article>
          ) : (
            <SectionSkeleton eyebrow="04 · STRUCTURE" title="What Nepal makes, and how it connects" cards={8} />
          )}
        </section>

        {/* ─── 05 NEPALI MARKET ─── */}
        <section id="market" className="eco-section">
          <article className="panel" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <p className="eyebrow">05 · NEPALI MARKET</p>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>What the bourse is pricing</h3>
                <p className="muted" style={{ marginBottom: '.6rem' }}>NEPSE close, traded value, market breadth and sector leadership from the latest session.</p>
              </div>
              <Link
                href="/market"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '.35rem', background: 'var(--primary)', color: '#fff',
                  borderRadius: 999, padding: '.5rem .9rem', fontSize: '.7rem', fontWeight: 700, whiteSpace: 'nowrap',
                }}
              >
                Open market dashboard <ArrowUpRight size={13} />
              </Link>
            </div>

            {market ? (
              <>
                <div className="grid-4" style={{ marginTop: '.3rem', marginBottom: 0 }}>
                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>NEPSE INDEX</span>
                    <strong style={{ display: 'block', fontSize: '1.55rem', letterSpacing: '-.04em', marginTop: '.1rem' }}>{headline ? headline.close.toFixed(2) : '-'}</strong>
                    <span style={{ fontSize: '.66rem', fontWeight: 700, color: indexMove >= 0 ? 'var(--primary)' : 'var(--danger)' }}>
                      {indexMove >= 0 ? <ArrowUpRight size={11} style={{ display: 'inline' }} /> : <ArrowDownRight size={11} style={{ display: 'inline' }} />}
                      {` ${signed(indexMove)} (${signed(indexPct)}%) today`}
                    </span>
                    {headline && indexRange > 0 && (
                      <div style={{ marginTop: '.55rem' }}>
                        <div style={{ height: 4, background: 'var(--border)', borderRadius: 999, position: 'relative' }}>
                          <span style={{ position: 'absolute', left: `${indexRangePos}%`, top: -2, width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', transform: 'translateX(-50%)' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.52rem', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
                          <span>52W low {headline.low52.toFixed(2)}</span>
                          <span>high {headline.high52.toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>TURNOVER</span>
                    <strong style={{ display: 'block', fontSize: '1.25rem', letterSpacing: '-.03em', marginTop: '.2rem' }}>{summary ? formatNpr(summary.totalTurnover) : '-'}</strong>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>
                      {summary ? `${formatNum(summary.totalTrades)} trades · ${formatNum(summary.totalVolume)} shares` : 'Awaiting session data'}
                    </span>
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>MARKET CAP</span>
                    <strong style={{ display: 'block', fontSize: '1.25rem', letterSpacing: '-.03em', marginTop: '.2rem' }}>{summary?.marketCap ? formatNpr(summary.marketCap) : '-'}</strong>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>{summary ? `${formatNum(summary.scripsTraded ?? 0)} scrips traded` : 'Listed equity value'}</span>
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>BREADTH</span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', marginTop: '.15rem' }}>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>{breadth?.advances ?? 0}</strong>
                      <span style={{ fontSize: '.58rem', color: 'var(--text-tertiary)' }}>up</span>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--danger)' }}>{breadth?.declines ?? 0}</strong>
                      <span style={{ fontSize: '.58rem', color: 'var(--text-tertiary)' }}>down</span>
                    </div>
                    <div style={{ display: 'flex', height: 5, borderRadius: 999, overflow: 'hidden', background: 'var(--border)', marginTop: '.45rem' }}>
                      <span style={{ width: `${advanceWidth}%`, background: 'var(--primary)' }} />
                      <span style={{ width: `${declineWidth}%`, background: 'var(--danger)' }} />
                    </div>
                    <span style={{ display: 'block', fontSize: '.55rem', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>{breadth?.flat ?? 0} unchanged of {breadth?.total ?? 0} securities</span>
                  </div>
                </div>

                <div className="grid-2" style={{ marginTop: '.7rem', marginBottom: 0 }}>
                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '.55rem' }}>
                      <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>SECTOR PULSE</span>
                      <span style={{ fontSize: '.52rem', color: 'var(--text-tertiary)' }}>average move</span>
                    </div>
                    {topSectors.map(sector => (
                      <div key={sector.name} style={{ marginBottom: '.45rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.68rem', marginBottom: '.18rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{sector.name}</span>
                          <strong style={{ color: sector.avg >= 0 ? 'var(--primary)' : 'var(--danger)' }}>{signed(sector.avg)}%</strong>
                        </div>
                        <div style={{ height: 4, background: 'var(--bg-sunken)', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.max(4, (Math.abs(sector.avg) / maxSectorMove) * 100)}%`, background: sector.avg >= 0 ? 'var(--primary)' : 'var(--danger)', opacity: .7, borderRadius: 999 }} />
                        </div>
                      </div>
                    ))}
                    {bottomSectors[0] && (
                      <div style={{ marginTop: '.3rem', paddingTop: '.45rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', fontSize: '.62rem' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>Weakest: {bottomSectors[0].name}</span>
                        <span style={{ color: 'var(--danger)', fontWeight: 700 }}>{signed(bottomSectors[0].avg)}%</span>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '.55rem' }}>
                      <span className="eyebrow" style={{ fontSize: '.55rem', margin: 0 }}>SESSION MOVERS</span>
                      <span style={{ fontSize: '.52rem', color: 'var(--text-tertiary)' }}>{market.session ? formatSessionDate(market.session) : 'Latest session'}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem' }}>
                      <div>
                        <span style={{ fontSize: '.52rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>Gainers</span>
                        {market.gainers.map(stock => (
                          <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '.3rem', padding: '.3rem 0', borderBottom: '1px solid var(--border-light)', textDecoration: 'none' }}>
                            <span style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '.64rem' }}>{stock.symbol}</strong>
                              <span style={{ fontSize: '.52rem', color: 'var(--text-tertiary)' }}>{formatNpr(stock.ltp)}</span>
                            </span>
                            <span style={{ fontSize: '.62rem', color: 'var(--primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{signed(stock.percentChange ?? 0)}%</span>
                          </Link>
                        ))}
                        {market.gainers.length === 0 && <p className="muted" style={{ fontSize: '.6rem', margin: '.3rem 0 0' }}>No gainers.</p>}
                      </div>
                      <div>
                        <span style={{ fontSize: '.52rem', color: 'var(--danger)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>Losers</span>
                        {market.losers.map(stock => (
                          <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '.3rem', padding: '.3rem 0', borderBottom: '1px solid var(--border-light)', textDecoration: 'none' }}>
                            <span style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '.64rem' }}>{stock.symbol}</strong>
                              <span style={{ fontSize: '.52rem', color: 'var(--text-tertiary)' }}>{formatNpr(stock.ltp)}</span>
                            </span>
                            <span style={{ fontSize: '.62rem', color: 'var(--danger)', fontWeight: 700, whiteSpace: 'nowrap' }}>{signed(stock.percentChange ?? 0)}%</span>
                          </Link>
                        ))}
                        {market.losers.length === 0 && <p className="muted" style={{ fontSize: '.6rem', margin: '.3rem 0 0' }}>No losers.</p>}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', fontSize: '.58rem', color: 'var(--text-tertiary)', marginTop: '.6rem' }}>
                  <span>{market.session ? `Session ${formatSessionDate(market.session)} · ` : ''}yonepse mirror</span>
                  <span>{market.isOpen === true ? 'Market open' : market.isOpen === false ? 'Market closed' : 'Status unavailable'}{market.lastChecked ? ` · updated ${formatSessionDate(market.lastChecked)}` : ''}</span>
                </div>
              </>
            ) : marketError ? (
              <div style={{ padding: '.9rem 1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', fontSize: '.7rem', color: 'var(--text-secondary)' }}>
                Market snapshot unavailable right now. The full board is still live on the <Link href="/market" style={{ color: 'var(--primary)', fontWeight: 600 }}>market dashboard</Link>.
              </div>
            ) : (
              <MarketSkeleton />
            )}
          </article>
        </section>

        {/* ─── 06 EVERYDAY PRICES ─── */}
        <section id="everyday" className="eco-section">
          <article className="panel" style={{ marginBottom: '1rem' }}>
            <p className="eyebrow">06 · EVERYDAY PRICES</p>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>Gold, silver and fuel</h3>
            <p className="muted" style={{ marginBottom: '.6rem' }}>The rates a Nepali household actually pays, tracked over time. Gold and silver are the federation&apos;s daily published rate per tola; fuel is NOC&apos;s retail price in Kathmandu. Click any card to explore.</p>
            <EverydayPrices onExpand={openModal} />
          </article>
        </section>

        {/* ─── 07 WORLD OUTLOOK ─── */}
        <section id="outlook" className="eco-section">
          {imfLoading ? (
            <SectionSkeleton eyebrow="07 · WORLD OUTLOOK" title="What the world expects of Nepal" cards={6} />
          ) : outlook.length > 0 ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">07 · WORLD OUTLOOK · IMF FORECASTS TO {outlookYear}</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>What the world expects of Nepal</h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}>IMF World Economic Outlook: history through {FORECAST_START - 1}, projections {FORECAST_START}–{outlookYear}{imfSource ? ` · ${imfSource}` : ''}. Solid = actual, dashed = forecast. Click any card to explore.</p>
              <div className="grid-auto">
                {outlook.map(c => (
                  <TrendCard key={c.label} icon={c.icon} label={c.label} value={c.cur ? c.fmt(c.cur.value ?? 0) : '-'} unit={c.cur ? `${c.unit} · ${c.cur.year}${Number(c.cur.year) >= Number(CURRENT_YEAR) ? ' forecast' : ''}` : c.unit} data={c.d} spark={c.d.slice(-16)} previewYears={5} showYAxis forecastFrom={FORECAST_START} delta={c.delta} color={c.color} wide onExpand={() => openModal({ label: `${c.label} (IMF)`, value: c.cur ? c.fmt(c.cur.value ?? 0) : '-', unit: `${c.unit}, solid = actual · dashed = forecast`, data: c.d, color: c.color, icon: c.icon, forecastFrom: FORECAST_START })} />
                ))}
              </div>
            </article>
          ) : (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow">07 · WORLD OUTLOOK</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '1.3rem', margin: '.15rem 0 0' }}>What the world expects of Nepal</h3>
              <p className="muted" style={{ marginTop: '.45rem' }}>IMF World Economic Outlook projections are unavailable right now.</p>
            </article>
          )}
        </section>

        {/* ─── SOURCE ─── */}
        <div style={{ padding: '.9rem 1.1rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '.6rem', boxShadow: 'var(--shadow-sm)' }}>
          <Info size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: '.74rem' }}>Data sources: World Bank Open Data API · IMF World Economic Outlook · NRB fixing · NEPSE (yonepse) · FENEGOSIDA · Nepal Oil Corporation</strong>
            <p style={{ margin: '.1rem 0 0', fontSize: '.62rem', color: 'var(--text-secondary)' }}>
              Historical data from api.worldbank.org, projections from the IMF World Economic Outlook (SDMX/DataMapper), today&apos;s rate from nrb.org.np, gold and silver from api.fenegosida.org, fuel from noc.org.np · Hover any chart for exact values
              <a href="https://data.worldbank.org/country/nepal" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600, marginLeft: '.3rem' }}>View on World Bank <ArrowUpRight size={10} style={{ display: 'inline' }} /></a>
              <a href="https://www.imf.org/en/Publications/WEO" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600, marginLeft: '.5rem' }}>IMF World Economic Outlook <ArrowUpRight size={10} style={{ display: 'inline' }} /></a>
            </p>
          </div>
        </div>

        {/* ─── MODAL ─── */}
        <EconomyModal modal={modal} imfSource={imfSource} onClose={() => setModal(null)} />
      </div>
    </>
  )
}
