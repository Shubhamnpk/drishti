import { absoluteUrl } from '@/lib/seo'
import { SITE_URL, STN } from '@/lib/site'

type DatasetJsonLdProps = {
  name: string
  description: string
  path: string
  keywords?: string[]
  license?: string
  spatialCoverage?: string
  creatorName?: string
}

/**
 * Schema.org Dataset JSON-LD so Google Dataset Search and Bing recognize
 * Drishti's structured public data hubs.
 */
export function DatasetJsonLd({
  name,
  description,
  path,
  keywords = [],
  license = 'https://opensource.org/licenses/MIT',
  spatialCoverage = 'Nepal',
  creatorName = `${STN} Nepal`,
}: DatasetJsonLdProps) {
  const url = absoluteUrl(path)
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name,
    description,
    url,
    sameAs: url,
    isAccessibleForFree: true,
    license,
    spatialCoverage: {
      '@type': 'Place',
      name: spatialCoverage,
    },
    inLanguage: ['en', 'ne'],
    creator: {
      '@type': 'Organization',
      name: creatorName,
      url: SITE_URL,
    },
    ...(keywords.length > 0 ? { keywords } : {}),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
