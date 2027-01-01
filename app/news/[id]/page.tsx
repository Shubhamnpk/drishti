import { ContentText, ContentNumber, ContentDate } from '@/components/content-language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock, Download, FileText, Heart, MessageCircle } from 'lucide-react'
import { ArticleAttachmentImage, BlogCoverImage } from '@/components/blog/article-image-lightbox'
import { ShareButton } from '@/components/blog/share-button'
import { FilingDocuments } from '@/components/documents/filings'
import { NewsArticleBody } from '@/components/news/article-body'
import { timeAgo } from '@/lib/time'
import { fetchNepalGovUpdate, formatNepalGovDate, isNepaliText, NEPAL_GOV_UPDATES_API, nepalGovAttachmentImageUrl, nepalGovAttachmentUrl, nepalGovThumbnailUrl, nepalGovUpdatePageUrl } from '@/lib/nepal-gov-updates'
import { absoluteUrl, pageMetadata, truncate } from '@/lib/seo'

type Props = { params: Promise<{ id: string }> }

async function getUpdate(id: string) {
  try { return await fetchNepalGovUpdate(id) } catch { return null }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const item = /^[\w-]{1,100}$/u.test(id) ? await getUpdate(id) : null
  if (!item) return { title: 'News story not found', robots: { index: false, follow: true } }
  return pageMetadata({
    title: item.title,
    description: truncate(item.content, 155),
    path: `/news/${encodeURIComponent(id)}`,
    noindex: true,
    image: item.thumbnailFilename ? `${NEPAL_GOV_UPDATES_API}/updates/${encodeURIComponent(id)}/thumbnail` : undefined,
    imageAlt: item.thumbnailFilename ? `${item.title} news photo` : undefined,
  })
}

export default async function NewsDetailPage({ params }: Props) {
  const { id } = await params
  if (!/^[\w-]{1,100}$/u.test(id)) notFound()
  const item = await getUpdate(id)
  if (!item) notFound()

  const lang = isNepaliText(`${item.title} ${item.content}`) ? 'ne' : 'en'
  const department = item.author?.departmentUnit?.name || item.author?.department || 'Government of Nepal'
  const date = item.updatedAt || item.createdAt
  const relativeDate = timeAgo(date)
  const readingMinutes = Math.max(1, Math.round(item.content.trim().split(/\s+/u).filter(Boolean).length / 200))

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-7 sm:px-8 lg:pt-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/news"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-accent"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <ContentText label="All news" />
        </Link>
        <ShareButton title={item.title} url={absoluteUrl(`/news/${encodeURIComponent(item.id)}`)} />
      </div>

      <article>
        <header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-tertiary">
            <span className="rounded-full bg-accent-light px-2.5 py-0.5 text-type-caption font-bold text-accent">{department}</span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" aria-hidden="true" />
              <time dateTime={date}><ContentDate iso={date} fallback={formatNepalGovDate(date)} /></time>
            </span>
            {relativeDate && <span>{relativeDate}</span>}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden="true" />
              <ContentNumber value={readingMinutes} /> <ContentText label="min read" />
            </span>
            <span><ContentText label="Official government update" /></span>
          </div>

          <h1
            lang={isNepaliText(item.title) ? 'ne' : 'en'}
            className="mt-3.5 text-balance font-[family-name:var(--font-editorial-serif)] text-3xl font-medium leading-[1.12] tracking-[-0.03em] text-text sm:text-5xl"
          >
            {item.title}
          </h1>

          {item.author?.name && (
            <div className="mt-6 border-t border-border-light pt-4 text-sm text-text-secondary">
              <ContentText label="Published by" /> <strong className="font-semibold text-text">{item.author.name}</strong>
            </div>
          )}
        </header>

        {item.thumbnailFilename && (
          <div className="mt-8">
            <BlogCoverImage
              src={nepalGovThumbnailUrl(item.id)}
              alt={`Image accompanying: ${item.title}`}
              caption="Image from the official source record on nepal.gov.np."
            />
          </div>
        )}

        <section className={item.thumbnailFilename ? 'mt-0' : 'mt-8'} aria-label="News story">
          <NewsArticleBody text={item.content} lang={lang} bare />
        </section>

        {item.attachments.length > 0 && (
          <section className="mt-10 border-t border-border-light pt-6" aria-label="Documents and attachments">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-text"><FileText size={16} aria-hidden="true" /> <ContentText label="Documents &amp; attachments" /></h2>
            <ul className="divide-y divide-border-light">
              {item.attachments.map(file => {
                const url = nepalGovAttachmentUrl(item.id, file.id)
                const isPdf = file.mimeType.toLowerCase().includes('pdf') || file.filename.toLowerCase().endsWith('.pdf')
                const isImage = file.mimeType.toLowerCase().startsWith('image/')

                return (
                  <li key={file.id} className="flex items-center gap-3 py-3">
                    {isImage
                      ? <ArticleAttachmentImage src={nepalGovAttachmentImageUrl(item.id, file.id)} alt={file.filename} />
                      : <FileText size={17} className="shrink-0 text-accent" aria-hidden="true" />}
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <strong className="truncate text-sm font-semibold text-text">{file.filename}</strong>
                      <small className="text-xs text-text-tertiary">{file.mimeType} · {(file.size / 1024).toFixed(0)} KB</small>
                    </span>
                    {isPdf && <FilingDocuments documents={[{ name: file.filename, url }]} title={file.filename} label="Preview PDF" />}
                    <a href={url} target="_blank" rel="noreferrer" aria-label={`Open ${file.filename}`} className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-accent">
                      <Download size={16} aria-hidden="true" />
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {(item.likes.length > 0 || item.comments.length > 0) && (
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-text-secondary" aria-label="Reader engagement">
            {item.likes.length > 0 && <span className="inline-flex items-center gap-1.5"><Heart size={15} aria-hidden="true" /> <ContentNumber value={item.likes.length} /> <ContentText label="likes" /></span>}
            {item.comments.length > 0 && <span className="inline-flex items-center gap-1.5"><MessageCircle size={15} aria-hidden="true" /> <ContentNumber value={item.comments.length} /> <ContentText label="comments" /></span>}
          </div>
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-xs text-text-tertiary">
          <span><ContentText label="This story is reproduced from the Government of Nepal portal." /></span>
          <a className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" href={nepalGovUpdatePageUrl(item.id)} target="_blank" rel="noreferrer">
            <ContentText label="Open source record" /> <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </footer>
      </article>
    </main>
  )
}
