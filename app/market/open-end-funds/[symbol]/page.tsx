import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OpenEndFundDetail } from '@/components/open-end-fund-detail'
import { fetchOpenEndFundDetail } from '@/lib/mutual-funds'
import { formatNpr } from '@/lib/currency'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ symbol: string }> }

export const revalidate = 3600

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const symbol = (await params).symbol.toUpperCase()
  const { fund } = await fetchOpenEndFundDetail(symbol)
  if (!fund) return { title: 'Open-end fund not found' }
  return pageMetadata({
    title: `${fund.symbol} NAV: ${fund.name}`,
    description: `${fund.name} (${fund.symbol}) open-end mutual fund from ${fund.manager}: ${fund.nav == null ? 'NAV not published yet' : `latest NAV ${formatNpr(fund.nav)}`}, portfolio mix, returns and disclosed holdings. Not traded on NEPSE.`,
    path: `/market/open-end-funds/${fund.symbol}`,
  })
}

export default async function OpenEndFundPage({ params }: Props) {
  const symbol = (await params).symbol.toUpperCase()
  const detail = await fetchOpenEndFundDetail(symbol)
  if (!detail.fund) notFound()
  return (
    <OpenEndFundDetail
      fund={detail.fund}
      symbol={detail.fund.symbol}
      nav={detail.nav}
      returns={detail.returns}
      holdings={detail.holdings}
    />
  )
}
