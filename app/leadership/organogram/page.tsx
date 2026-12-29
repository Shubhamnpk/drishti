import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Building2 } from 'lucide-react'
import { Organogram } from '@/components/organogram'
import { OrganogramNavigation } from '@/components/organogram-navigation'
import { InstitutionOrganogram } from '@/components/institution-organogram'
import { StateOrganogramCharts } from '@/components/institution-organogram-dialog'
import { ORG_AS_OF } from '@/lib/organogram'
import { pageMetadata } from '@/lib/seo'
import { resolveOrganogramTarget } from '@/lib/organogram-target'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal government organogram: President to local wards',
  description:
    'Interactive map of Nepal\'s power structure under the Constitution of Nepal 2015: the President, Prime Minister and Council of Ministers, every ministry and its departments and agencies, Parliament, courts, constitutional bodies, seven provincial governments, district administration and 753 local units, with the current office holders.',
  path: '/leadership/organogram',
})

export default async function OrganogramPage({ searchParams }: { searchParams: Promise<{ target?: string | string[] }> }) {
  const initialTarget = resolveOrganogramTarget((await searchParams).target)
  return (
    <main className="content-wrap org-page max-sm:[&~footer_.footer-links]:hidden!">
      <header className="org-page-header max-sm:gap-1! max-sm:pb-0! max-sm:mb-3! max-sm:border-0!">
        <div className="org-page-title">
          <p className="eyebrow max-sm:hidden!">CONSTITUTION OF NEPAL 2015 · AS OF {ORG_AS_OF.toUpperCase()}</p>
          <h1 className="max-sm:text-xl! max-sm:leading-tight!">State Organogram</h1>
          <p className="org-page-sub max-sm:hidden!">नेपालको संवैधानिक तथा प्रशासनिक संरचना (संघ, प्रदेश, जिल्ला र स्थानीय तह)</p>
        </div>
        <div className="org-page-actions flex items-center flex-wrap gap-[.45rem] max-sm:hidden!">
          <Link href="/agencies" className="org-back">
            <Building2 size={13} />
            Agencies directory
            <ArrowRight size={13} />
          </Link>
          <Link href="/leadership" className="org-back">
            <ArrowLeft size={13} />
            Leadership
          </Link>
        </div>
      </header>
      <StateOrganogramCharts charts={{
        'nepal-police': <InstitutionOrganogram institution="nepal-police" embedded />,
        'nepal-army': <InstitutionOrganogram institution="nepal-army" embedded />,
      }}>
        <OrganogramNavigation current="state" />
        <Organogram key={initialTarget ?? 'default'} initialTarget={initialTarget} />
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          A note on this organogram: it is a work in progress. We are still researching and verifying
          officeholders, structures and sources, so some information may not be exact yet. We try our
          best to get every detail right, and where sources disagree we flag the uncertainty. If you
          spot a problem, or you have a better source, please{' '}
          <a href="https://github.com/Shubhamnpk/drishti/issues" target="_blank" rel="noreferrer" className="text-accent">report it on GitHub</a>.
        </p>
      </StateOrganogramCharts>
    </main>
  )
}
