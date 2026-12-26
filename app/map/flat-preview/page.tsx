import type { Metadata } from 'next'
import { FlatMapPreview } from '@/components/flat-map-preview'

export const metadata: Metadata = {
  title: 'Flat MapLibre preview',
  robots: { index: false, follow: false },
}

export default function FlatMapPreviewPage() {
  return <main className="atlas-page"><FlatMapPreview /></main>
}
