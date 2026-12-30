import { PARTY_GROUPS, partyShort, partySlugForLabel, type Leader } from '@/lib/leadership'
import { partyBranding } from '@/lib/party-branding'
import { allocateCounts, MAX_HEMICYCLE_DOTS, type DotGroup } from '@/lib/hemicycle'
import { ParliamentHemicycle } from '@/components/parliament-hemicycle'

/** Leaders grouped by party, biggest first, with dot counts capped at MAX_HEMICYCLE_DOTS. */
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
  if (leaders.length <= MAX_HEMICYCLE_DOTS) return groups.map(group => ({ ...group, dots: group.count }))
  const dots = allocateCounts(
    MAX_HEMICYCLE_DOTS,
    groups.map(group => group.count),
  )
  return groups.map((group, i) => ({ ...group, dots: dots[i] }))
}

export function LeaderParliamentDots({ leaders }: { leaders: Leader[] }) {
  const groups = dotGroups(leaders)
  const nepaliLabels = Object.fromEntries(PARTY_GROUPS.flatMap(group => group.nameNe ? [[group.slug, group.nameNe]] : [])) as Record<string, string>
  return <ParliamentHemicycle nepaliLabels={nepaliLabels} groups={groups} totalCount={leaders.length} title="Leaders by party" unit="leaders" />
}
