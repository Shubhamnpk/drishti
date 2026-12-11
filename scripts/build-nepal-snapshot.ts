// Builds lib/nepal-snapshot.ts: the frozen leadership tallies and cabinet
// joins that /nepal renders. The page previously imported the whole leadership
// directory (about 35,000 local records) just to count parties and resolve 17
// cabinet photos, which is a lot of data to load on every render for numbers
// that only change at an election or a cabinet reshuffle.
//
// Run after any leadership or cabinet change:
//   npx tsx scripts/build-nepal-snapshot.ts
//
// This script is the source of truth; the generated file is a snapshot.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  HOR_2082, HOR_PR_2082, NATIONAL_ASSEMBLY, PA_2079, PA_PR_2079,
  leaderById, leadersByTier, leadershipCounts, partyGroupLabel, partyShort, partySlugForLabel,
} from '../lib/leadership'
import { CABINET_AS_OF, CABINET_SOURCE, MINISTERS, PRIME_MINISTER } from '../lib/cabinet'

type Tally = { label: string; seats: number; slug: string }

function mergeTally(lists: { name: string; seats: number }[][]): Tally[] {
  const merged = new Map<string, number>()
  for (const list of lists) {
    for (const party of list) {
      const label = partyShort(party.name)
      merged.set(label, (merged.get(label) ?? 0) + party.seats)
    }
  }
  return [...merged.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, seats]) => ({ label, seats, slug: partySlugForLabel(label) }))
}

const counts = leadershipCounts()

const localMap = new Map<string, number>()
for (const leader of leadersByTier('local')) {
  const label = partyGroupLabel(leader)
  localMap.set(label, (localMap.get(label) ?? 0) + 1)
}
const localTally: Tally[] = [...localMap.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([label, seats]) => ({ label, seats, slug: partySlugForLabel(label) }))

const nominated = NATIONAL_ASSEMBLY.parties.find(party => !party.name)?.seats ?? 0

const nationalBase = mergeTally([
  NATIONAL_ASSEMBLY.parties.filter(party => party.name).map(party => ({ name: party.name as string, seats: party.seats })),
])
const nationalTally: Tally[] = [...nationalBase, ...(nominated > 0 ? [{ label: 'Nominated', seats: nominated, slug: 'nominated' }] : [])]
  .sort((a, b) => b.seats - a.seats)

function cabinetJoin(member: { name: string; portfolio: string; tookOffice: string; leaderId: string }) {
  const leader = leaderById(member.leaderId)
  return {
    name: member.name,
    portfolio: member.portfolio,
    tookOffice: member.tookOffice,
    leaderId: member.leaderId,
    photo: leader?.photo ?? null,
    area: leader?.area ?? null,
    seatType: leader ? (leader.id.startsWith('pr-') ? 'PR MP' : 'MP') : null,
    party: leader ? partyShort(leader.party) : null,
  }
}

const pm = { ...cabinetJoin(PRIME_MINISTER), alsoHolds: PRIME_MINISTER.alsoHolds ?? null }
const ministers = MINISTERS.map(cabinetJoin)

const stamp = new Date().toISOString().slice(0, 10)

const body = `// GENERATED FILE. Do not edit by hand.
// Rebuild with: npx tsx scripts/build-nepal-snapshot.ts
//
// Frozen copy of what /nepal renders for the Council of Ministers and the
// Leadership of Nepal cards: the party tallies, the tier counts and the
// cabinet joins (photo, constituency, seat type, party short label). The page
// reads this instead of importing the whole leadership directory, which is
// around 35,000 local records, so a country page render no longer pays for a
// dataset that only changes at an election or a cabinet reshuffle.
//
// Snapshot taken ${stamp}. Rerun the script after either changes.

export type NepalTally = { label: string; seats: number; slug: string }

export type NepalCabinetMember = {
  name: string
  portfolio: string
  tookOffice: string
  leaderId: string
  photo: string | null
  area: string | null
  seatType: string | null
  party: string | null
}

export type NepalPrimeMinister = NepalCabinetMember & { alsoHolds: string | null }

export const NEPAL_LEADERSHIP = {
  snapshotDate: '${stamp}',
  counts: ${JSON.stringify(counts, null, 2).split('\n').join('\n  ')},
  federal: ${JSON.stringify(mergeTally([HOR_2082.parties, HOR_PR_2082.parties]), null, 2).split('\n').join('\n  ')},
  national: ${JSON.stringify(nationalTally, null, 2).split('\n').join('\n  ')},
  nationalNominated: ${nominated},
  provincial: ${JSON.stringify(mergeTally([PA_2079.parties, PA_PR_2079.parties]), null, 2).split('\n').join('\n  ')},
  local: ${JSON.stringify(localTally, null, 2).split('\n').join('\n  ')},
} as const

export const NEPAL_CABINET = {
  asOf: '${CABINET_AS_OF}',
  source: '${CABINET_SOURCE}',
  pm: ${JSON.stringify(pm, null, 2).split('\n').join('\n  ')} as NepalPrimeMinister,
  ministers: ${JSON.stringify(ministers, null, 2).split('\n').join('\n  ')} as NepalCabinetMember[],
}
`

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib', 'nepal-snapshot.ts')
writeFileSync(out, body, 'utf8')
console.log(`wrote ${out}`)
console.log(`federal ${mergeTally([HOR_2082.parties, HOR_PR_2082.parties]).length} groups, local ${localTally.length}, ministers ${ministers.length}`)
