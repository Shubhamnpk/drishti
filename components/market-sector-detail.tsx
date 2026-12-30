'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber } from '@/lib/market-messages'

import Link from 'next/link'
import { MarketBackLink } from '@/components/market-back-link'
import { useMemo, useState } from 'react'
import { Activity, Flame, Info, Search, TrendingDown, TrendingUp } from 'lucide-react'
import { formatNpr, formatNum } from '@/lib/currency'
import { MarketSectorChart } from '@/components/market-sector-chart'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { sortRows, type SortKind } from '@/lib/table-sort'
import type { NepseSectorPerformancePoint } from '@/lib/nepse'
import type { NepseStock } from '@/lib/types'

type SortKey = 'symbol' | 'company' | 'ltp' | 'change' | 'high' | 'low' | 'volume' | 'turnover' | 'trades'

const SORT_KINDS: Record<SortKey, SortKind> = {
  symbol: 'text',
  company: 'text',
  ltp: 'number',
  change: 'number',
  high: 'number',
  low: 'number',
  volume: 'number',
  turnover: 'number',
  trades: 'number',
}

const SORT_ACCESSORS: Record<SortKey, (stock: NepseStock) => string | number | null | undefined> = {
  symbol: stock => stock.symbol,
  company: stock => stock.companyName,
  ltp: stock => stock.ltp,
  change: stock => stock.percentChange,
  high: stock => stock.high,
  low: stock => stock.low,
  volume: stock => stock.volume,
  turnover: stock => stock.turnover,
  trades: stock => stock.trades,
}

function columnsLabel(key: SortKey) {
  return ({ symbol: 'Symbol', company: 'Company', ltp: 'LTP', change: 'Change', high: 'High', low: 'Low', volume: 'Volume', turnover: 'Turnover', trades: 'Trades' })[key]
}

function changeText(value: number) {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

function tone(value: number) {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : ''
}

function Movers({ title, icon, rows, direction }: { title: string; icon: 'up' | 'down'; rows: NepseStock[]; direction: 'up' | 'down' }) {
  const Icon = icon === 'up' ? TrendingUp : TrendingDown
  const color = direction === 'up' ? 'var(--accent)' : 'var(--danger)'
  return (
    <section className="panel" style={{ padding: '1rem 1.1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.45rem' }}>
        <Icon size={15} style={{ color }} /><h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}>{title}</h2>
      </div>
      {rows.length ? rows.map((stock, index) => (
        <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'grid', gridTemplateColumns: '20px minmax(0,1fr) auto', gap: '.5rem', alignItems: 'center', padding: '.5rem .2rem', borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}>
          <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--type-caption)' }}>{index + 1}</span>
          <span style={{ minWidth: 0 }}><strong style={{ display: 'block', fontSize: 'var(--type-label)' }}>{stock.symbol}</strong><span style={{ display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', color: 'var(--text-tertiary)', fontSize: 'var(--type-caption)' }}>{stock.companyName}</span></span>
          <strong className={tone(stock.percentChange)} style={{ fontSize: 'var(--type-label)' }}>{changeText(stock.percentChange)}</strong>
        </Link>
      )) : <p className="muted" style={{ fontSize: 'var(--type-caption)' }}>No {direction === 'up' ? 'gainers' : 'decliners'} in this session.</p>}
    </section>
  )
}

