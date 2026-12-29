import { describe, expect, test } from 'bun:test'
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
