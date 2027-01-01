import type { Metadata } from 'next'
import { DISTRICTS, PROVINCES } from '@/lib/geo-constants'
import { DISTRICT_SEO } from '@/lib/place-seo'
import { notFound } from 'next/navigation'
import { pageMetadata } from '@/lib/seo'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-json-ld'

export const dynamicParams = false
export function generateStaticParams() {
  return DISTRICTS.map(d => ({ district: d.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ district: string }> }): Promise<Metadata> {
  const { district: slug } = await params
  const district = DISTRICTS.find((item) => item.slug === slug)
  if (!district) return { title: 'District not found', robots: { index: false, follow: true } }
  return pageMetadata({
    title: `${district.name} District: Population, Local Units & Map`,
    description:
      DISTRICT_SEO[district.slug] ??
      `Census profile, local governments, area, weather, maps and nearby places for ${district.name} District in ${district.province} Province, Nepal.`,
    path: `/districts/${district.slug}`,
  })
}

export default async function DistrictLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ district: string }> }>) {
  const { district: slug } = await params
  const district = DISTRICTS.find((item) => item.slug === slug)
  if (!district) notFound()
  const province = district ? PROVINCES.find((p) => p.name === district.province) : undefined
  return (
    <>
      {district && (
        <BreadcrumbJsonLd
          items={[
            { name: 'Home', path: '/' },
            { name: 'Places', path: '/places' },
            ...(province ? [{ name: `${province.name} Province`, path: `/provinces/${province.slug}` }] : []),
            { name: `${district.name} District`, path: `/districts/${district.slug}` },
          ]}
        />
      )}
      {children}
    </>
  )
}
