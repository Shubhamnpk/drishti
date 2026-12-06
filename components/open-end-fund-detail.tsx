'use client'

import Link from 'next/link'
import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowUpRight, Info, PieChart, TrendingDown, TrendingUp } from 'lucide-react'
import { LineChart } from '@/components/charts'
import { formatNpr, formatNum } from '@/lib/currency'
import type { FundHolding, FundNavPoint, FundReturns, OpenEndFund } from '@/lib/mutual-funds'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const RANGES = [
  { key: '1M', days: 30 },
  { key: '3M', days: 90 },
  { key: '6M', days: 182 },
  { key: '1Y', days: 365 },
  { key: 'Max', days: null },
] as const

type RangeKey = typeof RANGES[number]['key']

function fmtDate(value: string | null | undefined): string {
  if (!value) return 'N/A'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`
}

function shortDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} '${match[1].slice(2)}`
}

function signed(value: number, digits = 2): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null): string {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

function cutoff(latest: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(latest)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

function pillStyle(active: boolean): CSSProperties {
  return {
    padding: '.28rem .62rem',
    borderRadius: 999,
    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
    background: active ? 'var(--accent-light)' : 'transparent',
    color: active ? 'var(--accent)' : 'var(--text-secondary)',
    fontSize: '.62rem',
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
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', margin: '1rem 0 .8rem', fontSize: '.68rem', color: 'var(--text-tertiary)' }}>
        <Link href="/market" aria-label="Back to market" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: 'inherit', textDecoration: 'none' }}><ArrowLeft size={14} /> Market</Link>
        <span>/</span>
        <Link href="/market/open-end-funds" style={{ color: 'inherit', textDecoration: 'none' }}>Open-end mutual funds</Link>
        <span>/</span>
        <span>{symbol}</span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Open-end mutual fund · SIP scheme</p>
            <h1 style={{ marginBottom: '.25rem' }}>{fund?.name ?? symbol}</h1>
            <p className="muted" style={{ margin: 0 }}>
              <strong>{symbol}</strong> · {fund?.managerSlug
                ? <Link href={`/market/open-end-funds/managers/${fund.managerSlug}`} style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>{fund?.manager}</Link>
                : (fund?.manager ?? 'Fund manager not reported')} · NAV published {fmtDate(fund?.navAsOf ?? latest?.date)}
            </p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow">Latest NAV</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{navValue == null ? 'N/A' : formatNpr(navValue)}</strong>
            {dayPct != null && (
              <span className={tone(dayPct)} style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', fontSize: '.7rem', fontWeight: 700 }}>
                {dayPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {signed(dayPct)}% since previous NAV
              </span>
            )}
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span>Scheme size</span><strong>{fund?.paidUp == null ? 'N/A' : formatNpr(fund.paidUp)}</strong></div>
          <div><span>Units</span><strong>{fund?.units == null ? 'N/A' : formatNum(fund.units)}</strong></div>
          <div><span>Face value</span><strong>{fund?.faceValue == null ? 'N/A' : formatNpr(fund.faceValue)}</strong></div>
          <div><span>Inception</span><strong>{fmtDate(fund?.allotmentDate)}</strong></div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
        <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        <p className="muted" style={{ margin: 0, fontSize: '.66rem', lineHeight: 1.65 }}>
          This scheme is not listed for trading on NEPSE, so it has no order book, session high or low, or turnover. Units are subscribed and redeemed with {fund?.manager ?? 'the fund manager'} at the published NAV, typically through a systematic investment plan. The chart below is NAV history, not a traded price.
        </p>
      </section>

      <div className="stock-chart-grid">
        <section className="panel stock-price-panel">
          <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>NAV history</p>
              <h3 style={{ margin: 0 }}>{range} NAV movement</h3>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.58rem', color: 'var(--text-tertiary)', marginTop: '.2rem' }}>
                <span>{fmtDate(visible[0].date)}</span>
                <span>{visible.length} NAV observations</span>
                <span>{fmtDate(visible[visible.length - 1].date)}</span>
              </div>
            </>
          ) : (
            <p className="muted" style={{ fontSize: '.7rem' }}>No NAV history is published for this scheme yet.</p>
          )}
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.6rem' }}>
            <PieChart size={15} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>Portfolio mix</h2>
          </div>
          {shareBar(equity, fixed, cash)}
          <div style={{ display: 'grid', gap: '.45rem', marginTop: '.7rem', fontSize: '.66rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--accent)' }}>● </span>Capital market</span><strong>{equity == null ? 'N/A' : `${equity.toFixed(1)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-tertiary)' }}>● </span>Fixed income</span><strong>{fixed == null ? 'N/A' : `${fixed.toFixed(1)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-secondary)' }}>● </span>Cash and equivalents</span><strong>{cash == null ? 'N/A' : `${cash.toFixed(1)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-light)', paddingTop: '.45rem' }}><span className="muted">Disclosed holdings</span><strong>{fund?.holdingsCount == null ? 'N/A' : formatNum(fund.holdingsCount)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted">Expected dividend</span><strong>{fund?.expectedDividendPct == null ? 'N/A' : `${fund.expectedDividendPct.toFixed(2)}%`}</strong></div>
          </div>
        </section>
      </div>

      <div className="lower-grid-3" style={{ marginBottom: '.75rem' }}>
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <h2 style={{ margin: '0 0 .5rem', fontSize: '.95rem' }}>Returns</h2>
          {periods.length ? (
            <div style={{ display: 'grid', gap: '.4rem', fontSize: '.66rem' }}>
              {periods.map(period => (
                <div key={period.period} style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
                  <span className="muted">{period.period}{period.annualized ? ' (annualised)' : ''}</span>
                  <strong className={tone(period.available ? period.returnPct : null)}>{period.available && period.returnPct != null ? `${signed(period.returnPct)}%` : 'N/A'}</strong>
                </div>
              ))}
              {sinceInception && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', borderTop: '1px solid var(--border-light)', paddingTop: '.45rem' }}>
                  <span className="muted">Since inception{sinceInception.spanYears ? ` (${sinceInception.spanYears.toFixed(1)}y)` : ''}</span>
                  <strong className={tone(sinceInception.available ? sinceInception.returnPct : null)}>{sinceInception.available && sinceInception.returnPct != null ? `${signed(sinceInception.returnPct)}%` : 'N/A'}</strong>
                </div>
              )}
            </div>
          ) : <p className="muted" style={{ fontSize: '.68rem' }}>Returns are not published for this scheme yet.</p>}
          {returns?.basis && <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.56rem' }}>{returns.basis}</p>}
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem', gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginBottom: '.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>Top disclosed holdings</h2>
            <span className="muted" style={{ fontSize: '.58rem' }}>{holdings.length ? `${topHoldings.length} of ${holdings.length}` : 'None disclosed'}</span>
          </div>
          {topHoldings.length ? (
            <div style={{ display: 'grid', gap: '.15rem' }}>
              {topHoldings.map((holding, index) => {
                const weight = holdingsTotal > 0 && holding.marketValue != null ? (holding.marketValue / holdingsTotal) * 100 : 0
                return (
                  <Link
                    key={holding.symbol}
                    href={`/market/${holding.symbol}`}
                    style={{ display: 'grid', gridTemplateColumns: '18px minmax(0,1fr) auto auto', gap: '.5rem', alignItems: 'center', padding: '.4rem .1rem', borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}
                  >
                    <span style={{ color: 'var(--text-tertiary)', fontSize: '.56rem' }}>{index + 1}</span>
                    <span style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '.66rem' }}>{holding.symbol}</strong>
                      <span style={{ display: 'block', height: 3, width: `${Math.max(2, weight)}%`, maxWidth: '100%', marginTop: 3, borderRadius: 99, background: 'var(--accent)' }} />
                    </span>
                    <span className="muted" style={{ fontSize: '.6rem' }}>{holding.marketValue == null ? '' : formatNpr(holding.marketValue)}</span>
                    <strong style={{ fontSize: '.62rem', fontVariantNumeric: 'tabular-nums', minWidth: 44, textAlign: 'right' }}>{weight.toFixed(1)}%</strong>
                  </Link>
                )
              })}
            </div>
          ) : <p className="muted" style={{ fontSize: '.68rem' }}>This scheme has not published its portfolio holdings.</p>}
        </section>
      </div>

      <section className="panel" style={{ padding: '1rem 1.1rem' }}>
        <h2 style={{ margin: '0 0 .55rem', fontSize: '.95rem' }}>Scheme facts</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '.55rem', fontSize: '.66rem' }}>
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
              <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.55rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>{item.label}</span>
              <strong style={{ display: 'block', marginTop: '.15rem' }}>{item.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap', margin: '.8rem 0 1rem' }}>
        <Link href="/market/open-end-funds" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.66rem', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
          All open-end funds <ArrowUpRight size={13} />
        </Link>
        <p className="muted" style={{ margin: 0, fontSize: '.58rem', maxWidth: 620, lineHeight: 1.6 }}>
          Source: Capitals mirror of the fund manager&rsquo;s NAV disclosure. NAV is per unit at face value {fund?.faceValue == null ? '10' : formatNpr(fund.faceValue)} unless stated. Informational only, not investment advice.
        </p>
      </div>
    </div>
  )
}
