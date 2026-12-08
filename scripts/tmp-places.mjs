import { readFile } from 'node:fs/promises'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
const rows = await (await fetch('https://datanepal.org/data/places.json', { headers: { 'user-agent': UA } })).json()
const KINDS = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality']
const units = rows.filter(r => KINDS.includes(r.place_type) && r.is_current !== false)
console.log('units', units.length)

const slugCounts = {}
for (const u of units) slugCounts[u.slug] = (slugCounts[u.slug] ?? 0) + 1
console.log('duplicate slugs:', Object.entries(slugCounts).filter(([, n]) => n > 1).map(([s, n]) => `${s}×${n}`).join(', ') || 'none')

const geo = await readFile('lib/geo-constants.ts', 'utf8')
const geoSlugs = new Set([...geo.matchAll(/slug: '([a-z0-9-]+)'/g)].map(m => m[1]))
console.log('geo slugs', geoSlugs.size, 'places slugs', new Set(units.map(u => u.slug)).size)
const missing = units.filter(u => !geoSlugs.has(u.slug))
console.log('places slugs absent from geo-constants:', missing.length, missing.slice(0, 10).map(u => `${u.name_en}/${u.slug} (${u.parent_name_en})`).join(', '))
const extra = [...geoSlugs].filter(s => !units.some(u => u.slug === s))
console.log('geo slugs absent from places:', extra.length, extra.slice(0, 10).join(', '))
