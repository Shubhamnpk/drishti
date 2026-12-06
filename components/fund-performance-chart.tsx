'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { fundMonthMove, type OpenEndFund } from '@/lib/mutual-funds'

function signed(value: number, digits = 2): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null): string {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

type MoveRow = { fund: OpenEndFund; move: number | null }

function Group({
  title,
  rows,
  color,
  icon,
  maxAbs,
  empty,
}: {
  title: string
  rows: MoveRow[]
  color: string
  icon: 'up' | 'down' | 'flat'
  maxAbs: number
  empty: string
}) {
  const Icon = icon === 'up' ? ArrowUpRight : icon === 'down' ? ArrowDownRight : Minus
  if (!rows.length) {
    return (
      <div style={{ padding: '.5rem 0', borderTop: '1px solid var(--border-light)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>
          <Icon size={12} /> {title} · 0
        </span>
        <p className="muted" style={{ margin: '.3rem 0 0', fontSize: '.6rem' }}>{empty}</p>
      </div>
    )
  }
  return (
    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '.35rem' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', color }}>
        <Icon size={12} /> {title} · {rows.length}
      </span>
      <div style={{ display: 'grid', gap: '.12rem', marginTop: '.3rem' }}>
        {rows.map(({ fund, move }) => {
          const width = move == null ? 0 : Math.min(50, (Math.abs(move) / maxAbs) * 50)
          return (
            <Link
              key={fund.symbol}
              href={`/market/open-end-funds/${fund.symbol}`}
              title={`${fund.symbol} · ${fund.name} · ${move == null ? 'no month-end NAV' : `${signed(move)}% since month-end`}`}
              style={{ display: 'grid', gridTemplateColumns: '78px minmax(0,1fr) 56px', gap: '.5rem', alignItems: 'center', padding: '.16rem .05rem', color: 'inherit', textDecoration: 'none' }}
            >
              <strong style={{ fontSize: '.62rem', fontWeight: 750 }}>{fund.symbol}</strong>
              <span style={{ position: 'relative', height: 11, borderRadius: 3, background: 'var(--bg-sunken)', overflow: 'hidden' }}>
                <span style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'var(--border)' }} />
                {move == null || move === 0 ? (
                  <span style={{ position: 'absolute', left: 'calc(50% - 2px)', top: 3, width: 4, height: 5, borderRadius: 99, background: 'var(--text-tertiary)' }} />
                ) : (
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      bottom: 2,
                      width: `${width}%`,
                      [move > 0 ? 'left' : 'right']: '50%',
                      background: move > 0 ? 'var(--accent)' : 'var(--danger)',
                      borderRadius: 2,
                    }}
                  />
                )}
              </span>
              <strong className={tone(move)} style={{ fontSize: '.6rem', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
                {move == null ? 'N/A' : `${signed(move)}%`}
              </strong>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function FundPerformanceChart({ funds }: { funds: OpenEndFund[] }) {
  const rows = useMemo<MoveRow[]>(
    () => funds.map(fund => ({ fund, move: fundMonthMove(fund) })),
    [funds],
  )

  const advancing = rows.filter(row => (row.move ?? 0) > 0).sort((a, b) => (b.move ?? 0) - (a.move ?? 0))
  const declining = rows.filter(row => (row.move ?? 0) < 0).sort((a, b) => (a.move ?? 0) - (b.move ?? 0))
  const neutral = rows.filter(row => row.move == null || row.move === 0).sort((a, b) => a.fund.symbol.localeCompare(b.fund.symbol))
  const measured = rows.flatMap(row => row.move == null ? [] : [row.move])
  const average = measured.length ? measured.reduce((sum, value) => sum + value, 0) / measured.length : null
  const maxAbs = Math.max(0.1, ...measured.map(value => Math.abs(value)))

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: '.45rem', marginBottom: '.25rem' }}>
        <div style={{ padding: '.5rem .6rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.54rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>Advancing</span>
          <strong style={{ display: 'block', color: 'var(--accent)', fontSize: '1.02rem' }}>{advancing.length}</strong>
        </div>
        <div style={{ padding: '.5rem .6rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.54rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>Neutral</span>
          <strong style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '1.02rem' }}>{neutral.length}</strong>
        </div>
        <div style={{ padding: '.5rem .6rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.54rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>Declining</span>
          <strong style={{ display: 'block', color: 'var(--danger)', fontSize: '1.02rem' }}>{declining.length}</strong>
        </div>
        <div style={{ padding: '.5rem .6rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
          <span style={{ display: 'block', color: 'var(--text-tertiary)', fontSize: '.54rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>Average move</span>
          <strong className={tone(average)} style={{ display: 'block', fontSize: '1.02rem' }}>{average == null ? 'N/A' : `${signed(average)}%`}</strong>
        </div>
      </div>

      <Group title="Top advancing" rows={advancing} color="var(--accent)" icon="up" maxAbs={maxAbs} empty="No scheme is above its month-end NAV." />
      <Group title="Neutral" rows={neutral} color="var(--text-secondary)" icon="flat" maxAbs={maxAbs} empty="Every reporting scheme has moved since month-end." />
      <Group title="Top declining" rows={declining} color="var(--danger)" icon="down" maxAbs={maxAbs} empty="No scheme is below its month-end NAV." />

      <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.58rem' }}>
        Bars are scaled to the largest move in this universe. Neutral means flat, or a scheme that has not published a month-end NAV yet. Move is measured against the last month-end NAV.
      </p>
    </div>
  )
}
