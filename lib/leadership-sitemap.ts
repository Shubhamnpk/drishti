import { leadersByTier, type Leader } from '@/lib/leadership'

/**
 * Index only source-backed, individually addressable members of the House
 * of Representatives and National Assembly. Provincial and local profiles
 * remain discoverable through the directory and place pages; they are not
 * included in this sitemap expansion.
 * The underlying records (including election dates and vacancies) stay as-is.
 */
export function sitemapLeaders(): Leader[] {
  const members = [
    ...leadersByTier('federal'),
    ...leadersByTier('national'),
  ]
  const distinct = new Map<string, Leader>()
  for (const member of members) {
    if (!member.id || !member.name.trim() || member.name === 'Unknown' || !member.sourceUrl || !member.sourceLabel) continue
    distinct.set(member.id, member)
  }
  return [...distinct.values()]
}
