import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AtlasEntryFallback, AtlasOverview } from '../components/map/atlas-overview'
import { sitemapLeaders } from '../lib/leadership-sitemap'
import { leaderById, leadersByTier } from '../lib/leadership'
import { readFileSync } from 'node:fs'

describe('SEO entry points', () => {
  test('atlas links and readable heading exist without the map renderer', () => {
    const fallback = renderToStaticMarkup(createElement(AtlasEntryFallback))
    const overview = renderToStaticMarkup(createElement(AtlasOverview))
    expect(fallback).toContain('<h1')
    expect(fallback).toContain('Nepal interactive map and national atlas')
    for (const path of ['/places', '/projects', '/environment', '/disasters', '/datasets']) {
      expect(fallback).toContain(`href="${path}"`)
      expect(overview).toContain(`href="${path}"`)
    }
    expect(overview).toContain('<details')
    expect(readFileSync(new URL('../app/map/page.tsx', import.meta.url), 'utf8')).toContain('<AtlasEntryFallback />')
    expect(readFileSync(new URL('../components/national-map.tsx', import.meta.url), 'utf8')).toContain('<AtlasOverview />')
  })

  test('sitemap lists actual source-backed elected/appointed records and local executives without bulk ward profiles', () => {
    const list = sitemapLeaders()
    expect(list.length).toBeGreaterThan(2000)
    expect(new Set(list.map(l => l.id)).size).toBe(list.length)
    for (const l of list) {
      expect(leaderById(l.id)?.id).toBe(l.id)
      expect(l.sourceUrl).toBeTruthy()
      if (l.tier === 'local') expect(l.id).toMatch(/-(head|deputy)$/)
    }
    for (const tier of ['federal', 'national', 'provincial']) {
      expect(list.filter(l => l.tier === tier).length).toBeGreaterThan(leadersByTier(tier).length * .95)
    }
    expect(list.some(l => l.id === 'pr-2082-3753')).toBe(true)
    expect(list.some(l => l.id === 'na-3666')).toBe(true)
    expect(readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8')).toContain('...leaders')
  })
})
