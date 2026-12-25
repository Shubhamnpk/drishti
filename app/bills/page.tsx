import type { Metadata } from 'next'
import { BillsBoard } from '@/components/bills-board'
import { fetchBillsEnriched } from '@/lib/parliament'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Federal Parliament bills tracker',
  description:
    'Every bill in Nepal\u2019s federal parliament, tracked from registration to presidential certification: current stage, committee scrutiny, house-to-house journey and the official PDF record.',
  path: '/bills',
})

export const revalidate = 3600

export default async function BillsPage() {
  const bills = await fetchBillsEnriched()
  return <BillsBoard bills={bills} />
}
