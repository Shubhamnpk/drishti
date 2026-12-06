'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ExternalLink, Info, PieChart, TrendingDown, TrendingUp } from 'lucide-react'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { LineChart } from '@/components/charts'
import { sortRows, type SortKind } from '@/lib/table-sort'
import { formatNpr, formatNum } from '@/lib/currency'
import { fundMonthMove, type FundManagerDetail, type FundScheme } from '@/lib/mutual-funds'

type SortKey = 'scheme' | 'type' | 'nav' | 'monthly' | 'move' | 'size'

const SORT_KINDS: Record<SortKey, SortKind> = {
  scheme: 'text',
  type: 'text',
  nav: 'number',
  monthly: 'number',
  move: 'number',
  size: 'number',
}

const SORT_ACCESSORS: Record<SortKey, (scheme: FundScheme) => string | number | null | undefined> = {
  scheme: scheme => scheme.symbol,
  type: scheme => scheme.fundType,
  nav: scheme => scheme.nav,
  monthly: scheme => scheme.monthlyNav,
  move: scheme => fundMonthMove(scheme),
  size: scheme => scheme.paidUp,
}

const RANGES = [
  { key: '3M', days: 90 },
  { key: '6M', days: 182 },
  { key: 'Max', days: null },
] as const

type RangeKey = typeof RANGES[number]['key']

function signed(value: number, digits = 2) {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null) {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

function shortDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  return `${Number(match[3])}/${Number(match[2])}`
}

