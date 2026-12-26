import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { ALL_LEADERS, PARTY_GROUPS, type LeaderTier, type PartyGroup } from '@/lib/leadership'
import { PARTY_LOGO_SOURCE, partyBranding } from '@/lib/party-branding'
import { DISTRICTS, PROVINCES } from '@/lib/geo-constants'
import { fetchDistrictGeoMeta } from '@/lib/places'
import { canonDistrictKey } from '@/lib/district-geo'
import { pageMetadata } from '@/lib/seo'
import { PartyCard, TIER_ORDER, TIER_SHORT, tierCounts } from '@/components/party-card'
import { PartyDotMap, type PartyPlace } from '@/components/party-dot-map'
import { SmoothFilterForm } from '@/components/smooth-filter-form'

const nf = new Intl.NumberFormat('en-IN')

export const metadata: Metadata = pageMetadata({
  title: 'Political parties in office in Nepal',
  description:
    'Every political party and grouping that holds elected office in Nepal, with leader counts by house, provincial assembly and local tier, party logos, colours and election symbols.',
  path: '/parties',
  keywords: [
    'political parties of Nepal',
    'Nepal party seats',
    'Nepali Congress',
    'CPN UML',
    'Rastriya Swatantra Party RSP',
    'Maoist Centre',
    'Nepal election symbols',
    'राजनीतिक दल नेपाल',
  ],
})

type PartySort = 'count' | 'name' | LeaderTier

const SORT_LABELS: Record<PartySort, string> = {
  count: 'Most leaders',
  name: 'Name, A to Z',
  federal: `Most in the ${TIER_SHORT.federal}`,
  national: `Most in the ${TIER_SHORT.national}`,
  provincial: 'Most provincial leaders',
  local: 'Most local leaders',
}

function matchesQuery(group: PartyGroup, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const symbols = new Set<string>()
  for (const leader of group.leaders) {
    if (leader.symbol) symbols.add(leader.symbol)
    if (leader.symbolEn) symbols.add(leader.symbolEn)
  }
  return [group.label, group.nameEn, group.nameNe, ...symbols]
    .filter(Boolean)
    .some(value => String(value).toLowerCase().includes(q))
}

function sortGroups(groups: PartyGroup[], sort: PartySort): PartyGroup[] {
  const sorted = [...groups]
  if (sort === 'name') return sorted.sort((a, b) => a.label.localeCompare(b.label))
  if (sort === 'count') return sorted.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  return sorted.sort(
    (a, b) => tierCounts(b.leaders)[sort] - tierCounts(a.leaders)[sort] || b.count - a.count || a.label.localeCompare(b.label),
  )
}

type SearchParams = Promise<{ q?: string; tier?: string; sort?: string }>

