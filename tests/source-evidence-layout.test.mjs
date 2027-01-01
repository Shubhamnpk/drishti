import { test, expect } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { SourceEvidenceCard, SourceEvidenceDescription } from '../components/source-evidence-card'
import { OwnershipEvidence } from '../components/companies/ownership-evidence'

test('shared source evidence preserves a long URL and allows it to wrap', () => {
  const url = 'https://example.org/filings/' + 'long-record-identifier'.repeat(20) + '.pdf'
  const html = renderToStaticMarkup(createElement(SourceEvidenceCard, {}, createElement('p', {}, url)))
  expect(html).toContain(url)
  expect(html).toContain('[overflow-wrap:anywhere]')
  expect(html).toContain('min-w-0 flex-1')
  for (const path of ['app/companies/[slug]/page.tsx', 'app/projects/[slug]/page.tsx']) {
    expect(readFileSync(path, 'utf8')).toContain('<SourceEvidenceCard>')
  }
  const drawer = readFileSync('components/detail-drawer.tsx', 'utf8')
  expect((drawer.match(/drawer-source min-w-0 \[overflow-wrap:anywhere\]/g) ?? []).length).toBe(3)
})

test('ownership keeps the dated source independent of the financial year', () => {
  const profile = {
    earnsFrom: 'Synthetic earnings', ownershipContext: 'Synthetic owner',
    ownershipAsOf: 'FY 2081/82', ownershipSource: 'Official ownership record', ownershipSourceUrl: 'https://example.org/ownership',
  }
  const html = renderToStaticMarkup(createElement(OwnershipEvidence, { profile }))
  expect(html).toContain('Ownership as of')
  expect(html).toContain('FY 2081/82')
  expect(html).toContain('href="https://example.org/ownership"')
  const statutory = renderToStaticMarkup(createElement(OwnershipEvidence, { profile, statutory: true }))
  expect(statutory).toContain('Status evidence as of')
  const unavailable = renderToStaticMarkup(createElement(OwnershipEvidence, {}))
  expect(unavailable).toContain('Year not disclosed')
})

test('long source evidence is collapsed initially and keeps the full text available', () => {
  const note = 'A documented evidence note. '.repeat(12) + 'https://example.org/' + 'a'.repeat(300)
  const html = renderToStaticMarkup(createElement(SourceEvidenceDescription, { text: note }))
  expect(html).toContain('<details')
  expect(html).not.toContain('<details open')
  expect(html).toContain('Show more')
  expect(html).toContain('Show less')
  expect(html).toContain(note)
  const short = renderToStaticMarkup(createElement(SourceEvidenceDescription, { text: 'Short note.' }))
  expect(short).not.toContain('<details')
  expect(short).toContain('Short note.')
})