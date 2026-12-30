import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { translate } from '../lib/i18n'
import { aboutMessage } from '../lib/about-i18n'
import { referenceMessage } from '../lib/reference-i18n'
import { referenceUiMessage } from '../lib/reference-ui-i18n'
import { releaseMessage } from '../lib/release-i18n'
import { SOURCE_GROUPS, sourceGroupAnchor } from '../lib/source-groups'
import AboutPage from '../app/about/page'
import OfflinePage from '../app/offline/page'
import SourcesPage from '../app/sources/page'
import { ReleaseTimeline } from '../components/release-browser'
import { DatasetCatalog } from '../components/dataset-catalog'

describe('reference route language compatibility', () => {
  test('reference headings and controls provide deliberate Nepali copy', () => {
    for (const [message, original] of [
      [aboutMessage('Public data belongs in public view.'), 'Public data belongs in public view.'],
      [referenceMessage('Nepal open data catalog'), 'Nepal open data catalog'],
      [referenceMessage('The source registry'), 'The source registry'],
      [referenceMessage('You are offline'), 'You are offline'],
      [releaseMessage('Release catalog'), 'Release catalog'],
      [referenceUiMessage('Clear search'), 'Clear search'],
      [referenceUiMessage('Try again'), 'Try again'],
    ]) {
      expect(translate(message, 'en')).toBe(original)
      expect(translate(message, 'ne')).toMatch(/\p{Script=Devanagari}/u)
    }
    expect(translate(referenceUiMessage('Showing {visible} of {total} sources'), 'ne', { visible: '२', total: '३' })).toBe('३ मध्ये २ स्रोत देखाइँदै')
    for (const group of SOURCE_GROUPS) {
      expect(translate(referenceUiMessage(group), 'ne')).toMatch(/\p{Script=Devanagari}/u)
      expect(sourceGroupAnchor(group)).toMatch(/^source-group-[a-z-]+$/)
    }
    expect(referenceUiMessage('Original Publisher Dataset').ne).toBe('Original Publisher Dataset')
  })
  test('English static route HTML preserves working links and official source labels', () => {
    const about = renderToStaticMarkup(createElement(AboutPage))
    const offline = renderToStaticMarkup(createElement(OfflinePage))
    const source = renderToStaticMarkup(createElement(SourcesPage))
    const dataset = renderToStaticMarkup(createElement(DatasetCatalog))
    expect(about).toContain('Public data belongs in public view.')
    expect(about).toContain('Is Drishti an official government website?')
    expect(about).toContain('href="https://github.com/Shubhamnpk/drishti/blob/main/LICENSE"')
    expect(offline).toContain('You are offline')
    expect(source).toContain('The source registry')
    expect(source).toContain('source-group-live-feeds-apis-and-datasets')
    expect(dataset).toContain('Search datasets: hydropower, budget, health')
  })
  test('release records, markdown notes, version identifiers and asset links remain original', () => {
    const release = {
      id: 'fixture', name: 'Original Release v1.2.3', tag_name: 'v1.2.3',
      body: '## Official release details\nOriginal source-controlled notes.',
      html_url: 'https://github.com/example/test/releases/tag/v1.2.3',
      target_commitish: 'main', published_at: '2026-12-29T00:00:00Z',
      created_at: '2026-12-28T00:00:00Z', prerelease: false, draft: false,
      assets: [{ name: 'drishti_v1.2.3.zip', browser_download_url: 'https://github.com/example/test/releases/download/v1.2.3/drishti.zip', download_count: 0, size: 2048 }],
    }
    const html = renderToStaticMarkup(createElement(ReleaseTimeline, { releases: [release], currentVersion: 'v1.2.3' }))
    expect(html).toContain('id="release-v1.2.3"')
    expect(html).toContain('Original source-controlled notes.')
    expect(html).toContain('Original Release v1.2.3')
    expect(html).toContain(release.assets[0].browser_download_url)
    expect(html).toContain('drishti_v1.2.3.zip')
  })
})
