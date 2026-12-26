import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight, Calendar, Clock, ExternalLink } from 'lucide-react'
import { ArticleToc } from '@/components/blog/article-toc'
import { PostCover } from '@/components/blog/post-cover'
import { BlogCoverImage, BlogProseLightbox } from '@/components/blog/article-image-lightbox'
import { ReadingProgress } from '@/components/blog/reading-progress'
import { ShareButton } from '@/components/blog/share-button'
import { formatPostDate, getAllSlugs, getPostBySlug, getRelatedPosts } from '@/lib/blog'
import { renderMarkdown } from '@/lib/markdown'
import { absoluteUrl, OG_IMAGE, truncate } from '@/lib/seo'
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld'
import { STN as SITE_NAME, SITE_URL } from '@/lib/site'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return getAllSlugs().map(slug => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}

  const path = `/blog/${post.slug}`
  const url = absoluteUrl(path)
  const summary = truncate(post.excerpt)
  const image = post.coverImage
    ? { url: absoluteUrl(post.coverImage), alt: post.coverAlt ?? post.title }
    : OG_IMAGE

  return {
    title: post.title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      url,
      siteName: SITE_NAME,
      locale: 'en_NP',
      title: post.title,
      description: summary,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [post.author],
      tags: post.tags,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: summary,
      images: [image.url],
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const { html, toc } = await renderMarkdown(post.content)
  const related = getRelatedPosts(post.slug, 3)
  const canonicalUrl = absoluteUrl(`/blog/${post.slug}`)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: {
      '@type': 'Person',
      name: post.author,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    mainEntityOfPage: canonicalUrl,
    ...(post.coverImage ? { image: absoluteUrl(post.coverImage) } : {}),
  }

  return (
    <>
      <ReadingProgress />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-7 sm:px-8 lg:pt-10">
        <BreadcrumbJsonLd
          items={[
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: post.title, path: `/blog/${post.slug}` },
          ]}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        {/* Top back link */}
        <div className="mb-6">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-accent"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            All articles
          </Link>
        </div>

        <article>
          {/* Article header */}
          <header className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-tertiary">
              <span className="rounded-full bg-accent-light px-2.5 py-0.5 text-[0.68rem] font-bold text-accent">
                {post.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" aria-hidden="true" />
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden="true" />
                {post.readingMinutes} min read
              </span>
            </div>

            <h1 className="mt-3.5 font-[family-name:var(--font-editorial-serif)] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-text sm:text-5xl">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="mt-3 font-[family-name:var(--font-editorial-serif)] text-lg italic leading-relaxed text-text-secondary sm:text-xl">
                {post.subtitle}
              </p>
            )}
          </header>

          {/* Body + sticky rail */}
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
            <div className="min-w-0">
              {post.coverImage && (
                <BlogCoverImage
                  src={post.coverImage}
                  alt={post.coverAlt ?? post.title}
                  caption={post.coverCaption}
                />
              )}
              <BlogProseLightbox html={html} />

              {post.tags.length > 0 && (
                <div className="mt-10 flex flex-wrap gap-2 border-t border-border-light pt-6" aria-label="Tags">
                  {post.tags.map(tag => (
                    <span
                      key={tag}
                      className="rounded-full bg-bg-sunken px-3 py-1 text-xs font-medium text-text-secondary"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <footer className="mt-8 rounded-2xl border border-border bg-bg-elevated p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <strong className="block text-sm font-semibold text-text">
                      Spot something outdated or wrong?
                    </strong>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-text-secondary">
                      Drishti is built in the open. Send the page link and the official source document to our issue tracker and we will update it.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://github.com/Shubhamnpk/drishti/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-semibold text-text transition-colors hover:border-accent hover:text-accent"
                    >
                      Report an issue <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    <ShareButton title={post.title} url={canonicalUrl} />
                  </div>
                </div>
              </footer>
            </div>

            <aside className="order-first flex flex-col gap-4 lg:sticky lg:top-[84px] lg:order-last" aria-label="Article author, navigation and related tools">
              <div className="rounded-2xl border border-border bg-bg-elevated p-4">
                <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-text-tertiary">
                  Written by
                </p>
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-light font-[family-name:var(--font-editorial-serif)] text-base font-semibold text-accent"
                  >
                    {post.author.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 text-xs">
                    <strong className="block truncate font-semibold text-text">{post.author}</strong>
                    <span className="block truncate text-text-tertiary">
                      {post.authorRole ?? 'Drishti contributor'}
                    </span>
                  </div>
                </div>
                {post.updated && (
                  <p className="mt-2.5 text-[0.68rem] text-text-tertiary">
                    Updated {formatPostDate(post.updated)}
                  </p>
                )}
                <div className="mt-3.5 border-t border-border-light pt-3.5">
                  <ShareButton title={post.title} url={canonicalUrl} />
                </div>
              </div>

              <ArticleToc headings={toc} />

              {post.relatedRoutes.length > 0 && (
                <div className="rounded-2xl border border-border bg-bg-elevated p-4">
                  <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-text-tertiary">
                    Try it on Drishti
                  </p>
                  <div className="flex flex-col gap-2">
                    {post.relatedRoutes.map(route => (
                      <Link
                        key={route.href}
                        href={route.href}
                        className="group flex items-center justify-between gap-2.5 rounded-xl border border-border-light bg-bg-sunken/70 px-3 py-2.5 transition-all hover:border-accent/40 hover:bg-accent-light/40"
                      >
                        <span className="min-w-0">
                          <strong className="block truncate text-xs font-semibold text-text group-hover:text-accent">
                            {route.label}
                          </strong>
                          <small className="block text-[0.68rem] leading-snug text-text-tertiary">
                            {route.desc}
                          </small>
                        </span>
                        <ArrowUpRight className="size-3.5 shrink-0 text-text-tertiary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </article>

        {/* Related stories */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-border pt-10" aria-label="Keep reading">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium tracking-[-0.02em] text-text">
                Keep reading
              </h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                View all <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map(item => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
                >
                  <PostCover
                    coverImage={item.coverImage}
                    coverAlt={item.coverAlt}
                    title={item.title}
                    category={item.category}
                    size="card"
                    className="aspect-[16/9] w-full border-b border-border-light"
                  />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-2.5 text-[0.68rem] text-text-tertiary">
                      <span className="font-bold text-accent">{item.category}</span>
                      <time dateTime={item.date}>{formatPostDate(item.date)}</time>
                    </div>
                    <h3 className="mt-1.5 font-[family-name:var(--font-editorial-serif)] text-lg font-medium leading-snug text-text transition-colors group-hover:text-accent">
                      {item.title}
                    </h3>
                    <div className="mt-auto flex items-center justify-between pt-3 text-xs text-text-tertiary">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        {item.readingMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-accent">
                        Read <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
