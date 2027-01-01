import { STN, SITE_URL } from '@/lib/site'

const websiteData = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: STN,
  alternateName: ['Drishti Nepal', 'Drishti Public Data Nepal'],
  description:
    'Open public data and civic intelligence platform for Nepal covering NEPSE market, parliament bills, Census 2021, government agencies, infrastructure projects and interactive maps.',
  inLanguage: 'en',
  publisher: { '@id': `${SITE_URL}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
}

const organizationData = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: STN,
  alternateName: 'Drishti Nepal',
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/icon-512.png`,
    width: 512,
    height: 512,
    caption: `${STN} logo`,
  },
  description:
    'Drishti Nepal is an open public data and civic intelligence platform that brings Nepal government records, parliament bills, census data, infrastructure, NEPSE market and environment data into one place, with every figure traced back to its official source.',
  sameAs: ['https://github.com/Shubhamnpk/drishti'],
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [websiteData, organizationData],
}

export function WebsiteStructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
    />
  )
}
