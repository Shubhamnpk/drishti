import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Calendar, Clock, ExternalLink } from 'lucide-react'
import { ArticleToc } from '@/components/blog/article-toc'
import { BlogCoverImage, BlogProseLightbox } from '@/components/blog/article-image-lightbox'
import { ReadingProgress } from '@/components/blog/reading-progress'
import { ShareButton } from '@/components/blog/share-button'
import { formatPostDate, getAllSlugs, getPostBySlug, getRelatedPosts } from '@/lib/blog'
import { renderMarkdown } from '@/lib/markdown'
import { absoluteUrl, OG_IMAGE, truncate } from '@/lib/seo'
import { STN, SITE_URL } from '@/lib/site'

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
      siteName: STN,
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
      name: STN,
      url: SITE_URL,
    },
    mainEntityOfPage: canonicalUrl,
    ...(post.coverImage ? { image: absoluteUrl(post.coverImage) } : {}),
  }

  return (
    <>
      <ReadingProgress />
      <main id="main-content" className="content-wrap blog-article-page">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <div className="blog-back-row">
          <Link href="/blog" className="blog-back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            All articles
          </Link>
          <ShareButton title={post.title} url={canonicalUrl} />
        </div>

        <article className="blog-article">
          <header className="blog-article-header">
            <div className="blog-meta-row">
              <span className="blog-cat-pill">{post.category}</span>
              <span className="blog-meta-sep" aria-hidden="true">·</span>
              <span className="blog-meta-icon-text">
                <Calendar size={12} aria-hidden="true" />
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              </span>
              <span className="blog-meta-sep" aria-hidden="true">·</span>
              <span className="blog-read-time">
                <Clock size={12} aria-hidden="true" />
                {post.readingMinutes} min read
              </span>
            </div>

            <h1 className="blog-article-title">{post.title}</h1>
            {post.subtitle && <p className="blog-article-subtitle">{post.subtitle}</p>}

            <div className="blog-byline">
              <div className="blog-byline-avatar" aria-hidden="true">
                {post.author.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <strong>{post.author}</strong>
                <span>
                  {post.authorRole ?? 'Drishti contributor'}
                  {post.updated ? ` · Updated ${formatPostDate(post.updated)}` : ''}
                </span>
              </div>
            </div>
          </header>

          {post.coverImage && (
            <BlogCoverImage
              src={post.coverImage}
              alt={post.coverAlt ?? post.title}
              caption={post.coverCaption}
            />
          )}

          <div className="blog-article-layout">
            <div className="blog-article-main">
              <BlogProseLightbox html={html} />

              {post.tags.length > 0 && (
                <div className="blog-tags" aria-label="Tags">
                  {post.tags.map(tag => (
                    <span key={tag} className="blog-tag">#{tag}</span>
                  ))}
                </div>
              )}

              <footer className="blog-article-footer">
                <div className="blog-feedback-card">
                  <div>
                    <strong>Spot something outdated or wrong?</strong>
                    <p>
                      Drishti is built in the open. Send the page link and the official source document to our issue tracker and we will update it.
                    </p>
                  </div>
                  <div className="blog-feedback-actions">
                    <a
                      href="https://github.com/Shubhamnpk/drishti/issues"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="outline-button"
                    >
                      Report an issue <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <ShareButton title={post.title} url={canonicalUrl} />
                  </div>
                </div>
              </footer>
            </div>

            <aside className="blog-article-rail" aria-label="Article navigation and related tools">
              <ArticleToc headings={toc} />

              {post.relatedRoutes.length > 0 && (
                <div className="blog-companion-card">
                  <p className="blog-toc-title">Try it on Drishti</p>
                  <div className="blog-companion-list">
                    {post.relatedRoutes.map(route => (
                      <Link key={route.href} href={route.href} className="blog-companion-link">
                        <span>
                          <strong>{route.label}</strong>
                          <small>{route.desc}</small>
                        </span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </article>

        {related.length > 0 && (
          <section className="blog-related" aria-label="Keep reading">
            <div className="blog-related-head">
              <h2>Keep reading</h2>
              <Link href="/blog" className="text-button">
                View all <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="blog-grid compact">
              {related.map(item => (
                <article key={item.slug} className="blog-card">
                  <Link href={`/blog/${item.slug}`} className="blog-card-link">
                    {item.coverImage && (
                      <div className="blog-card-media">
                        <img src={item.coverImage} alt={item.coverAlt ?? item.title} loading="lazy" />
                      </div>
                    )}
                    <div className="blog-card-body">
                      <div className="blog-meta-row">
                        <span className="blog-cat-pill">{item.category}</span>
                        <span className="blog-meta-sep" aria-hidden="true">·</span>
                        <time dateTime={item.date}>{formatPostDate(item.date)}</time>
                      </div>
                      <h3 className="blog-card-title">{item.title}</h3>
                      <div className="blog-card-foot">
                        <span className="blog-read-time">
                          <Clock size={12} aria-hidden="true" />
                          {item.readingMinutes} min read
                        </span>
                        <span className="blog-card-arrow" aria-hidden="true">
                          Read <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
