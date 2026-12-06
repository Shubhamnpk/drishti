import type { Metadata } from 'next'
import { OpenEndFundManagers } from '@/components/open-end-fund-managers'
import { fetchFundManagers } from '@/lib/mutual-funds'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Mutual fund managers in Nepal',
  description: 'Every mutual fund manager in Nepal with its open-end schemes, paid-up capital, portfolio mix and average NAV move, plus links to each house and its funds.',
  path: '/market/open-end-funds/managers',
})

export const revalidate = 3600

export default async function FundManagersPage() {
  const managers = await fetchFundManagers()
  return <OpenEndFundManagers managers={managers} />
}
