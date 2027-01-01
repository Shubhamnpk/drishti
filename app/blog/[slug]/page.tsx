import { ContentText, ContentNumber, ContentDate } from '@/components/content-language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight, Calendar, Clock, ExternalLink } from 'lucide-react'
import { ArticleVideo } from '@/components/blog/article-video'
import { ArticleToc } from '@/components/blog/article-toc'
import { PostCover } from '@/components/blog/post-cover'
import { PaddyComparison } from '@/components/blog/paddy-comparison'
import { BlogCoverImage, BlogProseLightbox } from '@/components/blog/article-image-lightbox'
import { ReadingProgress } from '@/components/blog/reading-progress'
import { ShareButton } from '@/components/blog/share-button'
import { formatPostDate, getAllSlugs, getPostBySlug, getRelatedPosts } from '@/lib/blog'
import { renderMarkdown } from '@/lib/markdown'
import { absoluteUrl, dynamicOgUrl, truncate } from '@/lib/seo'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-json-ld'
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
    : { url: dynamicOgUrl({ title: post.title, description: summary, kicker: post.category }), width: 1200, height: 630, alt: post.title }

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
  const paddyData = post.interactive === 'paddy-comparison'
    ? await Promise.all([
        import('@/lib/map-data/agriculture/prod-paddy.json'),
        import('@/lib/map-data/agriculture/paddy-yield.json'),
      ])
    : null
  if (paddyData) toc.push({ id: 'compare-paddy', text: 'Compare paddy across districts', level: 2 })
  if (post.exercise) toc.push({ id: 'try-it-yourself', text: 'Try it yourself', level: 2 })
  if (post.video) toc.push({ id: 'related-video', text: 'Watch the related episode', level: 2 })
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
      '@type': post.author === SITE_NAME ? 'Organization' : 'Person',
      name: post.author,
      ...(post.author === SITE_NAME ? { url: absoluteUrl('/about') } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    articleSection: post.category,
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

        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-accent"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <ContentText label="All articles" />
          </Link>
          {post.kind === 'guide' && post.slug !== 'drishti-guides' && (
            <Link href="/blog/drishti-guides" className="text-xs font-semibold text-text-secondary transition-colors hover:text-accent">
              <ContentText label="Guide index" />
            </Link>
          )}
        </div>

        <article>
          <header className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-tertiary">
              <span className="rounded-full bg-accent-light px-2.5 py-0.5 text-type-caption font-bold text-accent">
                <ContentText label={post.category} />
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" aria-hidden="true" />
                <time dateTime={post.date}><ContentDate iso={post.date} fallback={formatPostDate(post.date)} /></time>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden="true" />
                <ContentNumber value={post.readingMinutes} /> <ContentText label="min read" />
              </span>
            </div>

            <h1 lang="en" className="mt-3.5 font-[family-name:var(--font-editorial-serif)] text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-text sm:text-5xl">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="mt-3 font-[family-name:var(--font-editorial-serif)] text-lg italic leading-relaxed text-text-secondary sm:text-xl">
                {post.subtitle}
              </p>
            )}
          </header>

          <p className="mt-4 text-xs leading-relaxed text-text-tertiary"><ContentText label="Article titles and text remain in their original language." /></p>
          {/* Body + sticky rail */}
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
            <div className="min-w-0">
              {post.coverImage && (
                <BlogCoverImage
                  src={post.coverImage}
                  alt={post.coverAlt ?? post.title}
                  caption={post.coverCaption}
                  contain={post.kind === "story" || post.coverImage?.startsWith("/blog/guides/")}
                />
              )}
              <div lang="en"><BlogProseLightbox html={html} /></div>
              {paddyData && <PaddyComparison production={paddyData[0].default.years} yieldPerHectare={paddyData[1].default.years} />}
              {post.exercise && (
                <section id="try-it-yourself" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-bg-elevated p-4 sm:p-6">
                  <h2 className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium text-text"><ContentText label="Try it yourself" /></h2>
                  <p className="mt-2 text-sm leading-relaxed text-text">{post.exercise.question}</p>
                  <details className="mt-4 border-t border-border pt-3 text-sm">
                    <summary className="cursor-pointer font-semibold text-accent"><ContentText label="Show what to look for" /></summary>
                    <p className="mt-2 leading-relaxed text-text-secondary">{post.exercise.answer}</p>
                  </details>
                </section>
              )}

              {post.video && <ArticleVideo video={post.video} />}

              <footer className="mt-8 rounded-2xl border border-border bg-bg-elevated p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <strong className="block text-sm font-semibold text-text">
                      <ContentText label="Spot something outdated or wrong?" />
                    </strong>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-text-secondary">
                      <ContentText label="Drishti is built in the open. Send the page link and the official source document to our issue tracker and we will update it." />
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://github.com/Shubhamnpk/drishti/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-semibold text-text transition-colors hover:border-accent hover:text-accent"
                    >
                      <ContentText label="Report an issue" /> <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    <ShareButton title={post.title} url={canonicalUrl} />
                  </div>
                </div>
              </footer>
            </div>

            <aside className="order-first flex flex-col gap-4 lg:sticky lg:top-[84px] lg:order-last" aria-label="Article author, navigation and related tools">
              <div className="rounded-2xl border border-border bg-bg-elevated p-4">
                <p className="mb-3 text-type-caption font-bold uppercase tracking-[0.12em] text-text-tertiary">
                  <ContentText label="Written by" />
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
                  <p className="mt-2.5 text-type-caption text-text-tertiary">
                    <ContentText label="Updated" /> <ContentDate iso={post.updated} fallback={formatPostDate(post.updated)} />
                  </p>
                )}
                <div className="mt-3.5 border-t border-border-light pt-3.5">
                  <ShareButton title={post.title} url={canonicalUrl} />
                </div>
              </div>

              <ArticleToc headings={toc} />

              {post.relatedRoutes.length > 0 && (
                <div className="rounded-2xl border border-border bg-bg-elevated p-4">
                  <p className="mb-3 text-type-caption font-bold uppercase tracking-[0.12em] text-text-tertiary">
                    <ContentText label="Try it on Drishti" />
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
                          <small className="block text-type-caption leading-snug text-text-tertiary">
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

        {related.length > 0 && (
          <section className="mt-16 border-t border-border pt-10" aria-label="Keep reading">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium tracking-[-0.02em] text-text">
                <ContentText label="Keep reading" />
              </h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <ContentText label="View all" /> <ArrowRight className="size-3.5" aria-hidden="true" />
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
                    contain={item.kind === "story" || item.coverImage?.startsWith("/blog/guides/")}
                    title={item.title}
                    category={item.category}
                    size="card"
                    className="aspect-[16/9] w-full border-b border-border-light"
                  />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-2.5 text-type-caption text-text-tertiary">
                      <span className="font-bold text-accent"><ContentText label={item.category} /></span>
                      <time dateTime={item.date}><ContentDate iso={item.date} fallback={formatPostDate(item.date)} /></time>
                    </div>
                    <h3 className="mt-1.5 font-[family-name:var(--font-editorial-serif)] text-lg font-medium leading-snug text-text transition-colors group-hover:text-accent">
                      {item.title}
                    </h3>
                    <div className="mt-auto flex items-center justify-between pt-3 text-xs text-text-tertiary">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        <ContentNumber value={item.readingMinutes} /> <ContentText label="min" />
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-accent">
                        <ContentText label="Read" /> <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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
