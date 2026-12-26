import type { Metadata } from 'next'
import { STN, SITE_URL } from '@/lib/site'

/** Brand share card used whenever a page has no share-specific image. */
export const OG_IMAGE = {
  url: '/og-default.png',
  width: 1200,
  height: 630,
  alt: `${STN} Nepal public data and accountability platform`,
}

type PageMetadataInput = {
  title: string
  description: string
  /** Canonical path for this page, always starting with a slash. */
  path: string
  keywords?: string[]
  noindex?: boolean
  image?: string
  imageAlt?: string
}

/** Absolute URL for a site path. Used by metadata and structured data. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

/**
 * Collapse whitespace and cut on a word boundary so a description never ends
 * mid-word. The old `.slice(0, 140)` calls could split the Nepali "रु" glyph
 * and leave a stray "र" in the head.
 */
export function truncate(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  const body = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut
  return `${body.replace(/[\s,;:.\u2013\u2014/|]+$/, '')}\u2026`
}

/**
 * Build a complete metadata block for a page: title, description, canonical,
 * Open Graph and Twitter. Next.js inherits openGraph from the root layout
 * wholesale unless a segment sets it, which is why every page used to share the
 * homepage's social title. This helper sets all of it explicitly.
 */
export function pageMetadata({ title, description, path, keywords, noindex = false, image, imageAlt }: PageMetadataInput): Metadata {
  const url = absoluteUrl(path)
  const summary = truncate(description)
  const socialImage = inputImage({ image, imageAlt, title, description: summary })

  return {
    title,
    description: summary,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url,
      siteName: STN,
      locale: 'en_NP',
      // The root layout's openGraph.title template appends " | Drishti", so
      // pass the plain title here and let Next apply the brand once.
      title,
      description: summary,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: summary,
      images: [socialImage.url],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

/** Build a dynamic 1200×630 Open Graph card URL for a page without a custom photo. */
export function dynamicOgUrl({ title, description, kicker }: { title: string; description?: string; kicker?: string }): string {
  const params = new URLSearchParams()
  params.set('title', truncate(title, 90))
  if (description) params.set('sub', truncate(description, 130))
  if (kicker) params.set('kicker', kicker)
  return absoluteUrl(`/api/og?${params.toString()}`)
}

function inputImage({ image, imageAlt, title, description }: { image?: string; imageAlt?: string; title: string; description?: string }) {
  // Share cards need an absolute URL, and the logo field is a site path since
  // the logos were copied into public/.
  if (image) {
    return {
      url: image.startsWith('/') ? absoluteUrl(image) : image,
      alt: imageAlt ?? `${title} image`,
    }
  }
  return {
    url: dynamicOgUrl({ title, description }),
    width: 1200,
    height: 630,
    alt: `${title} — ${STN} Nepal`,
  }
}
