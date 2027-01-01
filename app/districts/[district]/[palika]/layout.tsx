import type { Metadata } from 'next'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { pageMetadata } from '@/lib/seo'
import { STN } from '@/lib/site'
import { notFound } from 'next/navigation'
import { palikaSeoTitle, palikaSeoDescription } from '@/lib/place-seo'

export const dynamicParams = false
export function generateStaticParams({ params }: { params: { district: string } }) {
  const district = DISTRICTS.find(d => d.slug === params.district)
  return district ? LOCAL_UNITS.filter(unit => unit.district === district.name).map(unit => ({ palika: unit.slug })) : []
}

export async function generateMetadata({ params }: { params: Promise<{ district: string; palika: string }> }): Promise<Metadata> {
  const { district: districtSlug, palika: palikaSlug } = await params
  const district = DISTRICTS.find((item) => item.slug === districtSlug)
  const palika = district && LOCAL_UNITS.find((item) => item.district === district.name && item.slug === palikaSlug)
  if (!district || !palika) return { title: 'Local unit not found', robots: { index: false, follow: true } }
  const title = palikaSeoTitle(district, palika)
  return {
    ...pageMetadata({
      title,
      description: palikaSeoDescription(district, palika),
      path: `/districts/${district.slug}/${palika.slug}`,
    }),
    // The page beneath this layout is a client component, so the root title
    // template ("%s | Drishti") never reaches it and all 753 palika tabs showed
    // an unbranded title. Set it absolutely instead.
    title: { absolute: `${title} | ${STN}` },
  }
}

export default async function PalikaLayout({ children, params }: Readonly<{ children: React.ReactNode; params: Promise<{ district: string; palika: string }> }>) {
  const { district: districtSlug, palika: palikaSlug } = await params
  const district = DISTRICTS.find(item => item.slug === districtSlug)
  if (!district || !LOCAL_UNITS.some(unit => unit.district === district.name && unit.slug === palikaSlug)) notFound()
  return children
}
