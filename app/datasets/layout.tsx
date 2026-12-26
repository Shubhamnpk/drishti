import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal open data catalog and downloadable datasets',
  description: 'Search public datasets about Nepal covering Census 2021, agriculture, economy, government, health, education and environment.',
  path: '/datasets',
  keywords: [
    'Nepal open data',
    'Nepal datasets',
    'Open Data Nepal',
    'Nepal CSV datasets',
    'Nepal agriculture data',
    'Nepal census data download',
    'नेपाल खुला तथ्याङ्क',
  ],
})

export default function DatasetsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
