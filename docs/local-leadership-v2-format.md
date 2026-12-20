# Local Leadership v2 Compact Tuple Format

Documents the lossless `v: 2` compact JSON format used by `lib/leadership/local-heads-2079.v2.json`.

The original object-per-person file (`lib/leadership/local-heads-2079.json`, `11.37 MB`) is kept untouched in the repository as an archive. Runtime code (`lib/leadership.ts`) reads the compact `v2` file, and `scripts/fetch-ecn-leadership.mjs` writes `v2` on future refreshes via `packLocalLeadersV2()`.

## Files

| File | Role | Raw Size | Gzip Size |
|---|---|---:|---:|
| `lib/leadership/local-heads-2079.json` | Untouched v1 archive | `11,645.9 KB` (`11.37 MB`) | `1,565.5 KB` |
| `lib/leadership/local-heads-2079.v2.json` | Active runtime file (lossless v2) | `4,481.9 KB` (`4.38 MB`) | `1,185.8 KB` |

## Why v2 Exists

In the v1 archive (753 palikas, 35,097 elected records, 21,321 runner-ups):

- **Repeated JSON key names** (`"name":`, `"partyId":`, etc.) took **~3.48 MB (30%)**.
- **`runnerUp` objects** took **~2.91 MB (25%)**. Every record has either `0` (`13,776×`) or **1** (`21,321×`) runner-up — never `2+`.
- **Derived `id` strings** (`"local-2079-<ecnId>-ward-<n>-member-<i>"`) took **~1.27 MB (11%)**.
- **`gender`** (`"पुरुष"` / `"महिला"`) took **~583 KB** (15–18 UTF-8 bytes per row for 1 bit).
- **`symbolId`** took **~454 KB**, even though **87.8%** (49,178 / 56,027) match the party's most common symbol.
- **`post`** (`"member"` / `"female"` / `"dalitFemale"`) took **~452 KB** for only 3 unique values.

## Top-Level Structure

```json
{
  "v": 2,
  "sd": { "1": 2, "2": 1, "3": 4 },
  "u": {
    "<district>:<palika>": [ /* unit tuple */ ]
  }
}
```

- `v`: Format version literal (`2`).
- `sd`: Map of `String(partyId) -> mostCommonSymbolId | null`. Used to omit redundant `symbolId` values on tuples.
- `u`: Map of `<district>:<palika>` keys to unit tuples (sorted alphabetically by key).

## Tuple Layouts

### Unit tuple (`u[key]`)

```ts
[
  ecnId,       // 0: number
  wards,       // 1: number
  elected,     // 2: number
  candidates,  // 3: number
  isRural,     // 4: 0 | 1 (1 = Chairperson / Vice-chairperson, 0 = Mayor / Deputy Mayor)
  head,        // 5: HeadTuple | null
  deputy,      // 6: HeadTuple | null
  wardChairs,  // 7: ChairTuple[]
  wardMembers, // 8: MemberTuple[]
]
```

### Lookup Enums

- **Gender (`genderCode`)**: `0` = `'पुरुष'`, `1` = `'महिला'`
- **Ward member post (`postCode`)**: `0` = `'member'`, `1` = `'female'`, `2` = `'dalitFemale'`

### Symbol Override Encoding (`symOverride`)

Distinguishes default party symbol from an explicit `null` (there are `391` explicit `null` symbols in the 2079 data):

| Value | Meaning |
|---|---|
| omitted (`undefined`) | Use `sd[String(partyId)]` |
| `-2` | Use `sd[String(partyId)]` (placeholder only when trailing `unopposed = 1` follows) |
| `-1` | Explicit `null` |
| `>= 0` | Explicit `symbolId` |

### Runner-up tuple (`ru`)

When a winner has no runner-up, the parent tuple stores `0` instead of `[]`. When a runner-up is present:

```ts
[name, nameNe, partyId, votes, age, genderCode, symOverride?]
```

### Head / Deputy tuple

```ts
[name, nameNe, partyId, votes, age, genderCode, candidates, ruOr0, symOverride?, unopposed?]
```

- `id` reconstructed as `local-2079-${ecnId}-head` or `local-2079-${ecnId}-deputy`.
- `office` reconstructed from `isRural`:
  - `head`: `isRural ? 'Chairperson' : 'Mayor'`
  - `deputy`: `isRural ? 'Vice-chairperson' : 'Deputy Mayor'`
- `unopposed` is `1` when `true`, omitted otherwise.

### Ward Chair tuple

```ts
[ward, name, nameNe, partyId, votes, age, genderCode, candidates, ruOr0, symOverride?, unopposed?]
```

- `id` reconstructed as `local-2079-${ecnId}-ward-${ward}`.

### Ward Member tuple

```ts
[ward, postCode, name, nameNe, partyId, votes, age, genderCode, candidates, ruOr0, symOverride?, unopposed?]
```

- `id` reconstructed as:
  - `post === 'member'`: `local-2079-${ecnId}-ward-${ward}-member-${count}` (1-based counter per `ward:post`)
  - otherwise: `local-2079-${ecnId}-ward-${ward}-${post}`

## Verification & Benchmarks

Verified with `assert.deepStrictEqual` across every unit, winner, and runner-up:

- **753 / 753** palikas matched identically
- **35,097 / 35,097** elected records matched identically
- **21,321 / 21,321** runner-ups matched identically
- All **391** `symbolId: null` values and **390** `unopposed: true` flags preserved

Benchmark (same machine, median of 10 `JSON.parse` runs after 2 warmups; 5 full decodes after 1 warmup):

| Metric | v1 Archive | v2 Active | Change |
|---|---:|---:|---|
| Raw size | `11.37 MB` | `4.38 MB` | **−61.5%** |
| Gzip size | `1,565.5 KB` | `1,185.8 KB` | **−24.3%** |
| `JSON.parse` (median) | `39.7 ms` | `15.9 ms` | **2.5× faster** |
| Full decode into `LOCAL_2079` | — | `10.5 ms` | **26.4 ms total** parse + decode |

## Producer & Consumer

- **Decoder:** `lib/leadership.ts` (`unpackLocalHead`, `unpackWardChair`, `unpackWardMembers`, `unpackRunnerUp`, `decodeLocalSymbol`)
- **Encoder:** `scripts/fetch-ecn-leadership.mjs` (`packLocalLeadersV2`)
- **Archived v1:** `lib/leadership/local-heads-2079.json` (do not overwrite)
