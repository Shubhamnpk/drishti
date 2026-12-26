import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal disaster incidents, earthquakes, floods and relief data',
  description: 'Explore official Nepal disaster incident records, landslides, floods, fires, reported damage, relief distributions and BIPAD risk data.',
  path: '/disasters',
  keywords: [
    'Nepal disasters',
    'BIPAD portal Nepal',
    'Nepal flood alerts',
    'Nepal landslide data',
    'Nepal earthquake loss data',
    'विपद् नेपाल',
  ],
})

export default function DisastersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
