import { describe, test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { getHomeProvinceMapData } from '../scripts/build-home-province-map'
import { HomeProvinceMap } from '../components/home-province-map'

const raw = readFileSync(new URL('../lib/home-province-map-data.json', import.meta.url))
const data = JSON.parse(raw.toString())
describe('fast homepage map', () => {
  test('snapshot exactly matches regenerated canonical boundaries and census totals', () => {
    expect(data).toEqual(getHomeProvinceMapData())
    expect(data.regions.map(r => r.slug)).toEqual(['koshi', 'madhesh', 'bagmati', 'gandaki', 'lumbini', 'karnali', 'sudurpashchim'])
    expect(data.regions.reduce((n,r) => n+r.districtCount,0)).toBe(77)
    expect(data.regions.reduce((n,r) => n+r.localUnitCount,0)).toBe(753)
    for (const r of data.regions) {
      expect(r.d.startsWith('M')).toBe(true)
      expect(r.d.endsWith('Z')).toBe(true)
      expect(r.d).not.toContain('NaN')
      expect(r.population).toBeGreaterThan(0)
    }
  })
  test('uses a fraction of the raw geography payload', () => {
    const sources = data.regions.map(r => readFileSync(new URL('../public/geo/provinces/'+r.slug+'.geojson',import.meta.url)))
    const original = sources.reduce((n,s)=>n+s.length,0)
    const originalCompressed = sources.reduce((n,s)=>n+gzipSync(s).length,0)
    expect(raw.length).toBeLessThan(original * 0.15)
    expect(gzipSync(raw).length).toBeLessThan(originalCompressed * 0.25)
  })
  test('first render contains each accessible province link and inline geometry without an async loader', () => {
    const html=renderToStaticMarkup(createElement(HomeProvinceMap))
    expect(html).toContain("Interactive map of Nepal")
    expect(html.match(/class="home-province-shape"/g)?.length).toBe(7)
    for(const r of data.regions)expect(html).toContain('href="/provinces/'+r.slug+'"')
    expect(html).not.toContain('Loading province boundaries')
  })
})