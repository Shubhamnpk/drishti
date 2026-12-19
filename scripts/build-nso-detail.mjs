// NSO Census 2021 detail snapshot for the map Data drawer: female and male
// literacy, never-married share and disability share per district, from the
// official NSO census API (the same endpoints the district pages use).
// Run: bun scripts/build-nso-detail.mjs  (writes lib/nso-detail.json)
import { writeFileSync } from 'node:fs'
import { DISTRICTS } from '../lib/geo-constants.ts'
import { fetchNsoAreaExtra, nsoDistrictCode, nsoProvinceCodeForName } from '../lib/nso-census.ts'

const rows = new Array(DISTRICTS.length)
let cursor = 0
let done = 0
async function worker() {
  while (cursor < DISTRICTS.length) {
    const i = cursor++
    const d = DISTRICTS[i]
    const province = nsoProvinceCodeForName(d.province)
    const district = nsoDistrictCode(d.slug)
    let row = { name: d.name, femaleLiteracy: null, maleLiteracy: null, neverMarried: null, disabilityPct: null }
    if (province != null && district != null) {
      try {
        const extra = await fetchNsoAreaExtra({ province, district })
        if (extra) {
          row = {
            name: d.name,
            femaleLiteracy: extra.literacy?.female ?? null,
            maleLiteracy: extra.literacy?.male ?? null,
            neverMarried: extra.marital?.neverMarried ?? null,
            disabilityPct: extra.disabilityPct ?? null,
          }
        }
      } catch { /* keep null row, counted below */ }
    }
    rows[i] = row
    done++
    if (done % 10 === 0) console.log(`...${done}/${DISTRICTS.length}`)
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
const filled = rows.filter(r => r.femaleLiteracy != null).length
console.log(`filled literacy for ${filled}/${rows.length} districts`)
if (filled < 70) throw new Error('NSO detail snapshot too sparse, refusing to write')
writeFileSync(new URL('../lib/nso-detail.json', import.meta.url), `${JSON.stringify(rows, null, 2)}\n`)
console.log('wrote lib/nso-detail.json')
