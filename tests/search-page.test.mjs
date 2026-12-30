import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import SearchPage from '../app/search/page'

function renderSearch(q) {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: { push() {} } },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams({ q }) }, createElement(SearchPage))))
}

describe('search page entry point', () => {
  test('map of Thakre renders the targeted atlas link before its place profile', () => {
    const html = renderSearch('map of Thakre')
    const atlas = html.indexOf('href="/map?province=Bagmati&amp;district=Dhading&amp;palika=Thakre"')
    const profile = html.indexOf('href="/districts/dhading/thakre"')
    expect(atlas).toBeGreaterThan(-1)
    expect(profile).toBeGreaterThan(atlas)
    expect(html.slice(Math.max(0, atlas - 100), atlas)).toContain('is-featured')
  })
  test('map of Dhankuta renders district first and municipality alternative', () => {
    const html = renderSearch('map of Dhankuta')
    const atlas = html.indexOf('href="/map?province=Koshi&amp;district=Dhankuta"')
    const profile = html.indexOf('href="/districts/dhankuta"')
    const localAtlas = html.indexOf('href="/map?province=Koshi&amp;district=Dhankuta&amp;palika=Dhankuta"')
    expect(atlas).toBeGreaterThan(-1)
    expect(profile).toBeGreaterThan(atlas)
    expect(localAtlas).toBeGreaterThan(atlas)
  })
  test('visiting places in Nepal renders the directory, districts and local units', () => {
    const html = renderSearch('visiting places in Nepal')
    const directory = html.indexOf('href="/places"')
    expect(directory).toBeGreaterThan(-1)
    expect(html.indexOf('href="/districts/kaski"')).toBeGreaterThan(directory)
    expect(html.indexOf('href="/districts/kaski/pokhara"')).toBeGreaterThan(directory)
  })

  test('signed decimal coordinates render a single exact atlas result', () => {
    const html = renderSearch('-27.7172, 85.3240')
    expect(html).toContain('href="/map?lat=-27.7172&amp;lng=85.324&amp;zoom=17&amp;point=1"')
    expect(html).toContain('Open this exact latitude and longitude in the atlas')
    expect((html.match(/sp-hit sp-hit-/g) ?? []).length).toBe(1)
  })
  test('invalid coordinates show guidance without a guessed map point', () => {
    const html = renderSearch('91, 85')
    expect(html).toContain('Check the coordinate format')
    expect(html).toContain('Enter latitude, longitude as decimal degrees')
    expect(html).not.toContain('point=1')
  })
  test('unknown input offers useful browse links instead of fake matches', () => {
    const html = renderSearch('zzzzzzq noindexedresult')
    expect(html).toContain('No results for')
    expect(html).toContain('Browse places')
    expect(html).toContain('Open atlas')
    expect(html).not.toContain('is-featured')
  })
  test('unique place misspelling opens the correctly named map first', () => {
    const html = renderSearch('map of Thakrae')
    expect(html).toContain('href="/map?province=Bagmati&amp;district=Dhading&amp;palika=Thakre"')
    expect(html).toContain('Spelling match')
  })
  test('Bilingual place search opens exact canonical profiles without duplicate place IDs', () => {
    const cases = [
      ['थाक्रे गाउँपालिका', '/districts/dhading/thakre'],
      ['Thakre', '/districts/dhading/thakre'],
      ['धनकुटा जिल्ला', '/districts/dhankuta'],
      ['Dhankuta District', '/districts/dhankuta'],
    ]
    for (const [q, target] of cases) {
      const html = renderSearch(q)
      expect(html.match(/class="sp-hit sp-hit-[^"]* is-featured[^"]*"|href="[^"]*" class="sp-hit sp-hit-[^"]* is-featured[^"]*"/)?.[0]).toBeTruthy()
      const anchor = html.match(/<a\b[^>]*\bis-featured\b[^>]*>/)?.[0] ?? ''
      expect(anchor).toContain(`href="${target}"`)
      // District agencies intentionally share the district detail link, but
      // only one district profile row (and one palika profile row) is indexed.
      const rows = Array.from(html.matchAll(/<a\b[^>]*class="sp-hit sp-hit-(?:district|palika)[^"]*"[^>]*>/g))
      expect(rows.filter(row => row[0].includes(`href="${target}"`))).toHaveLength(1)
    }
  })
  test('Nepali page search and Nepali coordinate search retain stable existing links', () => {
    expect(renderSearch('न्यायपालिका')).toContain('href="/judiciary"')
    expect(renderSearch('विधेयक')).toContain('href="/bills"')
    expect(renderSearch('२७.७१७२, ८५.३२४०')).toContain('href="/map?lat=27.7172&amp;lng=85.324&amp;zoom=17&amp;point=1"')
    expect(renderSearch('धनकुटाको नक्सा')).toContain('href="/map?province=Koshi&amp;district=Dhankuta"')
    expect(renderSearch('NH१७')).toContain('href="/map?highway=NH17"')
  })
  test('Prithvi Highway and NH17 search open the same atlas highway', () => {
    for (const q of ['Prithvi Highway','NH17','Prithvi Rajmarg','पृथ्वी राजमार्ग']) {
      const html = renderSearch(q)
      expect(html).toContain('href="/map?highway=NH17"')
      expect(html.replace(/<[^>]*>/g,'')).toContain('Prithvi Highway (NH17)')
    }
  })
})
