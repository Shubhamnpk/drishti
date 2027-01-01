import { LocalizedText } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace, politicalDisplay } from '@/lib/political-locale'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, Flag, Landmark, MapPin, Users, Vote } from 'lucide-react'
import { LeaderAvatar } from '@/components/leadership/card'
import { LeaderPhotoLightbox } from '@/components/leadership/photo-lightbox'
import { pageMetadata } from '@/lib/seo'
import {
  leaderById,
  leadersByTier,
  partyGroupBySlug,
  partyGroupLabel,
  partyLines,
  partySlugForLabel,
  type Leader,
  type LeaderTier,
} from '@/lib/leadership'

const TIER_LABEL: Record<LeaderTier, string> = {
  federal: 'Federal',
  national: 'National Assembly',
  provincial: 'Provincial',
  local: 'Local',
}

const nf = new Intl.NumberFormat('en-IN')

export function generateStaticParams() {
  // Federal, National Assembly and provincial profiles carry official
  // portraits, so build those ahead of time. Local profiles render on demand.
  return [...leadersByTier('federal'), ...leadersByTier('national'), ...leadersByTier('provincial')].map(leader => ({
    id: leader.id,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const leader = leaderById(id)
  if (!leader) return { title: 'Leader not found', robots: { index: false, follow: true } }
  const name = leader.nameEn ?? leader.name
  return pageMetadata({
    title: `${name}, ${leader.office}`,
    description: leader.nominated
      ? `${name}, ${leader.office} for ${leader.area}. Nominated member of the National Assembly, term ends ${leader.termEnd ?? 'not published'}, source ${leader.sourceLabel}.`
      : `${name}, ${leader.office} for ${leader.area}${leader.party ? `, ${leader.party}` : ''}. Elected in the ${leader.election.toLowerCase()}, source ${leader.sourceLabel}.`,
    path: `/leadership/${leader.id}`,
    image: leader.photo ?? undefined,
    imageAlt: `${name} official portrait`,
  })
}

/** Party page for a short party label, when that grouping has a page. */
function partyHrefForLabel(label: string | null | undefined): string | null {
  if (!label) return null
  const slug = partySlugForLabel(label)
  return partyGroupBySlug(slug) ? `/parties/${slug}` : null
}

function Stat({ label, value, note }: { label: string; value: string; note?: ReactNode }) {
  return (
    <div className="place-stat">
      <p><LocalizedText message={politicalMessage(label)} /></p>
      <strong><LocalizedText message={politicalDisplay(value)} /></strong>
      {note && <small>{note}</small>}
    </div>
  )
}

function factRows(leader: Leader): [string, string][] {
  const rows: [string, string][] = []
  if (leader.nowMpId) rows.push(['Status', 'Seat vacant, holder now in parliament'])
  if (leader.party) {
    rows.push(['Party', leader.partyEn && leader.partyEn !== leader.party ? `${leader.party} (${leader.partyEn})` : leader.party])
  } else if (leader.nominated) {
    rows.push(['Party', 'Nominated, no party'])
  }
  if (leader.symbol) {
    const suffix = leader.office.includes('(Proportional)') ? ' (party symbol)' : ''
    rows.push(['Symbol used', leader.symbolEn ? `${leader.symbol} (${leader.symbolEn})${suffix}` : `${leader.symbol}${suffix}`])
  }
  if (leader.nominated) rows.push(['Nominated', 'Nominated member, no party'])
  if (leader.termEnd) rows.push(['Term ends', leader.termEnd])
  if (leader.dobBs) rows.push(['Born (BS)', leader.dobBs])
  if (leader.bio?.age != null) rows.push(['Age', `${leader.bio.age} years`])
  if (leader.bio?.gender)
    rows.push(['Gender', leader.bio.gender === 'पुरुष' ? 'Male' : leader.bio.gender === 'महिला' ? 'Female' : leader.bio.gender])
  if (leader.bio?.qualification) {
    rows.push([
      'Qualification',
      leader.bio.institution ? `${leader.bio.qualification} (${leader.bio.institution})` : leader.bio.qualification,
    ])
  }
  if (leader.bio?.address) rows.push(['Address on nomination', leader.bio.address])
  if (!leader.nominated) rows.push(['Elected in', leader.election])
  return rows
}

export default async function LeaderProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const leader = leaderById(id)
  if (!leader) notFound()

  const lines = partyLines(leader.party)
  const facts = factRows(leader)
  const mp = leader.nowMpId ? leaderById(leader.nowMpId) : null
  const leftPhrase =
    leader.tier === 'provincial'
      ? `left the provincial assembly seat for ${leader.area}`
      : `left the ${leader.office.toLowerCase()} office of ${leader.area}`
  const former = leader.formerLocalId ? leaderById(leader.formerLocalId) : null
  const districtHref = leader.districtSlug ? `/districts/${leader.districtSlug}` : null
  const palikaHref = districtHref && leader.localSlug ? `${districtHref}/${leader.localSlug}` : null
  const partyHref = leader.nominated ? null : partyHrefForLabel(partyGroupLabel(leader))
  const runnerUpHref = partyHrefForLabel(leader.runnerUp?.party)

  return (
    <main className="content-wrap leader-detail">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/leadership">
          <ArrowLeft size={13} /> <LocalizedText message={politicalMessage("All leaders")} />
        </Link>
        <span>/</span>
        <Link
          href={leader.tier === 'national' ? '/leadership?tier=federal&chamber=na' : `/leadership?tier=${leader.tier}`}
        >
          <LocalizedText message={politicalMessage(TIER_LABEL[leader.tier])} />
        </Link>
        {leader.province && (
          <>
            <span>/</span>
            <Link
              href={
                leader.tier === 'national'
                  ? `/leadership?tier=federal&chamber=na&province=${encodeURIComponent(leader.province)}`
                  : `/leadership?tier=${leader.tier}&province=${encodeURIComponent(leader.province)}`
              }
            >
              {leader.province}
            </Link>
          </>
        )}
        <span>/</span>
        <strong lang="ne">{leader.name}</strong>
      </nav>

      <section className="panel leader-profile">
        {leader.photo ? (
          <LeaderPhotoLightbox
            photo={leader.photo}
            name={leader.nameEn ?? leader.name}
            office={leader.office}
            area={leader.area}
            sourceLabel={leader.sourceLabel}
          />
        ) : (
          <LeaderAvatar leader={leader} size="lg" />
        )}
        <div className="min-w-0">
          <p className="eyebrow">
            <LocalizedText message={politicalMessage(leader.office)} /> · <LocalizedText message={politicalPlace(leader.area, leader.district)} />
            {leader.district && leader.district !== leader.area ? ` · ${leader.district}` : ''}
          </p>
          <h1 lang="ne">{leader.name}</h1>
          {leader.nameEn && leader.nameEn !== leader.name && <p className="text-type-body text-text-secondary [margin:0_0_.6rem]">{leader.nameEn}</p>}
          <div className="leader-profile-tags">
            {leader.party &&
              (partyHref ? (
                <Link href={partyHref} className="rep-party" title={`${leader.party}: open party page`} lang="ne">
                  {lines.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </Link>
              ) : (
                <span className="rep-party" title={leader.party}>
                  {lines.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </span>
              ))}
            <span className="place-tag">
              <Vote size={12} /> {leader.election}
            </span>
            {leader.nominated && <span className="place-tag"><LocalizedText message={politicalMessage("Nominated member")} /></span>}
            {leader.symbol && <span className="place-tag">Symbol: {leader.symbol}</span>}
            {leader.unopposed && <span className="place-tag"><LocalizedText message={politicalMessage("Won unopposed")} /></span>}
            {mp && <span className="place-tag leader-vacant-tag"><LocalizedText message={politicalMessage("Seat vacant · now MP")} /></span>}
            {former && <span className="place-tag">Former {former.office.toLowerCase()}</span>}
          </div>
          <p className="flex flex-wrap [gap:.4rem_1rem] [margin:.85rem_0_0] text-type-support">
            {partyHref && (
              <Link href={partyHref} className="text-button">
                <Flag size={13} /> <LocalizedText message={politicalMessage("Party page")} />
              </Link>
            )}
            {districtHref && (
              <Link href={districtHref} className="text-button">
                <MapPin size={13} /> <LocalizedText message={politicalPlace(leader.district ?? "")} /> <LocalizedText message={politicalMessage("district")} />
              </Link>
            )}
            {palikaHref && (
              <Link href={palikaHref} className="text-button">
                <Landmark size={13} /> <LocalizedText message={politicalPlace(leader.area, leader.district)} /> <LocalizedText message={politicalMessage("council page")} />
              </Link>
            )}
            <a href={leader.sourceUrl} target="_blank" rel="noreferrer" className="text-button">
              {leader.sourceLabel === 'Election Commission of Nepal'
                ? 'Election Commission record'
                : 'Official member record'}{' '}
              <ExternalLink size={13} />
            </a>
          </p>
        </div>
      </section>

      {mp && (
        <section className="panel leader-vacant-bar">
          <Landmark size={20} />
          <div>
            <strong><LocalizedText message={politicalMessage("This seat is vacant.")} /></strong>{' '}
            {leader.name} {leftPhrase} after being elected to the
            House of Representatives in the federal election 2082, for{' '}
            <Link href={`/leadership/${mp.id}`} className="text-button">
              {mp.area}
            </Link>
            . This page keeps the 2079 result for the record.
          </div>
        </section>
      )}

      <section className="place-stats">
        {leader.unopposed ? (
          <Stat label="Result" value="Unopposed" note="no contest" />
        ) : leader.votes != null ? (
          <Stat label="Votes won" value={nf.format(leader.votes)} note={`${leader.candidates} candidates`} />
        ) : (
          <Stat label="Votes won" value="n/a" />
        )}
        {leader.margin != null ? (
          <Stat label="Winning margin" value={nf.format(leader.margin)} note="over the runner-up" />
        ) : leader.unopposed ? (
          <Stat label="Winning margin" value="Unopposed" />
        ) : null}
        {leader.runnerUp?.name ? (
          <Stat
            label="Runner-up"
            value={leader.runnerUp.name}
            note={
              <>
                {leader.runnerUp.party &&
                  (runnerUpHref ? (
                    <Link href={runnerUpHref} className="leader-inline-link">
                      {leader.runnerUp.party}
                    </Link>
                  ) : (
                    leader.runnerUp.party
                  ))}
                {leader.runnerUp.symbol ? ` · ${leader.runnerUp.symbol}` : ''}
                {leader.runnerUp.votes != null ? ` · ${nf.format(leader.runnerUp.votes)} votes` : ''}
              </>
            }
          />
        ) : leader.unopposed ? (
          <Stat label="Runner-up" value="None" note="elected without a contest" />
        ) : null}
        {leader.council ? (
          <Stat label="Council" value={`${leader.council.elected} elected`} note={`${leader.council.candidates} candidates · ${leader.council.wards} wards`} />
        ) : leader.bio?.qualification ? (
          <Stat label="Qualification" value={leader.bio.qualification} note={leader.bio.institution ?? undefined} />
        ) : null}
      </section>

      <div className="place-two">
        <section className="panel">
          <div className="panel-head">
            <h3>
              <Users size={16} /> <LocalizedText message={politicalMessage("About this office")} />
            </h3>
          </div>
          <dl className="[margin:.9rem_0_0] flex flex-col gap-[.55rem]">
            {facts.map(([label, value]) => (
              <div key={label} className="leader-fact">
                <dt><LocalizedText message={politicalMessage(label)} /></dt>
                <dd>
                  {label === 'Party' && partyHref ? (
                    <Link href={partyHref} className="leader-inline-link" title="Open party page">
                      {value}
                    </Link>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
            <div className="leader-fact">
              <dt><LocalizedText message={politicalMessage("Represents")} /></dt>
              <dd>
                <LocalizedText message={politicalPlace(leader.area, leader.district)} />
                {leader.district && leader.district !== leader.area ? ` in ${leader.district} district` : ''}
                {leader.province ? `, ${leader.province} Province` : ''}
              </dd>
            </div>
            {former && (
              <div className="leader-fact">
                <dt>Previously</dt>
                <dd>
                  <LocalizedText message={politicalMessage(former.office)} /> of{' '}
                  <Link href={`/leadership/${former.id}`} className="text-button">
                    {former.area}
                  </Link>{' '}
                  in the local election 2079. That seat is vacant now.
                </dd>
              </div>
            )}
            <div className="leader-fact">
              <dt><LocalizedText message={politicalMessage("Contact")} /></dt>
              <dd>
                {leader.sourceLabel === 'Election Commission of Nepal'
                  ? 'Not published in the commission result feed.'
                  : 'Not published in the member registry.'}{' '}
                Office contact details sit with the{' '}
                {palikaHref ? (
                  <Link href={palikaHref} className="text-button">
                    local unit
                  </Link>
                ) : districtHref ? (
                  <Link href={districtHref} className="text-button">
                    district
                  </Link>
                ) : (
                  'district'
                )}{' '}
                or the secretariat page, and are not guessed here.
              </dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>
              <Vote size={16} /> <LocalizedText message={politicalMessage("Election record")} />
            </h3>
          </div>
          {leader.tier === 'national' ? (
            <div className="leader-record">
              <p>
                <strong>{leader.name}</strong> is a {leader.nominated ? 'nominated member' : 'member'} of the
                National Assembly
                {leader.district
                  ? ` (${leader.district} district${leader.province ? `, ${leader.province} Province` : ''} on the registry record)`
                  : ''}
                , with the term ending {leader.termEnd ?? 'not published in the registry'}. The upper house is
                elected on staggered six-year terms, so members were chosen in different years and the registry
                publishes no vote count or election symbol for them.
              </p>
            </div>
          ) : leader.runnerUp?.name ? (
            <div className="leader-record">
              <p>
                <strong>{leader.name}</strong> won <LocalizedText message={politicalPlace(leader.area, leader.district)} /> with{' '}
                {leader.unopposed ? 'no opposing candidate' : `${nf.format(leader.votes ?? 0)} votes`} against{' '}
                {leader.candidates} candidates. Runner-up <strong>{leader.runnerUp.name}</strong>
                {leader.runnerUp.party && (
                  <>
                    {' '}
                    (
                    {runnerUpHref ? (
                      <Link href={runnerUpHref} className="leader-inline-link">
                        {leader.runnerUp.party}
                      </Link>
                    ) : (
                      leader.runnerUp.party
                    )}
                    )
                  </>
                )}
                {leader.runnerUp.symbol ? ` on the ${leader.runnerUp.symbol} symbol` : ''} took{' '}
                {leader.runnerUp.votes != null ? nf.format(leader.runnerUp.votes) : 'n/a'} votes
                {leader.margin != null ? `, a margin of ${nf.format(leader.margin)}` : ''}.
              </p>
            </div>
          ) : (
            <div className="leader-record">
              <p>
                <strong>{leader.name}</strong> was elected to <LocalizedText message={politicalPlace(leader.area, leader.district)} /> in the {leader.election.toLowerCase()}.
                {leader.unopposed
                  ? ' The seat was uncontested, so the commission records no vote count.'
                  : leader.votes != null
                    ? ` They received ${nf.format(leader.votes)} votes from ${leader.candidates} candidates.`
                    : ''}
              </p>
            </div>
          )}
          {leader.council && (
            <p className="text-type-support leading-[1.6] text-text-secondary mt-[.6rem]">
              The full council returned {leader.council.elected} elected members from {leader.council.candidates}{' '}
              candidates across {leader.council.wards} wards.
            </p>
          )}
          <p className="rep-note">
            <LocalizedText message={politicalMessage("Source:")} /> {leader.sourceLabel}, {leader.election.toLowerCase()}.{' '}
            <a href={leader.sourceUrl} target="_blank" rel="noreferrer" className="text-button">
              {leader.sourceLabel === 'Election Commission of Nepal' ? 'ECN result portal' : 'Source record'}{' '}
              <ExternalLink size={12} />
            </a>
          </p>
        </section>
      </div>
    </main>
  )
}
