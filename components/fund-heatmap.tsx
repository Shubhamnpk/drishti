'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { squarify, type TreemapRect } from '@/lib/treemap'
import { formatNpr } from '@/lib/currency'
import { fundMonthMove, type OpenEndFund } from '@/lib/mutual-funds'

type Item = OpenEndFund & { weight: number }
type Tile = TreemapRect<Item>

function signed(value: number, digits = 2): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function heatTint(pct: number): CSSProperties {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.005) {
    return {
      background: 'var(--heat-flat)',
      color: 'var(--text)',
      boxShadow: 'inset 0 0 0 1px var(--heat-flat-border)',
    }
  }
  const t = Math.min(Math.sqrt(Math.abs(pct) / 6), 1)
  const mix = Math.round(8 + t * 52)
  const tone = pct > 0 ? 'var(--accent)' : 'var(--danger)'
  return {
    background: `color-mix(in oklab, ${tone} ${mix}%, var(--bg-elevated))`,
    color: 'var(--text)',
    boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tone} ${18 + t * 55}%, transparent)`,
  }
}

export function FundHeatmap({ funds }: { funds: OpenEndFund[] }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const [hover, setHover] = useState<OpenEndFund | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => setBox({ width: element.clientWidth, height: element.clientHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const tiles = useMemo<Tile[]>(() => {
    if (!box.width || !box.height) return []
    const items = funds
      .map(fund => ({ ...fund, weight: Math.max(1, fund.paidUp ?? 0) }))
      .sort((a, b) => b.weight - a.weight)
    return squarify(items, box.width, box.height)
  }, [funds, box])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: '1.1em', marginBottom: '.35rem', fontSize: '.62rem', color: 'var(--text-tertiary)' }}>
        {hover
          ? `${hover.symbol} · ${hover.name} · NAV ${hover.nav == null ? 'N/A' : formatNpr(hover.nav)} · ${signed(fundMonthMove(hover) ?? 0)}%`
          : 'Tile area is paid-up capital, colour is the move since month-end NAV.'}
      </div>

      <div
        ref={ref}
        style={{ position: 'relative', width: '100%', height: 256, background: 'var(--heat-flat)', borderRadius: 10, overflow: 'hidden' }}
      >
        {tiles.map(tile => {
          const pct = fundMonthMove(tile) ?? 0
          const area = (tile.w * tile.h) / Math.max(1, box.width * box.height)
          return (
            <Link
              key={tile.symbol}
              href={`/market/open-end-funds/${tile.symbol}`}
              className="market-tile"
              onMouseEnter={() => setHover(tile)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(tile)}
              onBlur={() => setHover(null)}
              title={`${tile.symbol} · ${tile.name} · NAV ${tile.nav == null ? 'N/A' : formatNpr(tile.nav)} · ${signed(pct)}% since month-end`}
              aria-label={`${tile.symbol} ${tile.name}, ${signed(pct)}% since month-end NAV`}
              style={{ position: 'absolute', padding: 1.5, background: 'transparent', textAlign: 'left', textDecoration: 'none', left: tile.x, top: tile.y, width: tile.w, height: tile.h }}
            >
              <span style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                width: '100%',
                height: '100%',
                padding: area > 0.008 ? '.4rem .45rem' : '.18rem .26rem',
                borderRadius: 4,
                overflow: 'hidden',
                ...heatTint(pct),
              }}>
                <span style={{ fontSize: area > 0.012 ? '.72rem' : '.58rem', fontWeight: 800, letterSpacing: '-.01em', lineHeight: 1.1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{tile.symbol}</span>
                {area > 0.004 && (
                  <span style={{ fontSize: area > 0.014 ? '.63rem' : '.53rem', fontWeight: 700, opacity: .8, lineHeight: 1.1 }}>{signed(pct)}%</span>
                )}
                {area > 0.03 && tile.nav != null && (
                  <span style={{ fontSize: '.52rem', opacity: .7, lineHeight: 1.1 }}>{formatNpr(tile.nav)}</span>
                )}
              </span>
            </Link>
          )
        })}
        {tiles.length === 0 && (
          <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-tertiary)', fontSize: '.72rem' }}>
            No scheme sizes reported yet.
          </div>
        )}
      </div>

      <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.58rem' }}>
        Colour scale is ±6% since month-end. Schemes without a month-end NAV sit in the neutral shade. Source: Capitals NAV mirror, refreshed hourly.
      </p>
    </div>
  )
}
