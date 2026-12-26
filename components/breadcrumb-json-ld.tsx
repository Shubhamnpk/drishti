import { absoluteUrl } from '@/lib/seo'

export type BreadcrumbItem = {
  name: string
  path: string
}

/**
 * Schema.org BreadcrumbList JSON-LD for nested routes so Google and Bing can
 * show clean breadcrumb trails instead of raw URLs in search results.
 */
export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
