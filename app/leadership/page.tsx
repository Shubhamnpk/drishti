import { LeadershipSearchToolbar, type LeadershipToolbarFilter } from '@/components/leadership/search-toolbar'
import { LocalizedText } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace } from '@/lib/political-locale'

import type { Metadata } from 'next'
import Link from 'next/link'
import { Landmark, Search, Vote } from 'lucide-react'
import { pageMetadata } from '@/lib/seo'
import { LeaderCard } from '@/components/leadership/card'
import { LeaderParliamentDots } from '@/components/leadership/parliament-dots'
import {
  PARTY_GROUPS,
  leadershipCounts,
  leadersByTier,
  partyGroupLabel,
  partySlugForLabel,
  searchLeaders,
  sortLeaders,
  type Leader,
  type LeaderSort,
  type LeaderTier,
} from '@/lib/leadership'
import { PROVINCES } from '@/lib/geo-constants'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal leadership directory: MPs, provincial assemblies and local offices',
  description:
    'Every elected office in Nepal in one place: the House of Representatives, National Assembly, all seven provincial assemblies and the 753 local governments, with party tallies and filters by chamber, party, province and gender.',
  path: '/leadership',
  keywords: [
    'Nepal elected leaders',
    'Nepal MPs list',
    'House of Representatives Nepal',
    'National Assembly Nepal',
    'provincial assembly members Nepal',
    'mayors of Nepal',
    'local government representatives Nepal',
    'नेपाल जनप्रतिनिधि',
  ],
})

const PAGE_SIZE = 72

const TIERS: { key: LeaderTier; label: string; blurb: string; icon: typeof Landmark }[] = [
  {
    key: 'federal',
    label: 'Federal',
    blurb: 'House of Representatives and National Assembly',
    icon: Landmark,
  },
  {
    key: 'provincial',
    label: 'Provincial',
    blurb: 'Provincial assembly members',
    icon: Vote,
  },
  {
    key: 'local',
    label: 'Local',
    blurb: 'Mayors, deputies, ward chairs and members',
    icon: Vote,
  },
]

type SearchParams = Promise<{
  tier?: string
  chamber?: string
  seat?: string
  office?: string
  party?: string
  gender?: string
  sort?: string
  q?: string
  province?: string
  page?: string
}>

function tierKey(value: string | undefined): LeaderTier {
  // 'national' is kept as a legacy alias: National Assembly members now sit on
  // the Federal tab beside the House, filtered with ?chamber=na.
  return value === 'provincial' || value === 'local' ? value : 'federal'
}

type Chamber = 'all' | 'hor' | 'na'

function chamberKey(value: string | undefined): Chamber {
  // Default is the lower house; ?chamber=na or ?chamber=all opts out of it.
  return value === 'na' || value === 'all' ? value : 'hor'
}

// Each tier has a sub-filter in the chamber dropdown's seat: provincial seat
// type and local office group, mirroring the federal chamber choice.
type Seat = 'all' | 'fptp' | 'pr'
type OfficeGroup = 'all' | 'executive' | 'ward-chair' | 'ward-member'
type Gender = 'all' | 'female' | 'male'
type Sort = LeaderSort

function seatKey(value: string | undefined): Seat {
  return value === 'fptp' || value === 'pr' ? value : 'all'
}

function officeKey(value: string | undefined): OfficeGroup {
  return value === 'executive' || value === 'ward-chair' || value === 'ward-member' ? value : 'all'
}

function genderKey(value: string | undefined): Gender {
  return value === 'female' || value === 'male' ? value : 'all'
}

function sortKey(value: string | undefined): Sort {
  return value === 'name' || value === 'youngest' || value === 'oldest' || value === 'votes' || value === 'party'
    ? value
    : 'default'
}

const SORT_LABELS: Record<Exclude<Sort, 'default'>, string> = {
  name: 'Name, A to Z',
  youngest: 'Youngest first',
  oldest: 'Oldest first',
  votes: 'Most votes',
  party: 'Party, A to Z',
}

const nf = new Intl.NumberFormat('en-IN')

// sortLeaders lives in lib/leadership.ts so party pages sort leaders the
// exact same way as this directory.

// The hero parliament chart (components/leadership/parliament-dots.tsx) scales
// its rows and dot size to the filtered total, and hovering a dot highlights
// every dot of that party. Colours come from lib/party-branding.ts.

/** Local office groups for the local sub-filter, by office title. */
function inOfficeGroup(leader: Leader, group: OfficeGroup): boolean {
  if (group === 'all') return true
  if (group === 'ward-chair') return leader.office === 'Ward Chairperson'
  if (group === 'ward-member') return leader.office.endsWith('Member') && leader.office.includes('Ward')
  // executive: mayors, deputy mayors, chairpersons and vice-chairpersons
  return leader.office === 'Mayor' || leader.office === 'Deputy Mayor' || leader.office === 'Chairperson' || leader.office === 'Vice-chairperson'
}

