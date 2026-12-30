'use client'

import { LocalizedText } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace } from '@/lib/political-locale'

// Leader panels for the place pages.
//
// These used to import `lib/leadership` directly, which statically pulls in
// every election file — including the 11.6 MB local-election dataset — so all
// 831 province, district and palika pages shipped it to the browser even when
// nobody opened the fold. The panels now render only the summary, and ask
// `/api/leaders` for that one place the first time a reader opens it.
//
// Nothing here imports a data module at runtime: only the feed types, which
// are erased. Keep it that way, or the bundle saving disappears.


import Link from 'next/link'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, Landmark, Vote } from 'lucide-react'
import type { FeedPerson, LeaderChip, PalikaLeadersFeed, PlaceLeadersFeed } from '@/lib/leader-feed'

const nf = new Intl.NumberFormat('en-IN')
const plural = (count: number | null | undefined) => (count === 1 ? 'candidate' : 'candidates')

type FeedState = 'idle' | 'loading' | 'ready' | 'error'

/** Fetch once, on first open. Reopening the fold never refetches. */
function useLeaderFeed<T>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [state, setState] = useState<FeedState>('idle')
  const started = useRef(false)
  const load = useCallback(() => {
    if (started.current) return
    started.current = true
    setState('loading')
    fetch(url)
      .then(response => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json() as Promise<T>
      })
      .then(json => {
        setData(json)
        setState('ready')
      })
      .catch(() => setState('error'))
  }, [url])
  return { data, state, load }
}

function FeedError({ what }: { what: string }) {
  return (
    <p className="rep-note">
      <LocalizedText message={politicalMessage("Could not load")} /> {what}. The full lists are in the{' '}
      <Link href="/leadership" className="text-button">leadership directory</Link>.
    </p>
  )
}

/**
 * Shaped placeholders, so the fold has something to show while the feed
 * lands on a slow connection instead of an empty box. They mirror the real
 * rows and chips closely enough that the swap does not jump.
 */
