'use client'

import { useState } from 'react'
import Link from 'next/link'

const nf = new Intl.NumberFormat('en-IN')

export const MAX_HEMICYCLE_DOTS = 360

export type DotGroup = {
  label: string
  slug: string
  count: number
  dots: number
  color: string
}

/** Split `total` units across weights proportionally (largest remainder). */
export function allocateCounts(total: number, weights: number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  if (!weightSum || total <= 0) return weights.map(() => 0)
  const quotas = weights.map(weight => {
    const exact = (weight / weightSum) * total
    return { base: Math.floor(exact), remainder: exact - Math.floor(exact) }
  })
  let leftover = total - quotas.reduce((sum, quota) => sum + quota.base, 0)
  const result = quotas.map(quota => quota.base)
  const order = quotas.map((_, i) => i).sort((a, b) => quotas[b].remainder - quotas[a].remainder)
  for (const i of order) {
    if (leftover <= 0) break
    result[i] += 1
    leftover -= 1
  }
  return result
}

type ParliamentDot = { x: number; y: number; label: string; slug: string; count: number; color: string }

/**
 * Lay dots out as a parliament hemicycle: concentric semicircular rows filled
 * from the outer row inwards, biggest party on the left.
 */
function layoutHemicycleDots(groups: DotGroup[]): { dots: ParliamentDot[]; dotR: number } {
  const sequence = groups.flatMap(group => Array.from({ length: group.dots }, () => group))
  const total = sequence.length
  if (!total) return { dots: [], dotR: 6 }

  const CX = 220
  const CY = 224
  const R_MAX = 206
  const rows = Math.max(1, Math.min(total, Math.round(Math.sqrt((2 * total) / Math.PI))))
  const step = R_MAX / rows
  const radii = Array.from({ length: rows }, (_, i) => R_MAX - step / 2 - i * step)
  const dotR = Math.round(Math.min(17, Math.max(3.5, step * 0.44)) * 10) / 10
  const rest = allocateCounts(total - rows, radii)
  const perRow = radii.map((_, i) => 1 + rest[i])

  const dots: ParliamentDot[] = []
  let cursor = 0
  radii.forEach((radius, row) => {
    const inRow = perRow[row]
    for (let i = 0; i < inRow; i++) {
      const group = sequence[cursor++]
      const angle = ((180 - ((i + 0.5) * 180) / inRow) * Math.PI) / 180
      dots.push({
        x: Math.round((CX + radius * Math.cos(angle)) * 10) / 10,
        y: Math.round((CY - radius * Math.sin(angle)) * 10) / 10,
        label: group.label,
        slug: group.slug,
        count: group.count,
        color: group.color,
      })
    }
  })
  return { dots, dotR }
}

export function ParliamentHemicycle({
  groups,
  totalCount,
  title,
  unit = 'leaders',
  compact = false,
}: {
  groups: DotGroup[]
  totalCount: number
  title: string
  unit?: string
  compact?: boolean
}) {
  const { dots, dotR } = layoutHemicycleDots(groups)
  const legend = groups.slice(0, 6)
  const rest = groups.slice(6)
  const restCount = rest.reduce((sum, group) => sum + group.count, 0)
  const [activeSlug, setActiveSlug] = useState<string | null>(null)
  const active = activeSlug ? groups.find(group => group.slug === activeSlug) : null

  return (
    <div className={compact ? 'leader-hero-dots org-hemicycle' : 'leader-hero-dots'}>
      <p className="leader-dots-title">
        {title}{' '}
        <span className="leader-dots-hint">
          {active
            ? `${active.label}: ${nf.format(active.count)} ${unit} · click for the party page`
            : 'hover a party, click for its page'}
        </span>
      </p>
      {dots.length > 0 && (
        <svg
          className="leader-parliament"
          viewBox="0 0 440 232"
          role="img"
          aria-label={`Parliament chart of ${nf.format(totalCount)} ${unit} by party. Hover a party to highlight all its dots, click a dot to open the party page.`}
          onMouseLeave={() => setActiveSlug(null)}
        >
          {dots.map((dot, i) => (
            // eslint-disable-next-line jsx-a11y/anchor-has-content
            <a
              key={i}
              href={`/parties/${dot.slug}`}
              aria-label={`${dot.label}: ${nf.format(dot.count)} ${unit}. Open party page.`}
              onMouseEnter={() => setActiveSlug(dot.slug)}
              onFocus={() => setActiveSlug(dot.slug)}
              onBlur={() => setActiveSlug(null)}
            >
              <circle
                cx={dot.x}
                cy={dot.y}
                r={dotR}
                fill={dot.color}
                stroke="rgba(0,0,0,.22)"
                strokeWidth={0.6}
                className={
                  activeSlug === dot.slug ? 'is-active-party' : activeSlug ? 'is-dim-party' : undefined
                }
              >
                <title>{`${dot.label}: ${nf.format(dot.count)} ${unit} · open party page`}</title>
              </circle>
            </a>
          ))}
        </svg>
      )}
      {legend.length > 0 && (
        <div className="leader-dot-legend">
          {legend.map(group => (
            <Link
              key={group.label}
              href={`/parties/${group.slug}`}
              className={`leader-dot-legend-item${group.slug === activeSlug ? ' is-active-party' : ''}`}
              title={`${group.label}: ${nf.format(group.count)} ${unit}`}
              onMouseEnter={() => setActiveSlug(group.slug)}
              onFocus={() => setActiveSlug(group.slug)}
              onBlur={() => setActiveSlug(null)}
            >
              <i style={{ background: group.color }} />
              {group.label} <b>{nf.format(group.count)}</b>
            </Link>
          ))}
          {rest.length > 0 && (
            <Link
              href="/parties"
              className="leader-dot-legend-item"
              title={`Other parties: ${nf.format(restCount)} ${unit}`}
            >
              Other parties <b>{nf.format(restCount)}</b>
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