export function MarketSectorDetail({ sector, rows, marketTurnover, performance }: { sector: string; rows: NepseStock[]; marketTurnover: number; performance: NepseSectorPerformancePoint[] }) {
  const { locale: uiLocale } = useLanguage()
  const [query, setQuery] = useState('')
  const { sort, toggleSort } = useTableSort<SortKey>({ key: 'turnover', dir: -1 }, SORT_KINDS)

  const sortedRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = rows.filter(stock => !needle || stock.symbol.toLowerCase().includes(needle) || stock.companyName.toLowerCase().includes(needle))
    return sortRows(filtered, sort, SORT_ACCESSORS)
  }, [rows, query, sort])

  const turnover = rows.reduce((sum, stock) => sum + stock.turnover, 0)
  const advances = rows.filter(stock => stock.percentChange > 0).length
  const declines = rows.filter(stock => stock.percentChange < 0).length
  const unchanged = rows.length - advances - declines
  const avgMove = rows.length ? rows.reduce((sum, stock) => sum + stock.percentChange, 0) / rows.length : 0
  const leaders = [...rows].sort((a, b) => b.turnover - a.turnover).slice(0, 5)
  const leaderMax = Math.max(1, leaders[0]?.turnover ?? 0)
  const gainers = rows.filter(stock => stock.percentChange > 0).sort((a, b) => b.percentChange - a.percentChange).slice(0, 5)
  const losers = rows.filter(stock => stock.percentChange < 0).sort((a, b) => a.percentChange - b.percentChange).slice(0, 5)
  const advShare = rows.length ? advances / rows.length * 100 : 0
  const breadthLabel = advShare >= 60 ? 'Broadly advancing' : advShare <= 40 ? 'Broadly declining' : 'Mixed session'
  const breadthColor = advShare >= 60 ? 'var(--accent)' : advShare <= 40 ? 'var(--danger)' : 'var(--text-secondary)'
  const sortName = columnsLabel(sort.key)
  const sortDirection = sort.dir === 0 ? 'default order' : sort.dir === 1 ? (sort.key === 'symbol' || sort.key === 'company' ? 'A to Z' : 'lowest first') : (sort.key === 'symbol' || sort.key === 'company' ? 'Z to A' : 'highest first')

  const columns: DataTableColumn<NepseStock, SortKey>[] = [
    {
      key: 'symbol', label: 'Symbol', align: 'left',
      render: stock => <Link href={`/market/${stock.symbol}`} className="market-symbol-link" style={{ fontWeight: 750 }}>{stock.symbol}</Link>,
    },
    {
      key: 'company', label: 'Company', align: 'left', className: 'data-table-company',
      render: stock => stock.companyName,
    },
    { key: 'ltp', label: 'LTP', render: stock => marketNumber(formatNpr(stock.ltp), uiLocale) },
    {
      key: 'change', label: 'Change',
      render: stock => <strong className={tone(stock.percentChange)}>{changeText(stock.percentChange)}</strong>,
    },
    { key: 'high', label: 'High', render: stock => marketNumber(formatNpr(stock.high), uiLocale) },
    { key: 'low', label: 'Low', render: stock => marketNumber(formatNpr(stock.low), uiLocale) },
    { key: 'volume', label: 'Volume', render: stock => marketNumber(formatNum(stock.volume), uiLocale) },
    { key: 'turnover', label: 'Turnover', render: stock => marketNumber(formatNpr(stock.turnover), uiLocale) },
    { key: 'trades', label: 'Trades', render: stock => marketNumber(formatNum(stock.trades), uiLocale) },
  ]

  const isMutualFund = sector.trim().toLowerCase() === 'mutual fund'

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', margin: '1rem 0 .8rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
        <MarketBackLink /><span>/</span><span>{sector}</span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title"><div><p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["NEPSE sector overview"]} /></p><h1>{sector}</h1><p className="muted">{rows.length} securities · {marketTurnover ? `${marketNumber((turnover / marketTurnover * 100).toFixed(1), uiLocale)}% of market turnover` : 'Latest available session'}</p></div><div className="sector-hero-move"><span className="eyebrow"><LocalizedText message={marketMessages["Average move"]} /></span><strong className={tone(avgMove)}>{changeText(avgMove)}</strong></div></div>
        <div className="sector-quick-stats"><div><span><LocalizedText message={marketMessages["Turnover"]} /></span><strong>{marketNumber(formatNpr(turnover), uiLocale)}</strong></div><div><span><LocalizedText message={marketMessages["Volume"]} /></span><strong>{marketNumber(formatNum(rows.reduce((sum, stock) => sum + stock.volume, 0)), uiLocale)}</strong></div><div><span><LocalizedText message={marketMessages["Trades"]} /></span><strong>{marketNumber(formatNum(rows.reduce((sum, stock) => sum + (stock.trades ?? 0), 0)), uiLocale)}</strong></div></div>
      </section>

      <MarketSectorChart
        sector={sector}
        history={performance}
        baseValue={isMutualFund ? 10 : 100}
        subtitle={isMutualFund ? 'Equal-weighted, rebased to 10 (face value) · not an official sector index' : undefined}
      />

      {isMutualFund && (
        <div className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
          <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
          <p className="muted" style={{ margin: 0, fontSize: 'var(--type-caption)', lineHeight: 1.65 }}><LocalizedText message={marketMessages["This sector lists the closed-end mutual funds that trade on NEPSE. Open-end and SIP schemes are priced at NAV and bought from their managers instead, so they live on a separate board:"]} />{' '}<Link href="/market/open-end-funds" style={{ color: 'var(--accent)', fontWeight: 700 }}><LocalizedText message={marketMessages["open-end mutual funds"]} /></Link>.
          </p>
        </div>
      )}

      <div className="sector-overview-grid">
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.75rem' }}><div style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}><Activity size={15} style={{ color: breadthColor }} /><h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Market breadth"]} /></h2></div><strong style={{ color: breadthColor, fontSize: 'var(--type-label)' }}>{breadthLabel}</strong></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '.5rem', margin: '.85rem 0 .65rem' }}>
            {[{ label: 'Advancing', value: advances, color: 'var(--accent)' }, { label: 'Unchanged', value: unchanged, color: 'var(--text-secondary)' }, { label: 'Declining', value: declines, color: 'var(--danger)' }].map(item => <div key={item.label} style={{ padding: '.55rem .65rem', borderRadius: 9, background: 'var(--bg-sunken)' }}><span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: 'var(--type-micro)', textTransform: 'uppercase' }}>{marketLabel(item.label, uiLocale)}</span><strong style={{ display: 'block', color: item.color, fontSize: 'var(--type-body)' }}>{item.label === 'Phone' ? item.value : marketNumber(item.value, uiLocale)}</strong></div>)}
          </div>
          <div aria-label={`${advances} advancing, ${unchanged} unchanged, ${declines} declining`} style={{ display: 'flex', height: 9, overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}><span style={{ width: `${advShare}%`, background: 'var(--accent)' }} /><span style={{ width: `${rows.length ? unchanged / rows.length * 100 : 0}%`, background: 'var(--border)' }} /><span style={{ width: `${rows.length ? declines / rows.length * 100 : 0}%`, background: 'var(--danger)' }} /></div>
          <p className="muted" style={{ margin: '.55rem 0 0', fontSize: 'var(--type-caption)' }}><LocalizedText message={marketMessages["Breadth reflects listed stocks with a positive, flat or negative session change."]} /></p>
        </section>
        <section className="panel" style={{ padding: '1rem 1.1rem' }}><div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.55rem' }}><Activity size={15} style={{ color: 'var(--text-tertiary)' }} /><h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Session summary"]} /></h2></div><div style={{ display: 'grid', gap: '.6rem', fontSize: 'var(--type-caption)' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><LocalizedText message={marketMessages["Average move"]} /></span><strong className={tone(avgMove)}>{changeText(avgMove)}</strong></div><div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><LocalizedText message={marketMessages["Turnover share"]} /></span><strong>{marketTurnover ? `${marketNumber((turnover / marketTurnover * 100).toFixed(1), uiLocale)}%` : marketLabel("N/A", uiLocale)}</strong></div><div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><LocalizedText message={marketMessages["Advancers / decliners"]} /></span><strong><span className="positive">{advances}</span> / <span className="negative">{declines}</span></strong></div></div></section>
      </div>

      <div className="lower-grid-3" style={{ marginBottom: '.75rem' }}>
        <Movers title={marketLabel("Top gainers", uiLocale)} icon="up" rows={gainers} direction="up" />
        <Movers title={marketLabel("Top decliners", uiLocale)} icon="down" rows={losers} direction="down" />
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.7rem' }}><Flame size={15} style={{ color: 'var(--accent)' }} /><h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}><LocalizedText message={marketMessages["Turnover leaders"]} /></h2></div>
          {leaders.map((stock, index) => <Link key={stock.symbol} href={`/market/${stock.symbol}`} style={{ display: 'block', padding: '.42rem .1rem', borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: 'var(--type-caption)' }}><strong>{index + 1}. {stock.symbol}</strong><span>{marketNumber(formatNpr(stock.turnover), uiLocale)}</span></div><div style={{ height: 4, marginTop: '.3rem', borderRadius: 99, background: 'var(--bg-sunken)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${stock.turnover / leaderMax * 100}%`, background: 'var(--accent)' }} /></div></Link>)}
        </section>
      </div>

      <section className="panel" id="constituents" style={{ scrollMarginTop: 90 }}>
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem' }}><div><p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Sector constituents"]} /></p>
        <h2 style={{ margin: 0, fontSize: 'var(--type-body)' }}><LocalizedText message={marketMessages["All"]} />{' '}{rows.length}{' '}<LocalizedText message={marketMessages["securities"]} /></h2>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', border: '1px solid var(--border)', borderRadius: 8, padding: '.45rem .6rem', background: 'var(--bg)' }}><Search size={13} style={{ color: 'var(--text-tertiary)' }} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={marketLabel("Search symbol or company", uiLocale)} aria-label={marketLabel("Search sector stocks", uiLocale)} style={{ width: 180, border: 0, outline: 0, background: 'transparent', fontSize: 'var(--type-caption)' }} /></label>
        </div>
        <DataTable
          rows={sortedRows}
          columns={columns.map(col => ({ ...col, label: marketLabel(col.label, uiLocale) }))}
          sort={sort}
          onSort={toggleSort}
          rowKey={stock => stock.symbol}
          minWidth={930}
          empty="No securities match this search."
        />
        <p className="muted" style={{ margin: '.65rem 0 0', fontSize: 'var(--type-caption)' }}>{sortedRows.length}{' '}<LocalizedText message={marketMessages["of"]} />{' '}{rows.length}{' '}<LocalizedText message={marketMessages["securities · High and low are session values."]} /></p>
      </section>
      <p className="muted" style={{ margin: '.8rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }}><LocalizedText message={marketMessages["Source: YONepse mirror of NEPSE, refreshed hourly. Session figures can lag the official close. Informational only."]} /></p>
    </div>
  )
}
