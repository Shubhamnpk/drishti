import { describe, expect, test } from 'bun:test'
import { placeIntentHits } from '../lib/place-search'

describe('place search intent', () => {
  test('map of a rural municipality returns precise atlas then profile', () => {
    const hits = placeIntentHits('map of Thakre')
    expect(hits[0]?.href).toBe('/map?province=Bagmati&district=Dhading&palika=Thakre')
    expect(hits[0]?.map).toBe(true)
    expect(hits[1]?.href).toBe('/districts/dhading/thakre')
    expect(hits[1]?.kind).toBe('palika')
  })
  test('ambiguous district/municipality defaults to district and offers both', () => {
    const hits = placeIntentHits('map of Dhankuta')
    expect(hits.slice(0, 4).map(h => h.href)).toEqual([
      '/map?province=Koshi&district=Dhankuta',
      '/districts/dhankuta',
      '/map?province=Koshi&district=Dhankuta&palika=Dhankuta',
      '/districts/dhankuta/dhankuta',
    ])
  })
  test('explicit municipality and district qualifiers resolve target', () => {
    expect(placeIntentHits('Dhankuta municipality map')[0]?.href).toBe('/map?province=Koshi&district=Dhankuta&palika=Dhankuta')
    expect(placeIntentHits('map of Dhankuta district').map(h => h.href)).toEqual(['/map?province=Koshi&district=Dhankuta', '/districts/dhankuta'])
    expect(placeIntentHits('show me map of Thakre Dhading district')[0]?.href).toBe('/map?province=Bagmati&district=Dhading&palika=Thakre')
  })
  test('province or alias map resolves canonical names', () => {
    expect(placeIntentHits('map of Bagmati Province')[0]?.href).toBe('/map?province=Bagmati')
    expect(placeIntentHits('map of Chitwan')[0]?.href).toBe('/map?province=Bagmati&district=Chitawan')
    expect(placeIntentHits('map of Nawalparasi East')[0]?.href).toBe('/map?province=Gandaki&district=Nawalparasi+East')
  })
  test('Nepali and recognized Roman qualifiers resolve the same canonical geography', () => {
    expect(placeIntentHits('थाक्रे गाउँपालिका')[0]?.href).toBe('/districts/dhading/thakre')
    expect(placeIntentHits('Thakre rural municipality')[0]?.href).toBe('/districts/dhading/thakre')
    expect(placeIntentHits('धनकुटा जिल्ला')[0]?.href).toBe('/districts/dhankuta')
    expect(placeIntentHits('Dhankuta District')[0]?.href).toBe('/districts/dhankuta')
    expect(placeIntentHits('धनकुटा नगरपालिका')[0]?.href).toBe('/districts/dhankuta/dhankuta')
    expect(placeIntentHits('काठमाडौँ जिल्ला')[0]?.href).toBe('/districts/kathmandu')
    expect(placeIntentHits('काठमाडौं महानगरपालिका')[0]?.href).toBe('/districts/kathmandu/kathmandu')
    expect(placeIntentHits('थाक्रेको नक्सा')[0]?.href).toBe('/map?province=Bagmati&district=Dhading&palika=Thakre')
    expect(placeIntentHits('Dhankuta ko naksa')[0]?.href).toBe('/map?province=Koshi&district=Dhankuta')
    expect(placeIntentHits('कोशी प्रदेशको नक्सा')[0]?.href).toBe('/map?province=Koshi')
    expect(placeIntentHits('लन्डनको नक्सा')).toEqual([])
  })
  test('unknown places and ordinary searches do not trigger targeted results', () => {
    for (const query of ['map of London', 'map', 'map of Nepal', 'power map', 'government structure', 'Dhankuta', 'constructor', '__proto__']) {
      expect(placeIntentHits(query)).toEqual([])
    }
  })
  test('visiting places provides real directory, district, local and province profiles', () => {
    const hits = placeIntentHits('visiting places in Nepal')
    expect(hits[0]?.href).toBe('/places')
    expect(hits.some(h => h.href === '/districts/kaski')).toBe(true)
    expect(hits.some(h => h.href === '/districts/kaski/pokhara')).toBe(true)
    expect(hits.some(h => h.href === '/provinces/koshi')).toBe(true)
    expect(hits.every(h => !h.map)).toBe(true)
  })
  test('visiting place scope prioritizes the requested district; unknown scopes do not fall back nationwide', () => {
    const hits = placeIntentHits('places to visit in Dhankuta')
    expect(hits[0]?.href).toBe('/districts/dhankuta')
    expect(hits.some(h => h.href === '/districts/dhankuta/dhankuta')).toBe(true)
    expect(hits.every(h => h.href.startsWith('/districts/dhankuta'))).toBe(true)
    expect(placeIntentHits('tourist places in London')).toEqual([])
  })
})

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import PlacesPage from '../app/places/page'

describe('Places directory search', () => {
  test('renders an always-visible page search without collapsed navbar search classes', () => {
    const html = renderToStaticMarkup(createElement(PlacesPage))
    const label = html.match(/<label class="([^"]*\bdistricts-search\b[^"]*)">[\s\S]*?<\/label>/)
    expect(label).not.toBeNull()
    const classes = label[1].split(/\s+/)
    expect(classes).not.toContain('search')
    expect(classes).toContain('flex')
    expect(classes).toContain('w-[min(400px,100%)]')
    expect(classes).toContain('max-[700.01px]:w-full')
    expect(classes).toContain('focus-within:border-accent')
    const input = label[0].match(/<input[^>]*>/)?.[0]
    expect(input).toContain('type="search"')
    expect(input).toContain('aria-label="Search places"')
    expect(input).toContain('min-w-0 flex-1')
    expect(input).toContain('max-[700.01px]:text-base')
  })
})
