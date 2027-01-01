import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { contentLabel, ContentText } from '../components/content-language'
import { CONTENT_MESSAGES } from '../lib/content-messages'
import { translate } from '../lib/i18n'
import { OriginalArticle } from '../components/news/original'
import ConstitutionPage from '../app/constitution/page'
import { GovernmentUpdatesFeed } from '../components/news/government-feed'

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



import { BlogIndex, filterBlogPosts } from '../components/blog/blog-index'
import { getAllPosts } from '../lib/blog'

test('blog prioritizes full-width search and keeps each article reachable exactly once', () => {
  const posts = getAllPosts()
  expect(posts.length).toBeGreaterThan(0)
  const html = renderToStaticMarkup(createElement(BlogIndex,{posts}))
  expect(html).toContain('Blogs and guides')
  expect(html).toContain('Featured article')
  expect(html.indexOf('aria-label="Search blog posts"')).toBeLessThan(html.indexOf('aria-label="Featured article"'))
  expect(html).not.toContain('Look up district census figures')
  expect(html.indexOf('aria-label="Search blog posts"')).toBeLessThan(html.indexOf('aria-label="Filters"'))
  expect(html).toContain('min-w-0 flex-1 w-full items-center')
  expect(html).toContain('aria-expanded="false" aria-controls="blog-filters-panel"')
  expect(html).toContain('id="blog-filters-panel" hidden=""')
  expect(html).toContain('Featured only')
  expect(html).toContain('Newest first')
  expect(html).toContain('Oldest first')
  for(const post of posts) expect(html.split('href="/blog/'+post.slug+'"').length - 1).toBe(1)
  const guidesOnly = renderToStaticMarkup(createElement(BlogIndex,{posts: posts.filter(p => p.kind === 'guide')}))
  expect(guidesOnly).not.toContain('Featured article')
  const fixture = [
    { ...posts[0], slug: 'a', title: 'Zulu Census', date: '2026-01-01', category: 'Census', featured: true },
    { ...posts[0], slug: 'b', title: 'Alpha Map', date: '2026-02-01', category: 'Map', featured: false },
    { ...posts[0], slug: 'c', title: 'Beta Census', date: '2026-03-01', category: 'Census', featured: true },
  ]
  expect(filterBlogPosts(fixture, 'Census', 'Census', true, 'oldest').map(p => p.slug)).toEqual(['a','c'])
  expect(filterBlogPosts(fixture, '', 'All', false, 'title').map(p => p.slug)).toEqual(['b','c','a'])
  expect(filterBlogPosts(fixture, '', 'All', false, 'newest').map(p => p.slug)).toEqual(['c','b','a'])
})
