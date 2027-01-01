import type { Metadata } from 'next'
import { NationalMapLoader } from '@/components/national-map-loader'
import { AtlasEntryFallback } from '@/components/map/atlas-overview'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Interactive Nepal map: agriculture, census, wards, highways and hazards',
  description: 'Full-screen 2D and 3D interactive atlas of Nepal with agriculture production, Census 2021, economy, police, women safety, highways, mapped wards, hydropower plants, weather, earthquakes and disasters.',
  path: '/map',
  keywords: [
    'Nepal map',
    'Nepal interactive map',
    'Nepal atlas',
    'Nepal district map',
    'Nepal province map',
    'Nepal ward map',
    'Nepal agriculture map',
    'Nepal crop production map',
    'Nepal livestock data map',
    'Nepal census map',
    'Nepal economy map',
    'Nepal highway map',
    'Nepal 3D map',
    'Nepal terrain map',
    'Nepal hydropower map',
    'Nepal disaster map',
    'Nepal earthquake map',
    'Nepal rainfall PM2.5 map',
    'Nepal police data map',
    'Nepal women safety map',
    'nepal naksa',
    'nepal maps',
    'नेपाल नक्सा',
    'कृषि तथ्याङ्क नक्सा',
  ],
})

export default function MapPage() {
  return (
    <main className="atlas-page">
      <NationalMapLoader />
      <AtlasEntryFallback />
    </main>
  )
}
