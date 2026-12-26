import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal weather, air quality (PM2.5), rivers and earthquakes',
  description: 'Monitor live Nepal weather forecasts, Kathmandu air quality (AQI/PM2.5), river conditions, earthquakes and DHM/BIPAD alerts.',
  path: '/environment',
  keywords: [
    'Nepal weather today',
    'Kathmandu air quality',
    'Kathmandu PM2.5',
    'Nepal earthquake today',
    'DHM Nepal weather',
    'Nepal river flood level',
    'नेपाल मौसम',
    'भूकम्प नेपाल',
  ],
})

export default function EnvironmentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
