import type { Metadata } from 'next'
import { NationalMapLoader } from '@/components/national-map-loader'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal national map: infrastructure, hydropower and hazards',
  description: 'Full-screen interactive map of Nepal: public infrastructure projects, hydropower plants, earthquakes, weather stations, river flood levels and disaster incidents. Drill from province to district and palika.',
  path: '/map',
})

export default function MapPage() {
  return (
    <main className="atlas-page">
      {/* Warm the tile and geo origins before the atlas chunk hydrates, so the
          first satellite screen and the boundary shards start downloading early. */}
      <link rel="preconnect" href="https://tiles.openfreemap.org" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://server.arcgisonline.com" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://s3.amazonaws.com" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://datanepal.org" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://bipadportal.gov.np" crossOrigin="anonymous" />
      <NationalMapLoader />
    </main>
  )
}
