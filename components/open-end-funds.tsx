'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Activity, ArrowLeft, ArrowUpRight, Building2, Flame, Info, LayoutGrid, Search, TrendingDown, TrendingUp } from 'lucide-react'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { FundHeatmap } from '@/components/fund-heatmap'
import { MarketSectorChart } from '@/components/market-sector-chart'
import { sortRows, type SortKind } from '@/lib/table-sort'
import { formatNpr, formatNum } from '@/lib/currency'
import { fundMonthMove, type FundAllocation, type FundIndexPoint, type FundManager, type OpenEndFund } from '@/lib/mutual-funds'

type SortKey = 'fund' | 'manager' | 'nav' | 'monthly' | 'move' | 'paidUp' | 'holdings' | 'dividend'

const SORT_KINDS: Record<SortKey, SortKind> = {
  fund: 'text',
  manager: 'text',
  nav: 'number',
  monthly: 'number',
  move: 'number',
  paidUp: 'number',
  holdings: 'number',
  dividend: 'number',
}

const SORT_ACCESSORS: Record<SortKey, (fund: OpenEndFund) => string | number | null | undefined> = {
  fund: fund => fund.symbol,
  manager: fund => fund.manager,
  nav: fund => fund.nav,
  monthly: fund => fund.monthlyNav,
  move: fund => fundMonthMove(fund),
  paidUp: fund => fund.paidUp,
  holdings: fund => fund.holdingsCount,
  dividend: fund => fund.expectedDividendPct,
}

function columnsLabel(key: SortKey): string {
  return ({
    fund: 'Fund',
    manager: 'Fund manager',
    nav: 'NAV',
    monthly: 'Month-end NAV',
    move: 'Since month-end',
    paidUp: 'Paid-up',
    holdings: 'Holdings',
    dividend: 'Expected dividend',
  })[key]
}

