import type { Metadata } from 'next'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { pageMetadata } from '@/lib/seo'
import { SITE_NAME } from '@/lib/site'

export function generateStaticParams() {
  return LOCAL_UNITS.flatMap((unit) => {
    const district = DISTRICTS.find((item) => item.name === unit.district)
    return district ? [{ district: district.slug, palika: unit.slug }] : []
  })
}

export async function generateMetadata({ params }: { params: Promise<{ district: string; palika: string }> }): Promise<Metadata> {
  const { district: districtSlug, palika: palikaSlug } = await params
  const district = DISTRICTS.find((item) => item.slug === districtSlug)
  const palika = district && LOCAL_UNITS.find((item) => item.district === district.name && item.slug === palikaSlug)
  if (!district || !palika) return { title: 'Local unit not found', robots: { index: false, follow: true } }
  return {
    ...pageMetadata({
      title: `${palika.name}, ${district.name} District`,
      description: `View the ${palika.name} local government profile in ${district.name}, ${district.province}, Nepal, with census, area, weather, map and nearby-place information.`,
      path: `/districts/${district.slug}/${palika.slug}`,
    }),
    // The page beneath this layout is a client component, so the root title
    // template ("%s | Drishti") never reaches it and all 753 palika tabs showed
    // an unbranded title. Set it absolutely instead.
    title: { absolute: `${palika.name}, ${district.name} District | ${SITE_NAME}` },
  }
}

export default function PalikaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
