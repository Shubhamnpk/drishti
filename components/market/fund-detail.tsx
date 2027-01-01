'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber, marketDate } from '@/lib/market-messages'

import Link from 'next/link'
import { MarketBackLink } from '@/components/market/back-link'
import { FundHoldingsList } from '@/components/market/fund-holdings'
import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Info, PieChart, TrendingDown, TrendingUp } from 'lucide-react'
import { LineChart } from '@/components/charts'
import { formatNpr, formatNum } from '@/lib/currency'
import { cutoffIsoDate, fmtIsoDate, fmtIsoShort } from '@/lib/date-series'
import type { FundHolding, FundNavPoint, FundReturns, OpenEndFund } from '@/lib/mutual-funds'

const RANGES = [
  { key: '1M', days: 30 },
  { key: '3M', days: 90 },
  { key: '6M', days: 182 },
  { key: '1Y', days: 365 },
  { key: 'Max', days: null },
] as const

type RangeKey = typeof RANGES[number]['key']

const fmtDate = (value: string | null | undefined) => fmtIsoDate(value, 'N/A')
const shortDate = (value: string) => fmtIsoShort(value, true)

function signed(value: number, digits = 2): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null): string {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

const cutoff = (latest: string, days: number): string | null => cutoffIsoDate(latest, days) || null

function pillStyle(active: boolean): CSSProperties {
  return {
    padding: '.28rem .62rem',
    borderRadius: 999,
    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
    background: active ? 'var(--accent-light)' : 'transparent',
    color: active ? 'var(--accent)' : 'var(--text-secondary)',
    fontSize: 'var(--type-caption)',
    fontWeight: 700,
    cursor: 'pointer',
  }
}

function shareBar(equity: number | null, fixed: number | null, cash: number | null) {
  const e = Math.max(0, Math.min(100, equity ?? 0))
  const f = Math.max(0, Math.min(100 - e, fixed ?? 0))
  const c = Math.max(0, 100 - e - f)
  return (
    <div style={{ display: 'flex', height: 10, overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}>
      <span style={{ width: `${e}%`, background: 'var(--accent)' }} />
      <span style={{ width: `${f}%`, background: 'var(--text-tertiary)' }} />
      <span style={{ width: `${c}%`, background: 'var(--border)' }} />
    </div>
  )
}

export function OpenEndFundDetail({
  fund,
  symbol,
  nav,
  returns,
  holdings,
}: {
  fund: OpenEndFund | null
  symbol: string
  nav: FundNavPoint[]
  returns: FundReturns | null
  holdings: FundHolding[]
}) {
  const { locale: uiLocale } = useLanguage()
  const [range, setRange] = useState<RangeKey>('1Y')

  const latest = nav[nav.length - 1] ?? null
  const previous = nav[nav.length - 2] ?? null
  const dayChange = latest && previous && previous.nav > 0 ? latest.nav - previous.nav : null
  const dayPct = dayChange != null && previous && previous.nav > 0 ? (dayChange / previous.nav) * 100 : null
  const navValue = fund?.nav ?? latest?.nav ?? null

  const visible = useMemo(() => {
    if (!nav.length) return []
    const days = RANGES.find(item => item.key === range)?.days ?? null
    if (days == null) return nav
    const start = cutoff(nav[nav.length - 1].date, days)
    if (!start) return nav
    const slice = nav.filter(point => point.date >= start)
    return slice.length > 1 ? slice : nav.slice(-2)
  }, [nav, range])

  const holdingsTotal = holdings.reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0)
  const topHoldings = holdings.slice(0, 10)

  const periods = returns?.periods ?? []
  const sinceInception = returns?.sinceInception ?? null
  const equity = fund?.allocation.capitalMarket ?? null
  const fixed = fund?.allocation.fixedIncome ?? null
  const cash = fund?.allocation.cash ?? null

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', margin: '1rem 0 .8rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
        <MarketBackLink />
        <span>/</span>
        <Link href="/market/open-end-funds" style={{ color: 'inherit', textDecoration: 'none' }}><LocalizedText message={marketMessages["Open-end mutual funds"]} /></Link>
        <span>/</span>
        <span>{symbol}</span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Open-end mutual fund · SIP scheme"]} /></p>
            <h1 style={{ marginBottom: '.25rem' }}>{fund?.name ?? symbol}</h1>
            <p className="muted" style={{ margin: 0 }}>
              <strong>{symbol}</strong> · {fund?.managerSlug
                ? <Link href={`/market/open-end-funds/managers/${fund.managerSlug}`} style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>{fund?.manager}</Link>
                : (fund?.manager ?? 'Fund manager not reported')}{' '}<LocalizedText message={marketMessages["· NAV published"]} />{' '}{marketDate(fmtDate(fund?.navAsOf ?? latest?.date), uiLocale)}
            </p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow"><LocalizedText message={marketMessages["Latest NAV"]} /></span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{navValue == null ? marketLabel("N/A", uiLocale) : marketNumber(formatNpr(navValue), uiLocale)}</strong>
            {dayPct != null && (
              <span className={tone(dayPct)} style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', fontSize: 'var(--type-label)', fontWeight: 700 }}>
                {dayPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {marketNumber(signed(dayPct), uiLocale)}<LocalizedText message={marketMessages["% since previous NAV"]} /></span>
            )}
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span><LocalizedText message={marketMessages["Scheme size"]} /></span><strong>{fund?.paidUp == null ? marketLabel("N/A", uiLocale) : marketNumber(formatNpr(fund.paidUp), uiLocale)}</strong></div>
          <div><span><LocalizedText message={marketMessages["Units"]} /></span><strong>{fund?.units == null ? marketLabel("N/A", uiLocale) : marketNumber(formatNum(fund.units), uiLocale)}</strong></div>
          <div><span><LocalizedText message={marketMessages["Face value"]} /></span><strong>{fund?.faceValue == null ? marketLabel("N/A", uiLocale) : marketNumber(formatNpr(fund.faceValue), uiLocale)}</strong></div>
          <div><span><LocalizedText message={marketMessages["Inception"]} /></span><strong>{marketDate(fmtDate(fund?.allotmentDate), uiLocale)}</strong></div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
        <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        <p className="muted" style={{ margin: 0, fontSize: 'var(--type-caption)', lineHeight: 1.65 }}><LocalizedText message={marketMessages["This scheme is not listed for trading on NEPSE, so it has no order book, session high or low, or turnover. Units are subscribed and redeemed with"]} />{' '}{fund?.manager ?? 'the fund manager'}{' '}<LocalizedText message={marketMessages["at the published NAV, typically through a systematic investment plan. The chart below is NAV history, not a traded price."]} /></p>
      </section>

      <div className="stock-chart-grid">
        <section className="panel stock-price-panel">
          <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["NAV history"]} /></p>
              <h3 style={{ margin: 0 }}>{range}{' '}<LocalizedText message={marketMessages["NAV movement"]} /></h3>
            </div>
            <div style={{ display: 'flex', gap: '.25rem', flexWrap: 'wrap' }}>
              {RANGES.map(item => (
                <button key={item.key} type="button" onClick={() => setRange(item.key)} style={pillStyle(range === item.key)}>
                  {item.key}
                </button>
              ))}
            </div>
          </div>
          {visible.length > 1 ? (
            <>
              <LineChart
                data={visible.map(point => ({ year: point.date, value: point.nav, label: shortDate(point.date) }))}
                color={visible[visible.length - 1].nav >= visible[0].nav ? 'var(--accent)' : 'var(--danger)'}
                height={240}
                yAxis
                formatValue={value => value.toFixed(2)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', marginTop: '.2rem' }}>
                <span>{marketDate(fmtDate(visible[0].date), uiLocale)}</span>
                <span>{visible.length}{' '}<LocalizedText message={marketMessages["NAV observations"]} /></span>
                <span>{marketDate(fmtDate(visible[visible.length - 1].date), uiLocale)}</span>
              </div>
            </>
          ) : (
            <p className="muted" style={{ fontSize: 'var(--type-label)' }}><LocalizedText message={marketMessages["No NAV history is published for this scheme yet."]} /></p>
          )}
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.6rem' }}>
            <PieChart size={15} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Portfolio mix"]} /></h2>
          </div>
          {shareBar(equity, fixed, cash)}
          <div style={{ display: 'grid', gap: '.45rem', marginTop: '.7rem', fontSize: 'var(--type-caption)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--accent)' }}>● </span><LocalizedText message={marketMessages["Capital market"]} /></span><strong>{equity == null ? marketLabel("N/A", uiLocale) : `${marketNumber(equity.toFixed(1), uiLocale)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-tertiary)' }}>● </span><LocalizedText message={marketMessages["Fixed income"]} /></span><strong>{fixed == null ? marketLabel("N/A", uiLocale) : `${marketNumber(fixed.toFixed(1), uiLocale)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-secondary)' }}>● </span><LocalizedText message={marketMessages["Cash and equivalents"]} /></span><strong>{cash == null ? marketLabel("N/A", uiLocale) : `${marketNumber(cash.toFixed(1), uiLocale)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-light)', paddingTop: '.45rem' }}><span className="muted"><LocalizedText message={marketMessages["Disclosed holdings"]} /></span><strong>{fund?.holdingsCount == null ? marketLabel("N/A", uiLocale) : marketNumber(formatNum(fund.holdingsCount), uiLocale)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><LocalizedText message={marketMessages["Expected dividend"]} /></span><strong>{fund?.expectedDividendPct == null ? marketLabel("N/A", uiLocale) : `${marketNumber(fund.expectedDividendPct.toFixed(2), uiLocale)}%`}</strong></div>
          </div>
        </section>
      </div>

      <div className="lower-grid-3" style={{ marginBottom: '.75rem' }}>
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <h2 style={{ margin: '0 0 .5rem', fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Returns"]} /></h2>
          {periods.length ? (
            <div style={{ display: 'grid', gap: '.4rem', fontSize: 'var(--type-caption)' }}>
              {periods.map(period => (
                <div key={period.period} style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
                  <span className="muted">{period.period}{period.annualized ? ' (annualised)' : ''}</span>
                  <strong className={tone(period.available ? period.returnPct : null)}>{period.available && period.returnPct != null ? `${marketNumber(signed(period.returnPct), uiLocale)}%` : marketLabel("N/A", uiLocale)}</strong>
                </div>
              ))}
              {sinceInception && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', borderTop: '1px solid var(--border-light)', paddingTop: '.45rem' }}>
                  <span className="muted"><LocalizedText message={marketMessages["Since inception"]} />{sinceInception.spanYears ? ` (${marketNumber(sinceInception.spanYears.toFixed(1), uiLocale)}y)` : ''}</span>
                  <strong className={tone(sinceInception.available ? sinceInception.returnPct : null)}>{sinceInception.available && sinceInception.returnPct != null ? `${marketNumber(signed(sinceInception.returnPct), uiLocale)}%` : marketLabel("N/A", uiLocale)}</strong>
                </div>
              )}
            </div>
          ) : <p className="muted" style={{ fontSize: 'var(--type-caption)' }}><LocalizedText message={marketMessages["Returns are not published for this scheme yet."]} /></p>}
          {returns?.basis && <p className="muted" style={{ margin: '.55rem 0 0', fontSize: 'var(--type-micro)' }}>{returns.basis}</p>}
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem', gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginBottom: '.5rem' }}>
            <h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Top disclosed holdings"]} /></h2>
            <span className="muted" style={{ fontSize: 'var(--type-caption)' }}>{holdings.length ? `${topHoldings.length} of ${holdings.length}` : 'None disclosed'}</span>
          </div>
          <FundHoldingsList holdings={topHoldings} totalMarketValue={holdingsTotal} emptyMessage={marketLabel("This scheme has not published its portfolio holdings.", uiLocale)} />
        </section>
      </div>

      <section className="panel" style={{ padding: '1rem 1.1rem' }}>
        <h2 style={{ margin: '0 0 .55rem', fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Scheme facts"]} /></h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '.55rem', fontSize: 'var(--type-caption)' }}>
          {[
            { label: 'Symbol', value: symbol },
            { label: 'Fund manager', value: fund?.manager ?? 'N/A' },
            { label: 'Scheme type', value: 'Open-end, NAV priced' },
            { label: 'Face value', value: fund?.faceValue == null ? 'N/A' : formatNpr(fund.faceValue) },
            { label: 'Units in issue', value: fund?.units == null ? 'N/A' : formatNum(fund.units) },
            { label: 'Paid-up capital', value: fund?.paidUp == null ? 'N/A' : formatNpr(fund.paidUp) },
            { label: 'Inception', value: fmtDate(fund?.allotmentDate) },
            { label: 'NAV as of', value: fmtDate(fund?.navAsOf ?? latest?.date) },
          ].map(item => (
            <div key={item.label} style={{ padding: '.5rem .6rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
              <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: 'var(--type-micro)', textTransform: 'uppercase', letterSpacing: '.04em' }}>{marketLabel(item.label, uiLocale)}</span>
              <strong style={{ display: 'block', marginTop: '.15rem' }}>{item.label === 'Phone' ? item.value : marketNumber(item.value, uiLocale)}</strong>
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap', margin: '.8rem 0 1rem' }}>
        <Link href="/market/open-end-funds" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-caption)', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}><LocalizedText message={marketMessages["All open-end funds"]} />{' '}<ArrowUpRight size={13} />
        </Link>
        <p className="muted" style={{ margin: 0, fontSize: 'var(--type-caption)', maxWidth: 620, lineHeight: 1.6 }}>
          Source: Capitals mirror of the fund manager's NAV disclosure. NAV is per unit at face value {fund?.faceValue == null ? '10' : marketNumber(formatNpr(fund.faceValue), uiLocale)} unless stated. Informational only, not investment advice.
        </p>
      </div>
    </div>
  )
}
