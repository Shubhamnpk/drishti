import Link from 'next/link'
import { formatNpr } from '@/lib/currency'
import type { FundHolding } from '@/lib/mutual-funds'

type Holding = Pick<FundHolding, 'symbol' | 'marketValue'>

/** Fund and manager holdings share their presentation but retain their own
 * supplied denominator (the displayed list can be a subset of the total).
 */
export function FundHoldingsList({
  holdings, totalMarketValue, emptyMessage, rowPadding = '.4rem .1rem',
}: {
  holdings: Holding[]
  totalMarketValue: number
  emptyMessage: string
  rowPadding?: string
}) {
  if (!holdings.length) return <p className="muted" style={{ fontSize: 'var(--type-caption)' }}>{emptyMessage}</p>
  return (
    <div style={{ display: 'grid', gap: '.15rem' }}>
      {holdings.map((holding, index) => {
        const weight = totalMarketValue > 0 && holding.marketValue != null ? (holding.marketValue / totalMarketValue) * 100 : 0
        return (
          <Link
            key={holding.symbol}
            href={`/market/${holding.symbol}`}
            style={{ display: 'grid', gridTemplateColumns: '18px minmax(0,1fr) auto auto', gap: '.5rem', alignItems: 'center', padding: rowPadding, borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}
          >
            <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--type-micro)' }}>{index + 1}</span>
            <span style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: 'var(--type-caption)' }}>{holding.symbol}</strong>
              <span style={{ display: 'block', height: 3, width: `${Math.max(2, weight)}%`, maxWidth: '100%', marginTop: 3, borderRadius: 99, background: 'var(--accent)' }} />
            </span>
            <span className="muted" style={{ fontSize: 'var(--type-caption)' }}>{holding.marketValue == null ? '' : formatNpr(holding.marketValue)}</span>
            <strong style={{ fontSize: 'var(--type-caption)', fontVariantNumeric: 'tabular-nums', minWidth: 44, textAlign: 'right' }}>{weight.toFixed(1)}%</strong>
          </Link>
        )
      })}
    </div>
  )
}
