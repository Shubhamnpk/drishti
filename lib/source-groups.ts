import type { Source } from './types'

/**
 * Registry grouping for /sources, derived from each source's own `type`
 * label so the page and the headline counts can never disagree.
 */
export const SOURCE_GROUPS = [
  'Live feeds, APIs and datasets',
  'Registries and official portals',
  'Reports and statistics',
  'Documents and updates',
] as const

export type SourceGroup = (typeof SOURCE_GROUPS)[number]

export function sourceGroup(source: Source): SourceGroup {
  // Group on the `type` label only: dates say "Live registry" for sources
  // that are registries first and live second, and the type is the honest key.
  const t = source.type.toLowerCase()
  if (/registry|portal|result|list/.test(t)) return SOURCE_GROUPS[1]
  if (/api|live|mirror|dataset|geojson|static/.test(t)) return SOURCE_GROUPS[0]
  if (/report|review|audit|statistic|account|survey|progress/.test(t)) return SOURCE_GROUPS[2]
  return SOURCE_GROUPS[3]
}

/** Anchor id for a group section, shared by the registry and the hero index. */
export function sourceGroupAnchor(group: SourceGroup): string {
  return `source-group-${group.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}
