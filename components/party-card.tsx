import { LocalizedText } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace } from '@/lib/political-locale'

import Link from 'next/link'
import { partyBranding } from '@/lib/party-branding'
import type { Leader, LeaderTier, PartyGroup } from '@/lib/leadership'

const nf = new Intl.NumberFormat('en-IN')

export const TIER_SHORT: Record<LeaderTier, string> = {
  federal: 'House',
  national: 'National Assembly',
  provincial: 'Provincial',
  local: 'Local',
}

export const TIER_ORDER: LeaderTier[] = ['federal', 'national', 'provincial', 'local']

export function tierCounts(leaders: Leader[]): Record<LeaderTier, number> {
  const counts: Record<LeaderTier, number> = { federal: 0, national: 0, provincial: 0, local: 0 }
  for (const leader of leaders) counts[leader.tier] += 1
  return counts
}

/** Most common election symbol among a group's leaders, where the feed records one. */
export function topSymbol(leaders: Leader[]): { symbol: string; symbolEn: string | null; count: number } | null {
  const tally = new Map<string, { symbolEn: string | null; count: number }>()
  for (const leader of leaders) {
    if (!leader.symbol) continue
    const entry = tally.get(leader.symbol) ?? { symbolEn: leader.symbolEn, count: 0 }
    entry.count += 1
    if (!entry.symbolEn && leader.symbolEn) entry.symbolEn = leader.symbolEn
    tally.set(leader.symbol, entry)
  }
  let best: { symbol: string; symbolEn: string | null; count: number } | null = null
  for (const [symbol, entry] of tally) {
    if (!best || entry.count > best.count) best = { symbol, ...entry }
  }
  return best
}

export function PartyLogo({ group, large = false }: { group: PartyGroup; large?: boolean }) {
  const branding = partyBranding(group.slug)
  if (branding.logo) {
    return (
      <span className={`party-logo-tile${large ? ' party-logo-tile-lg' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={branding.logo} alt={`${group.label} logo`} loading="lazy" />
      </span>
    )
  }
  const initials = group.label.replace(/[।,]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2)
    .map(word => [...word].slice(0, 1).join('')).join('').toUpperCase() || '?'
  return (
    <span
      className={`party-logo-tile party-logo-fallback${large ? ' party-logo-tile-lg' : ''}`}
      style={{ background: branding.color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

export function PartyCard({ group, max }: { group: PartyGroup; max: number }) {
  const branding = partyBranding(group.slug)
  const counts = tierCounts(group.leaders)
  const symbol = topSymbol(group.leaders)
  const width = max > 0 ? Math.max(2, Math.round((group.count / max) * 100)) : 0
  return (
    <Link href={`/parties/${group.slug}`} className="party-card">
      <span className="party-card-top">
        <PartyLogo group={group} />
        <span className="party-card-title">
          <strong><LocalizedText message={politicalMessage(group.label, group.nameNe)} /></strong>
          {group.nameEn && group.nameEn !== group.label && <small>{group.nameEn}</small>}
          {group.nameNe && group.nameNe !== group.label && <small><LocalizedText message={{en:group.nameNe,ne:group.label}} /></small>}
        </span>
        <span className="party-card-count">
          <b><LocalizedText message={politicalNumber(nf.format(group.count))} /></b>
          <small><LocalizedText message={politicalMessage("leaders")} /></small>
        </span>
      </span>
      <span className="party-card-bar" aria-hidden="true">
        <i style={{ width: `${width}%`, background: branding.color }} />
      </span>
      <span className="chip-list party-card-meta">
        {TIER_ORDER.filter(tier => counts[tier] > 0).map(tier => (
          <span key={tier} className="party-chip">
            <LocalizedText message={politicalMessage(TIER_SHORT[tier])} /> <b><LocalizedText message={politicalNumber(nf.format(counts[tier]))} /></b>
          </span>
        ))}
        {symbol && (
          <span className="party-chip" title={`${symbol.symbol}${symbol.symbolEn ? ` (${symbol.symbolEn})` : ''}: ${nf.format(symbol.count)} leaders`}>
            <LocalizedText message={politicalMessage("Symbol")} /> {symbol.symbol} <b><LocalizedText message={politicalNumber(nf.format(symbol.count))} /></b>
          </span>
        )}
      </span>
    </Link>
  )
}
