// Wellbeing snapshot for the map Data drawer: per-district HDI, life
// expectancy, income and amenity shares from BIPAD's Census 2021 palika rows.
// Run: bun scripts/build-district-vital.mjs  (writes lib/district-vital.json)
// Reuses the same aggregation the district pages use (lib/bipad.ts), frozen
// into a snapshot so the map shades instantly with no network.
import { writeFileSync } from 'node:fs'
import { fetchBipadDistrictIds, fetchBipadDistrictVulnerability } from '../lib/bipad.ts'
import { canonDistrictKey } from '../lib/district-geo.ts'

const facts = await import('../lib/district-facts.json', { with: { type: 'json' } }).then(m => m.default)
const ids = await fetchBipadDistrictIds()
const round1 = v => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null)

const rows = new Array(facts.length)
let cursor = 0
let done = 0
async function worker() {
  while (cursor < facts.length) {
    const i = cursor++
    const f = facts[i]
    const id = ids[canonDistrictKey(f.name)]
    if (id == null) { rows[i] = { name: f.name, hdi: null, lifeExpectancy: null, percapita: null, internetPct: null, tapWaterPct: null, flushToiletPct: null, censusYear: null }; continue }
    try {
      const v = await fetchBipadDistrictVulnerability(id)
      rows[i] = {
        name: f.name,
        hdi: v ? round1(v.hdi) : null,
        lifeExpectancy: v ? round1(v.lifeExpectancy) : null,
        percapita: v ? (typeof v.percapita === 'number' ? Math.round(v.percapita) : null) : null,
        internetPct: v ? round1(v.internetPct) : null,
        tapWaterPct: v ? round1(v.tapWaterPct) : null,
        flushToiletPct: v ? round1(v.flushToiletPct) : null,
        censusYear: v?.censusYear ?? null,
      }
    } catch {
      rows[i] = { name: f.name, hdi: null, lifeExpectancy: null, percapita: null, internetPct: null, tapWaterPct: null, flushToiletPct: null, censusYear: null }
    }
    done++
    if (done % 10 === 0) console.log(`...${done}/${facts.length}`)
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
const filled = rows.filter(r => r.hdi != null).length
console.log(`filled HDI for ${filled}/${rows.length} districts`)
if (filled < 70) throw new Error('vital snapshot too sparse, refusing to write')
writeFileSync(new URL('../lib/district-vital.json', import.meta.url), `${JSON.stringify(rows, null, 2)}\n`)
console.log('wrote lib/district-vital.json')
