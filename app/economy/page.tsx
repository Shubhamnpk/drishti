'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { economyMessages, economyLabel, economyNumber, economyDate } from '@/lib/economy-messages'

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
import { fmtIsoDate } from '@/lib/date-series'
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

const formatSessionDate = (iso?: string) => fmtIsoDate(iso)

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
  const { locale: uiLocale } = useLanguage()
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
        <span style={{ fontSize: 'var(--type-label)', color: 'var(--text-secondary)', fontWeight: 500 }}>{economyLabel(label, uiLocale)}</span>
      </div>
      <strong style={{ fontSize: 'var(--type-title-sm)', letterSpacing: '-.04em', lineHeight: 1.1 }}>{economyNumber(economyLabel(value, uiLocale), uiLocale)}</strong>
      {change !== undefined && (
        <span style={{ fontSize: 'var(--type-caption)', color: up ? 'var(--primary)' : 'var(--danger)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '.15rem' }}>
          {up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
          {economyNumber(Math.abs(change).toFixed(1), uiLocale)}<LocalizedText message={economyMessages["% vs prev year"]} /></span>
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
  const { locale: uiLocale } = useLanguage()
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
        <span style={{ fontSize: 'var(--type-label)', color: 'var(--text-secondary)', fontWeight: 500 }}>{economyLabel(label, uiLocale)}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem' }}>
        <strong style={{ fontSize: 'var(--type-title-sm)', letterSpacing: '-.03em' }}>{economyNumber(economyLabel(value, uiLocale), uiLocale)}</strong>
        {unit && <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{economyLabel(unit, uiLocale)}</span>}
      </div>
      <div style={{ marginTop: '.5rem' }}>
        {view.length > 0 ? (
          <LineChart data={view} color={color} height={wide ? 85 : 72} showArea forecastFrom={forecastFrom} yAxis={showYAxis} formatValue={v => economyNumber(formatTrendTooltip(v, label, unit, value), uiLocale)} />
        ) : (
          <div style={{ height: wide ? 85 : 72, display: 'grid', placeItems: 'center', color: 'var(--text-tertiary)', fontSize: 'var(--type-caption)' }}><LocalizedText message={economyMessages["Data unavailable"]} /></div>
        )}
      </div>
      {view.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
            <span>{economyNumber(view[0]?.year ?? '', uiLocale)}</span>
            <span>{economyNumber(view[view.length - 1]?.year ?? '', uiLocale)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
            <span style={{ color: up ? 'var(--primary)' : 'var(--danger)', fontWeight: 600 }}>
              {up ? '↑' : '↓'} {economyNumber(Math.abs(change).toFixed(1), uiLocale)}% {delta != null ? economyLabel("vs prev year", uiLocale) : economyLabel("over period", uiLocale)}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function HeroSkeleton() {
  const { locale: uiLocale } = useLanguage()
  return (
    <div className="eco-hero" aria-busy="true" aria-label={economyLabel("Loading headline economy figures", uiLocale)}>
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
      <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}>{title}</h3>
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
  const { locale: uiLocale } = useLanguage()
  return (
    <div aria-busy="true" aria-label={economyLabel("Loading NEPSE snapshot", uiLocale)}>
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
  const { locale: uiLocale } = useLanguage()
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
                <p style={{ fontSize: 'var(--type-caption)', letterSpacing: '.16em', fontWeight: 700, opacity: .7, margin: 0 }}><LocalizedText message={economyMessages["NEPAL ECONOMY · LIVE DATA"]} /></p>
                <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 500, letterSpacing: '-.04em', margin: '.3rem 0 .4rem', lineHeight: 1.02 }}>
                  {gdpL?.value != null ? economyNumber(formatUsd(gdpL.value), uiLocale) : economyLabel("N/A", uiLocale)}
                </h1>
                <p style={{ fontSize: 'var(--type-support)', opacity: .85, margin: 0 }}><LocalizedText message={economyMessages["Gross Domestic Product ·"]} />{' '}{gdpL?.year ?? 'latest'}{' '}<LocalizedText message={economyMessages["estimate ·"]} />{' '}{gdpL?.value != null ? economyNumber(formatNpr(gdpL.value * (liveNrb ?? liveNprRate)), uiLocale) : economyLabel("N/A", uiLocale)} at {liveNrb ? economyLabel("today’s NRB rate", uiLocale) : economyLabel("official rate", uiLocale)}
                </p>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.1rem', flexWrap: 'wrap' }}>
                  {[
                    { label: 'Growth', val: gdpGrL?.value != null ? `${gdpGrL.value.toFixed(1)}%` : 'N/A' },
                    { label: 'Per capita', val: gdpPcL?.value != null ? formatUsd(gdpPcL.value) : 'N/A' },
                    { label: 'PPP per capita', val: gdpPppL?.value != null ? formatUsd(gdpPppL.value) : 'N/A' },
                    { label: 'Inflation', val: inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A' },
                  ].map(item => (
                    <div key={item.label}>
                      <span style={{ fontSize: 'var(--type-micro)', opacity: .6, textTransform: 'uppercase', letterSpacing: '.1em' }}>{economyLabel(item.label, uiLocale)}</span>
                      <strong style={{ display: 'block', fontSize: 'var(--type-lead)', letterSpacing: '-.03em' }}>{economyNumber(economyLabel(item.val, uiLocale), uiLocale)}</strong>
                    </div>
                  ))}
                </div>
                {liveNrb && (
                  <div style={{ display: 'inline-block', marginTop: '1rem', background: 'rgba(255,255,255,.14)', borderRadius: 20, padding: '.35rem .8rem', fontSize: 'var(--type-label)', fontWeight: 700 }}><LocalizedText message={economyMessages["Live NRB fixing today:"]} />{' '}{economyNumber(formatFxPair(liveNrb), uiLocale)}
                  </div>
                )}
              </div>
              <div>
                <p style={{ fontSize: 'var(--type-micro)', opacity: .6, textTransform: 'uppercase', letterSpacing: '.1em', margin: '0 0 .3rem' }}><LocalizedText message={economyMessages["Nominal GDP · current US$"]} /></p>
                <LineChart
                  data={gdpHeroChart}
                  color="#ffffff"
                  height={150}
                  showArea
                  showForecastDots={gdpForecastPoints.length > 0}
                  showForecastChange
                  tickColor="rgba(255,255,255,.76)"
                  forecastFrom={gdpForecastPoints.length ? FORECAST_START : undefined}
                  formatValue={v => economyNumber(formatUsd(v), uiLocale)}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', marginTop: '.1rem', color: 'rgba(255,255,255,.65)', fontSize: 'var(--type-micro)' }}>
                  <span><LocalizedText message={economyMessages["World Bank actuals"]} /></span>
                  <span>
                    {imfLoading
                      ? economyLabel("Loading IMF projections…", uiLocale)
                      : gdpForecastPoints.length
                        ? `IMF projections · ${gdpForecastPoints.map(point => point.year).join(' · ')}`
                        : economyLabel("IMF projections unavailable", uiLocale)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <HeroSkeleton />
        )}

        {/* ─── SECTION NAV ─── */}
        <nav className="eco-nav" aria-label={economyLabel("Economy sections", uiLocale)}>
          <a href="#growth"><LocalizedText message={economyMessages["01 · Growth"]} /></a>
          <a href="#prices"><LocalizedText message={economyMessages["02 · Prices & money"]} /></a>
          <a href="#people"><LocalizedText message={economyMessages["03 · People"]} /></a>
          <a href="#structure"><LocalizedText message={economyMessages["04 · Structure"]} /></a>
          <a href="#market"><LocalizedText message={economyMessages["05 · Nepali market"]} /></a>
          <a href="#everyday"><LocalizedText message={economyMessages["06 · Everyday prices"]} /></a>
          <a href="#outlook"><LocalizedText message={economyMessages["07 · World outlook"]} /></a>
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
              <p className="eyebrow"><LocalizedText message={economyMessages["01 · GROWTH"]} /></p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["How fast Nepal grows"]} /></h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["Annual growth, investment appetite, and what funds the state. Hover any chart for exact values."]} /></p>
              <BarChart data={core.gdpGrowth} height={170} color="var(--primary)" formatValue={v => economyNumber(`${v.toFixed(1)}%`, uiLocale)} />
              <div style={{ marginTop: '.6rem', padding: '.65rem', background: 'var(--bg-sunken)', borderRadius: '8px', fontSize: 'var(--type-label)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                Nepal grew {economyNumber((gdpGrL?.value ?? 0).toFixed(1), uiLocale)}% in {gdpGrL?.year ?? 'the latest year'}.
                {inflL && (inflL.value ?? 0) < 5 ? ` Inflation eased to ${economyNumber((inflL.value ?? 0).toFixed(1), uiLocale)}%.` : inflL ? ` Inflation stood at ${economyNumber((inflL.value ?? 0).toFixed(1), uiLocale)}%.` : ''}
                {gdpPcL?.value != null ? ` GDP per capita reached ${economyNumber(formatUsd(gdpPcL.value), uiLocale)}.` : ''}
              </div>
              <div className="grid-4" style={{ marginTop: '.7rem', marginBottom: 0 }}>
                <TrendCard icon={Banknote} label="Investment" value={growth.investment.length ? `${(latest(growth.investment)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={growth.investment.length ? `of GDP · ${latest(growth.investment)?.year}` : undefined} data={growth.investment} color="#3b82f6" onExpand={() => openModal({ label: 'Investment (% of GDP)', value: `${(latest(growth.investment)?.value ?? 0).toFixed(1)}%`, unit: 'gross capital formation', data: growth.investment, color: '#3b82f6', icon: Banknote })} />
                <TrendCard icon={TrendingUp} label="FDI" value={fdiL ? `${(fdiL.value ?? 0).toFixed(2)}%` : 'N/A'} unit={fdiL ? `of GDP · ${fdiL.year}` : undefined} data={growth.fdi} color="#8b5cf6" onExpand={() => openModal({ label: 'FDI (% of GDP)', value: fdiL ? `${(fdiL.value ?? 0).toFixed(2)}%` : 'N/A', data: growth.fdi, color: '#8b5cf6', icon: TrendingUp })} />
                <TrendCard icon={GraduationCap} label="Education spend" value={eduL ? `${(eduL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={eduL ? `of GDP · ${eduL.year}` : undefined} data={growth.educationSpending} color="#3b82f6" onExpand={() => openModal({ label: 'Education spending', value: eduL ? `${(eduL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of GDP', data: growth.educationSpending, color: '#3b82f6', icon: GraduationCap })} />
                <TrendCard icon={Heart} label="Health spend" value={healthL ? `${(healthL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={healthL ? `of GDP · ${healthL.year}` : undefined} data={growth.healthSpending} color="#e11d48" onExpand={() => openModal({ label: 'Health spending', value: healthL ? `${(healthL.value ?? 0).toFixed(1)}%` : 'N/A', unit: '% of GDP', data: growth.healthSpending, color: '#e11d48', icon: Heart })} />
              </div>
              <div style={{ marginTop: '.4rem', fontSize: 'var(--type-caption)', color: 'var(--text-secondary)', lineHeight: 1.5 }}><LocalizedText message={economyMessages["SDG targets: 4–6% of GDP on education, 5% on health. FDI remains among the lowest in South Asia."]} /></div>
            </article>
          ) : (
            <SectionSkeleton eyebrow={economyLabel("01 · GROWTH", uiLocale)} title={economyLabel("How fast Nepal grows", uiLocale)} />
          )}
        </section>

        {/* ─── 02 PRICES & MONEY ─── */}
        <section id="prices" className="eco-section">
          {core && prices ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow"><LocalizedText message={economyMessages["02 · PRICES & MONEY"]} /></p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["What money buys, and where it comes from"]} /></h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["Inflation, the rupee, remittances that fund a third of the economy, and the trade gap they cover."]} /></p>
              <div className="grid-auto">
                <TrendCard icon={BarChart3} label="Inflation rate" value={inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A'} unit="annual %" data={core.inflation} color="var(--warning)" onExpand={() => openModal({ label: 'Inflation rate', value: inflL?.value != null ? `${inflL.value.toFixed(1)}%` : 'N/A', unit: 'annual %', data: core.inflation, color: 'var(--warning)', icon: BarChart3 })} />
                <TrendCard icon={Banknote} label="Remittances" value={remL?.value != null ? formatUsd(remL.value) : 'N/A'} data={prices.remittances} color="#8b5cf6" onExpand={() => openModal({ label: 'Remittances', value: formatUsd(remL?.value ?? 0), data: prices.remittances, color: '#8b5cf6', icon: Banknote })} />
                <TrendCard icon={Landmark} label="Govt debt" value={debtL ? `${(debtL.value ?? 0).toFixed(1)}%` : 'N/A'} unit={debtL ? `of GDP · ${debtL.year}` : undefined} data={prices.debt} color="#6366f1" onExpand={() => openModal({ label: 'Govt debt (% GDP)', value: debtL ? `${(debtL.value ?? 0).toFixed(1)}%` : 'N/A', data: prices.debt, color: '#6366f1', icon: Landmark })} />
                <TrendCard icon={Banknote} label="Govt revenue" value={prices.govtRevenue.length ? `${(latest(prices.govtRevenue)?.value ?? 0).toFixed(1)}%` : 'N/A'} unit={prices.govtRevenue.length ? `of GDP · ${latest(prices.govtRevenue)?.year}` : undefined} data={prices.govtRevenue} color="#16a34a" onExpand={() => openModal({ label: 'Govt revenue', value: `${(latest(prices.govtRevenue)?.value ?? 0).toFixed(1)}%`, unit: '% of GDP, excl. grants', data: prices.govtRevenue, color: '#16a34a', icon: Banknote })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.6rem', marginTop: '.6rem', marginBottom: '.6rem' }}>
                <div style={{ padding: '.7rem', background: 'var(--primary-50)', borderRadius: '10px' }}>
                  <span style={{ fontSize: 'var(--type-caption)', color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}><LocalizedText message={economyMessages["Exports ("]} />{expL?.year ?? 'N/A'})</span>
                  <strong style={{ display: 'block', fontSize: 'var(--type-lead)', margin: '.2rem 0 0' }}>{expL?.value != null ? economyNumber(formatUsd(expL.value), uiLocale) : economyLabel("N/A", uiLocale)}</strong>
                </div>
                <div style={{ padding: '.7rem', background: 'var(--danger-light)', borderRadius: '10px' }}>
                  <span style={{ fontSize: 'var(--type-caption)', color: 'var(--danger)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}><LocalizedText message={economyMessages["Imports ("]} />{impL?.year ?? 'N/A'})</span>
                  <strong style={{ display: 'block', fontSize: 'var(--type-lead)', margin: '.2rem 0 0' }}>{impL?.value != null ? economyNumber(formatUsd(impL.value), uiLocale) : economyLabel("N/A", uiLocale)}</strong>
                </div>
                <div style={{ padding: '.7rem', background: tradeBalance >= 0 ? 'var(--primary-50)' : 'var(--danger-light)', borderRadius: '10px' }}>
                  <span style={{ fontSize: 'var(--type-caption)', color: tradeBalance >= 0 ? 'var(--primary)' : 'var(--danger)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}><LocalizedText message={economyMessages["Trade balance"]} /></span>
                  <strong style={{ display: 'block', fontSize: 'var(--type-lead)', margin: '.2rem 0 0', color: tradeBalance >= 0 ? 'var(--primary)' : 'var(--danger)' }}>{economyNumber(formatUsd(tradeBalance), uiLocale)}</strong>
                </div>
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: 'var(--type-micro)' }}><LocalizedText message={economyMessages["EXPORTS VS IMPORTS"]} /></p>
                  <LineChart data={core.exports} color="var(--primary)" height={110} title={economyLabel("Exports over time", uiLocale)} />
                  <div style={{ marginTop: '.4rem' }}>
                    <LineChart data={prices.imports} color="var(--danger)" height={110} title={economyLabel("Imports over time", uiLocale)} />
                  </div>
                </div>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: 'var(--type-micro)' }}>{NPR_SYMBOL}{' '}<LocalizedText message={economyMessages["PER US DOLLAR"]} /></p>
                  {core.exchangeRate.length ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem' }}>
                        <strong style={{ fontSize: 'var(--type-title-sm)', letterSpacing: '-.03em' }}>{economyNumber(formatNprRate(latest(core.exchangeRate)?.value ?? 0), uiLocale)}</strong>
                        <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{USD_SYMBOL}1 · {latest(core.exchangeRate)?.year}</span>
                      </div>
                      <div style={{ marginTop: '.4rem' }}>
                        <LineChart
                          data={exchangeChartData}
                          color="#e0a351"
                          height={110}
                          formatValue={v => formatNprRate(v)}
                          title={economyLabel("Exchange rate trend", uiLocale)}
                          highlightLastColor={liveNrb == null ? undefined : '#0d7c5f'}
                        />
                        {liveNrb != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem', marginTop: '.15rem', color: 'var(--text-tertiary)', fontSize: 'var(--type-micro)' }}>
                            <i style={{ width: 7, height: 7, borderRadius: '50%', background: '#0d7c5f', display: 'inline-block' }} /><LocalizedText message={economyMessages["NRB live fixing today ·"]} />{' '}{economyNumber(formatNprRate(liveNrb), uiLocale)}
                          </div>
                        )}
                      </div>
                      {liveNrb && (
                        <div style={{ marginTop: '.4rem', padding: '.5rem .65rem', background: 'var(--primary-50)', borderRadius: 8, fontSize: 'var(--type-caption)', fontWeight: 700, color: 'var(--primary)' }}><LocalizedText message={economyMessages["Live NRB fixing today:"]} />{' '}{economyNumber(formatNprRate(liveNrb), uiLocale)}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="muted"><LocalizedText message={economyMessages["Exchange rate data unavailable."]} /></p>
                  )}
                  <div style={{ marginTop: '.5rem' }}>
                    <LineChart data={prices.tradeOpenness} color="#8b5cf6" height={80} formatValue={v => economyNumber(`${v.toFixed(1)}%`, uiLocale)} title={economyLabel("Trade openness (% of GDP)", uiLocale)} />
                  </div>
                </div>
              </div>
            </article>
          ) : (
            <SectionSkeleton eyebrow={economyLabel("02 · PRICES & MONEY", uiLocale)} title={economyLabel("What money buys, and where it comes from", uiLocale)} />
          )}
        </section>

        {/* ─── 03 PEOPLE ─── */}
        <section id="people" className="eco-section">
          {core && people ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow"><LocalizedText message={economyMessages["03 · PEOPLE"]} /></p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["Who the economy serves"]} /></h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["Population, health, learning and work. Click any card for the full series."]} /></p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start', marginTop: '.6rem', marginBottom: '.7rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginBottom: '.5rem' }}>
                    <strong style={{ fontSize: 'var(--type-title-md)', letterSpacing: '-.04em' }}>{popL?.value != null ? economyNumber(formatNum(popL.value), uiLocale) : economyLabel("N/A", uiLocale)}</strong>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{popL?.year}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.35rem' }}>
                    {[
                      { label: 'Per capita GDP', val: gdpPcL?.value != null ? formatUsd(gdpPcL.value) : 'N/A' },
                      { label: 'Per capita PPP', val: gdpPppL?.value != null ? formatUsd(gdpPppL.value) : 'N/A' },
                      { label: 'Unemployment', val: unempL?.value != null ? `${unempL.value.toFixed(1)}%` : 'N/A' },
                      { label: 'Life expectancy', val: lifeL ? `${(lifeL.value ?? 0).toFixed(1)} yrs` : '-' },
                    ].map(item => (
                      <div key={item.label} style={{ padding: '.4rem', background: 'var(--bg-sunken)', borderRadius: '6px' }}>
                        <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>{economyLabel(item.label, uiLocale)}</span>
                        <strong style={{ display: 'block', fontSize: 'var(--type-label)' }}>{economyNumber(economyLabel(item.val, uiLocale), uiLocale)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: 'var(--type-micro)' }}><LocalizedText message={economyMessages["POPULATION TREND"]} /></p>
                  <LineChart data={people.population} color="#3b82f6" height={120} title={economyLabel("Population trend", uiLocale)} formatValue={v => formatNum(v)} />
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
            <SectionSkeleton eyebrow={economyLabel("03 · PEOPLE", uiLocale)} title={economyLabel("Who the economy serves", uiLocale)} cards={6} />
          )}
        </section>

        {/* ─── 04 STRUCTURE ─── */}
        <section id="structure" className="eco-section">
          {structure ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow"><LocalizedText message={economyMessages["04 · STRUCTURE"]} /></p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["What Nepal makes, and how it connects"]} /></h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["Sector shares, fairness, energy and the digital leap."]} /></p>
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
            <SectionSkeleton eyebrow={economyLabel("04 · STRUCTURE", uiLocale)} title={economyLabel("What Nepal makes, and how it connects", uiLocale)} cards={8} />
          )}
        </section>

        {/* ─── 05 NEPALI MARKET ─── */}
        <section id="market" className="eco-section">
          <article className="panel" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <p className="eyebrow"><LocalizedText message={economyMessages["05 · NEPALI MARKET"]} /></p>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["What the bourse is pricing"]} /></h3>
                <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["NEPSE close, traded value, market breadth and sector leadership from the latest session."]} /></p>
              </div>
              <Link
                href="/market"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '.35rem', background: 'var(--primary)', color: '#fff',
                  borderRadius: 999, padding: '.5rem .9rem', fontSize: 'var(--type-label)', fontWeight: 700, whiteSpace: 'nowrap',
                }}
              ><LocalizedText message={economyMessages["Open market dashboard"]} />{' '}<ArrowUpRight size={13} />
              </Link>
            </div>

            {market ? (
              <>
                <div className="grid-4" style={{ marginTop: '.3rem', marginBottom: 0 }}>
                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["NEPSE INDEX"]} /></span>
                    <strong style={{ display: 'block', fontSize: 'var(--type-title-md)', letterSpacing: '-.04em', marginTop: '.1rem' }}>{headline ? economyNumber(headline.close.toFixed(2), uiLocale) : '-'}</strong>
                    <span style={{ fontSize: 'var(--type-caption)', fontWeight: 700, color: indexMove >= 0 ? 'var(--primary)' : 'var(--danger)' }}>
                      {indexMove >= 0 ? <ArrowUpRight size={11} style={{ display: 'inline' }} /> : <ArrowDownRight size={11} style={{ display: 'inline' }} />}
                      {` ${economyNumber(signed(indexMove), uiLocale)} (${economyNumber(signed(indexPct), uiLocale)}%) today`}
                    </span>
                    {headline && indexRange > 0 && (
                      <div style={{ marginTop: '.55rem' }}>
                        <div style={{ height: 4, background: 'var(--border)', borderRadius: 999, position: 'relative' }}>
                          <span style={{ position: 'absolute', left: `${indexRangePos}%`, top: -2, width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', transform: 'translateX(-50%)' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
                          <span><LocalizedText message={economyMessages["52W low"]} />{' '}{economyNumber(headline.low52.toFixed(2), uiLocale)}</span>
                          <span><LocalizedText message={economyMessages["high"]} />{' '}{economyNumber(headline.high52.toFixed(2), uiLocale)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["TURNOVER"]} /></span>
                    <strong style={{ display: 'block', fontSize: 'var(--type-title-sm)', letterSpacing: '-.03em', marginTop: '.2rem' }}>{summary ? economyNumber(formatNpr(summary.totalTurnover), uiLocale) : '-'}</strong>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
                      {summary ? `${economyNumber(formatNum(summary.totalTrades), uiLocale)} trades · ${economyNumber(formatNum(summary.totalVolume), uiLocale)} shares` : economyLabel("Awaiting session data", uiLocale)}
                    </span>
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["MARKET CAP"]} /></span>
                    <strong style={{ display: 'block', fontSize: 'var(--type-title-sm)', letterSpacing: '-.03em', marginTop: '.2rem' }}>{summary?.marketCap ? economyNumber(formatNpr(summary.marketCap), uiLocale) : '-'}</strong>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{summary ? `${economyNumber(formatNum(summary.scripsTraded ?? 0), uiLocale)} scrips traded` : economyLabel("Listed equity value", uiLocale)}</span>
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["BREADTH"]} /></span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', marginTop: '.15rem' }}>
                      <strong style={{ fontSize: 'var(--type-lead)', color: 'var(--primary)' }}>{breadth?.advances ?? 0}</strong>
                      <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}><LocalizedText message={economyMessages["up"]} /></span>
                      <strong style={{ fontSize: 'var(--type-lead)', color: 'var(--danger)' }}>{breadth?.declines ?? 0}</strong>
                      <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}><LocalizedText message={economyMessages["down"]} /></span>
                    </div>
                    <div style={{ display: 'flex', height: 5, borderRadius: 999, overflow: 'hidden', background: 'var(--border)', marginTop: '.45rem' }}>
                      <span style={{ width: `${advanceWidth}%`, background: 'var(--primary)' }} />
                      <span style={{ width: `${declineWidth}%`, background: 'var(--danger)' }} />
                    </div>
                    <span style={{ display: 'block', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>{breadth?.flat ?? 0}{' '}<LocalizedText message={economyMessages["unchanged of"]} />{' '}{breadth?.total ?? 0}{' '}<LocalizedText message={economyMessages["securities"]} /></span>
                  </div>
                </div>

                <div className="grid-2" style={{ marginTop: '.7rem', marginBottom: 0 }}>
                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '.55rem' }}>
                      <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["SECTOR PULSE"]} /></span>
                      <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}><LocalizedText message={economyMessages["average move"]} /></span>
                    </div>
                    {topSectors.map(sector => (
                      <div key={sector.name} style={{ marginBottom: '.45rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-caption)', marginBottom: '.18rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{sector.name}</span>
                          <strong style={{ color: sector.avg >= 0 ? 'var(--primary)' : 'var(--danger)' }}>{economyNumber(signed(sector.avg), uiLocale)}%</strong>
                        </div>
                        <div style={{ height: 4, background: 'var(--bg-sunken)', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.max(4, (Math.abs(sector.avg) / maxSectorMove) * 100)}%`, background: sector.avg >= 0 ? 'var(--primary)' : 'var(--danger)', opacity: .7, borderRadius: 999 }} />
                        </div>
                      </div>
                    ))}
                    {bottomSectors[0] && (
                      <div style={{ marginTop: '.3rem', paddingTop: '.45rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-caption)' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}><LocalizedText message={economyMessages["Weakest:"]} />{' '}{bottomSectors[0].name}</span>
                        <span style={{ color: 'var(--danger)', fontWeight: 700 }}>{economyNumber(signed(bottomSectors[0].avg), uiLocale)}%</span>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '1rem 1.1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '.55rem' }}>
                      <span className="eyebrow" style={{ fontSize: 'var(--type-micro)', margin: 0 }}><LocalizedText message={economyMessages["SESSION MOVERS"]} /></span>
                      <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>{market.session ? economyDate(formatSessionDate(market.session), uiLocale) : economyLabel("Latest session", uiLocale)}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem' }}>
                      <div>
                        <span style={{ fontSize: 'var(--type-micro)', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}><LocalizedText message={economyMessages["Gainers"]} /></span>
                        {market.gainers.map(stock => (
                          <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '.3rem', padding: '.3rem 0', borderBottom: '1px solid var(--border-light)', textDecoration: 'none' }}>
                            <span style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: 'var(--type-caption)' }}>{stock.symbol}</strong>
                              <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>{economyNumber(formatNpr(stock.ltp), uiLocale)}</span>
                            </span>
                            <span style={{ fontSize: 'var(--type-caption)', color: 'var(--primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>{economyNumber(signed(stock.percentChange ?? 0), uiLocale)}%</span>
                          </Link>
                        ))}
                        {market.gainers.length === 0 && <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.3rem 0 0' }}><LocalizedText message={economyMessages["No gainers."]} /></p>}
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--type-micro)', color: 'var(--danger)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}><LocalizedText message={economyMessages["Losers"]} /></span>
                        {market.losers.map(stock => (
                          <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '.3rem', padding: '.3rem 0', borderBottom: '1px solid var(--border-light)', textDecoration: 'none' }}>
                            <span style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: 'var(--type-caption)' }}>{stock.symbol}</strong>
                              <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>{economyNumber(formatNpr(stock.ltp), uiLocale)}</span>
                            </span>
                            <span style={{ fontSize: 'var(--type-caption)', color: 'var(--danger)', fontWeight: 700, whiteSpace: 'nowrap' }}>{economyNumber(signed(stock.percentChange ?? 0), uiLocale)}%</span>
                          </Link>
                        ))}
                        {market.losers.length === 0 && <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.3rem 0 0' }}><LocalizedText message={economyMessages["No losers."]} /></p>}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', marginTop: '.6rem' }}>
                  <span>{market.session ? `Session ${economyDate(formatSessionDate(market.session), uiLocale)} · ` : ''}yonepse mirror</span>
                  <span>{market.isOpen === true ? economyLabel("Market open", uiLocale) : market.isOpen === false ? economyLabel("Market closed", uiLocale) : economyLabel("Status unavailable", uiLocale)}{market.lastChecked ? ` · updated ${economyDate(formatSessionDate(market.lastChecked), uiLocale)}` : ''}</span>
                </div>
              </>
            ) : marketError ? (
              <div style={{ padding: '.9rem 1rem', background: 'var(--bg-sunken)', borderRadius: 'var(--radius-lg)', fontSize: 'var(--type-label)', color: 'var(--text-secondary)' }}><LocalizedText message={economyMessages["Market snapshot unavailable right now. The full board is still live on the"]} />{' '}<Link href="/market" style={{ color: 'var(--primary)', fontWeight: 600 }}><LocalizedText message={economyMessages["market dashboard"]} /></Link>.
              </div>
            ) : (
              <MarketSkeleton />
            )}
          </article>
        </section>

        {/* ─── 06 EVERYDAY PRICES ─── */}
        <section id="everyday" className="eco-section">
          <article className="panel" style={{ marginBottom: '1rem' }}>
            <p className="eyebrow"><LocalizedText message={economyMessages["06 · EVERYDAY PRICES"]} /></p>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["Gold, silver and fuel"]} /></h3>
            <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["The rates a Nepali household actually pays, tracked over time. Gold and silver are the federation&apos;s daily published rate per tola; fuel is NOC&apos;s retail price in Kathmandu. Click any card to explore."]} /></p>
            <EverydayPrices onExpand={openModal} />
          </article>
        </section>

        {/* ─── 07 WORLD OUTLOOK ─── */}
        <section id="outlook" className="eco-section">
          {imfLoading ? (
            <SectionSkeleton eyebrow={economyLabel("07 · WORLD OUTLOOK", uiLocale)} title={economyLabel("What the world expects of Nepal", uiLocale)} cards={6} />
          ) : outlook.length > 0 ? (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow"><LocalizedText message={economyMessages["07 · WORLD OUTLOOK · IMF FORECASTS TO"]} />{' '}{outlookYear}</p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["What the world expects of Nepal"]} /></h3>
              <p className="muted" style={{ marginBottom: '.6rem' }}><LocalizedText message={economyMessages["IMF World Economic Outlook: history through"]} />{' '}{FORECAST_START - 1}<LocalizedText message={economyMessages[", projections"]} />{' '}{FORECAST_START}–{outlookYear}{imfSource ? ` · ${imfSource}` : ''}<LocalizedText message={economyMessages[". Solid = actual, dashed = forecast. Click any card to explore."]} /></p>
              <div className="grid-auto">
                {outlook.map(c => (
                  <TrendCard key={c.label} icon={c.icon} label={c.label} value={c.cur ? c.fmt(c.cur.value ?? 0) : '-'} unit={c.cur ? `${c.unit} · ${c.cur.year}${Number(c.cur.year) >= Number(CURRENT_YEAR) ? ' forecast' : ''}` : c.unit} data={c.d} spark={c.d.slice(-16)} previewYears={5} showYAxis forecastFrom={FORECAST_START} delta={c.delta} color={c.color} wide onExpand={() => openModal({ label: `${c.label} (IMF)`, value: c.cur ? c.fmt(c.cur.value ?? 0) : '-', unit: `${c.unit}, solid = actual · dashed = forecast`, data: c.d, color: c.color, icon: c.icon, forecastFrom: FORECAST_START })} />
                ))}
              </div>
            </article>
          ) : (
            <article className="panel" style={{ marginBottom: '1rem' }}>
              <p className="eyebrow"><LocalizedText message={economyMessages["07 · WORLD OUTLOOK"]} /></p>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: 'var(--type-title-sm)', margin: '.15rem 0 0' }}><LocalizedText message={economyMessages["What the world expects of Nepal"]} /></h3>
              <p className="muted" style={{ marginTop: '.45rem' }}><LocalizedText message={economyMessages["IMF World Economic Outlook projections are unavailable right now."]} /></p>
            </article>
          )}
        </section>

        {/* ─── SOURCE ─── */}
        <div style={{ padding: '.9rem 1.1rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '.6rem', boxShadow: 'var(--shadow-sm)' }}>
          <Info size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: 'var(--type-label)' }}><LocalizedText message={economyMessages["Data sources: World Bank Open Data API · IMF World Economic Outlook · NRB fixing · NEPSE (yonepse) · FENEGOSIDA · Nepal Oil Corporation"]} /></strong>
            <p style={{ margin: '.1rem 0 0', fontSize: 'var(--type-caption)', color: 'var(--text-secondary)' }}><LocalizedText message={economyMessages["Historical data from api.worldbank.org, projections from the IMF World Economic Outlook (SDMX/DataMapper), today&apos;s rate from nrb.org.np, gold and silver from api.fenegosida.org, fuel from noc.org.np · Hover any chart for exact values"]} /><a href="https://data.worldbank.org/country/nepal" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600, marginLeft: '.3rem' }}><LocalizedText message={economyMessages["View on World Bank"]} />{' '}<ArrowUpRight size={10} style={{ display: 'inline' }} /></a>
              <a href="https://www.imf.org/en/Publications/WEO" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600, marginLeft: '.5rem' }}><LocalizedText message={economyMessages["IMF World Economic Outlook"]} />{' '}<ArrowUpRight size={10} style={{ display: 'inline' }} /></a>
            </p>
          </div>
        </div>

        {/* ─── MODAL ─── */}
        <EconomyModal modal={modal} imfSource={imfSource} onClose={() => setModal(null)} />
      </div>
    </>
  )
}