function changeText(value: number) {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

function signed(value: number, digits = 2) {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null) {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

function allocationText(fund: OpenEndFund): string {
  const parts: string[] = []
  if (fund.allocation.capitalMarket != null) parts.push(`${fund.allocation.capitalMarket.toFixed(0)}% equity`)
  if (fund.allocation.fixedIncome != null && fund.allocation.fixedIncome > 0) parts.push(`${fund.allocation.fixedIncome.toFixed(0)}% fixed income`)
  if (fund.allocation.cash != null) parts.push(`${fund.allocation.cash.toFixed(0)}% cash`)
  return parts.join(' · ') || 'Not disclosed'
}

function viewButtonStyle(active: boolean) {
  return {
    border: '1px solid var(--border-light)',
    borderRadius: 7,
    padding: '.28rem .55rem',
    background: active ? 'var(--accent)' : 'var(--bg-sunken)',
    color: active ? '#fff' : 'var(--text-secondary)',
    fontSize: '.62rem',
    fontWeight: 700,
    cursor: 'pointer',
  } as const
}

function MixBar({ allocation, height = 5, width = 76 }: { allocation: FundAllocation; height?: number; width?: number | string }) {
  const equity = Math.max(0, Math.min(100, allocation.capitalMarket ?? 0))
  const fixed = Math.max(0, Math.min(100 - equity, allocation.fixedIncome ?? 0))
  const cash = Math.max(0, 100 - equity - fixed)
  return (
    <span
      aria-hidden
      style={{ display: 'flex', height, width, overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}
    >
      <span style={{ width: `${equity}%`, background: 'var(--accent)' }} />
      <span style={{ width: `${fixed}%`, background: 'var(--text-tertiary)' }} />
      <span style={{ width: `${cash}%`, background: 'var(--border)' }} />
    </span>
  )
}

function Movers({
  title,
  icon,
  rows,
  direction,
}: {
  title: string
  icon: 'up' | 'down'
  rows: { fund: OpenEndFund; move: number }[]
  direction: 'up' | 'down'
}) {
  const Icon = icon === 'up' ? TrendingUp : TrendingDown
  const color = direction === 'up' ? 'var(--accent)' : 'var(--danger)'
  return (
    <section className="panel" style={{ padding: '1rem 1.1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.45rem' }}>
        <Icon size={15} style={{ color }} />
        <h2 style={{ margin: 0, fontSize: '.95rem' }}>{title}</h2>
      </div>
      {rows.length ? rows.map(({ fund, move }, index) => (
        <Link
          key={fund.symbol}
          href={`/market/open-end-funds/${fund.symbol}`}
          style={{
            display: 'grid',
            gridTemplateColumns: '20px minmax(0,1fr) auto',
            gap: '.5rem',
            alignItems: 'center',
            padding: '.5rem .2rem',
            borderTop: index ? '1px solid var(--border-light)' : 0,
            color: 'inherit',
            textDecoration: 'none',
          }}
        >
          <span style={{ color: 'var(--text-tertiary)', fontSize: '.58rem' }}>{index + 1}</span>
          <span style={{ minWidth: 0 }}>
            <strong style={{ display: 'block', fontSize: '.7rem' }}>{fund.symbol}</strong>
            <span style={{ display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', color: 'var(--text-tertiary)', fontSize: '.58rem' }}>{fund.name}</span>
          </span>
          <strong className={tone(move)} style={{ fontSize: '.7rem' }}>{changeText(move)}</strong>
        </Link>
      )) : (
        <p className="muted" style={{ fontSize: '.68rem' }}>
          No {direction === 'up' ? 'gainers' : 'decliners'} since month-end NAV.
        </p>
      )}
    </section>
  )
}

export function OpenEndFunds({
  funds,
  managers,
  index,
}: {
  funds: OpenEndFund[]
  managers: FundManager[]
  index: FundIndexPoint[]
}) {
  const [query, setQuery] = useState('')
  const { sort, toggleSort } = useTableSort<SortKey>({ key: 'paidUp', dir: -1 }, SORT_KINDS)
  const [fundView, setFundView] = useState<'chart' | 'heatmap'>('chart')

  const sorted = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = funds.filter(fund =>
      !needle ||
      fund.symbol.toLowerCase().includes(needle) ||
      fund.name.toLowerCase().includes(needle) ||
      fund.manager.toLowerCase().includes(needle),
    )
    return sortRows(filtered, sort, SORT_ACCESSORS)
  }, [funds, query, sort])

  const managersWithFunds = managers.filter(manager => manager.openEndCount > 0)
  const totalPaidUp = funds.reduce((sum, fund) => sum + (fund.paidUp ?? 0), 0)
  const reporting = funds.filter(fund => fund.nav != null).length

  const moves = useMemo(
    () => funds.map(fund => ({ fund, move: fundMonthMove(fund) })),
    [funds],
  )
  const measured = moves.filter((item): item is { fund: OpenEndFund; move: number } => item.move != null)
  const avgMove = measured.length ? measured.reduce((sum, item) => sum + item.move, 0) / measured.length : null
  const advances = measured.filter(item => item.move > 0).length
  const declines = measured.filter(item => item.move < 0).length
  const unchanged = funds.length - advances - declines
  const advShare = funds.length ? (advances / funds.length) * 100 : 0
  const breadthLabel = advShare >= 60 ? 'Broadly advancing' : advShare <= 40 ? 'Broadly declining' : 'Mixed breadth'
  const breadthColor = advShare >= 60 ? 'var(--accent)' : advShare <= 40 ? 'var(--danger)' : 'var(--text-secondary)'

  const leaders = [...funds].sort((a, b) => (b.paidUp ?? 0) - (a.paidUp ?? 0)).slice(0, 5)
  const leaderMax = Math.max(1, leaders[0]?.paidUp ?? 0)
  const gainers = measured.filter(item => item.move > 0).sort((a, b) => b.move - a.move).slice(0, 5)
  const losers = measured.filter(item => item.move < 0).sort((a, b) => a.move - b.move).slice(0, 5)
  const topManagers = [...managersWithFunds].sort((a, b) => b.paidUp - a.paidUp).slice(0, 6)

  const sortName = columnsLabel(sort.key)
  const sortDirection = sort.dir === 0
    ? 'default order'
    : sort.dir === 1
      ? (sort.key === 'fund' || sort.key === 'manager' ? 'A to Z' : 'lowest first')
      : (sort.key === 'fund' || sort.key === 'manager' ? 'Z to A' : 'highest first')

  const columns: DataTableColumn<OpenEndFund, SortKey>[] = [
    {
      key: 'fund', label: 'Fund', align: 'left',
      render: fund => (
        <span style={{ display: 'block', minWidth: 0 }}>
          <Link href={`/market/open-end-funds/${fund.symbol}`} className="market-symbol-link" style={{ fontWeight: 750 }}>{fund.symbol}</Link>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.58rem', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: 230 }}>{fund.name}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', marginTop: '.25rem' }}>
            <AllocationBar fund={fund} />
            <span style={{ color: 'var(--text-tertiary)', fontSize: '.55rem' }}>{allocationText(fund)}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'manager', label: 'Fund manager', align: 'left',
      render: fund => fund.managerSlug
        ? <Link href={`/market/open-end-funds/managers/${fund.managerSlug}`} className="market-company-link">{fund.manager}</Link>
        : fund.manager,
    },
    { key: 'nav', label: 'NAV', render: fund => fund.nav == null ? 'N/A' : formatNpr(fund.nav) },
    { key: 'monthly', label: 'Month-end NAV', render: fund => fund.monthlyNav == null ? 'N/A' : formatNpr(fund.monthlyNav) },
    {
      key: 'move', label: 'Since month-end',
      render: fund => {
        const move = fundMonthMove(fund)
        return move == null ? <span className="muted">N/A</span> : <strong className={tone(move)}>{signed(move)}%</strong>
      },
    },
    { key: 'paidUp', label: 'Paid-up', render: fund => fund.paidUp == null ? 'N/A' : formatNpr(fund.paidUp) },
    { key: 'holdings', label: 'Holdings', render: fund => fund.holdingsCount == null ? 'N/A' : formatNum(fund.holdingsCount) },
    {
      key: 'dividend', label: 'Expected dividend',
      render: fund => fund.expectedDividendPct == null ? <span className="muted">N/A</span> : `${fund.expectedDividendPct.toFixed(2)}%`,
    },
  ]

  const viewToggle = (
    <div role="group" aria-label="Sector view" style={{ display: 'flex', gap: '.25rem' }}>
      <button type="button" onClick={() => setFundView('chart')} aria-pressed={fundView === 'chart'} style={viewButtonStyle(fundView === 'chart')}>Chart</button>
      <button type="button" onClick={() => setFundView('heatmap')} aria-pressed={fundView === 'heatmap'} style={viewButtonStyle(fundView === 'heatmap')}>Heatmap</button>
    </div>
  )

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', margin: '1rem 0 .8rem', fontSize: '.68rem', color: 'var(--text-tertiary)' }}>
        <Link href="/market" aria-label="Back to market" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: 'inherit', textDecoration: 'none' }}><ArrowLeft size={14} /> Market</Link>
        <span>/</span>
        <span>Open-end mutual funds</span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Open-end mutual funds · NAV overview</p>
            <h1>Open-end mutual funds</h1>
            <p className="muted">{funds.length} schemes · {managersWithFunds.length} fund managers · NAV priced with the manager, not traded on NEPSE</p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow">Average move</span>
            <strong className={tone(avgMove)}>{avgMove == null ? 'N/A' : changeText(avgMove)}</strong>
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span>Total paid-up</span><strong>{formatNpr(totalPaidUp)}</strong></div>
          <div><span>Reporting NAV</span><strong>{reporting} / {funds.length}</strong></div>
          <div><span>Fund managers</span><strong>{managersWithFunds.length}</strong></div>
        </div>
      </section>

      {fundView === 'chart' ? (
        <MarketSectorChart
          sector="Open-end mutual funds"
          history={index}
          baseValue={10}
          eyebrow="Sector trend"
          title="Constituent NAV performance"
          subtitle="Equal-weighted across every open-end scheme, rebased to 10 (face value) · tracks the SIP universe, not NEPSE"
          emptyMessage="Not enough NAV history is published to build the index yet."
          footnote="SMA = simple moving average of the equal-weighted daily NAV series. Source: Capitals mirror of AMC NAV disclosures."
          allowMax
          headerAction={viewToggle}
        />
      ) : (
        <section className="panel" style={{ marginBottom: '.75rem', padding: '1rem 1.1rem' }}>
          <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem', marginBottom: '.45rem' }}>
            <div>
              <p className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: '.3rem', marginBottom: '.2rem' }}>
                <LayoutGrid size={12} /> Fund heatmap
              </p>
              <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Scheme size and NAV move</h2>
            </div>
            {viewToggle}
          </div>
          <FundHeatmap funds={funds} />
        </section>
      )}

      <div className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
        <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        <p className="muted" style={{ margin: 0, fontSize: '.66rem', lineHeight: 1.65 }}>
          Open-end and SIP schemes are priced at daily NAV and subscribed or redeemed directly with their fund manager rather than traded on NEPSE, so they have no order book, high/low or turnover. Closed-end mutual funds that trade on the exchange live in <Link href="/market/sector/Mutual%20Fund" style={{ color: 'var(--accent)', fontWeight: 700 }}>the Mutual Fund sector</Link>.
        </p>
      </div>

      <div className="sector-overview-grid">
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}>
              <Activity size={15} style={{ color: breadthColor }} />
              <h2 style={{ margin: 0, fontSize: '.95rem' }}>Market breadth</h2>
            </div>
            <strong style={{ color: breadthColor, fontSize: '.7rem' }}>{breadthLabel}</strong>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '.5rem', margin: '.85rem 0 .65rem' }}>
            {[
              { label: 'Advancing', value: advances, color: 'var(--accent)' },
              { label: 'Unchanged', value: unchanged, color: 'var(--text-secondary)' },
              { label: 'Declining', value: declines, color: 'var(--danger)' },
            ].map(item => (
              <div key={item.label} style={{ padding: '.55rem .65rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
                <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.56rem', textTransform: 'uppercase' }}>{item.label}</span>
                <strong style={{ display: 'block', color: item.color, fontSize: '1.05rem' }}>{item.value}</strong>
              </div>
            ))}
          </div>
          <div aria-label={`${advances} advancing, ${unchanged} unchanged, ${declines} declining`} style={{ display: 'flex', height: 9, overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}>
            <span style={{ width: `${advShare}%`, background: 'var(--accent)' }} />
            <span style={{ width: `${funds.length ? (unchanged / funds.length) * 100 : 0}%`, background: 'var(--border)' }} />
            <span style={{ width: `${funds.length ? (declines / funds.length) * 100 : 0}%`, background: 'var(--danger)' }} />
          </div>
          <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.62rem' }}>Breadth reflects schemes with a positive, flat/unreported or negative move since month-end NAV.</p>
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.55rem' }}>
            <Activity size={15} style={{ color: 'var(--text-tertiary)' }} />
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>Universe summary</h2>
          </div>
          <div style={{ display: 'grid', gap: '.6rem', fontSize: '.68rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Average move</span>
              <strong className={tone(avgMove)}>{avgMove == null ? 'N/A' : changeText(avgMove)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Reporting NAV</span>
              <strong>{reporting} / {funds.length} schemes</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Advancers / decliners</span>
              <strong><span className="positive">{advances}</span> / <span className="negative">{declines}</span></strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Total paid-up</span>
              <strong>{formatNpr(totalPaidUp)}</strong>
            </div>
          </div>
        </section>
      </div>

      <div className="lower-grid-3" style={{ marginBottom: '.75rem' }}>
        <Movers title="Top gainers" icon="up" rows={gainers} direction="up" />
        <Movers title="Top decliners" icon="down" rows={losers} direction="down" />
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.7rem' }}>
            <Flame size={15} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: '.95rem' }}>Scheme size leaders</h2>
          </div>
          {leaders.map((fund, idx) => (
            <Link key={fund.symbol} href={`/market/open-end-funds/${fund.symbol}`} style={{ display: 'block', padding: '.42rem .1rem', borderTop: idx ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.67rem' }}>
                <strong>{idx + 1}. {fund.symbol}</strong>
                <span>{fund.paidUp == null ? 'N/A' : formatNpr(fund.paidUp)}</span>
              </div>
              <div style={{ height: 4, marginTop: '.3rem', borderRadius: 99, background: 'var(--bg-sunken)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${((fund.paidUp ?? 0) / leaderMax) * 100}%`, background: 'var(--accent)' }} />
              </div>
            </Link>
          ))}
        </section>
      </div>

      <section className="panel" style={{ marginBottom: '.75rem' }}>
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Fund managers</p>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Houses behind the schemes</h2>
            <p className="muted">Paid-up capital across each manager&rsquo;s open-end schemes. Open a house for its schemes, NAV index and aggregate portfolio.</p>
          </div>
          <Link href="/market/open-end-funds/managers" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.64rem', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            All {managersWithFunds.length} managers <ArrowUpRight size={12} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '.55rem' }}>
          {topManagers.map(manager => (
            <Link
              key={manager.slug}
              href={`/market/open-end-funds/managers/${manager.slug}`}
              style={{ display: 'block', padding: '.7rem .8rem', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--bg-sunken)', color: 'inherit', textDecoration: 'none' }}
            >
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.4rem', alignItems: 'baseline' }}>
                <strong style={{ fontSize: '.72rem' }}>{manager.name}</strong>
                <span style={{ fontSize: '.55rem', color: 'var(--text-tertiary)' }}>{manager.openEndCount} fund{manager.openEndCount === 1 ? '' : 's'}</span>
              </span>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.4rem', alignItems: 'baseline', marginTop: '.35rem' }}>
                <span style={{ fontSize: '.62rem', color: 'var(--text-secondary)' }}>{formatNpr(manager.paidUp)} paid-up</span>
                <strong className={tone(manager.monthMove)} style={{ fontSize: '.62rem' }}>{manager.monthMove == null ? 'N/A' : `${signed(manager.monthMove)}%`}</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginTop: '.45rem' }}>
                <MixBar allocation={manager.allocation} width="100%" height={4} />
              </span>
              <span style={{ display: 'flex', gap: '.3rem', flexWrap: 'wrap', marginTop: '.4rem' }}>
                {manager.openEnd.slice(0, 4).map(fund => (
                  <span key={fund.symbol} style={{ fontSize: '.54rem', fontWeight: 700, padding: '.08rem .3rem', borderRadius: 4, background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>{fund.symbol}</span>
                ))}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel" id="constituents" style={{ scrollMarginTop: 90 }}>
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Sector constituents</p>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>All {funds.length} schemes</h2>
            <p className="muted">Sort: <strong style={{ color: 'var(--accent)' }}>{sortName} · {sortDirection}</strong>. Click a heading to change order; click the same heading to cycle through both directions and original order.</p>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '.4rem', border: '1px solid var(--border)', borderRadius: 8, padding: '.45rem .6rem', background: 'var(--bg)' }}>
            <Search size={13} style={{ color: 'var(--text-tertiary)' }} />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search symbol, scheme or manager"
              aria-label="Search open-end schemes"
              style={{ width: 200, border: 0, outline: 0, background: 'transparent', fontSize: '.68rem' }}
            />
          </label>
        </div>
        <DataTable
          rows={sorted}
          columns={columns}
          sort={sort}
          onSort={toggleSort}
          rowKey={fund => fund.symbol}
          minWidth={980}
          empty="No open-end schemes match this search."
        />
        <p className="muted" style={{ margin: '.65rem 0 0', fontSize: '.6rem' }}>
          {sorted.length} of {funds.length} schemes · Portfolio mix in each row: <span style={{ color: 'var(--accent)' }}>equity</span>, <span style={{ color: 'var(--text-tertiary)' }}>fixed income</span>, <span style={{ color: 'var(--text-secondary)' }}>cash</span>. Move is measured against the last month-end NAV.
        </p>
      </section>

      <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: '.35rem', margin: '.8rem 0 0', fontSize: '.6rem', lineHeight: 1.6 }}>
        <Building2 size={12} /> Source: Capitals mirror of each AMC&rsquo;s NAV disclosure across {managersWithFunds.length} managers, refreshed hourly. Informational only, not investment advice.
      </p>
    </div>
  )
}

function AllocationBar({ fund }: { fund: OpenEndFund }) {
  return (
    <span title={allocationText(fund)} style={{ display: 'inline-flex' }}>
      <MixBar allocation={fund.allocation} width={76} />
    </span>
  )
}
