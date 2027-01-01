import { describe, expect, test } from 'bun:test'
import { getAllPosts, getAllSlugs, getPostBySlug, getRelatedPosts } from '../lib/blog'
import { parseBlogVideo, blogVideoUrl, blogVideoEmbedUrl } from '../lib/blog-video'
import { renderMarkdown } from '../lib/markdown'
import { BlogIndex, filterBlogPosts } from '../components/blog/blog-index'
import { ArticleVideo } from '../components/blog/article-video'
import { contentLabel } from '../components/content-language'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { existsSync } from 'node:fs'
import path from 'node:path'

const slugs = [
  'why-nepal-has-77-districts',
  'nepal-7-provinces-explained',
  'why-nepal-has-three-levels-of-government',
  'who-makes-nepals-laws',
  'why-lumle-rainy-jomsom-dry',
  'nepal-new-postal-codes-explained',
]

describe('editorial articles and guides', () => {
  test('all six stories are registered and all existing guides remain independently discoverable', () => {
    const posts = getAllPosts()
    const stories = posts.filter(post => post.kind === 'story')
    expect(stories.map(post => post.slug)).toEqual(slugs)
    expect(posts.filter(post => post.kind === 'guide').length).toBeGreaterThanOrEqual(16)
    expect(new Set(getAllSlugs()).size).toBe(getAllSlugs().length)
    expect(posts.find(post => post.slug === 'drishti-guides')?.kind).toBe('guide')
    const html = renderToStaticMarkup(createElement(BlogIndex, { posts }))
    for (const slug of slugs) expect(html).toContain(`href="/blog/${slug}"`)
    expect(html).toContain('Blogs and guides')
    expect(html).toContain('blog-filters-panel')
    expect(html).toContain('Featured only')
    expect(html).toContain('Featured article')
    expect(html.split('href="/blog/why-nepal-has-77-districts"').length - 1).toBe(1)
    expect(html).toContain('Read story')
    expect(html).toContain('/blog/drishti-guides')
    expect(contentLabel('Blogs and guides', 'ne')).not.toBe('Blogs and guides')
    expect(filterBlogPosts(posts, '', 'Nepal, Explained', false, 'newest').map(post => post.slug)).toEqual(slugs)
    expect(filterBlogPosts(posts, 'Lumle', 'All', false, 'newest').map(post => post.slug)).toEqual([slugs[4]])
    expect(filterBlogPosts(posts, '', 'All', true, 'newest').every(post => post.featured)).toBe(true)
  })
  test('source-backed stories have unique metadata, useful covers, headings and citations in readable HTML', async () => {
    const titles = new Set()
    for (const slug of slugs) {
      const p = getPostBySlug(slug)
      expect(p).not.toBeNull()
      titles.add(p.title)
      expect(p.wordCount).toBeGreaterThan(550)
      expect(p.coverAlt).toBeTruthy()
      expect(p.coverCaption).toBeTruthy()
      expect(existsSync(path.join(process.cwd(), 'public', p.coverImage))).toBe(true)
      expect(p.relatedRoutes.length).toBeGreaterThanOrEqual(2)
      for (const route of p.relatedRoutes.filter(r => r.href.startsWith('/blog/'))) expect(getPostBySlug(route.href.split('/').pop())).not.toBeNull()
      const { html, toc } = await renderMarkdown(p.content)
      expect(toc.length).toBeGreaterThanOrEqual(4)
      expect(html).toContain('target="_blank" rel="noopener noreferrer"')
      expect(html).not.toContain('<iframe')
      expect(html).not.toContain('<script')
      expect(html).toMatch(/https:\/\/[^"]+/)
    }
    expect(titles.size).toBe(slugs.length)
    expect(getRelatedPosts(slugs[0]).some(p => p.kind === 'story')).toBe(true)
  })
  test('every published guide and story has a local cover with descriptive alt text', () => {
    const posts = getAllPosts()
    for (const post of posts) {
      expect(post.coverImage, post.slug).toBeTruthy()
      expect(post.coverAlt, post.slug).toBeTruthy()
      expect(existsSync(path.join(process.cwd(), 'public', post.coverImage)), post.slug).toBe(true)
    }
    const illustratedGuides = posts.filter(post => post.coverImage?.startsWith('/blog/guides/'))
    expect(illustratedGuides.length).toBe(10)
    expect(new Set(illustratedGuides.map(post => post.coverImage)).size).toBe(illustratedGuides.length)
    for (const post of illustratedGuides) {
      expect(post.coverCaption).toBeTruthy()
      expect(existsSync(path.join(process.cwd(), 'public', post.coverImage.replace(/\.webp$/, '.svg')))).toBe(true)
    }
    const html = renderToStaticMarkup(createElement(BlogIndex, { posts }))
    for (const post of illustratedGuides) {
      const img = html.match(new RegExp('<img[^>]*src="' + post.coverImage + '"[^>]*>'))?.[0]
      expect(img).toContain('object-contain')
    }
  })
  test('external player accepts only validated video IDs and does not contact third parties before consent', () => {
    expect(blogVideoUrl(getPostBySlug(slugs[2]).video)).toBe('https://www.facebook.com/reel/2740235759768786/')
    expect(blogVideoUrl(getPostBySlug(slugs[3]).video)).toBe('https://www.facebook.com/reel/1936976934129219/')
    const fb = getPostBySlug(slugs[0]).video
    expect(fb).toBeTruthy()
    expect(blogVideoUrl(fb)).toBe('https://www.facebook.com/reel/1424731039571329/')
    expect(new URL(blogVideoEmbedUrl(fb)).hostname).toBe('www.facebook.com')
    const youtube = parseBlogVideo({ provider: 'youtube', id: 'abcdefghijk', title: 'Synthetic test' })
    expect(new URL(blogVideoEmbedUrl(youtube)).hostname).toBe('www.youtube-nocookie.com')
    expect(parseBlogVideo({ provider: 'youtube', id: 'https://example.com', title: 'Bad' })).toBeUndefined()
    expect(parseBlogVideo({ provider: 'facebook', id: '123456?v=untrusted', title: 'Bad' })).toBeUndefined()
    expect(parseBlogVideo({ provider: 'custom', id: 'abcdefghijk', title: 'Bad' })).toBeUndefined()
    const html = renderToStaticMarkup(createElement(ArticleVideo, { video: fb }))
    expect(html).toContain('Load video player')
    expect(html).toContain('Open on Facebook')
    expect(html).not.toContain('<iframe')
  })
})