function cutoff(latest: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(latest)
  if (!match) return latest
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

function schemeHref(scheme: FundScheme): string {
  return scheme.fundType === 'open_end' ? `/market/open-end-funds/${scheme.symbol}` : `/market/${scheme.symbol}`
}

const TYPE_LABEL: Record<FundScheme['fundType'], string> = {
  open_end: 'Open-end',
  close_end: 'Closed-end',
  other: 'Scheme',
}

export function OpenEndFundManagerDetail({ manager }: { manager: FundManagerDetail }) {
  const { sort, toggleSort } = useTableSort<SortKey>({ key: 'size', dir: -1 }, SORT_KINDS)
  const sorted = useMemo(() => sortRows(manager.schemes, sort, SORT_ACCESSORS), [manager.schemes, sort])
  const [range, setRange] = useState<RangeKey>('6M')

  const indexView = useMemo(() => {
    if (manager.index.length < 2) return []
    const days = RANGES.find(item => item.key === range)?.days ?? null
    if (days == null) return manager.index
    const start = cutoff(manager.index[manager.index.length - 1].date, days)
    const slice = manager.index.filter(point => point.date >= start)
    return slice.length > 1 ? slice : manager.index.slice(-2)
  }, [manager.index, range])

  const indexMove = indexView.length > 1 && indexView[0].value > 0
    ? ((indexView[indexView.length - 1].value - indexView[0].value) / indexView[0].value) * 100
    : null

  const holdingsTotal = manager.holdings.reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0)
  const equity = manager.allocation.capitalMarket
  const fixed = manager.allocation.fixedIncome
  const cash = manager.allocation.cash

  const columns: DataTableColumn<FundScheme, SortKey>[] = [
    {
      key: 'scheme', label: 'Scheme', align: 'left',
      render: scheme => (
        <span style={{ display: 'block', minWidth: 0 }}>
          <Link href={schemeHref(scheme)} className="market-symbol-link" style={{ fontWeight: 750 }}>{scheme.symbol}</Link>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.58rem', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: 240 }}>{scheme.name}</span>
        </span>
      ),
    },
    {
      key: 'type', label: 'Type',
      render: scheme => (
        <span style={{
          fontSize: '.55rem', fontWeight: 700, letterSpacing: '.03em', padding: '.14rem .38rem', borderRadius: 5,
          background: scheme.fundType === 'open_end' ? 'var(--accent-light)' : 'var(--bg-sunken)',
          color: scheme.fundType === 'open_end' ? 'var(--accent)' : 'var(--text-secondary)',
        }}>
          {TYPE_LABEL[scheme.fundType]}
        </span>
      ),
    },
    { key: 'nav', label: 'NAV', render: scheme => scheme.nav == null ? <span className="muted">N/A</span> : formatNpr(scheme.nav) },
    { key: 'monthly', label: 'Month-end NAV', render: scheme => scheme.monthlyNav == null ? <span className="muted">N/A</span> : formatNpr(scheme.monthlyNav) },
    {
      key: 'move', label: 'Since month-end',
      render: scheme => {
        const move = fundMonthMove(scheme)
        return move == null ? <span className="muted">N/A</span> : <strong className={tone(move)}>{signed(move)}%</strong>
      },
    },
    { key: 'size', label: 'Paid-up', render: scheme => scheme.paidUp == null ? 'N/A' : formatNpr(scheme.paidUp) },
  ]

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', margin: '1rem 0 .8rem', fontSize: '.68rem', color: 'var(--text-tertiary)' }}>
        <Link href="/market" aria-label="Back to market" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: 'inherit', textDecoration: 'none' }}><ArrowLeft size={14} /> Market</Link>
        <span>/</span>
        <Link href="/market/open-end-funds" style={{ color: 'inherit', textDecoration: 'none' }}>Open-end funds</Link>
        <span>/</span>
        <Link href="/market/open-end-funds/managers" style={{ color: 'inherit', textDecoration: 'none' }}>Managers</Link>
        <span>/</span>
        <span>{manager.name}</span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Fund manager · {manager.slug}</p>
            <h1 style={{ marginBottom: '.25rem' }}>{manager.name}</h1>
            <p className="muted" style={{ margin: 0 }}>
              {manager.openEndCount} open-end fund{manager.openEndCount === 1 ? '' : 's'} · {manager.schemeCount} scheme{manager.schemeCount === 1 ? '' : 's'} in total
              {manager.website && <> · <a href={manager.website} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '.2rem' }}>Website <ExternalLink size={11} /></a></>}
            </p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow">Open-end paid-up</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{manager.paidUp > 0 ? formatNpr(manager.paidUp) : 'N/A'}</strong>
            <span className={tone(manager.monthMove)} style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', fontSize: '.7rem', fontWeight: 700 }}>
              {manager.monthMove == null ? 'No open-end NAV' : `${signed(manager.monthMove)}% avg since month-end`}
            </span>
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span>Open-end funds</span><strong>{manager.openEndCount}</strong></div>
          <div><span>All schemes</span><strong>{manager.schemeCount}</strong></div>
          <div><span>Paid-up</span><strong>{manager.paidUp > 0 ? formatNpr(manager.paidUp) : 'N/A'}</strong></div>
          <div><span>Expected dividend</span><strong>{manager.expectedDividendPct == null ? 'N/A' : `${manager.expectedDividendPct.toFixed(2)}%`}</strong></div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
        <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        <p className="muted" style={{ margin: 0, fontSize: '.66rem', lineHeight: 1.65 }}>
          {manager.openEndCount > 0
            ? 'Open-end schemes are bought and redeemed with this manager at NAV, so they have no order book or turnover. Closed-end schemes trade on NEPSE and open their market page. The index and portfolio below combine the house open-end schemes only.'
            : 'This house only runs closed-end schemes in the mirror. They trade on NEPSE, so each symbol opens its market page.'}
        </p>
      </section>

      {indexView.length > 1 && (
        <section className="panel" style={{ marginBottom: '.75rem' }}>
          <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Manager NAV index</p>
              <h2 style={{ margin: 0, fontSize: '1rem' }}>This house, equal weight</h2>
              <p className="muted">Its open-end schemes rebased to 10 (face value) at first NAV and averaged together.</p>
            </div>
            <div style={{ display: 'flex', gap: '.25rem', flexWrap: 'wrap' }}>
              {RANGES.map(item => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setRange(item.key)}
                  style={{
                    padding: '.28rem .62rem', borderRadius: 999,
                    border: `1px solid ${range === item.key ? 'var(--accent)' : 'var(--border)'}`,
                    background: range === item.key ? 'var(--accent-light)' : 'transparent',
                    color: range === item.key ? 'var(--accent)' : 'var(--text-secondary)',
                    fontSize: '.62rem', fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  {item.key}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '.75rem', flexWrap: 'wrap', margin: '.2rem 0 .4rem' }}>
            <strong style={{ fontSize: '1.4rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-.02em' }}>{indexView[indexView.length - 1].value.toFixed(2)}</strong>
            <span className={tone(indexMove)} style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', fontWeight: 700, fontSize: '.72rem' }}>
              {(indexMove ?? 0) >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {indexMove == null ? 'N/A' : `${signed(indexMove)}% over ${range}`}
            </span>
            <span className="muted" style={{ fontSize: '.6rem' }}>{indexView.length} observations</span>
          </div>
          <LineChart
            data={indexView.map(point => ({ year: point.date, value: point.value, label: shortDate(point.date) }))}
            color={indexView[indexView.length - 1].value >= indexView[0].value ? 'var(--accent)' : 'var(--danger)'}
            height={210}
            yAxis
            formatValue={value => value.toFixed(2)}
          />
        </section>
      )}

      <div className="lower-grid-3" style={{ marginBottom: '.75rem' }}>
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.6rem' }}>
            <PieChart size={15} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>Portfolio mix</h2>
          </div>
          <div style={{ display: 'flex', height: 10, overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}>
            <span style={{ width: `${Math.max(0, Math.min(100, equity ?? 0))}%`, background: 'var(--accent)' }} />
            <span style={{ width: `${Math.max(0, Math.min(100 - (equity ?? 0), fixed ?? 0))}%`, background: 'var(--text-tertiary)' }} />
            <span style={{ flex: 1, background: 'var(--border)' }} />
          </div>
          <div style={{ display: 'grid', gap: '.45rem', marginTop: '.7rem', fontSize: '.66rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--accent)' }}>● </span>Capital market</span><strong>{equity == null ? 'N/A' : `${equity.toFixed(1)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-tertiary)' }}>● </span>Fixed income</span><strong>{fixed == null ? 'N/A' : `${fixed.toFixed(1)}%`}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted"><span style={{ color: 'var(--text-secondary)' }}>● </span>Cash and equivalents</span><strong>{cash == null ? 'N/A' : `${cash.toFixed(1)}%`}</strong></div>
          </div>
          <p className="muted" style={{ margin: '.6rem 0 0', fontSize: '.56rem' }}>Paid-up weighted across open-end schemes.</p>
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem', gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginBottom: '.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>House portfolio</h2>
            <span className="muted" style={{ fontSize: '.58rem' }}>{manager.holdings.length ? `Top ${manager.holdings.length}` : 'None disclosed'}</span>
          </div>
          {manager.holdings.length ? (
            <div style={{ display: 'grid', gap: '.15rem' }}>
              {manager.holdings.map((holding, index) => {
                const weight = holdingsTotal > 0 && holding.marketValue != null ? (holding.marketValue / holdingsTotal) * 100 : 0
                return (
                  <Link
                    key={holding.symbol}
                    href={`/market/${holding.symbol}`}
                    style={{ display: 'grid', gridTemplateColumns: '18px minmax(0,1fr) auto auto', gap: '.5rem', alignItems: 'center', padding: '.35rem .1rem', borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}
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
          ) : <p className="muted" style={{ fontSize: '.68rem' }}>No open-end holdings are disclosed for this house.</p>}
          <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.56rem' }}>Market value summed across the manager open-end schemes, then ranked.</p>
        </section>
      </div>

      <section className="panel" style={{ marginBottom: '.75rem' }}>
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Scheme book</p>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>All {manager.schemeCount} schemes</h2>
            <p className="muted">Open-end schemes open their NAV sheet, closed-end schemes open their NEPSE market page.</p>
          </div>
        </div>
        <DataTable
          rows={sorted}
          columns={columns}
          sort={sort}
          onSort={toggleSort}
          rowKey={scheme => scheme.symbol}
          minWidth={860}
          empty="No schemes reported for this manager."
        />
      </section>

      <section className="panel" style={{ padding: '1rem 1.1rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: '0 0 .55rem', fontSize: '.95rem' }}>Manager links</h2>
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', fontSize: '.64rem' }}>
          {[
            { label: 'Official website', href: manager.website },
            { label: 'NAV disclosures', href: manager.navUrl },
            { label: 'Reports and downloads', href: manager.reportsUrl },
          ].filter(link => link.href).map(link => (
            <a
              key={link.label}
              href={link.href ?? '#'}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', padding: '.35rem .6rem', borderRadius: 8, border: '1px solid var(--border)', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 600 }}
            >
              {link.label} <ArrowUpRight size={11} />
            </a>
          ))}
          {!manager.website && !manager.navUrl && !manager.reportsUrl && <span className="muted">The mirror does not list links for this manager.</span>}
        </div>
        <p className="muted" style={{ margin: '.6rem 0 0', fontSize: '.56rem' }}>
          Paid-up, NAV and allocation data refresh hourly from the Capitals mirror. Informational only, not investment advice.
        </p>
      </section>
    </div>
  )
}
