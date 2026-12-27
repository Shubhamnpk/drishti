import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Building2 } from 'lucide-react'
import { Organogram } from '@/components/organogram'
import { OrganogramNavigation } from '@/components/organogram-navigation'
import { InstitutionOrganogram } from '@/components/institution-organogram'
import { StateOrganogramCharts } from '@/components/institution-organogram-dialog'
import { ORG_AS_OF } from '@/lib/organogram'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal government organogram: President to local wards',
  description:
    'Interactive map of Nepal\'s power structure under the Constitution of Nepal 2015: the President, Prime Minister and Council of Ministers, every ministry and its departments and agencies, Parliament, courts, constitutional bodies, seven provincial governments, district administration and 753 local units, with the current office holders.',
  path: '/leadership/organogram',
})

export default function OrganogramPage() {
  return (
    <main className="content-wrap org-page">
      <header className="org-page-header">
        <div className="org-page-title">
          <p className="eyebrow">CONSTITUTION OF NEPAL 2015 · AS OF {ORG_AS_OF.toUpperCase()}</p>
          <h1>State Organogram</h1>
          <p className="org-page-sub">नेपालको संवैधानिक तथा प्रशासनिक संरचना (संघ, प्रदेश, जिल्ला र स्थानीय तह)</p>
        </div>
        <div className="org-page-actions">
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
        <Organogram />
      </StateOrganogramCharts>
    </main>
  )
}
