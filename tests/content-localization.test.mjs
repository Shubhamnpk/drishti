import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { contentLabel, ContentText } from '../components/content-language'
import { CONTENT_MESSAGES } from '../lib/content-messages'
import { translate } from '../lib/i18n'
import { OriginalArticle } from '../components/original-article'
import ConstitutionPage from '../app/constitution/page'
import { GovernmentUpdatesFeed } from '../components/government-updates-feed'

test('content labels keep English fallback and localize UI in Nepali', () => {
  expect(contentLabel('All articles', 'en')).toBe('All articles')
  expect(contentLabel('All articles', 'ne')).toBe('सबै लेखहरू')
  expect(contentLabel('Constitution of Nepal', 'ne')).toBe('नेपालको संविधान')
  expect(contentLabel('All departments', 'ne')).toBe('सबै विभाग')
  expect(contentLabel('Government update source title', 'ne')).toBe('Government update source title')
  expect(translate(CONTENT_MESSAGES['Original English edition'], 'ne')).toContain('अङ्ग्रेजी')
  expect(renderToStaticMarkup(createElement(ContentText, { label: 'Documents &amp; attachments' }))).toBe('Documents &amp; attachments')
})
test('official PDF and legal search controls stay in English SSR with original edition explicit', () => {
  const html = renderToStaticMarkup(createElement(ConstitutionPage))
  expect(html).toContain('/documents/nepal-constitution-en-second-amendment.pdf')
  expect(html).toContain('Original English edition')
  expect(html).toContain('Search provisions by title or number')
  expect(html).toContain('Article 27 or citizenship')
})
test('news feed and original content retain English SSR controls and unmodified recorded content', () => {
  const html = renderToStaticMarkup(createElement(GovernmentUpdatesFeed,{ initial: { items: [], nextCursor: null }, initiallyUnavailable: true }))
  expect(html).toContain('Search updates in Nepali or English')
  expect(html).toContain('All departments')
  expect(html).toContain('The official feed is temporarily unavailable.')
  const original = renderToStaticMarkup(createElement(OriginalArticle, {text:'Source text from Nepal government.',target:'en'}))
  expect(original).toContain('Source text from Nepal government.')
  expect(original).toContain('lang="en"')
})

