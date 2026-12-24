'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Search,
  X,
} from 'lucide-react'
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

export function BlogIndex({ posts }: { posts: BlogPostMeta[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [query, setQuery] = useState('')

  const categories = useMemo(() => {
    const seen = new Set<string>()
    for (const post of posts) seen.add(post.category)
    return ['All', ...Array.from(seen)]
  }, [posts])

  const featuredPost = useMemo(
    () => posts.find(p => p.featured) ?? posts[0] ?? null,
    [posts],
  )

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter(post => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) return false
      if (!q) return true
      const haystack = `${post.title} ${post.subtitle ?? ''} ${post.excerpt} ${post.category} ${post.tags.join(' ')}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [posts, selectedCategory, query])

  const showHero = Boolean(featuredPost && selectedCategory === 'All' && !query.trim())
  const visiblePosts = showHero && featuredPost
    ? filteredPosts.filter(p => p.slug !== featuredPost.slug)
    : filteredPosts

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      {/* Editorial header: the title is the ornament, nothing sits above it */}
      <header className="flex flex-col gap-4 border-b-2 border-text pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-[family-name:var(--font-editorial-serif)] text-4xl font-medium leading-[1.02] tracking-[-0.03em] text-text sm:text-[3.4rem]">
            Field notes &amp; guides
          </h1>
          <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-text-secondary">
            Short, plain-English guides on Nepal&apos;s public data, how to read the maps and markets, and what we learn building Drishti.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-xs text-text-tertiary">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3 py-1 font-medium text-text-secondary">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {posts.length} stories, free to read
          </span>
        </div>
      </header>

      {/* Featured story: the one loud moment on the page, cover always present */}
      {showHero && featuredPost && (
        <section className="mt-8 motion-safe:animate-[blogFadeUp_.6s_ease-out_both]" aria-label="Featured article">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="group grid overflow-hidden rounded-3xl border border-border bg-bg-elevated transition-colors duration-200 hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 lg:grid-cols-2"
          >
            <PostCover
              coverImage={featuredPost.coverImage}
              coverAlt={featuredPost.coverAlt}
              title={featuredPost.title}
              category={featuredPost.category}
              size="hero"
              eager
              className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]"
            />

            <div className="flex flex-col p-6 sm:p-9">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-tertiary">
                <span className="rounded-full bg-accent-light px-2.5 py-0.5 text-[0.68rem] font-bold text-accent">
                  {featuredPost.category}, featured
                </span>
                <time dateTime={featuredPost.date}>{formatDate(featuredPost.date)}</time>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" aria-hidden="true" />
                  {featuredPost.readingMinutes} min read
                </span>
              </div>

              <h2 className="mt-4 font-[family-name:var(--font-editorial-serif)] text-[1.7rem] font-medium leading-[1.12] tracking-[-0.025em] text-text transition-colors group-hover:text-accent sm:text-4xl">
                {featuredPost.title}
              </h2>

              {featuredPost.subtitle && (
                <p className="mt-3 text-[0.95rem] leading-relaxed text-text-secondary">
                  {featuredPost.subtitle}
                </p>
              )}

              <div className="mt-auto flex items-center justify-between gap-4 pt-7">
                <span className="text-xs text-text-tertiary">
                  By <span className="font-medium text-text">{featuredPost.author}</span>
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-bold text-accent">
                  Read guide
                  <span className="grid size-7 place-items-center rounded-full border border-accent/40 transition-all duration-200 group-hover:bg-accent group-hover:text-white">
                    <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-px" aria-hidden="true" />
                  </span>
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Filter toolbar */}
      <section
        className="mt-9 flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between"
        aria-label="Filter articles"
      >
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Categories">
          {categories.map(category => {
            const active = selectedCategory === category
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={
                  active
                    ? 'rounded-full bg-text px-3.5 py-1.5 text-xs font-semibold text-bg transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'
                    : 'rounded-full px-3.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'
                }
              >
                {category}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-text-tertiary transition-all focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 md:w-60 md:flex-none">
            <Search className="size-3.5 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') setQuery('')
              }}
              placeholder="Search articles…"
              aria-label="Search blog posts"
              className="w-full min-w-0 bg-transparent text-xs text-text outline-none placeholder:text-text-tertiary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="text-text-tertiary transition-colors hover:text-text"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="shrink-0 text-xs text-text-tertiary" aria-live="polite">
            {visiblePosts.length} {visiblePosts.length === 1 ? 'story' : 'stories'}
          </p>
        </div>
      </section>

      {/* Articles as a ruled ledger: every story gets a thumb, photo or typographic */}
      {visiblePosts.length > 0 ? (
        <section aria-label="Articles">
          {visiblePosts.map(post => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col gap-4 border-b border-border-light py-6 transition-colors duration-200 hover:bg-bg-sunken/60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] sm:flex-row sm:items-center sm:gap-6 sm:px-2"
            >
              <PostCover
                coverImage={post.coverImage}
                coverAlt={post.coverAlt}
                title={post.title}
                category={post.category}
                size="thumb"
                className="aspect-[16/9] w-full shrink-0 rounded-xl border border-border-light sm:aspect-[4/3] sm:w-44"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-tertiary">
                  <span className="font-bold text-accent">{post.category}</span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" aria-hidden="true" />
                    {post.readingMinutes} min read
                  </span>
                </div>
                <h3 className="mt-1.5 font-[family-name:var(--font-editorial-serif)] text-[1.45rem] font-medium leading-snug tracking-[-0.02em] text-text transition-colors group-hover:text-accent">
                  {post.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 max-w-2xl text-[0.85rem] leading-relaxed text-text-secondary">
                  {post.excerpt}
                </p>
                <p className="mt-2 text-[0.7rem] text-text-tertiary">
                  By <span className="font-medium text-text-secondary">{post.author}</span>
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
      ) : (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-bg-elevated/50 px-6 py-14 text-center">
          <p className="text-sm text-text-secondary">
            No articles match <span className="font-semibold text-text">&ldquo;{query}&rdquo;</span>
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}.
          </p>
          <button
            type="button"
            onClick={() => { setQuery(''); setSelectedCategory('All') }}
            className="rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-xs font-semibold text-text transition-colors hover:border-accent hover:text-accent"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Compact live-data shortcut strip */}
      <section className="mt-14 border-t border-border pt-8" aria-label="Explore Drishti live data">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium tracking-[-0.02em] text-text">
            Skip straight to the data
          </h2>
          <Link href="/sources" className="hidden items-center gap-1 text-xs font-semibold text-accent hover:underline sm:inline-flex">
            38 sources <ArrowUpRight className="size-3.5" aria-hidden="true" />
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
                  {item.label}
                </strong>
                <small className="block truncate text-[0.72rem] text-text-tertiary">
                  {item.desc}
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