export default async function PartiesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const query = (params.q ?? '').trim()
  const tier: 'all' | LeaderTier = TIER_ORDER.includes(params.tier as LeaderTier) ? (params.tier as LeaderTier) : 'all'
  const sort: PartySort =
    params.sort === 'name' || TIER_ORDER.includes(params.sort as LeaderTier) ? (params.sort as PartySort) : 'count'

  const allParties = PARTY_GROUPS.filter(group => group.slug !== 'independent' && group.slug !== 'nominated')
  const allOthers = PARTY_GROUPS.filter(group => group.slug === 'independent' || group.slug === 'nominated')
  const keep = (group: PartyGroup) =>
    matchesQuery(group, query) && (tier === 'all' || tierCounts(group.leaders)[tier] > 0)
  const parties = sortGroups(allParties.filter(keep), sort)
  const others = sortGroups(allOthers.filter(keep), sort)
  const shownCount = parties.length + others.length
  const totalParties = allParties.length + allOthers.length
  const max = PARTY_GROUPS[0]?.count ?? 1
  const hasFilters = Boolean(query || tier !== 'all' || sort !== 'count')

  // Hero dot map follows the page filter: tier picks the leader pool and
  // search narrows it to matching parties, from the same directory counts
  // the cards below use. District tiers colour by district, National
  // Assembly colours by province (its members are province based).
  const mapMode = tier === 'national' ? 'province' : 'district'
  const titleNoun = tier === 'national' ? 'National Assembly members'
    : tier === 'provincial' ? 'provincial assembly members'
      : tier === 'local' ? 'local leaders' : 'House seats'
  const mapCaption = tier === 'national'
    ? 'Coloured by each province\u2019s largest National Assembly party.'
    : tier === 'provincial'
      ? 'Coloured by each district\u2019s largest provincial party.'
      : tier === 'local'
        ? 'Coloured by each district\u2019s largest local party.'
        : tier === 'all'
          ? 'Coloured by the party leading across all tiers combined.'
          : 'Coloured by the party that won each district\u2019s House seat(s).'
  const districtParties: PartyPlace[] = []
  const provinceParties: PartyPlace[] = []
  try {
    const matchingSlugs = query ? new Set(PARTY_GROUPS.filter(g => matchesQuery(g, query)).map(g => g.slug)) : null
    const groupBySlug = new Map(PARTY_GROUPS.map(g => [g.slug, g] as const))
    const topOf = (byParty: Map<string, number> | undefined, total: number) => {
      if (!byParty || !total) return null
      let topSlug = ''
      let topCount = 0
      for (const [slug, n] of byParty) if (n > topCount) { topCount = n; topSlug = slug }
      const group = groupBySlug.get(topSlug)
      if (!group) return null
      return {
        partyLabel: group.nameEn ?? group.label,
        partyShort: group.label,
        partyColor: partyBranding(topSlug).color,
        share: topCount / total, topCount, total,
      }
    }
    if (mapMode === 'district') {
      const districtMeta = await fetchDistrictGeoMeta()
      const bump = (counts: Map<string, Map<string, number>>, totals: Map<string, number>, key: string, slug: string) => {
        let byParty = counts.get(key)
        if (!byParty) { byParty = new Map(); counts.set(key, byParty) }
        byParty.set(slug, (byParty.get(slug) ?? 0) + 1)
        totals.set(key, (totals.get(key) ?? 0) + 1)
      }
      if (tier === 'all') {
        // Default view: every tier at once. Per district a party scores
        // House share x3 + provincial share x2 + local share x1 + its
        // province National Assembly share x1; the best score leads.
        const fed = new Map<string, Map<string, number>>(), fedT = new Map<string, number>()
        const prov = new Map<string, Map<string, number>>(), provT = new Map<string, number>()
        const loc = new Map<string, Map<string, number>>(), locT = new Map<string, number>()
        const na = new Map<string, Map<string, number>>(), naT = new Map<string, number>()
        for (const group of PARTY_GROUPS) {
          if (matchingSlugs && !matchingSlugs.has(group.slug)) continue
          for (const leader of group.leaders) {
            if (leader.tier === 'federal' && leader.districtSlug) bump(fed, fedT, leader.districtSlug, group.slug)
            else if (leader.tier === 'provincial' && leader.districtSlug) bump(prov, provT, leader.districtSlug, group.slug)
            else if (leader.tier === 'local' && leader.districtSlug) bump(loc, locT, leader.districtSlug, group.slug)
            if (leader.tier === 'national' && leader.province) bump(na, naT, leader.province, group.slug)
          }
        }
        for (const d of DISTRICTS) {
          const meta = districtMeta[canonDistrictKey(d.name)]
          if (!meta || meta.lat == null || meta.lon == null) continue
          const naBy = na.get(d.province)
          const naTop = topOf(naBy, naT.get(d.province) ?? 0)
          const naTopSlug = naTop ? [...(naBy ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined
          const candidates = new Set<string>([
            ...(fed.get(d.slug)?.keys() ?? []), ...(prov.get(d.slug)?.keys() ?? []),
            ...(loc.get(d.slug)?.keys() ?? []), ...(naBy?.keys() ?? []),
          ])
          let bestSlug = ''
          let bestScore = 0
          for (const slug of candidates) {
            const score = 3 * ((fed.get(d.slug)?.get(slug) ?? 0) / (fedT.get(d.slug) || 1))
              + 2 * ((prov.get(d.slug)?.get(slug) ?? 0) / (provT.get(d.slug) || 1))
              + ((loc.get(d.slug)?.get(slug) ?? 0) / (locT.get(d.slug) || 1))
              + ((naBy?.get(slug) ?? 0) / (naT.get(d.province) || 1))
            if (score > bestScore) { bestScore = score; bestSlug = slug }
          }
          const group = bestSlug ? groupBySlug.get(bestSlug) : undefined
          const fedN = bestSlug ? (fed.get(d.slug)?.get(bestSlug) ?? 0) : 0
          const provN = bestSlug ? (prov.get(d.slug)?.get(bestSlug) ?? 0) : 0
          const locN = bestSlug ? (loc.get(d.slug)?.get(bestSlug) ?? 0) : 0
          const detail = group ? [
            fedN ? `${fedN} of ${fedT.get(d.slug)} House seats` : null,
            provN ? `${provN} of ${provT.get(d.slug)} provincial seats` : null,
            locN && locT.get(d.slug) ? `${Math.round((locN / locT.get(d.slug)!) * 100)}% of local leaders` : null,
            naTopSlug === bestSlug ? 'largest National Assembly party in the province' : null,
          ].filter(Boolean).join(' · ') : null
          districtParties.push({
            name: d.name, slug: d.slug, lon: meta.lon, lat: meta.lat,
            partyLabel: group ? (group.nameEn ?? group.label) : null,
            partyShort: group?.label ?? null,
            partyColor: group ? partyBranding(bestSlug).color : null,
            detail, share: bestScore / 7, topCount: fedN, total: fedT.get(d.slug) ?? 0,
          })
        }
      } else {
        const counts = new Map<string, Map<string, number>>()
        const totals = new Map<string, number>()
        for (const group of PARTY_GROUPS) {
          if (matchingSlugs && !matchingSlugs.has(group.slug)) continue
          for (const leader of group.leaders) {
            const wanted = tier === 'federal' ? leader.tier === 'federal' : leader.tier === tier
            if (!wanted || !leader.districtSlug) continue
            bump(counts, totals, leader.districtSlug, group.slug)
          }
        }
        for (const d of DISTRICTS) {
          const meta = districtMeta[canonDistrictKey(d.name)]
          if (!meta || meta.lat == null || meta.lon == null) continue
          const top = topOf(counts.get(d.slug), totals.get(d.slug) ?? 0)
          districtParties.push({
            name: d.name, slug: d.slug, lon: meta.lon, lat: meta.lat,
            partyLabel: top?.partyLabel ?? null, partyShort: top?.partyShort ?? null, partyColor: top?.partyColor ?? null,
            share: top?.share ?? 0, topCount: top?.topCount ?? 0, total: top?.total ?? 0,
          })
        }
      }
    } else {
      const counts = new Map<string, Map<string, number>>()
      const totals = new Map<string, number>()
      for (const group of PARTY_GROUPS) {
        if (matchingSlugs && !matchingSlugs.has(group.slug)) continue
        for (const leader of group.leaders) {
          if (leader.tier !== 'national' || !leader.province) continue
          let byParty = counts.get(leader.province)
          if (!byParty) { byParty = new Map(); counts.set(leader.province, byParty) }
          byParty.set(group.slug, (byParty.get(group.slug) ?? 0) + 1)
          totals.set(leader.province, (totals.get(leader.province) ?? 0) + 1)
        }
      }
      for (const p of PROVINCES) {
        const top = topOf(counts.get(p.name), totals.get(p.name) ?? 0)
        provinceParties.push({
          name: p.name, slug: p.slug,
          partyLabel: top?.partyLabel ?? null, partyShort: top?.partyShort ?? null, partyColor: top?.partyColor ?? null,
          share: top?.share ?? 0, topCount: top?.topCount ?? 0, total: top?.total ?? 0,
        })
      }
    }
  } catch { /* hero map is decoration; the catalog below carries the page */ }

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/leadership">Leadership</Link>
        <span>/</span>
        <strong>Parties</strong>
      </nav>

      <section className="place-hero parties-hero" style={{ borderBottom: 'none' }}>
        <div className="place-hero-copy self-center">
          <p className="eyebrow">Parties in office</p>
          <h1>Political parties</h1>
          <p className="lede">
            {nf.format(allParties.length)} parties and groupings currently hold elected office in Nepal, from the House
            of Representatives and the National Assembly down to ward committees. Counts cover every elected leader
            in the directory, so bigger parties are mostly decided at local level. Open a party to see its members
            by house, province and office.
          </p>
          <div className="place-hero-tags">
            <span className="place-tag">{nf.format(allParties.length)} parties in office</span>
            <span className="place-tag">{nf.format(ALL_LEADERS.length)} elected leaders counted</span>
            <Link href="/leadership" className="place-tag">Browse leaders</Link>
          </div>
        </div>
        <PartyDotMap districts={districtParties} provinces={provinceParties} mode={mapMode} caption={mapCaption} titleNoun={titleNoun} />
      </section>

      {/* Same filter row as /leadership: search, then tier and sort, GET form
          so filtered views stay shareable. */}
      <SmoothFilterForm className="leader-search" action="/parties" omitValues={['', 'all', 'count']}>
        <label className="leader-search-field">
          <Search size={15} />
          <input type="search" name="q" defaultValue={query} placeholder="Search parties by name or symbol" aria-label="Search parties" />
        </label>
        <label className="leader-search-field leader-search-province">
          <span>Holds seats in</span>
          <select name="tier" defaultValue={tier} aria-label="Filter by tier">
            <option value="all">Every tier</option>
            {TIER_ORDER.map(item => (
              <option key={item} value={item}>
                {TIER_SHORT[item]}
              </option>
            ))}
          </select>
        </label>
        <label className="leader-search-field leader-search-province">
          <span>Sort</span>
          <select name="sort" defaultValue={sort} aria-label="Sort parties">
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button leader-search-button">
          Search
        </button>
        {hasFilters && (
          <Link href="/parties" className="text-button leader-search-clear">
            Clear filters
          </Link>
        )}
      </SmoothFilterForm>

      <p className="leader-result-count" aria-live="polite">
        {nf.format(shownCount)} of {nf.format(totalParties)} parties and groupings
        {query ? ` matching "${query}"` : ''}
        {tier !== 'all' ? ` with ${TIER_SHORT[tier].toLowerCase()} leaders` : ''}
        {sort !== 'count' ? ` · sorted by ${SORT_LABELS[sort].toLowerCase()}` : ''}
      </p>

      {shownCount === 0 ? (
        <section className="panel leader-empty">
          <Search size={24} />
          <h2>No parties found</h2>
          <p>Try a different spelling, or clear the search and filters above.</p>
        </section>
      ) : (
        <>
          {parties.length > 0 && (
            <div className="party-grid">
              {parties.map(group => (
                <PartyCard key={group.slug} group={group} max={max} />
              ))}
            </div>
          )}

          {others.length > 0 && (
            <>
              <h2 className="party-section-title">Not parties</h2>
              <p className="party-section-note">
                Independents won their seats without a party ticket, and the two nominated National Assembly members were
                appointed by the President on the government recommendation. They are listed here so the counts add up.
              </p>
              <div className="party-grid">
                {others.map(group => (
                  <PartyCard key={group.slug} group={group} max={max} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      <p className="place-sources">
        Leader counts come from the same directory as <Link href="/leadership">Leadership</Link>: Election Commission
        of Nepal results for constituency members, proportional members from the Federal Parliament and provincial
        assembly registries, and National Assembly members from the National Assembly secretariat. Party logos were
        taken from the Ratopati election portal party list (
        <a href={PARTY_LOGO_SOURCE} target="_blank" rel="noreferrer">election.ratopati.com</a>
        ), which publishes logos for the parties that contested the 2082 House election. Four parties it does not
        list take their flag or logo from their Wikipedia article instead: Loktantrik Samajbadi Party Nepal,
        Bibekshil Sajha, Terai Madhesh Loktantrik Party and Nepal Samajbadi Party. The remaining few groupings show
        a letter tile because no verified logo could be found for them online. Chart colours are the ones
        Ratopati assigns on its 2082 result cards where it publishes one (Rastriya Swatantra Party, Nepali Congress,
        UML, Nepali Communist Party, Shram Sanskriti and RPP); for the other parties the colour is the dominant
        saturated colour sampled from the party logo itself. Parties whose logo is a plain black line symbol fall
        back to a stable hashed tone for their chart colour, and groupings with no verified logo show a letter tile.
        Only elected office holders are counted; losing candidates are not listed.
      </p>
    </main>
  )
}
