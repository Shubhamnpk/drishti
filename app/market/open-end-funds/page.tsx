import type { Metadata } from 'next'
import { OpenEndFunds } from '@/components/open-end-funds'
import { fetchFundManagers, fetchOpenEndFundIndex, fetchOpenEndFunds } from '@/lib/mutual-funds'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Open-end mutual funds in Nepal',
  description: 'Every open-end mutual fund and SIP scheme in Nepal with its latest NAV, fund manager, portfolio mix and scheme size, plus a Drishti equal-weighted fund index and NAV heatmap. These funds are bought and redeemed with the manager, not traded on NEPSE.',
  path: '/market/open-end-funds',
})

export const revalidate = 3600

export default async function OpenEndFundsPage() {
  const [funds, managers, index] = await Promise.all([
    fetchOpenEndFunds(),
    fetchFundManagers(),
    fetchOpenEndFundIndex(),
  ])
  return <OpenEndFunds funds={funds} managers={managers} index={index} />
}
