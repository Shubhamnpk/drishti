import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Search Drishti',
  description: 'Search Drishti pages, Nepal provinces, districts, palikas, leaders, parties, NEPSE stocks, companies, projects, agencies, blog guides and open datasets.',
  path: '/search',
  noindex: true,
})

export default function SearchLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
