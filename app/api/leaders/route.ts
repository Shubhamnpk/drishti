import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { DISTRICTS, PROVINCES } from '@/lib/geo-constants'
import {
  horForDistrict,
  horForProvince,
  leadersByTier,
  localLeadership,
  movedToParliament,
  partyLines,
  partyShort,
  provinceSeatTally,
  sortLeaders,
  type Leader,
  type LeaderTier,
  type LocalLeadership,
  type LocalPerson,
} from '@/lib/leadership'
import type {
  FeedLeadership,
  FeedPerson,
  LeaderChip,
  PalikaLeadersFeed,
  PlaceLeadersFeed,
  TierPreview,
} from '@/lib/leader-feed'

/**
 * Leader data for one place, fetched by the place pages only when a reader
 * opens the leaders fold. See `lib/leader-feed.ts` for why this route exists:
 * the place pages must not import `lib/leadership` themselves, because that
 * would ship the 11.6 MB local-election dataset to every visitor.
 *
 *   /api/leaders?scope=palika&district=Achham&palika=kamal-bazar
 *   /api/leaders?scope=district&district=achham
 *   /api/leaders?scope=province&province=Bagmati
 *
 * Everything the markup needs is prepared here — party labels shortened and
 * split, previews ordered by vote, seat tallies counted — so the client
 * component needs no runtime import from `lib/leadership`.
 */

/** Same preview size the panels used before they fetched. */
const PREVIEW_LIMIT = 6

const withPartyLines = <T extends LocalPerson & { id: string }>(
  person: T | null | undefined,
): FeedPerson | null =>
  person
    ? ({ ...person, partyLines: partyLines(person.party), partyShort: partyShort(person.party) } as FeedPerson)
    : null

const feedRecord = (record: LocalLeadership | null): FeedLeadership | null =>
  record
    ? {
        ...record,
        head: withPartyLines(record.head) as FeedPerson | null,
        deputy: withPartyLines(record.deputy) as FeedPerson | null,
        wardChairs: record.wardChairs.map(chair => withPartyLines(chair) as FeedPerson),
        wardMembers: record.wardMembers.map(member => withPartyLines(member) as FeedPerson),
      }
    : null

const chip = (leader: Leader): LeaderChip => ({
  id: leader.id,
  area: leader.area,
  name: leader.name,
  party: partyShort(leader.party),
  tier: leader.tier,
  office: leader.office ?? null,
  votes: leader.votes ?? null,
  nowMpId: leader.nowMpId ?? null,
  photo: leader.photo ?? null,
})

/**
 * Members of one tier in one place who carry an individual vote count, in vote
 * order. Proportional members have no individual votes in the source, so they
 * are not picked here; the "See more" links open the full lists.
 */
function preview(tier: LeaderTier, inPlace: (leader: Leader) => boolean): TierPreview {
  const list = leadersByTier(tier).filter(inPlace)
  const voted = list.filter(leader => leader.votes != null && leader.votes > 0 && !leader.unopposed)
  return { total: list.length, leaders: sortLeaders(voted, 'votes').slice(0, PREVIEW_LIMIT).map(chip) }
}

/** Every local id in a council record that has since moved to the House. */
function vacantSeats(record: LocalLeadership | null): Record<string, string> {
  const vacant: Record<string, string> = {}
  if (!record) return vacant
  const ids = [
    ...(record.head ? [record.head.id] : []),
    ...(record.deputy ? [record.deputy.id] : []),
    ...record.wardChairs.map(chair => chair.id),
    ...record.wardMembers.map(member => member.id),
  ]
  for (const id of ids) {
    const mpId = movedToParliament(id)
    if (mpId) vacant[id] = mpId
  }
  return vacant
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const scope = params.get('scope') ?? 'district'
  const headers = cdnCache(86400)

  if (scope === 'palika') {
    const districtName = params.get('district')?.trim()
    const palikaSlug = params.get('palika')?.trim()
    if (!districtName || !palikaSlug) {
      return NextResponse.json({ error: 'district and palika required' }, { status: 400 })
    }
    const record = localLeadership(districtName, palikaSlug)
    const payload: PalikaLeadersFeed = { record: feedRecord(record), vacant: vacantSeats(record) }
    return NextResponse.json(payload, { headers })
  }

  if (scope === 'district') {
    const slug = params.get('district')?.trim()
    const district = DISTRICTS.find(item => item.slug === slug)
    if (!district) return NextResponse.json({ error: 'unknown district' }, { status: 404 })
    const rows = horForDistrict(district.slug)
    const payload: PlaceLeadersFeed = {
      seats: rows.length,
      tally: provinceSeatTally(rows),
      previews: {
        federal: preview('federal', leader => leader.district === district.name),
        provincial: preview('provincial', leader => leader.district === district.name),
        local: preview('local', leader => leader.district === district.name),
      },
    }
    return NextResponse.json(payload, { headers })
  }

  if (scope === 'province') {
    const key = params.get('province')?.trim() ?? ''
    const match = PROVINCES.find(item => item.name === key || item.slug === key)
    const provinceName = match?.name ?? key
    if (!provinceName) return NextResponse.json({ error: 'unknown province' }, { status: 404 })
    const rows = horForProvince(provinceName)
    const payload: PlaceLeadersFeed = {
      seats: rows.length,
      tally: provinceSeatTally(rows),
      previews: {
        federal: preview('federal', leader => leader.province === provinceName),
        provincial: preview('provincial', leader => leader.province === provinceName),
        local: preview('local', leader => leader.province === provinceName),
      },
    }
    return NextResponse.json(payload, { headers })
  }

  return NextResponse.json({ error: 'unknown scope' }, { status: 400 })
}
