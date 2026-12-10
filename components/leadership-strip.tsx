import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, Landmark, Vote } from 'lucide-react'
import {
  leaderById,
  leadersByTier,
  movedToParliament,
  partyLines,
  partyShort,
  provinceSeatTally,
  sortLeaders,
  type HorConstituency,
  type Leader,
  type LeaderTier,
  type LocalLeadership,
  type LocalPerson,
  type WardMember,
} from '@/lib/leadership'

const nf = new Intl.NumberFormat('en-IN')
const plural = (count: number | null | undefined) => (count === 1 ? 'candidate' : 'candidates')

function PartyBadge({ party }: { party: string | null }) {
  if (!party) return null
  return (
    <span className="rep-party" title={party}>
      {partyLines(party).map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </span>
  )
}

function VoteCount({ person }: { person: LocalPerson }) {
  if (person.unopposed) {
    return (
      <div className="rep-votes">
        <b>Unopposed</b>
        <small>no contest</small>
      </div>
    )
  }
  return (
    <div className="rep-votes">
      <b>{person.votes != null ? nf.format(person.votes) : 'n/a'}</b>
      <small>votes</small>
    </div>
  )
}

function PersonLink({ person }: { person: { id: string; nameNe: string | null; name: string | null } }) {
  return (
    <Link href={`/leadership/${person.id}`} className="rep-name-link">
      <strong>{person.nameNe || person.name || 'n/a'}</strong>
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
  return <span className="rep-committee-empty">no record</span>
}

function PartyNote({ party }: { party: string | null }) {
  return party ? <span className="rep-committee-party"> · {partyShort(party)}</span> : null
}

/** Chip shown when a local office-holder left for parliament. */
function VacantBadge({ leaderId }: { leaderId: string }) {
  const mpId = movedToParliament(leaderId)
  if (!mpId) return null
  const mp = leaderById(mpId)
  return (
    <Link href={`/leadership/${mpId}`} className="rep-vacant" title={mp ? `Now MP for ${mp.area}` : undefined}>
      Seat vacant · now MP
    </Link>
  )
}

/** One local unit: mayor/chair, deputy, ward chairpersons and council size. */
export function LocalLeadershipCard({ record, name }: { record: LocalLeadership | null; name: string }) {
  // Like the province and district panels, the body renders only after the
  // fold is first opened, so a plain palika page view stays light.
  const [opened, setOpened] = useState(false)
  if (!record?.head) return null
  const { head, deputy } = record
  const membersByWard = new Map<number, WardMember[]>()
  for (const member of record.wardMembers ?? []) {
    if (member.ward == null) continue
    const list = membersByWard.get(member.ward) ?? []
    list.push(member)
    membersByWard.set(member.ward, list)
  }
  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) setOpened(true)
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Vote size={16} /> Leaders from {name}
          </h3>
          <span className="place-tag">Local election 2079 BS</span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      {opened && (
        <>

      <div className="rep-list">
        <article className="rep-row">
          <div className="rep-seat">
            <span>{head.office}</span>
            <small>{record.wards} wards</small>
          </div>
          <div className="rep-person">
            <Link href={`/leadership/${head.id}`} className="rep-name-link">
              <strong>{head.nameNe || head.name || 'n/a'}</strong>
            </Link>
            {head.name && <small>{head.name}</small>}
            <PartyBadge party={head.party} />
            <VacantBadge leaderId={head.id} />
          </div>
          <VoteCount person={head} />
          <div className="rep-runner">
            {head.runnerUp[0] ? (
              <>
                <span>Runner-up: {head.runnerUp[0].nameNe || head.runnerUp[0].name}</span>
                <small>{partyShort(head.runnerUp[0].party)}</small>
              </>
            ) : (
              <span>{head.candidates} {plural(head.candidates)}</span>
            )}
          </div>
        </article>

        {deputy && (
          <article className="rep-row">
            <div className="rep-seat">
              <span>{deputy.office}</span>
              <small>{deputy.candidates} {plural(deputy.candidates)}</small>
            </div>
            <div className="rep-person">
              <Link href={`/leadership/${deputy.id}`} className="rep-name-link">
                <strong>{deputy.nameNe || deputy.name || 'n/a'}</strong>
              </Link>
              {deputy.name && <small>{deputy.name}</small>}
              <PartyBadge party={deputy.party} />
              <VacantBadge leaderId={deputy.id} />
            </div>
            <VoteCount person={deputy} />
            <div className="rep-runner">
              <span>{record.elected} of {record.candidates} candidates elected</span>
            </div>
          </article>
        )}
      </div>

      {record.wardChairs?.length > 0 && (
        <details className="place-fold place-fold-inner">
          <summary>
            <span className="place-fold-title place-fold-title-sm">Ward committees ({record.wardChairs.length} wards)</span>
            <ChevronDown size={14} className="place-fold-chevron" />
          </summary>
          <div className="rep-ward-committees">
            {record.wardChairs.map(chair => {
              const members = membersByWard.get(chair.ward ?? -1) ?? []
              const open = members.filter(m => m.post === 'member')
              const female = members.find(m => m.post === 'female')
              const dalitFemale = members.find(m => m.post === 'dalitFemale')
              return (
                <article key={chair.id} className="rep-committee">
                  <div className="rep-committee-head">
                    <span>Ward {chair.ward ?? '?'}</span>
                    {movedToParliament(chair.id) && <span className="rep-ward-vacant">Chair seat vacant</span>}
                  </div>
                  <CommitteeRow label="Chairperson">
                    <PersonLink person={chair} />
                    <PartyNote party={chair.party} />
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
                        <PartyNote party={female.party} />
                      </>
                    ) : (
                      <NoRecord />
                    )}
                  </CommitteeRow>
                  <CommitteeRow label="Dalit female">
                    {dalitFemale ? (
                      <>
                        <PersonLink person={dalitFemale} />
                        <PartyNote party={dalitFemale.party} />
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
        {name} council: {record.elected} elected of {record.candidates} candidates, {record.wards} wards. Ward
        committees list the chairperson, two members, the female member and the dalit female member where the
        commission records them. Source:
        Election Commission of Nepal, local election 2079 BS (2022). Office-holders who moved to parliament after
        2082 are marked seat vacant; by-elections and other later changes are not reflected.
      </p>
        </>
      )}
    </details>
  )
}

/** Short province preview size per tier. */
const PROVINCE_PREVIEW_LIMIT = 6

/**
 * Leaders of one tier in one province who carry an individual vote count,
 * in vote order. Proportional members have no individual votes in the
 * source, so they are not picked here; they remain in the full lists that
 * the "See more" links open.
 */
function tierVotePreview(tier: LeaderTier, inPlace: (leader: Leader) => boolean) {
  const inPlaceList = leadersByTier(tier).filter(inPlace)
  const voted = inPlaceList.filter(leader => leader.votes != null && leader.votes > 0 && !leader.unopposed)
  return {
    total: inPlaceList.length,
    leaders: sortLeaders(voted, 'votes').slice(0, PROVINCE_PREVIEW_LIMIT),
  }
}

function provinceVotePreview(tier: LeaderTier, province: string) {
  return tierVotePreview(tier, leader => leader.province === province)
}

function districtVotePreview(tier: LeaderTier, district: string) {
  return tierVotePreview(tier, leader => leader.district === district)
}

function PreviewChip({ leader }: { leader: Leader }) {
  return (
    <Link href={`/leadership/${leader.id}`} className="rep-chip">
      {leader.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="rep-chip-photo" src={leader.photo} alt="" loading="lazy" width={140} height={170} />
      )}
      <span className="rep-chip-seat">{leader.area}</span>
      <strong>{leader.name}</strong>
      <small>
        {partyShort(leader.party)}
        {leader.tier === 'local' ? ` · ${leader.office}` : ''}
      </small>
      {leader.votes != null && <small>{nf.format(leader.votes)} votes</small>}
      {leader.nowMpId && <small>Seat vacant</small>}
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
  leaders: Leader[]
}) {
  if (!leaders.length) return null
  return (
    <>
      <div className="rep-subhead-row">
        <h4 className="rep-subhead">{title}</h4>
        <Link href={href} className="text-button rep-more" aria-label={moreLabel}>
          See more <ArrowRight size={13} />
        </Link>
      </div>
      <div className="rep-grid">
        {leaders.map(leader => (
          <PreviewChip key={leader.id} leader={leader} />
        ))}
      </div>
    </>
  )
}

/** Province page: House seat tally, plus a short vote-ordered preview of leaders at each tier. */
export function ProvinceLeadership({ rows, province }: { rows: HorConstituency[]; province: string }) {
  // The previews are computed only when the fold is first opened: a plain
  // province page view never pays for filtering and sorting the local tier.
  // Once computed they stay mounted, so closing and reopening is free.
  const [opened, setOpened] = useState(false)
  const previews = useMemo(
    () =>
      opened
        ? {
            federal: provinceVotePreview('federal', province),
            provincial: provinceVotePreview('provincial', province),
            local: provinceVotePreview('local', province),
          }
        : null,
    [opened, province],
  )
  if (!rows.length) return null
  const tally = provinceSeatTally(rows)
  const encodedProvince = encodeURIComponent(province)

  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) setOpened(true)
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Landmark size={16} /> Leaders from {province}
          </h3>
          <span className="place-tag">Federal 2082 · Provincial/local 2079</span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      <h4 className="rep-subhead">House seats by party (2082)</h4>
      <div className="rep-tally">
        {tally.map(([party, count]) => (
          <span key={party} className="rep-tally-item">
            <b>{count}</b> {party}
          </span>
        ))}
      </div>

      <PreviewSection
        title="House of Representatives"
        href={`/leadership?tier=federal&chamber=hor&province=${encodedProvince}&sort=votes`}
        moreLabel={`See more House members from ${province}`}
        leaders={previews?.federal.leaders ?? []}
      />
      <PreviewSection
        title="Provincial assembly"
        href={`/leadership?tier=provincial&province=${encodedProvince}&sort=votes`}
        moreLabel={`See more provincial assembly members from ${province}`}
        leaders={previews?.provincial.leaders ?? []}
      />
      <PreviewSection
        title="Local leaders"
        href={`/leadership?tier=local&province=${encodedProvince}&sort=votes`}
        moreLabel={`See more local leaders from ${province}`}
        leaders={previews?.local.leaders ?? []}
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
    </details>
  )
}

/** District page: House seat tally, plus a short vote-ordered preview of leaders at each tier. */
export function DistrictLeadersPanel({
  rows,
  districtName,
  provinceName,
}: {
  rows: HorConstituency[]
  districtName: string
  provinceName: string
}) {
  // Same lazy-on-first-open behaviour as the province panel.
  const [opened, setOpened] = useState(false)
  const previews = useMemo(
    () =>
      opened
        ? {
            federal: districtVotePreview('federal', districtName),
            provincial: districtVotePreview('provincial', districtName),
            local: districtVotePreview('local', districtName),
          }
        : null,
    [opened, districtName],
  )
  if (!rows.length) return null
  const tally = provinceSeatTally(rows)
  const encodedProvince = encodeURIComponent(provinceName)
  const encodedDistrict = encodeURIComponent(districtName)

  return (
    <details
      className="panel rep-panel place-fold"
      onToggle={event => {
        if (event.currentTarget.open) setOpened(true)
      }}
    >
      <summary>
        <div className="panel-head">
          <h3>
            <Landmark size={16} /> Leaders from {districtName}
          </h3>
          <span className="place-tag">Federal 2082 · Provincial/local 2079</span>
        </div>
        <ChevronDown size={15} className="place-fold-chevron" />
      </summary>

      {rows.length > 1 && (
        <>
          <h4 className="rep-subhead">House seats by party (2082)</h4>
          <div className="rep-tally">
            {tally.map(([party, count]) => (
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
        leaders={previews?.federal.leaders ?? []}
      />
      <PreviewSection
        title="Provincial assembly"
        href={`/leadership?tier=provincial&province=${encodedProvince}&q=${encodedDistrict}&sort=votes`}
        moreLabel={`See more provincial assembly members from ${districtName}`}
        leaders={previews?.provincial.leaders ?? []}
      />
      <PreviewSection
        title="Local leaders"
        href={`/leadership?tier=local&province=${encodedProvince}&q=${encodedDistrict}&sort=votes`}
        moreLabel={`See more local leaders from ${districtName}`}
        leaders={previews?.local.leaders ?? []}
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
    </details>
  )
}
