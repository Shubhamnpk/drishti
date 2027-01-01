'use client'

import { contentLabel, ContentDate, useContentLanguage } from '@/components/content-language'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { localizeDigits } from '@/lib/i18n'
import type { BlogPostMeta } from '@/lib/blog'
import { PostCover } from '@/components/blog/post-cover'

function formatDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

const EXPLORE_LINKS = [
  { href: '/map', label: 'National Atlas', desc: '12 live layers & 2014–2026 imagery' },
  { href: '/economy', label: 'Economy', desc: 'World Bank, IMF & NRB rate' },
  { href: '/market', label: 'NEPSE Market', desc: 'Heatmap, board & funds' },
  { href: '/places', label: 'Places', desc: '753 local unit profiles' },
]

type BlogSort = 'newest' | 'oldest' | 'title'

export function filterBlogPosts(posts: BlogPostMeta[], query: string, category: string, featuredOnly: boolean, sort: BlogSort) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return posts.filter(post => {
    if ((category !== 'All' && post.category !== category) || (featuredOnly && !post.featured)) return false
    const haystack = `${post.title} ${post.subtitle ?? ''} ${post.excerpt} ${post.category} ${contentLabel(post.category, 'ne')} ${post.tags.join(' ')}`.toLowerCase()
    return terms.every(term => haystack.includes(term))
  }).sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))
}
export function BlogIndex({ posts }: { posts: BlogPostMeta[] }) {
  const { contentT, locale, display, t } = useContentLanguage()
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [sort, setSort] = useState<BlogSort>('newest')
  const activeFilterCount = Number(selectedCategory !== 'All') + Number(featuredOnly) + Number(sort !== 'newest')
  const resetFilters = () => { setSelectedCategory('All'); setFeaturedOnly(false); setSort('newest') }

  const categories = useMemo(() => {
    const seen = new Set<string>()
    for (const post of posts) seen.add(post.category)
    return ['All', ...Array.from(seen)]
  }, [posts])

  const visiblePosts = useMemo(() => filterBlogPosts(posts, query, selectedCategory, featuredOnly, sort), [posts, query, selectedCategory, featuredOnly, sort])

  const featuredPost = visiblePosts.find(post => post.kind === 'story' && post.featured) ?? null
  const showHero = Boolean(featuredPost && !query.trim() && selectedCategory === 'All' && !featuredOnly && sort === 'newest')
  const listedPosts = showHero && featuredPost ? visiblePosts.filter(post => post.slug !== featuredPost.slug) : visiblePosts

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-8 sm:px-8 lg:pt-8">
      <header className="mb-5">
        <h1 className="m-0 font-[family-name:var(--font-editorial-serif)] text-3xl font-medium leading-tight tracking-[-0.025em] text-text sm:text-type-title-lg">
          {contentT("Blogs and guides")}
        </h1>
      </header>

      <section className="space-y-3 border-b border-border pb-4" aria-label={contentT("Filter articles")}>
        <div className="flex items-stretch gap-2">
          <div className="flex min-w-0 flex-1 w-full items-center gap-3 rounded-lg border border-border bg-bg-elevated px-4 py-3 text-text-tertiary focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
            <Search className="size-5 shrink-0" aria-hidden="true" />
            <input type="search" value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') setQuery('') }}
              placeholder={contentT("Search articles…")} aria-label={contentT("Search blog posts")}
              className="w-full min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-text-tertiary" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label={contentT("Clear search")}
                className="shrink-0 rounded p-1 text-text-tertiary hover:text-text focus-visible:ring-2 focus-visible:ring-accent">
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="button" aria-expanded={filtersOpen} aria-controls="blog-filters-panel" aria-label={contentT(filtersOpen ? "Hide filters" : "Filters")} onClick={() => setFiltersOpen(open => !open)}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-3 text-type-support font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent sm:px-4 ${filtersOpen || activeFilterCount ? 'border-accent bg-accent-light text-accent' : 'border-border bg-bg-elevated text-text-secondary hover:border-accent hover:text-text'}`}>
            {filtersOpen ? <X size={16} aria-hidden="true" /> : <SlidersHorizontal size={16} aria-hidden="true" />}
            <span className="max-[379px]:sr-only">{contentT(filtersOpen ? "Hide filters" : "Filters")}</span>
            {activeFilterCount > 0 && <span className="rounded-full bg-accent px-1.5 py-0.5 text-type-caption text-white">{localizeDigits(activeFilterCount, locale)}</span>}
          </button>
        </div>
        <div id="blog-filters-panel" hidden={!filtersOpen} className="rounded-lg border border-border-light bg-bg-sunken/60 p-3">
          <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <label className="flex min-w-0 flex-col gap-1">
              <span className="text-type-label font-semibold text-text-secondary">{contentT("Categories")}</span>
              <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="h-10 min-w-0 rounded-lg border border-border bg-bg-elevated px-2 text-type-support text-text outline-none focus:border-accent">
                {categories.map(category => <option key={category} value={category}>{category === 'All' ? contentT("All categories") : display(category)}</option>)}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1">
              <span className="text-type-label font-semibold text-text-secondary">{contentT("Sort by")}</span>
              <select value={sort} onChange={e => setSort(e.target.value as BlogSort)} className="h-10 min-w-0 rounded-lg border border-border bg-bg-elevated px-2 text-type-support text-text outline-none focus:border-accent">
                <option value="newest">{contentT("Newest first")}</option>
                <option value="oldest">{contentT("Oldest first")}</option>
                <option value="title">{contentT("Title A–Z")}</option>
              </select>
            </label>
            <label className="flex h-10 cursor-pointer items-center gap-2 text-type-support font-medium text-text">
              <input type="checkbox" checked={featuredOnly} onChange={e => setFeaturedOnly(e.target.checked)} className="size-4 accent-accent" />
              {contentT("Featured only")}
            </label>
          </div>
          {activeFilterCount > 0 && <button type="button" onClick={resetFilters} className="mt-3 text-type-label font-semibold text-accent hover:underline">{contentT("Reset filters")}</button>}
        </div>
        <p className="m-0 text-right text-type-label text-text-tertiary" aria-live="polite">
          {localizeDigits(visiblePosts.length, locale)} {visiblePosts.length === 1 ? contentT("story") : contentT("stories")}
        </p>
      </section>

      {/* Featured story: the one loud moment on the page, cover always present */}
      {showHero && featuredPost && (
        <section className="mt-5 motion-safe:animate-[blogFadeUp_.6s_ease-out_both]" aria-label={contentT("Featured article")}>
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="group grid overflow-hidden rounded-3xl border border-border bg-bg-elevated transition-colors duration-200 hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 lg:grid-cols-2"
          >
            <PostCover
              coverImage={featuredPost.coverImage}
              coverAlt={featuredPost.coverAlt}
              contain={featuredPost.kind === "story" || featuredPost.coverImage?.startsWith("/blog/guides/")}
              title={featuredPost.title}
              category={display(featuredPost.category)}
              size="hero"
              eager
              className="aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[300px]"
            />

            <div className="flex flex-col p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-tertiary">
                <span className="rounded-full bg-accent-light px-2.5 py-0.5 text-type-caption font-bold text-accent">
                  {display(featuredPost.category)}
                </span>
                <time dateTime={featuredPost.date}><ContentDate iso={featuredPost.date} fallback={formatDate(featuredPost.date)} /></time>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" aria-hidden="true" />
                  {localizeDigits(featuredPost.readingMinutes, locale)} {contentT("min read")}
                </span>
              </div>

              <h2 lang="en" className="mt-3 font-[family-name:var(--font-editorial-serif)] text-type-title-lg font-medium leading-[1.12] tracking-[-0.025em] text-text transition-colors group-hover:text-accent sm:text-4xl">
                {featuredPost.title}
              </h2>

              {(featuredPost.subtitle || featuredPost.excerpt) && (
                <p className="mt-3 text-type-copy leading-relaxed text-text-secondary">
                  {featuredPost.subtitle || featuredPost.excerpt}
                </p>
              )}

              <div className="mt-auto flex items-center justify-between gap-4 pt-5">
                <span className="text-xs text-text-tertiary">
                  {contentT("By")} <span className="font-medium text-text">{featuredPost.author}</span>
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-bold text-accent">
                  {contentT(featuredPost.kind === "story" ? "Read story" : "Read guide")}
                  <span className="grid size-7 place-items-center rounded-full border border-accent/40 transition-all duration-200 group-hover:bg-accent group-hover:text-white">
                    <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-px" aria-hidden="true" />
                  </span>
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {showHero && <div className="mt-6 border-b border-border" />}

      {/* Articles as a ruled ledger: every story gets a thumb, photo or typographic */}
      {listedPosts.length > 0 ? (
        <section aria-label={contentT("Articles")}>
          {listedPosts.map(post => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col gap-4 border-b border-border-light py-6 transition-colors duration-200 hover:bg-bg-sunken/60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] sm:flex-row sm:items-center sm:gap-6 sm:px-2"
            >
              <PostCover
                coverImage={post.coverImage}
                coverAlt={post.coverAlt}
                contain={post.kind === "story" || post.coverImage?.startsWith("/blog/guides/")}
                title={post.title}
                category={post.category}
                size="thumb"
                className="aspect-[16/9] w-full shrink-0 rounded-xl border border-border-light sm:aspect-[4/3] sm:w-44"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-tertiary">
                  <span className="font-bold text-accent">{display(post.category)}</span>
                  {post.featured && <span className="rounded-full bg-accent-light px-2 py-0.5 text-type-caption font-semibold text-accent">{contentT("Featured")}</span>}
                  <time dateTime={post.date}><ContentDate iso={post.date} fallback={formatDate(post.date)} /></time>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" aria-hidden="true" />
                    {localizeDigits(post.readingMinutes, locale)} {contentT("min read")}
                  </span>
                </div>
                <h2 lang="en" className="mt-1.5 font-[family-name:var(--font-editorial-serif)] text-type-title font-medium leading-snug tracking-[-0.02em] text-text transition-colors group-hover:text-accent">
                  {post.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 max-w-2xl text-type-support leading-relaxed text-text-secondary">
                  {post.excerpt}
                </p>
                <p className="mt-2 text-type-label text-text-tertiary">
                  {contentT("By")} <span className="font-medium text-text-secondary">{post.author}</span>
                </p>
              </div>

              <span
                aria-hidden="true"
                className="hidden size-9 shrink-0 place-items-center rounded-full border border-border text-text-tertiary transition-all duration-200 group-hover:border-accent group-hover:bg-accent group-hover:text-white sm:grid"
              >
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-px" />
              </span>
            </Link>
          ))}
        </section>
      ) : !showHero ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-bg-elevated/50 px-6 py-14 text-center">
          <p className="text-sm text-text-secondary">
            {contentT("No articles match")} <span className="font-semibold text-text">&ldquo;{query}&rdquo;</span>
            {selectedCategory !== 'All' ? t({ en: ' in {category}', ne: ' {category} श्रेणीमा' }, { category: display(selectedCategory) }) : ''}.
          </p>
          <button
            type="button"
            onClick={() => { setQuery(''); resetFilters() }}
            className="rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-xs font-semibold text-text transition-colors hover:border-accent hover:text-accent"
          >
            {contentT("Reset filters")}
          </button>
        </div>
      ) : null}

      {/* Compact live-data shortcut strip */}
      <section className="mt-14 border-t border-border pt-8" aria-label={contentT("Explore Drishti live data")}>
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium tracking-[-0.02em] text-text">
            {contentT("Skip straight to the data")}
          </h2>
          <Link href="/sources" className="hidden items-center gap-1 text-xs font-semibold text-accent hover:underline sm:inline-flex">
            {contentT("38 sources")} <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXPLORE_LINKS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated px-4 py-3.5 transition-all hover:border-accent/45 hover:bg-accent-light/30 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              <span className="min-w-0">
                <strong className="block truncate text-sm font-semibold text-text group-hover:text-accent">
                  {display(item.label)}
                </strong>
                <small className="block truncate text-type-label text-text-tertiary">
                  {display(item.desc)}
                </small>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-text-tertiary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
