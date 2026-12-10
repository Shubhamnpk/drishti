import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { ALL_LEADERS, PARTY_GROUPS, type LeaderTier, type PartyGroup } from '@/lib/leadership'
import { PARTY_LOGO_SOURCE } from '@/lib/party-branding'
import { pageMetadata } from '@/lib/seo'
import { PartyCard, TIER_ORDER, TIER_SHORT, tierCounts } from '@/components/party-card'
import { SmoothFilterForm } from '@/components/smooth-filter-form'

const nf = new Intl.NumberFormat('en-IN')

export const metadata: Metadata = pageMetadata({
  title: 'Political parties in office in Nepal',
  description:
    'Every political party and grouping that holds elected office in Nepal, with leader counts by house, provincial assembly and local tier, party logos, colours and election symbols.',
  path: '/parties',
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

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/leadership">Leadership</Link>
        <span>/</span>
        <strong>Parties</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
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
