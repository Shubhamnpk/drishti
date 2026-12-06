import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OpenEndFundManagerDetail } from '@/components/open-end-fund-manager-detail'
import { fetchFundManagerDetail, fetchFundManagers } from '@/lib/mutual-funds'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export const revalidate = 3600

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug
  const managers = await fetchFundManagers()
  const manager = managers.find(item => item.slug === slug)
  if (!manager) return { title: 'Fund manager not found' }
  return pageMetadata({
    title: `${manager.name}: mutual funds and NAV`,
    description: `${manager.name} runs ${manager.openEndCount} open-end and ${manager.schemeCount - manager.openEndCount} closed-end mutual fund schemes in Nepal. Paid-up capital, portfolio mix, manager NAV index and every scheme.`,
    path: `/market/open-end-funds/managers/${manager.slug}`,
  })
}

export default async function FundManagerPage({ params }: Props) {
  const slug = (await params).slug
  const manager = await fetchFundManagerDetail(slug)
  if (!manager) notFound()
  return <OpenEndFundManagerDetail manager={manager} />
}
