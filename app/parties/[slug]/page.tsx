import { PoliticalSearchInput, PoliticalSelect } from '@/components/political-filter'
import { LocalizedText } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace } from '@/lib/political-locale'

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Search } from 'lucide-react'
import {
  ALL_LEADERS,
  PARTY_GROUPS,
  leadershipCounts,
  partyGroupBySlug,
  searchLeaders,
  sortLeaders,
  type Leader,
  type LeaderSort,
  type LeaderTier,
} from '@/lib/leadership'
import { PARTY_LOGO_SOURCE, partyBranding } from '@/lib/party-branding'
import { pageMetadata } from '@/lib/seo'
import { PROVINCES } from '@/lib/geo-constants'
import { LeaderCard } from '@/components/leadership/card'
import { PartyLogo, TIER_ORDER, TIER_SHORT, tierCounts } from '@/components/party-card'
import { SmoothFilterForm } from '@/components/smooth-filter-form'

const nf = new Intl.NumberFormat('en-IN')

const TIER_NAME: Record<LeaderTier, string> = {
  federal: 'House of Representatives',
  national: 'National Assembly',
  provincial: 'Provincial assemblies',
  local: 'Local offices',
}

const TIER_TOTAL_KEY: Record<LeaderTier, 'federal' | 'nationalAssembly' | 'provincial' | 'local'> = {
  federal: 'federal',
  national: 'nationalAssembly',
  provincial: 'provincial',
  local: 'local',
}

