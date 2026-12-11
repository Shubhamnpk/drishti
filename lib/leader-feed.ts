// Shapes for the on-demand leader feeds behind the place pages.
//
// `/provinces/[province]`, `/districts/[district]` and
// `/districts/[district]/[palika]` used to import `lib/leadership` directly.
// That module statically imports every election file, including the 11.6 MB
// `local-heads-2079.json`, so all 831 place pages shipped the whole national
// dataset to the browser whether or not anyone opened the leaders fold.
// They now ask `/api/leaders` when the fold opens and receive only the rows
// for that one place, already shaped for the markup: party labels are already
// shortened, previews already ordered by vote, tallies already counted.
//
// Types only — importing this file never pulls data into a bundle.

import type { LeaderTier, LocalPerson, WardMemberPost } from '@/lib/leadership'

/** A leader card as the preview grid renders it. */
export type LeaderChip = {
  id: string
  area: string
  name: string
  party: string
  tier: LeaderTier
  office: string | null
  votes: number | null
  nowMpId: string | null
  photo: string | null
}

/** One tier's short preview: total in place, then the vote-ordered top few. */
export type TierPreview = { total: number; leaders: LeaderChip[] }

/** A council record, with party labels pre-split for the badge. */
export type FeedPerson = LocalPerson & {
  id: string
  partyLines: string[]
  partyShort: string
  office?: string
  candidates?: number
  ward?: number | null
  post?: WardMemberPost
  runnerUp?: LocalPerson[]
}

export type FeedLeadership = {
  ecnId: number
  head: FeedPerson | null
  deputy: FeedPerson | null
  wardChairs: FeedPerson[]
  wardMembers: FeedPerson[]
  wards: number
  elected: number
  candidates: number
}

/** `scope=palika` */
export type PalikaLeadersFeed = {
  record: FeedLeadership | null
  /** local leader id -> the House seat they moved to, for the vacant badges */
  vacant: Record<string, string>
}

/** `scope=district` and `scope=province` */
export type PlaceLeadersFeed = {
  /** House constituencies in the place, i.e. seats, not candidates */
  seats: number
  tally: [string, number][]
  previews: { federal: TierPreview; provincial: TierPreview; local: TierPreview }
}
