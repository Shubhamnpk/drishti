import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { InstitutionOrganogram } from '@/components/institutions/organogram'
import { OrganogramNavigation } from '@/components/organogram-navigation'
import { getInstitutionOrganogram, INSTITUTION_ORGANOGRAMS, ORGANOGRAM_PAGES } from '@/lib/institution-organograms'
import { pageMetadata } from '@/lib/seo'

type PageProps = { params: Promise<{ institution: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return ORGANOGRAM_PAGES.filter(page => page.slug !== 'state').map(page => ({ institution: page.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = getInstitutionOrganogram((await params).institution)
  if (!page) notFound()
  const chart = INSTITUTION_ORGANOGRAMS[page.slug]
  return pageMetadata({
    title: `${chart.title} organogram and ranks`,
    description: `${chart.description} Includes English and Nepali rank names with links to insignia references.`,
    path: page.href,
  })
}

export default async function InstitutionOrganogramPage({ params }: PageProps) {
  const page = getInstitutionOrganogram((await params).institution)
  if (!page) notFound()
  return (
    <main className="content-wrap org-page">
      <OrganogramNavigation current={page.slug} />
      <InstitutionOrganogram institution={page.slug} />
    </main>
  )
}