export function generateStaticParams() {
  return PARTY_GROUPS.map(group => ({ slug: group.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const group = partyGroupBySlug(slug)
  if (!group) return { title: 'Party not found · Drishti' }
  const counts = tierCounts(group.leaders)
  const tierLine = TIER_ORDER.filter(tier => counts[tier] > 0)
    .map(tier => `${nf.format(counts[tier])} ${TIER_SHORT[tier].toLowerCase()}`)
    .join(', ')
  return pageMetadata({
    title: `${group.label}: ${nf.format(group.count)} leaders in office`,
    description: `${group.label} holds ${nf.format(group.count)} elected offices in Nepal (${tierLine}). Members, symbols and provinces, from the Drishti leadership directory.`,
    path: `/parties/${group.slug}`,
  })
}

function pct(count: number, total: number): string {
  if (!total) return '0%'
  const value = (count / total) * 100
  return `${value >= 10 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, '')}%`
}

function tallyBy(leaders: Leader[], key: (leader: Leader) => string | null, limit: number) {
  const tally = new Map<string, number>()
  for (const leader of leaders) {
    const value = key(leader)
    if (value) tally.set(value, (tally.get(value) ?? 0) + 1)
  }
  return [...tally.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
}

const PAGE_SIZE = 72

const SORT_LABELS: Record<Exclude<LeaderSort, 'default' | 'party'>, string> = {
  name: 'Name, A to Z',
  youngest: 'Youngest first',
  oldest: 'Oldest first',
  votes: 'Most votes',
}

type PartySearchParams = Promise<{ q?: string; tier?: string; province?: string; gender?: string; sort?: string; page?: string }>

export default async function PartyPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: PartySearchParams
}) {
  const { slug } = await params
  const group = partyGroupBySlug(slug)
  if (!group) notFound()

  const queryParams = await searchParams
  const query = (queryParams.q ?? '').trim()
  const tier: 'all' | LeaderTier = TIER_ORDER.includes(queryParams.tier as LeaderTier)
    ? (queryParams.tier as LeaderTier)
    : 'all'
  const province = queryParams.province ?? ''
  const gender = queryParams.gender === 'female' || queryParams.gender === 'male' ? queryParams.gender : 'all'
  const sort: 'default' | 'name' | 'youngest' | 'oldest' | 'votes' =
    queryParams.sort === 'name' || queryParams.sort === 'youngest' || queryParams.sort === 'oldest' || queryParams.sort === 'votes'
      ? queryParams.sort
      : 'default'
  const page = Math.max(1, Number(queryParams.page ?? '1') || 1)
  const hasFilters = Boolean(query || tier !== 'all' || province || gender !== 'all' || sort !== 'default')

  const branding = partyBranding(group.slug)
  const counts = tierCounts(group.leaders)
  const chamberTotals = leadershipCounts()
  const shareOfAll = pct(group.count, ALL_LEADERS.length)
  const provinces = tallyBy(group.leaders, leader => leader.province, 7)
  const offices = tallyBy(group.leaders, leader => leader.office, 8)
  const symbols = tallyBy(group.leaders, leader => leader.symbol, 5)
  const symbolEn = new Map<string, string | null>()
  for (const leader of group.leaders) {
    if (leader.symbol && !symbolEn.get(leader.symbol) && leader.symbolEn) symbolEn.set(leader.symbol, leader.symbolEn)
  }
  // Leader list filters mirror /leadership (same search and sort helpers);
  // the tallies above stay over every leader of the party.
  let filtered = group.leaders
  if (tier !== 'all') filtered = filtered.filter(leader => leader.tier === tier)
  if (province) filtered = filtered.filter(leader => leader.province === province)
  filtered = searchLeaders(filtered, query)
  if (gender !== 'all')
    filtered = filtered.filter(leader => leader.bio?.gender === (gender === 'female' ? 'महिला' : 'पुरुष'))
  filtered = sortLeaders(filtered, sort)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const preview = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const hrefWith = (overrides: Partial<Record<string, string | undefined>>) => {
    const merged: Record<string, string | undefined> = {
      q: query || undefined,
      tier: tier !== 'all' ? tier : undefined,
      province: province || undefined,
      gender: gender !== 'all' ? gender : undefined,
      sort: sort !== 'default' ? sort : undefined,
      ...overrides,
    }
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value)
    const qs = next.toString()
    return qs ? `/parties/${group.slug}?${qs}` : `/parties/${group.slug}`
  }
  const pageHref = (target: number) => hrefWith({ page: target > 1 ? String(target) : undefined })
  const directoryQuery =
    group.slug === 'nominated' ? 'nominated' : (group.nameEn ?? group.nameNe ?? group.label)
  const isGrouping = group.slug === 'independent' || group.slug === 'nominated'
  const others = PARTY_GROUPS.filter(item => item.slug !== group.slug).slice(0, 6)

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/leadership">
          <ArrowLeft size={13} /> <LocalizedText message={politicalMessage("Leadership")} />
        </Link>
        <span>/</span>
        <Link href="/parties"><LocalizedText message={politicalMessage("Parties")} /></Link>
        <span>/</span>
        <strong><LocalizedText message={politicalMessage(group.label, group.nameNe)} /></strong>
      </nav>

      <section className="party-detail-hero">
        <PartyLogo group={group} large />
        <div className="party-detail-copy">
          <p className="eyebrow">{isGrouping ? 'Grouping in office' : 'Party in office'}</p>
          <h1><LocalizedText message={politicalMessage(group.label, group.nameNe)} /></h1>
          {group.nameEn && group.nameEn !== group.label && <p className="party-detail-en">{group.nameEn}</p>}
          {group.nameNe && group.nameNe !== group.label && group.nameNe !== group.nameEn && (
            <p className="party-detail-en"><LocalizedText message={{en:group.nameNe,ne:group.label}} /></p>
          )}
          <div className="party-detail-tags">
            <span className="place-tag"><LocalizedText message={politicalNumber(nf.format(group.count))} /> <LocalizedText message={politicalMessage("elected leaders ·")} /> {shareOfAll} <LocalizedText message={politicalMessage("of all leaders")} /></span>
            <span className="place-tag">
              <i className="party-swatch" style={{ background: branding.color }} />
              <LocalizedText message={politicalMessage("Party colour")} /> {branding.color}
            </span>
            <Link className="place-tag" href={`/leadership?q=${encodeURIComponent(directoryQuery)}`}>
              <LocalizedText message={politicalMessage("Search this party in the directory")} />
            </Link>
          </div>
        </div>
      </section>

      <section className="panel party-panel">
        <h2><LocalizedText message={politicalMessage("Where its leaders sit")} /></h2>
        {TIER_ORDER.filter(tier => counts[tier] > 0).map(tier => {
          const total = chamberTotals[TIER_TOTAL_KEY[tier]]
          return (
            <div key={tier} className="party-tier-row">
              <span className="party-tier-name">{TIER_NAME[tier]}</span>
              <span className="party-tier-bar" aria-hidden="true">
                <i style={{ width: `${Math.max(2, (counts[tier] / group.count) * 100)}%`, background: branding.color }} />
              </span>
              <span className="party-tier-count">
                <b><LocalizedText message={politicalNumber(nf.format(counts[tier]))} /></b> · {pct(counts[tier], total)} of {tier === 'local' ? 'all local leaders' : 'seats'} · {pct(counts[tier], group.count)} <LocalizedText message={politicalMessage("of this party")} />
              </span>
            </div>
          )
        })}
      </section>

      <div className="party-detail-cols">
        <section className="panel party-panel">
          <h2><LocalizedText message={politicalMessage("By province")} /></h2>
          {provinces.length ? (
            <div className="chip-list party-chip-row">
              {provinces.map(row => (
                <span key={row.label} className="party-chip">
                  {row.label} <b><LocalizedText message={politicalNumber(nf.format(row.count))} /></b>
                </span>
              ))}
            </div>
          ) : (
            <p className="party-panel-note"><LocalizedText message={politicalMessage("No province is recorded for these leaders.")} /></p>
          )}
        </section>
        <section className="panel party-panel">
          <h2><LocalizedText message={politicalMessage("Top offices")} /></h2>
          {offices.length ? (
            <div className="chip-list party-chip-row">
              {offices.map(row => (
                <span key={row.label} className="party-chip">
                  {row.label} <b><LocalizedText message={politicalNumber(nf.format(row.count))} /></b>
                </span>
              ))}
            </div>
          ) : (
            <p className="party-panel-note"><LocalizedText message={politicalMessage("No office is recorded for these leaders.")} /></p>
          )}
        </section>
      </div>

      {symbols.length > 0 && (
        <section className="panel party-panel">
          <h2><LocalizedText message={politicalMessage("Election symbols used")} /></h2>
          <p className="party-panel-note">
            <LocalizedText message={politicalMessage("The symbol this party contested on, from commission records. Counts show how many of its current office holders were recorded with that symbol; spelling variants across elections stay separate.")} />
          </p>
          <div className="chip-list party-chip-row">
            {symbols.map(row => (
              <span key={row.label} className="party-chip">
                {row.label}
                {symbolEn.get(row.label) ? ` (${symbolEn.get(row.label)})` : ''} <b><LocalizedText message={politicalNumber(nf.format(row.count))} /></b>
              </span>
            ))}
          </div>
        </section>
      )}

      <h2 className="party-section-title"><LocalizedText message={politicalMessage("Leaders")} /></h2>

      {/* Same filter row as /leadership, scoped to this party. */}
      <SmoothFilterForm className="leader-search" action={`/parties/${group.slug}`}>
        <label className="leader-search-field">
          <Search size={15} />
          <PoliticalSearchInput
            type="search"
            name="q"
            defaultValue={query}
            placeholder={`Search ${group.label} leaders by name, symbol or place`}
            aria-label={`Search ${group.label} leaders`}
          />
        </label>
        <label className="leader-search-field leader-search-province">
          <span><LocalizedText message={politicalMessage("Tier")} /></span>
          <PoliticalSelect name="tier" defaultValue={tier} aria-label="Filter by tier">
            <option value="all"><LocalizedText message={politicalMessage("All tiers")} /></option>
            {TIER_ORDER.map(item => (
              <option key={item} value={item}>
                {TIER_NAME[item]}
              </option>
            ))}
          </PoliticalSelect>
        </label>
        <label className="leader-search-field leader-search-province">
          <span><LocalizedText message={politicalMessage("Province")} /></span>
          <PoliticalSelect name="province" defaultValue={province} aria-label="Filter by province">
            <option value=""><LocalizedText message={politicalMessage("All provinces")} /></option>
            {PROVINCES.map(item => (
              <option key={item.slug} value={item.name}>
                <LocalizedText message={politicalPlace(item.name)} />
              </option>
            ))}
          </PoliticalSelect>
        </label>
        <label className="leader-search-field leader-search-province">
          <span><LocalizedText message={politicalMessage("Gender")} /></span>
          <PoliticalSelect name="gender" defaultValue={gender} aria-label="Filter by gender">
            <option value="all"><LocalizedText message={politicalMessage("Everyone")} /></option>
            <option value="female"><LocalizedText message={politicalMessage("Female")} /></option>
            <option value="male"><LocalizedText message={politicalMessage("Male")} /></option>
          </PoliticalSelect>
        </label>
        <label className="leader-search-field leader-search-province">
          <span><LocalizedText message={politicalMessage("Sort")} /></span>
          <PoliticalSelect name="sort" defaultValue={sort} aria-label="Sort leaders">
            <option value="default"><LocalizedText message={politicalMessage("Default order")} /></option>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                <LocalizedText message={politicalMessage(label)} />
              </option>
            ))}
          </PoliticalSelect>
        </label>
        <button type="submit" className="button leader-search-button">
          <LocalizedText message={politicalMessage("Search")} />
        </button>
        {hasFilters && (
          <Link href={hrefWith({ q: undefined, tier: undefined, province: undefined, gender: undefined, sort: undefined, page: undefined })} className="text-button leader-search-clear">
            <LocalizedText message={politicalMessage("Clear filters")} />
          </Link>
        )}
      </SmoothFilterForm>

      <p className="leader-result-count" aria-live="polite">
        <LocalizedText message={politicalNumber(nf.format(filtered.length))} /> <LocalizedText message={politicalMessage("of")} /> <LocalizedText message={politicalNumber(nf.format(group.count))} /> <LocalizedText message={politicalMessage(group.label, group.nameNe)} /> <LocalizedText message={politicalMessage("leaders")} />
        {query ? ` matching "${query}"` : ''}
        {tier !== 'all' ? ` in the ${TIER_NAME[tier].toLowerCase()}` : ''}
        {province ? ` in ${province}` : ''}
        {gender !== 'all' ? ` · ${gender} only` : ''}
        {sort !== 'default' ? ` · sorted by ${SORT_LABELS[sort].toLowerCase()}` : ''}
        {totalPages > 1 ? ` · page ${currentPage} of ${totalPages}` : ''}
      </p>

      {preview.length ? (
        <div className="leader-grid">
          {preview.map(leader => (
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

      {!hasFilters && group.count > preview.length && (
        <p className="party-more">
          <Link href={`/leadership?q=${encodeURIComponent(directoryQuery)}`}>
            <LocalizedText message={politicalMessage("See all")} /> <LocalizedText message={politicalNumber(nf.format(group.count))} /> <LocalizedText message={politicalMessage("in the leadership directory")} />
          </Link>
        </p>
      )}

      <p className="party-panel-note">
        <LocalizedText message={politicalMessage("Biggest parties:")} /> {others.map((item, i) => (
          <span key={item.slug}>
            <Link href={`/parties/${item.slug}`}><LocalizedText message={politicalMessage(item.label)} /> (<LocalizedText message={politicalNumber(nf.format(item.count))} />)</Link>
            {i < others.length - 1 ? ' · ' : ''}
          </span>
        ))}
      </p>

      <p className="place-sources">
        Leader counts come from the Drishti leadership directory (Election Commission of Nepal results and the
        parliamentary registries, see <Link href="/leadership"><LocalizedText message={politicalMessage("Leadership")} /></Link>).{' '}
        {branding.logo && branding.logoPage ? (
          <>
            The party logo or flag is from its Wikipedia article on Wikimedia Commons (
            <a href={branding.logoPage} target="_blank" rel="noreferrer">see the file page</a>
            ), because the Ratopati 2082 party list does not carry this party. Its colour {branding.color} is the
            dominant colour sampled from this logo.
          </>
        ) : branding.logo ? (
          <>
            The party logo is from the Ratopati election portal party list (
            <a href={PARTY_LOGO_SOURCE} target="_blank" rel="noreferrer">election.ratopati.com</a>
            ). Its colour {branding.color} is the colour Ratopati assigns on its result cards where it publishes
            one, otherwise the dominant colour sampled from this logo.
          </>
        ) : (
          <>
            No verified party logo could be found for this grouping, so none is shown. The colour {branding.color}{' '}
            is a stable tone assigned for charting.
          </>
        )}{' '}
        Only elected office holders are counted; losing candidates are not listed.
      </p>
    </main>
  )
}