function CouncilSkeleton() {
  return (
    <div className="rep-list" aria-busy="true" aria-label="Loading council record">
      {[0, 1].map(row => (
        <div key={row} className="rep-row">
          <div className="rep-seat">
            <span className="sk" style={{ width: 84, height: 10 }} />
            <span className="sk" style={{ width: 52, height: 8, marginTop: 3 }} />
          </div>
          <div className="rep-person">
            <span className="sk" style={{ width: '58%', maxWidth: 168, height: 12 }} />
            <span className="sk" style={{ width: '40%', maxWidth: 120, height: 9 }} />
            <span className="sk" style={{ width: 68, height: 9 }} />
          </div>
          <div className="rep-votes">
            <span className="sk" style={{ width: 46, height: 12 }} />
            <span className="sk" style={{ width: 30, height: 8 }} />
          </div>
          <div className="rep-runner">
            <span className="sk" style={{ width: '70%', maxWidth: 140, height: 9 }} />
            <span className="sk" style={{ width: 76, height: 9 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function TallySkeleton() {
  return (
    <div className="rep-tally" aria-hidden="true">
      {[74, 96, 112].map(width => (
        <span key={width} className="sk" style={{ width, height: 22, borderRadius: 999 }} />
      ))}
    </div>
  )
}

function PreviewSkeleton() {
  return (
    <div aria-hidden="true" style={{ marginTop: '.9rem' }}>
      <span className="sk" style={{ width: 190, height: 11 }} />
      <div className="rep-grid">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <div key={i} className="rep-chip">
            <span className="sk" style={{ width: '52%', height: 8 }} />
            <span className="sk" style={{ width: '82%', height: 12, marginTop: 2 }} />
            <span className="sk" style={{ width: '64%', height: 9 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

function LeadersSkeleton({ tally = true }: { tally?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading leaders">
      {tally && (
        <>
          <span className="sk" style={{ width: 158, height: 11, marginTop: '.9rem' }} />
          <TallySkeleton />
        </>
      )}
      <PreviewSkeleton />
      <PreviewSkeleton />
    </div>
  )
}

function PartyBadge({ lines }: { lines: string[] }) {
  if (!lines.length) return null
  return (
    <span className="rep-party" lang="ne">
      {lines.map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </span>
  )
}

function VoteCount({ person }: { person: FeedPerson }) {
  if (person.unopposed) {
    return (
      <div className="rep-votes">
        <b><LocalizedText message={politicalMessage("Unopposed")} /></b>
        <small><LocalizedText message={politicalMessage("no contest")} /></small>
      </div>
    )
  }
  return (
    <div className="rep-votes">
      <b>{person.votes != null ? nf.format(person.votes) : 'n/a'}</b>
      <small><LocalizedText message={politicalMessage("votes")} /></small>
    </div>
  )
}

function PersonLink({ person }: { person: { id: string; nameNe: string | null; name: string | null } }) {
  return (
    <Link href={`/leadership/${person.id}`} className="rep-name-link">
      <strong lang={person.nameNe ? 'ne' : undefined}>{person.nameNe || person.name || 'n/a'}</strong>
    </Link>
  )
}

function CommitteeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rep-committee-row">
      <span>{label}</span>
      <p>{children}</p>
    </div>
  )
}

function NoRecord() {
  return <span className="text-type-label italic text-text-tertiary"><LocalizedText message={politicalMessage("no record")} /></span>
}

function PartyNote({ party }: { party: string | null }) {
  return party ? <span className="rep-committee-party"> · {party}</span> : null
}

/** Chip shown when a local office-holder left for parliament. */
function VacantBadge({ leaderId, vacant }: { leaderId: string; vacant: Record<string, string> }) {
  const mpId = vacant[leaderId]
  if (!mpId) return null
  return (
    <Link href={`/leadership/${mpId}`} className="inline-flex items-center w-fit text-type-caption font-bold tracking-[.02em] text-accent bg-accent-light [border:1px_solid_var(--accent)] rounded-full [padding:.14rem_.55rem] mt-[.25rem] no-underline" title="Now a member of parliament">
      <LocalizedText message={politicalMessage("Seat vacant · now MP")} />
    </Link>
  )
}

/** One local unit: mayor/chair, deputy, ward chairpersons and council size. */
export function LocalLeadershipCard({
  district,
  palika,
  name,
}: {
  district: string
  palika: string
  name: string
}) {
  const [opened, setOpened] = useState(false)
  const feed = useLeaderFeed<PalikaLeadersFeed>(
    `/api/leaders?scope=palika&district=${encodeURIComponent(district)}&palika=${encodeURIComponent(palika)}`,
  )
  const record = feed.data?.record ?? null
  const vacant = feed.data?.vacant ?? {}

  const membersByWard = new Map<number, FeedPerson[]>()
  for (const member of record?.wardMembers ?? []) {
    if (member.ward == null) continue
    const list = membersByWard.get(member.ward) ?? []
    list.push(member)
    membersByWard.set(member.ward, list)
  }

  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) {
          setOpened(true)
          feed.load()
        }
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Vote size={16} /> <LocalizedText message={politicalMessage("Leaders from")} /> {name}
          </h3>
          <span className="place-tag"><LocalizedText message={politicalMessage("Local election 2079 BS")} /></span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      {opened && feed.state === 'loading' && <CouncilSkeleton />}
      {opened && feed.state === 'error' && <FeedError what="this council" />}

      {opened && feed.state === 'ready' && !record?.head && (
        <p className="rep-note"><LocalizedText message={politicalMessage("No elected council record on file for this local unit.")} /></p>
      )}

      {opened && feed.state === 'ready' && record?.head && (
        <>
          <div className="rep-list">
            <article className="rep-row">
              <div className="rep-seat">
                <span>{record.head.office}</span>
                <small>{record.wards} <LocalizedText message={politicalMessage("wards")} /></small>
              </div>
              <div className="rep-person">
                <Link href={`/leadership/${record.head.id}`} className="rep-name-link">
                  <strong lang={record.head.nameNe ? 'ne' : undefined}>{record.head.nameNe || record.head.name || 'n/a'}</strong>
                </Link>
                {record.head.name && <small>{record.head.name}</small>}
                <PartyBadge lines={record.head.partyLines} />
                <VacantBadge leaderId={record.head.id} vacant={vacant} />
              </div>
              <VoteCount person={record.head} />
              <div className="rep-runner">
                {record.head.runnerUp?.[0] ? (
                  <>
                    <span><LocalizedText message={politicalMessage("Runner-up:")} /> <span lang={record.head.runnerUp[0].nameNe ? 'ne' : undefined}>{record.head.runnerUp[0].nameNe || record.head.runnerUp[0].name}</span></span>
                    <small>{record.head.runnerUp[0].party}</small>
                  </>
                ) : (
                  <span>{record.head.candidates} {plural(record.head.candidates)}</span>
                )}
              </div>
            </article>

            {record.deputy && (
              <article className="rep-row">
                <div className="rep-seat">
                  <span>{record.deputy.office}</span>
                  <small>{record.deputy.candidates} {plural(record.deputy.candidates)}</small>
                </div>
                <div className="rep-person">
                  <Link href={`/leadership/${record.deputy.id}`} className="rep-name-link">
                    <strong lang={record.deputy.nameNe ? 'ne' : undefined}>{record.deputy.nameNe || record.deputy.name || 'n/a'}</strong>
                  </Link>
                  {record.deputy.name && <small>{record.deputy.name}</small>}
                  <PartyBadge lines={record.deputy.partyLines} />
                  <VacantBadge leaderId={record.deputy.id} vacant={vacant} />
                </div>
                <VoteCount person={record.deputy} />
                <div className="rep-runner">
                  <span>{record.elected} of {record.candidates} <LocalizedText message={politicalMessage("candidates elected")} /></span>
                </div>
              </article>
            )}
          </div>

          {record.wardChairs.length > 0 && (
            <details className="place-fold place-fold-inner">
              <summary>
                <span className="place-fold-title place-fold-title-sm">
                  Ward committees ({record.wardChairs.length} wards)
                </span>
                <ChevronDown size={14} className="place-fold-chevron" />
              </summary>
              <div className="grid grid-cols-[repeat(auto-fill,_minmax(300px,_1fr))] gap-[.5rem]">
                {record.wardChairs.map(chair => {
                  const members = membersByWard.get(chair.ward ?? -1) ?? []
                  const open = members.filter(m => m.post === 'member')
                  const female = members.find(m => m.post === 'female')
                  const dalitFemale = members.find(m => m.post === 'dalitFemale')
                  return (
                    <article key={chair.id} className="bg-sunken [border:1px_solid_var(--border-light)] rounded-[var(--radius-md)] [padding:.6rem_.75rem_.45rem]">
                      <div className="flex items-center justify-between gap-[.5rem] text-type-caption font-bold tracking-[.05em] uppercase text-text pb-[.4rem]">
                        <span><LocalizedText message={politicalMessage("Ward")} /> {chair.ward ?? '?'}</span>
                        {vacant[chair.id] && <span className="text-type-caption font-bold text-accent"><LocalizedText message={politicalMessage("Chair seat vacant")} /></span>}
                      </div>
                      <CommitteeRow label="Chairperson">
                        <PersonLink person={chair} />
                        <PartyNote party={chair.partyShort} />
                        {chair.unopposed && <span className="rep-committee-party"> · unopposed</span>}
                      </CommitteeRow>
                      <CommitteeRow label="Members">
                        {open.length ? (
                          open.map((member, i) => (
                            <span key={member.id}>
                              {i > 0 && ' · '}
                              <PersonLink person={member} />
                            </span>
                          ))
                        ) : (
                          <NoRecord />
                        )}
                      </CommitteeRow>
                      <CommitteeRow label="Female member">
                        {female ? (
                          <>
                            <PersonLink person={female} />
                            <PartyNote party={female.partyShort} />
                          </>
                        ) : (
                          <NoRecord />
                        )}
                      </CommitteeRow>
                      <CommitteeRow label="Dalit female">
                        {dalitFemale ? (
                          <>
                            <PersonLink person={dalitFemale} />
                            <PartyNote party={dalitFemale.partyShort} />
                          </>
                        ) : (
                          <NoRecord />
                        )}
                      </CommitteeRow>
                    </article>
                  )
                })}
              </div>
            </details>
          )}

          <p className="rep-note">
            {name} council: {record.elected} elected of {record.candidates} candidates, {record.wards} wards.
            Ward committees list the chairperson, two members, the female member and the dalit female member
            where the commission records them. Source: Election Commission of Nepal, local election 2079 BS
            (2022). Office-holders who moved to parliament after 2082 are marked seat vacant; by-elections and
            other later changes are not reflected.
          </p>
        </>
      )}
    </details>
  )
}

function PreviewChip({ chip }: { chip: LeaderChip }) {
  return (
    <Link href={`/leadership/${chip.id}`} className="rep-chip">
      {chip.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="w-full h-[120px] object-cover object-top rounded-[6px] [border:1px_solid_var(--border-light)] mb-[.35rem] bg-sunken" src={chip.photo} alt="" loading="lazy" width={140} height={170} />
      )}
      <span className="text-type-caption font-bold tracking-[.04em] uppercase text-text-tertiary">{chip.area}</span>
      <strong>{chip.name}</strong>
      <small>
        {chip.party}
        {chip.tier === 'local' ? ` · ${chip.office}` : ''}
      </small>
      {chip.votes != null && <small>{nf.format(chip.votes)} votes</small>}
      {chip.nowMpId && <small><LocalizedText message={politicalMessage("Seat vacant")} /></small>}
    </Link>
  )
}

function PreviewSection({
  title,
  href,
  moreLabel,
  leaders,
}: {
  title: string
  href: string
  moreLabel: string
  leaders: LeaderChip[]
}) {
  if (!leaders.length) return null
  return (
    <>
      <div className="rep-subhead-row">
        <h4 className="rep-subhead"><LocalizedText message={politicalMessage(title)} /></h4>
        <Link href={href} className="text-button rep-more" aria-label={moreLabel}>
          <LocalizedText message={politicalMessage("See more")} /> <ArrowRight size={13} />
        </Link>
      </div>
      <div className="rep-grid">
        {leaders.map(chip => (
          <PreviewChip key={chip.id} chip={chip} />
        ))}
      </div>
    </>
  )
}

/** Province page: House seat tally, plus a short vote-ordered preview of leaders at each tier. */
export function ProvinceLeadership({ province }: { province: string }) {
  const [opened, setOpened] = useState(false)
  const feed = useLeaderFeed<PlaceLeadersFeed>(
    `/api/leaders?scope=province&province=${encodeURIComponent(province)}`,
  )
  const encodedProvince = encodeURIComponent(province)

  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) {
          setOpened(true)
          feed.load()
        }
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Landmark size={16} /> <LocalizedText message={politicalMessage("Leaders from")} /> {province}
          </h3>
          <span className="place-tag"><LocalizedText message={politicalMessage("Federal 2082 · Provincial/local 2079")} /></span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      {opened && feed.state === 'loading' && <LeadersSkeleton />}
      {opened && feed.state === 'error' && <FeedError what="leaders" />}

      {opened && feed.state === 'ready' && feed.data && (
        <>
          <h4 className="rep-subhead"><LocalizedText message={politicalMessage("House seats by party (2082)")} /></h4>
          <div className="rep-tally">
            {feed.data.tally.map(([party, count]) => (
              <span key={party} className="rep-tally-item">
                <b>{count}</b> {party}
              </span>
            ))}
          </div>

          <PreviewSection
            title="House of Representatives"
            href={`/leadership?tier=federal&chamber=hor&province=${encodedProvince}&sort=votes`}
            moreLabel={`See more House members from ${province}`}
            leaders={feed.data.previews.federal.leaders}
          />
          <PreviewSection
            title="Provincial assembly"
            href={`/leadership?tier=provincial&province=${encodedProvince}&sort=votes`}
            moreLabel={`See more provincial assembly members from ${province}`}
            leaders={feed.data.previews.provincial.leaders}
          />
          <PreviewSection
            title="Local leaders"
            href={`/leadership?tier=local&province=${encodedProvince}&sort=votes`}
            moreLabel={`See more local leaders from ${province}`}
            leaders={feed.data.previews.local.leaders}
          />

          <p className="rep-note">
            A short preview from each tier, listed in vote order within the tier. Proportional members have no
            individual vote count in the source, so they do not appear in these previews and are included in the
            full lists linked above. Federal members as of the federal election 2082 BS; provincial and local
            members are from the 2079 BS elections, the current assemblies and councils. Elected members only.
            Constituency members: Election Commission of Nepal. Proportional members come from the Federal
            Parliament member registry (House) and the published assembly member lists (provinces), because the
            commission publishes proportional party votes but no elected proportional names.
          </p>
        </>
      )}
    </details>
  )
}

/** District page: House seat tally, plus a short vote-ordered preview of leaders at each tier. */
export function DistrictLeadersPanel({
  districtSlug,
  districtName,
  provinceName,
}: {
  districtSlug: string
  districtName: string
  provinceName: string
}) {
  const [opened, setOpened] = useState(false)
  const feed = useLeaderFeed<PlaceLeadersFeed>(
    `/api/leaders?scope=district&district=${encodeURIComponent(districtSlug)}`,
  )
  const encodedProvince = encodeURIComponent(provinceName)
  const encodedDistrict = encodeURIComponent(districtName)

  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) {
          setOpened(true)
          feed.load()
        }
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Landmark size={16} /> <LocalizedText message={politicalMessage("Leaders from")} /> {districtName}
          </h3>
          <span className="place-tag"><LocalizedText message={politicalMessage("Federal 2082 · Provincial/local 2079")} /></span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      {opened && feed.state === 'loading' && <LeadersSkeleton />}
      {opened && feed.state === 'error' && <FeedError what="leaders" />}

      {opened && feed.state === 'ready' && feed.data && (
        <>
          {feed.data.seats > 1 && (
            <>
              <h4 className="rep-subhead"><LocalizedText message={politicalMessage("House seats by party (2082)")} /></h4>
              <div className="rep-tally">
                {feed.data.tally.map(([party, count]) => (
                  <span key={party} className="rep-tally-item">
                    <b>{count}</b> {party}
                  </span>
                ))}
              </div>
            </>
          )}

          <PreviewSection
            title="House of Representatives"
            href={`/leadership?tier=federal&chamber=hor&province=${encodedProvince}&q=${encodedDistrict}&sort=votes`}
            moreLabel={`See more House members from ${districtName}`}
            leaders={feed.data.previews.federal.leaders}
          />
          <PreviewSection
            title="Provincial assembly"
            href={`/leadership?tier=provincial&province=${encodedProvince}&q=${encodedDistrict}&sort=votes`}
            moreLabel={`See more provincial assembly members from ${districtName}`}
            leaders={feed.data.previews.provincial.leaders}
          />
          <PreviewSection
            title="Local leaders"
            href={`/leadership?tier=local&province=${encodedProvince}&q=${encodedDistrict}&sort=votes`}
            moreLabel={`See more local leaders from ${districtName}`}
            leaders={feed.data.previews.local.leaders}
          />

          <p className="rep-note">
            A short preview from each tier, listed in vote order within the tier. Proportional members have no
            individual vote count in the source, so they do not appear in these previews and are included in the
            full lists linked above. Federal members as of the federal election 2082 BS; provincial and local
            members are from the 2079 BS elections, the current assemblies and councils. Elected members only.
            Constituency members: Election Commission of Nepal. Proportional members come from the Federal
            Parliament member registry (House) and the published assembly member lists (provinces), because the
            commission publishes proportional party votes but no elected proportional names.
          </p>
        </>
      )}
    </details>
  )
}
