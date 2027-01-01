import type { Metadata } from 'next'
import { BillsBoard } from '@/components/bills/board'
import { fetchBillsEnriched } from '@/lib/parliament'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'

export const metadata: Metadata = pageMetadata({
  title: 'Federal Parliament bills tracker (विधेयक)',
  description:
    'Every bill in Nepal\u2019s federal parliament (संघीय संसद विधेयक), tracked from registration to presidential certification with committee scrutiny, ministries and official PDF records.',
  path: '/bills',
  keywords: [
    'Nepal parliament bills',
    'Nepal bills tracker',
    'Federal Parliament Nepal',
    'Nepal laws and acts',
    'House of Representatives bills',
    'National Assembly bills',
    'विधेयक नेपाल',
    'संघीय संसद विधेयक',
  ],
})

export const revalidate = 3600

export default async function BillsPage() {
  const bills = await fetchBillsEnriched()
  return (
    <>
      <DatasetJsonLd
        name="Nepal Federal Parliament Bills Tracker"
        description="Legislative tracker covering bills registered in Nepal's House of Representatives and National Assembly, presenting ministries, stages and official PDF records."
        path="/bills"
        keywords={['Nepal parliament bills', 'विधेयक', 'संघीय संसद', 'Nepal legislation', 'House of Representatives', 'National Assembly']}
      />
      <BillsBoard bills={bills} />
    </>
  )
}
