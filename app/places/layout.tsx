import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal provinces, 77 districts and 753 local units (प्रदेश, जिल्ला, पालिका)',
  description: 'Browse Census 2021 profiles, maps, weather and local governments for Nepal’s 7 provinces, 77 districts and 753 municipalities and rural municipalities.',
  path: '/places',
  keywords: [
    '7 provinces of Nepal',
    '77 districts of Nepal',
    '753 local units Nepal',
    'Nepal palika list',
    'municipalities in Nepal',
    'rural municipalities Nepal',
    'नगरपालिका नेपाल',
    'गाउँपालिका नेपाल',
  ],
})

export default function PlacesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <DatasetJsonLd
        name="Nepal Administrative Units: 7 Provinces, 77 Districts & 753 Palikas"
        description="Census 2021 demographics, boundaries, weather and elected local government profiles for every province, district and local unit in Nepal."
        path="/places"
        keywords={['Nepal districts', 'Nepal provinces', '753 local units', 'palika', 'नगरपालिका', 'गाउँपालिका', 'Census 2021 Nepal']}
      />
      {children}
    </>
  )
}
