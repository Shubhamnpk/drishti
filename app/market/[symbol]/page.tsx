import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StockDetail } from '@/components/market/stock-detail'
import { OpenEndFundDetail } from '@/components/market/fund-detail'
import { fetchOpenEndFundDetail, isOpenEndFund } from '@/lib/mutual-funds'
import {
  fetchLtpRecent,
  fetchNepseCompanyFinancials,
  fetchNepseCompanyProfiles,
  fetchNepseDisclosures,
  fetchNepseDividendHistory,
  fetchNepseFloorSheetSummary,
  fetchNepseSectorMap,
  fetchNepseStocks,
} from '@/lib/nepse'
import { formatNpr, formatNprOrNA } from '@/lib/currency'
import { pageMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const symbol = (await params).symbol.toUpperCase()
  const stocks = await fetchNepseStocks()
  const stock = stocks.find(item => item.symbol.toUpperCase() === symbol)
  if (!stock) return { title: 'Stock not found' }
  if (isOpenEndFund(stock.asset_type)) {
    // The dedicated NAV page owns this fund. Canonical points there so the two
    // URLs are not treated as duplicates.
    return pageMetadata({
      title: `${stock.symbol} NAV: ${stock.companyName}`,
      description: `${stock.companyName} (${stock.symbol}) open-end mutual fund: latest NAV, portfolio mix and returns. Not traded on NEPSE.`,
      path: `/market/open-end-funds/${stock.symbol.toUpperCase()}`,
    })
  }
  return pageMetadata({
    title: `${stock.symbol} share price: ${stock.companyName} on NEPSE`,
    description: `${stock.companyName} (${stock.symbol}) on NEPSE: ${formatNprOrNA(formatNpr(stock.ltp))}, ${stock.percentChange >= 0 ? '+' : ''}${stock.percentChange.toFixed(2)}% today. Price history, 52-week range, volume and sector peers.`,
    path: `/market/${stock.symbol.toUpperCase()}`,
    // ~360 symbol pages churn daily and would eat crawler budget on the small
    // VM. Reachable for people, kept out of the index on purpose.
    noindex: true,
  })
}

export default async function StockPage({ params }: { params: Promise<{ symbol: string }> }) {
  const symbol = (await params).symbol.toUpperCase()
  const stocks = await fetchNepseStocks()
  const stock = stocks.find(item => item.symbol.toUpperCase() === symbol)
  if (!stock) notFound()
  // Open-end funds have no order book, so this route renders the NAV sheet
  // instead of a trading sheet. The canonical page lives at
  // /market/open-end-funds/[symbol].
  if (isOpenEndFund(stock.asset_type)) {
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

  const [sectorMap, history, profiles, companyFinancials, allDividends, allDisclosures, floorSheet] = await Promise.all([
    fetchNepseSectorMap(),
    // Five years of sessions for the first paint. "Max" lazily loads the full
    // archive from /api/market/stock/[symbol]/history, so the page never pays
    // for 20 years of shards up front.
    fetchLtpRecent(symbol, 60),
    fetchNepseCompanyProfiles(),
    fetchNepseCompanyFinancials(),
    fetchNepseDividendHistory(),
    fetchNepseDisclosures(),
    fetchNepseFloorSheetSummary(symbol),
  ])

  const sector = sectorMap[symbol] ?? stock.sector ?? 'Others'
  const peers = stocks
    .filter(item => item.symbol !== stock.symbol && (sectorMap[item.symbol.toUpperCase()] ?? item.sector) === sector && (item.turnover ?? 0) > 0)
    .sort((a, b) => (b.turnover ?? 0) - (a.turnover ?? 0))
    .slice(0, 6)

  const byTurnover = [...stocks].sort((a, b) => (b.turnover ?? 0) - (a.turnover ?? 0))
  const rankIndex = byTurnover.findIndex(item => item.symbol === stock.symbol)
  const rank = rankIndex >= 0 ? { byTurnover: rankIndex + 1, of: byTurnover.length } : null
  const profile = profiles.find(item => item.symbol.toUpperCase() === symbol) ?? null
  const financials = companyFinancials.find(item => item.symbol.toUpperCase() === symbol) ?? null
  const dividends = allDividends.filter(item => item.symbol.toUpperCase() === symbol).slice(0, 6)
  const disclosures = allDisclosures.filter(item => item.symbol?.toUpperCase() === symbol).slice(0, 5)

  return (
    <StockDetail
      stock={stock}
      sector={sector}
      history={history}
      peers={peers}
      profile={profile}
      rank={rank}
      financials={financials}
      dividends={dividends}
      disclosures={disclosures}
      floorSheet={floorSheet}
    />
  )
}
