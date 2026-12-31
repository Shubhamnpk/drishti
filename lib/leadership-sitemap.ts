import { leadersByTier, type Leader } from '@/lib/leadership'

/**
 * Index the source-backed, individually addressable federal, National
 * Assembly, provincial and local executive-head records first. Ward-level
 * profiles remain discoverable from the directory and palika pages; listing
 * all ~35,000 at once would add many repetitive, mostly very thin pages.
 * The underlying records (including election dates and vacancies) stay as-is.
 */
export function sitemapLeaders(): Leader[] {
  const members = [
    ...leadersByTier('federal'),
    ...leadersByTier('national'),
    ...leadersByTier('provincial'),
    ...leadersByTier('local').filter(leader => /-(?:head|deputy)$/.test(leader.id) && leader.localSlug && leader.districtSlug),
  ]
  const distinct = new Map<string, Leader>()
  for (const member of members) {
    if (!member.id || !member.name.trim() || member.name === 'Unknown' || !member.sourceUrl || !member.sourceLabel) continue
    distinct.set(member.id, member)
  }
  return [...distinct.values()]
}