export default async function LeadershipPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const tier = tierKey(params.tier)
  const chamber = chamberKey(params.chamber)
  const seat = seatKey(params.seat)
  const office = officeKey(params.office)
  const party = params.party ?? ''
  const gender = genderKey(params.gender)
  const sort = sortKey(params.sort)
  const query = (params.q ?? '').trim()
  const province = params.province ?? ''
  const page = Math.max(1, Number(params.page ?? '1') || 1)

  const counts = leadershipCounts()
  const active = TIERS.find(t => t.key === tier) ?? TIERS[0]
  const scopeLabel =
    tier === 'federal'
      ? chamber === 'na'
        ? 'National Assembly'
        : chamber === 'hor'
          ? 'House of Representatives'
          : 'Federal'
      : active.label

  // One URL builder for tabs, pager and clear link: every active filter rides
  // along unless an override replaces it, defaults stay out of the URL.
  const hrefWith = (overrides: Partial<Record<string, string | undefined>>) => {
    const merged: Record<string, string | undefined> = {
      tier,
      chamber: tier === 'federal' && chamber !== 'hor' ? chamber : undefined,
      seat: tier === 'provincial' && seat !== 'all' ? seat : undefined,
      office: tier === 'local' && office !== 'all' ? office : undefined,
      party: party || undefined,
      gender: gender !== 'all' ? gender : undefined,
      sort: sort !== 'default' ? sort : undefined,
      q: query || undefined,
      province: province || undefined,
      ...overrides,
    }
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value)
    return `/leadership?${next.toString()}`
  }

  // The Federal tab holds both houses: House members first, then the National
  // Assembly. The chamber dropdown defaults to the House (lower house).
  let leaders =
    tier === 'federal' ? [...leadersByTier('federal'), ...leadersByTier('national')] : leadersByTier(tier)
  if (tier === 'federal' && chamber === 'hor') leaders = leaders.filter(leader => leader.tier === 'federal')
  if (tier === 'federal' && chamber === 'na') leaders = leaders.filter(leader => leader.tier === 'national')
  if (tier === 'provincial' && seat !== 'all')
    leaders = leaders.filter(leader => (seat === 'pr' ? leader.office.includes('Proportional') : !leader.office.includes('Proportional')))
  if (tier === 'local') leaders = leaders.filter(leader => inOfficeGroup(leader, office))
  if (province) leaders = leaders.filter(leader => leader.province === province)
  leaders = searchLeaders(leaders, query)

  // Party options come from this scope (before the party filter itself), so
  // the dropdown only lists parties that can actually be picked here.
  const partyTally = new Map<string, { label: string; slug: string; count: number }>()
  for (const leader of leaders) {
    const label = partyGroupLabel(leader)
    const slug = partySlugForLabel(label)
    const entry = partyTally.get(slug) ?? { label, slug, count: 0 }
    entry.count += 1
    partyTally.set(slug, entry)
  }
  const partyOptions = [...partyTally.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  const activeParty = party ? partyOptions.find(option => option.slug === party) : undefined

  if (party) leaders = leaders.filter(leader => partySlugForLabel(partyGroupLabel(leader)) === party)
  if (gender !== 'all')
    leaders = leaders.filter(leader => leader.bio?.gender === (gender === 'female' ? 'महिला' : 'पुरुष'))
  leaders = sortLeaders(leaders, sort)

  const totalPages = Math.max(1, Math.ceil(leaders.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = leaders.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const pageHref = (target: number) => hrefWith({ page: target > 1 ? String(target) : undefined })
  const tierHref = (target: LeaderTier) =>
    hrefWith({ tier: target, chamber: undefined, seat: undefined, office: undefined, page: undefined })
  const hasFilters = Boolean(query || province || party || gender !== 'all' || sort !== 'default' || (tier === 'federal' && chamber !== 'hor') || (tier === 'provincial' && seat !== 'all') || (tier === 'local' && office !== 'all'))
  const toolbarFilters: LeadershipToolbarFilter[] = [
    tier === 'federal' ? {
      param: 'chamber',
      label: politicalMessage('Chamber'),
      value: chamber,
      defaultValue: 'hor',
      options: [
        { value: 'hor', label: politicalMessage(`House of Representatives (${counts.federal})`) },
        { value: 'na', label: politicalMessage(`National Assembly (${counts.nationalAssembly})`) },
        { value: 'all', label: politicalMessage(`Both houses (${counts.federal + counts.nationalAssembly})`) },
      ],
    } : tier === 'provincial' ? {
      param: 'seat',
      label: politicalMessage('Seat type'),
      value: seat,
      defaultValue: 'all',
      options: [
        { value: 'all', label: politicalMessage(`All seats (${counts.provincial})`) },
        { value: 'fptp', label: politicalMessage(`First-past-the-post (${counts.provincialFptp})`) },
        { value: 'pr', label: politicalMessage(`Proportional (${counts.provincialPr})`) },
      ],
    } : {
      param: 'office',
      label: politicalMessage('Office'),
      value: office,
      defaultValue: 'all',
      options: [
        { value: 'all', label: politicalMessage(`All offices (${counts.local})`) },
        { value: 'executive', label: politicalMessage('Mayors, deputies and chairs') },
        { value: 'ward-chair', label: politicalMessage('Ward chairpersons') },
        { value: 'ward-member', label: politicalMessage('Ward members') },
      ],
    },
    {
      param: 'province',
      label: politicalMessage('Province'),
      ariaLabel: politicalMessage('Filter by province'),
      value: province,
      defaultValue: '',
      options: [
        { value: '', label: politicalMessage('All provinces') },
        ...PROVINCES.map(p => ({ value: p.name, label: politicalPlace(p.name) })),
      ],
    },
    {
      param: 'party',
      label: politicalMessage('Party'),
      ariaLabel: politicalMessage('Filter by party'),
      value: party,
      defaultValue: '',
      options: [
        { value: '', label: politicalMessage('All parties') },
        ...partyOptions.map(option => {
          const name = politicalMessage(option.label, PARTY_GROUPS.find(group => group.slug === option.slug)?.nameNe)
          const count = politicalNumber(nf.format(option.count))
          return { value: option.slug, label: { en: `${name.en} (${count.en})`, ne: `${name.ne} (${count.ne})` } }
        }),
      ],
    },
    {
      param: 'gender',
      label: politicalMessage('Gender'),
      ariaLabel: politicalMessage('Filter by gender'),
      value: gender,
      defaultValue: 'all',
      options: [
        { value: 'all', label: politicalMessage('Everyone') },
        { value: 'female', label: politicalMessage('Female') },
        { value: 'male', label: politicalMessage('Male') },
      ],
    },
    {
      param: 'sort',
      label: politicalMessage('Sort'),
      ariaLabel: politicalMessage('Sort leaders'),
      value: sort,
      defaultValue: 'default',
      options: [
        { value: 'default', label: politicalMessage('Default order') },
        ...Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label: politicalMessage(label) })),
      ],
    },
  ]


  return (
    <main className="content-wrap">
      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow"><LocalizedText message={politicalMessage("People in office")} /></p>
          <h1><LocalizedText message={politicalMessage("Leadership")} /></h1>
          <p className="lede">
            <LocalizedText message={politicalMessage("Everyone elected to office in Nepal, from the House of Representatives and the National Assembly down to ward members. Pick a level of government below, then search by name, party, symbol or place.")} />
          </p>
          <div className="place-hero-tags">
            <Link href="/leadership/organogram" className="place-tag"><LocalizedText message={politicalMessage("Organogram: from the President to ward offices")} /></Link>
            <Link href="/leadership?tier=federal&chamber=all" className="place-tag">{counts.federal + counts.nationalAssembly} <LocalizedText message={politicalMessage("federal leaders in both houses")} /></Link>
            <Link href="/leadership?tier=federal&chamber=hor" className="place-tag"><LocalizedText message={politicalNumber(counts.federal)} /> <LocalizedText message={politicalMessage("MPs in the House")} /></Link>
            <Link href="/leadership?tier=federal&chamber=na" className="place-tag"><LocalizedText message={politicalNumber(counts.nationalAssembly)} /> <LocalizedText message={politicalMessage("National Assembly members")} /></Link>
            <Link href="/leadership?tier=provincial" className="place-tag"><LocalizedText message={politicalNumber(counts.provincial)} /> <LocalizedText message={politicalMessage("provincial members (2079)")} /></Link>
            <Link href="/leadership?tier=local" className="place-tag"><LocalizedText message={politicalNumber(counts.local)} /> <LocalizedText message={politicalMessage("local leaders")} /></Link>
            <Link href="/parties" className="place-tag">
              {PARTY_GROUPS.filter(group => group.slug !== 'independent' && group.slug !== 'nominated').length} <LocalizedText message={politicalMessage("parties in office")} />
            </Link>
            {counts.vacant > 0 && (
              <Link href="/leadership?tier=local&q=vacant" className="place-tag leader-vacant-tag">
                <LocalizedText message={politicalNumber(counts.vacant)} /> <LocalizedText message={politicalMessage("local seats now vacant")} />
              </Link>
            )}
          </div>
        </div>
        <LeaderParliamentDots leaders={leaders} />
      </section>

      <div className="flex flex-wrap gap-[.5rem] [margin:1rem_0_.9rem]" role="tablist" aria-label="Level of government">
        {TIERS.map(item => {
          const Icon = item.icon
          const count =
            item.key === 'federal' ? counts.federal + counts.nationalAssembly : item.key === 'local' ? counts.local : counts.provincial
          return (
            <Link
              key={item.key}
              href={tierHref(item.key)}
              role="tab"
              aria-selected={item.key === tier}
              className={`leader-tab${item.key === tier ? ' active' : ''}`}
            >
              <Icon size={16} />
              <span>
                <strong><LocalizedText message={politicalMessage(item.label)} /></strong>
                <small><LocalizedText message={politicalMessage(item.blurb)} /></small>
              </span>
              <b><LocalizedText message={politicalNumber(count)} /></b>
            </Link>
          )
        })}
      </div>

      <LeadershipSearchToolbar
        tier={tier}
        query={query}
        placeholder={politicalMessage(`Search ${scopeLabel.toLowerCase()} leaders by name, party, symbol or place`)}
        searchLabel={politicalMessage(`Search ${scopeLabel.toLowerCase()} leaders`)}
        filters={toolbarFilters}
        hasFilters={hasFilters}
        clearHref={hrefWith({ chamber: undefined, seat: undefined, office: undefined, party: undefined, gender: undefined, sort: undefined, q: undefined, province: undefined, page: undefined })}
      />


      <>
          <p className="leader-result-count" aria-live="polite">
            <LocalizedText message={politicalNumber(leaders.length)} /> <LocalizedText message={{en:scopeLabel.toLowerCase(),ne:politicalMessage(scopeLabel).ne}} /> <LocalizedText message={politicalMessage("leaders")} />
            {query && <LocalizedText message={{en:" matching \""+query+"\"",ne:" · खोजी: "+query}} />}
            {province && <LocalizedText message={{en:" in "+province,ne:" · "+politicalPlace(province).ne+" प्रदेश"}} />}
            {activeParty ? ` · ${activeParty.label}` : ''}
            {gender !== 'all' ? ` · ${gender === 'female' ? 'female' : 'male'} only` : ''}
            {sort !== 'default' ? ` · sorted by ${SORT_LABELS[sort].toLowerCase()}` : ''}
            {totalPages > 1 ? ` · page ${currentPage} of ${totalPages}` : ''}
          </p>

          {visible.length ? (
            <div className="leader-grid">
              {visible.map(leader => (
                <LeaderCard key={leader.id} leader={leader} />
              ))}
            </div>
          ) : (
            <section className="panel leader-empty">
              <Search size={24} />
              <h2><LocalizedText message={politicalMessage("No leaders found")} /></h2>
              <p><LocalizedText message={politicalMessage("Try a different spelling, or clear the search and filters above.")} /></p>
            </section>
          )}

          {totalPages > 1 && (
            <nav className="leader-pager" aria-label="Leader pages">
              {currentPage > 1 ? (
                <Link href={pageHref(currentPage - 1)} rel="prev">
                  <LocalizedText message={politicalMessage("Previous")} />
                </Link>
              ) : (
                <span className="leader-pager-disabled"><LocalizedText message={politicalMessage("Previous")} /></span>
              )}
              <span>
                <LocalizedText message={politicalMessage("Page")} /> <LocalizedText message={politicalNumber(currentPage)} /> of <LocalizedText message={politicalNumber(totalPages)} />
              </span>
              {currentPage < totalPages ? (
                <Link href={pageHref(currentPage + 1)} rel="next">
                  <LocalizedText message={politicalMessage("Next")} />
                </Link>
              ) : (
                <span className="leader-pager-disabled"><LocalizedText message={politicalMessage("Next")} /></span>
              )}
            </nav>
          )}
      </>

      <p className="place-sources">
        Sources: Election Commission of Nepal result feed (result.election.gov.np) · federal election 2082 BS,
        provincial and local elections 2079 BS · names and districts from DataNepal. Proportional MPs come from
        the Federal Parliament member registry and proportional provincial members from the published assembly
        member lists, because the commission publishes no elected proportional names. National Assembly members
        (the upper house, on staggered six-year terms) come from the National Assembly secretariat member
        registry, which publishes no election symbol, so none is shown for them. Every other profile shows the
        election symbol the leader contested on where the commission records it; for proportional members that is
        the one symbol every candidate of their party used in that election. Portraits are the official
        candidate photos where the source provides them. Contacts are not published in these feeds, so none are
        shown rather than guessed. Local and provincial office-holders who also won a House seat in 2082 are
        marked seat vacant, since leaving for parliament left that seat empty. Only elected members are listed;
        losing candidates are not shown as people.
      </p>
    </main>
  )
}
