// Police snapshot for the map Data drawer: latest FY suicide and cyber-crime
// counts by province from Nepal Police data carried by OpenDataNepal (CKAN).
// Run: bun scripts/build-police-facts.mjs  (writes lib/police-facts.json)
// Bagmati notes: suicide rows split "Bagmati (excl. Kathmandu Valley)" and
// "Kathmandu Valley", summed here. Cyber rows split Bagmati excl. Cyber
// Bureau; the Bureau row is national (incl. Hello Sarkar) and is excluded,
// so Bagmati cyber counts only its provincial offices.
import { writeFileSync } from 'node:fs'
import { DISTRICTS } from '../lib/geo-constants.ts'

const PKG = 'suicide-and-cyber-crime-data-package-fy-2070-71-2081-82-bs-2013-14-2024-25-ad'
const j = await (await fetch(`https://api.opendatanepal.com/api/3/action/package_show?id=${PKG}`)).json()
const resources = j?.result?.resources || []
const byNamePart = part => resources.find(r => (r.name || '').toLowerCase().includes(part.toLowerCase()))
const suicideRes = byNamePart('Suicide Cases Registered by Province')
const cyberRes = byNamePart('Cyber Crime Applications Received by Province')
const courtRes = byNamePart('Cyber Crime Court Cases Registered by Province')
if (!suicideRes || !cyberRes) throw new Error('expected resources not found')

const parseCsv = async url => {
  const text = await (await fetch(url)).text()
  const [head, ...lines] = text.trim().split(/\r?\n/)
  const cols = head.split(',').map(s => s.trim())
  return lines.map(line => {
    const cells = line.split(',').map(s => s.trim())
    return Object.fromEntries(cols.map((c, i) => [c, cells[i]]))
  })
}

const byYearProvince = rows => {
  const out = new Map() // year -> Map(province -> count)
  for (const r of rows) {
    const n = Number(r.Count)
    if (!Number.isFinite(n)) continue
    const raw = r.Province_Or_Office
    const key = raw.includes('Kathmandu Valley') ? 'Bagmati' : raw.replace(/\s*\(excl\..*$/, '').replace(/\s+Province$/, '')
    if (!out.has(r.BS_Year)) out.set(r.BS_Year, new Map())
    const m = out.get(r.BS_Year)
    m.set(key, (m.get(key) || 0) + n)
  }
  return out
}

const suicideByYear = byYearProvince(await parseCsv(suicideRes.url))
const cyberByYear = byYearProvince(await parseCsv(cyberRes.url))
// Court cases: single-year file (latest FY only), no year column.
const courtByProvince = new Map()
if (courtRes) {
  for (const r of await parseCsv(courtRes.url)) {
    const n = Number(r.Count)
    if (!Number.isFinite(n) || r.Province_Or_Office.includes('Cyber Bureau')) continue
    courtByProvince.set(r.Province_Or_Office.replace(/\s*\(excl\..*$/, '').replace(/\s+Province$/, ''), n)
  }
}
const years = [...suicideByYear.keys()].sort()
const latest = years.at(-1)

// Province populations from the bundled census snapshot, for per-100k rates.
const facts = await import('../lib/district-facts.json', { with: { type: 'json' } }).then(m => m.default)
const popByDistrict = new Map(facts.map(f => [f.name.toLowerCase(), f.population || 0]))
const provPop = new Map()
for (const d of DISTRICTS) provPop.set(d.province, (provPop.get(d.province) || 0) + (popByDistrict.get(d.name.toLowerCase()) || 0))

const provinces = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim']
const rate = (n, pop) => (n != null && pop > 0 ? Math.round((n / pop) * 1000000) / 10 : null)
const rows = provinces.map(name => {
  const pop = provPop.get(name) || 0
  const byYear = {}
  for (const y of years) {
    const s = suicideByYear.get(y)?.get(name) ?? null
    const c = cyberByYear.get(y)?.get(name) ?? null
    byYear[y] = {
      suicideCases: s,
      suicidePer100k: rate(s, pop),
      cyberApplications: c,
      cyberPer100k: rate(c, pop),
      cyberCourtCases: y === latest ? (courtByProvince.get(name) ?? null) : null,
    }
  }
  return { name, latest, byYear }
})
for (const r of rows) if (r.byYear[latest]?.suicideCases == null) throw new Error(`missing suicide row for ${r.name}`)
writeFileSync(new URL('../lib/police-facts.json', import.meta.url), `${JSON.stringify(rows, null, 2)}\n`)
console.log(`wrote ${rows.length} provinces, years ${years.join(', ')}, latest ${latest}`)
for (const y of years) {
  const koshi = rows.find(r => r.name === 'Koshi').byYear[y]
  console.log(y, 'Koshi suicide', koshi.suicideCases, `(${koshi.suicidePer100k}/100k)`, 'cyber', koshi.cyberApplications)
}
