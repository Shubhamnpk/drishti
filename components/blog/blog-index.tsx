'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Clock, Search, X } from 'lucide-react'
import type { BlogPostMeta } from '@/lib/blog'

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

  const showHero = featuredPost && selectedCategory === 'All' && !query.trim()
  const gridPosts = showHero
    ? filteredPosts.filter(p => p.slug !== featuredPost.slug)
    : filteredPosts

  return (
    <main id="main-content" className="content-wrap blog-page">
      <header className="blog-masthead">
        <div className="blog-masthead-copy">
          <p className="eyebrow blog-eyebrow">
            <BookOpen size={13} aria-hidden="true" />
            DRISHTI BLOG
          </p>
          <h1 className="blog-masthead-title">Field notes &amp; guides</h1>
          <p className="blog-masthead-lede">
            Plain-English notes on how Nepal&apos;s public data works, how to check a figure yourself, and what we learn keeping Drishti running.
          </p>
        </div>

        <div className="blog-masthead-stats" aria-label="Blog summary">
          <div>
            <strong>{posts.length}</strong>
            <span>articles</span>
          </div>
          <div>
            <strong>{categories.length - 1}</strong>
            <span>topics</span>
          </div>
        </div>
      </header>

      {showHero && featuredPost && (
        <section className="blog-featured" aria-label="Featured article">
          <Link href={`/blog/${featuredPost.slug}`} className="blog-featured-card">
            {featuredPost.coverImage && (
              <div className="blog-featured-media">
                <img
                  src={featuredPost.coverImage}
                  alt={featuredPost.coverAlt ?? featuredPost.title}
                  loading="eager"
                />
                <span className="blog-featured-pill">Featured</span>
              </div>
            )}
            <div className="blog-featured-body">
              <div className="blog-meta-row">
                <span className="blog-cat-pill">{featuredPost.category}</span>
                <span className="blog-meta-sep" aria-hidden="true">·</span>
                <time dateTime={featuredPost.date}>{formatDate(featuredPost.date)}</time>
                <span className="blog-meta-sep" aria-hidden="true">·</span>
                <span className="blog-read-time">
                  <Clock size={12} aria-hidden="true" />
                  {featuredPost.readingMinutes} min read
                </span>
              </div>

              <h2 className="blog-featured-title">{featuredPost.title}</h2>
              {featuredPost.subtitle && (
                <p className="blog-featured-subtitle">{featuredPost.subtitle}</p>
              )}
              <p className="blog-featured-excerpt">{featuredPost.excerpt}</p>

              <div className="blog-featured-footer">
                <span className="blog-author-inline">
                  By <strong>{featuredPost.author}</strong>
                </span>
                <span className="blog-read-cta">
                  Read article <ArrowRight size={15} aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      <section className="blog-toolbar" aria-label="Filter articles">
        <div className="blog-filter-chips" role="tablist" aria-label="Categories">
          {categories.map(category => {
            const active = selectedCategory === category
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? 'blog-chip is-active' : 'blog-chip'}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            )
          })}
        </div>

        <div className="blog-search-box">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search guides, topics, tags…"
            aria-label="Search blog posts"
          />
          {query && (
            <button
              type="button"
              className="blog-search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {gridPosts.length > 0 ? (
        <section
          className={`blog-grid${gridPosts.length === 2 || gridPosts.length === 4 ? ' is-even' : ''}`}
          aria-label="Articles"
        >
          {gridPosts.map((post, idx) => (
            <article key={post.slug} className="blog-card">
              <Link href={`/blog/${post.slug}`} className="blog-card-link">
                {post.coverImage && (
                  <div className="blog-card-media">
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt ?? post.title}
                      loading="lazy"
                    />
                    <span className="blog-card-index" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                )}
                <div className="blog-card-body">
                  <div className="blog-meta-row">
                    <span className="blog-cat-pill">{post.category}</span>
                    <span className="blog-meta-sep" aria-hidden="true">·</span>
                    <time dateTime={post.date}>{formatDate(post.date)}</time>
                  </div>
                  <h3 className="blog-card-title">{post.title}</h3>
                  <p className="blog-card-excerpt">{post.excerpt}</p>
                  <div className="blog-card-foot">
                    <span className="blog-read-time">
                      <Clock size={12} aria-hidden="true" />
                      {post.readingMinutes} min read
                    </span>
                    <span className="blog-card-arrow" aria-hidden="true">
                      Read <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </section>
      ) : (
        <div className="blog-empty">
          <p>No articles match &ldquo;{query}&rdquo; in {selectedCategory}.</p>
          <button
            type="button"
            className="outline-button"
            onClick={() => { setQuery(''); setSelectedCategory('All') }}
          >
            Reset filters
          </button>
        </div>
      )}

      <section className="blog-promo-strip" aria-label="Explore Drishti live data">
        <div className="blog-promo-copy">
          <p className="eyebrow">USE THE DATA DIRECTLY</p>
          <h2>Want to skip the reading and check the numbers?</h2>
          <p>Everything we write about here links back to a live page on Drishti. No account needed, free to share.</p>
        </div>
        <div className="blog-promo-links">
          <Link href="/economy" className="blog-promo-link">
            <span><strong>Economy</strong><small>World Bank, IMF &amp; NRB rate</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/market" className="blog-promo-link">
            <span><strong>NEPSE Market</strong><small>Heatmap, board &amp; funds</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/places" className="blog-promo-link">
            <span><strong>Places</strong><small>753 local unit profiles</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/map" className="blog-promo-link">
            <span><strong>National Map</strong><small>2D/3D satellite atlas</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  )
}
