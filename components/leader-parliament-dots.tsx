'use client'

import { useState } from 'react'
import Link from 'next/link'
import { partyShort, partySlugForLabel, type Leader } from '@/lib/leadership'
import { partyBranding } from '@/lib/party-branding'

const nf = new Intl.NumberFormat('en-IN')

// The chart shows at most this many dots. Federal (332) fits one dot per
// leader; the 35,097 local leaders are scaled down proportionally and the
// legend still carries the real counts, so the majority stays visible.
const MAX_DOTS = 360

/** Split `total` units across weights proportionally (largest remainder). */
function allocate(total: number, weights: number[]): number[] {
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

type DotGroup = { label: string; slug: string; count: number; dots: number; color: string }

/** Leaders grouped by party, biggest first, with dot counts capped at MAX_DOTS. */
function dotGroups(leaders: Leader[]): DotGroup[] {
  const tally = new Map<string, number>()
  for (const leader of leaders) {
    const label = leader.nominated ? 'Nominated' : partyShort(leader.party)
    tally.set(label, (tally.get(label) ?? 0) + 1)
  }
  const groups = [...tally.entries()]
    .map(([label, count]) => {
      const slug = partySlugForLabel(label)
      return { label, slug, count, color: partyBranding(slug).color }
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  if (leaders.length <= MAX_DOTS) return groups.map(group => ({ ...group, dots: group.count }))
  const dots = allocate(MAX_DOTS, groups.map(group => group.count))
  return groups.map((group, i) => ({ ...group, dots: dots[i] }))
}

type ParliamentDot = { x: number; y: number; label: string; slug: string; count: number; color: string }

/**
 * Lay the dots out as a parliament: concentric semicircular rows, filled from
 * the outer row inwards, biggest party on the left. Row count, spacing and
 * dot size all scale with the filtered total, so a 57-member National
 * Assembly fills the same semicircle, packed edge to edge, instead of a thin
 * outer band with a big empty middle. Row sizes are proportional to their
 * radius so the spacing stays even along each arc.
 */
function parliamentDots(leaders: Leader[]): { groups: DotGroup[]; dots: ParliamentDot[]; dotR: number } {
  const groups = dotGroups(leaders)
  const sequence = groups.flatMap(group => Array.from({ length: group.dots }, () => group))
  const total = sequence.length
  if (!total) return { groups, dots: [], dotR: 6 }

  const CX = 220
  const CY = 224
  const R_MAX = 206
  const rows = Math.max(1, Math.min(total, Math.round(Math.sqrt((2 * total) / Math.PI))))
  const step = R_MAX / rows
  const radii = Array.from({ length: rows }, (_, i) => R_MAX - step / 2 - i * step)
  const dotR = Math.round(Math.min(17, Math.max(3.5, step * 0.44)) * 10) / 10
  // One dot guaranteed per row, the rest split by arc length.
  const rest = allocate(total - rows, radii)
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
  return { groups, dots, dotR }
}

export function LeaderParliamentDots({ leaders }: { leaders: Leader[] }) {
  const { groups, dots, dotR } = parliamentDots(leaders)
  const legend = groups.slice(0, 6)
  const rest = groups.slice(6)
  const restCount = rest.reduce((sum, group) => sum + group.count, 0)
  // A dot stands for its whole party, so hovering any one lights up every
  // dot of that party (and dims the rest), from the chart or the legend.
  const [activeSlug, setActiveSlug] = useState<string | null>(null)
  const active = activeSlug ? groups.find(group => group.slug === activeSlug) : null

  return (
    <div className="leader-hero-dots">
      <p className="leader-dots-title">
        Leaders by party{' '}
        <span className="leader-dots-hint">
          {active
            ? `${active.label}: ${nf.format(active.count)} leaders · click for the party page`
            : 'hover a party, click for its page'}
        </span>
      </p>
      {dots.length > 0 && (
        <svg
          className="leader-parliament"
          viewBox="0 0 440 232"
          role="img"
          aria-label={`Parliament chart of ${nf.format(leaders.length)} leaders by party. Hover a party to highlight all its dots, click a dot to open the party page.`}
          onMouseLeave={() => setActiveSlug(null)}
        >
          {dots.map((dot, i) => (
            // eslint-disable-next-line jsx-a11y/anchor-has-content
            <a
              key={i}
              href={`/parties/${dot.slug}`}
              aria-label={`${dot.label}: ${nf.format(dot.count)} leaders. Open party page.`}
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
                <title>{`${dot.label}: ${nf.format(dot.count)} leaders · open party page`}</title>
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
              title={`${group.label}: ${nf.format(group.count)} leaders`}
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
              title={`Other parties: ${nf.format(restCount)} leaders`}
            >
              Other parties <b>{nf.format(restCount)}</b>
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
