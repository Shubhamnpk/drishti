import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BillDetailView } from '@/components/bill-detail-view'
import { fetchBillDetail, fetchBills, billSteps } from '@/lib/parliament'
import { CATEGORY_LABEL, formatAdDate } from '@/lib/bill-labels'
import { pageMetadata, truncate } from '@/lib/seo'
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld'

export const revalidate = 3600

export async function generateStaticParams() {
  try {
    const bills = await fetchBills()
    return bills.map(bill => ({ id: bill.id }))
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const detail = await fetchBillDetail(id)
  if (!detail) return { title: 'Bill not found' }
  const steps = billSteps(detail)
  const completedSteps = steps.filter(s => s.state === 'completed').length
  return pageMetadata({
    title: `${detail.title.slice(0, 90)} — bill journey`,
    description: truncate(
      `${detail.status === 'completed' ? 'Completed' : 'In progress'} · ${CATEGORY_LABEL[detail.category]} · Registered ${formatAdDate(detail.registeredDate)} · ${detail.ministry ?? 'Federal Parliament'} · ${completedSteps} of ${steps.length} legislative steps recorded, with official PDF documents.`,
      155,
    ),
    path: `/bills/${id}`,
  })
}

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [detail, bills] = await Promise.all([fetchBillDetail(id), fetchBills()])
  if (!detail) notFound()

  const summary = bills.find(bill => bill.id === id) ?? null
  const byRegisteredDesc = [...bills].sort((a, b) =>
    (b.registeredDate ?? '').localeCompare(a.registeredDate ?? ''),
  )
  const sameStatus = byRegisteredDesc.filter(b => b.id !== id && b.status === detail.status)
  const others = byRegisteredDesc.filter(b => b.id !== id && b.status !== detail.status)
  const related = [...sameStatus, ...others].slice(0, 3)

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Parliament Bills', path: '/bills' },
          { name: detail.title.slice(0, 80), path: `/bills/${id}` },
        ]}
      />
      <BillDetailView detail={detail} summary={summary} related={related} />
    </>
  )
}
