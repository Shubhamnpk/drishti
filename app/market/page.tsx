import type { Metadata } from 'next'
import { MarketBoard } from '@/components/market-board'
import {
  fetchNepseStocks,
  fetchNepseMarketSummary,
  fetchNepseIndices,
  fetchNepseMarketStatus,
  fetchNepseTopStocks,
  fetchNepseMarketHistory,
  fetchNepseIndexHistories,
  fetchNepseSectorMap,
  fetchNepseDividendHistory,
  fetchNepseDisclosures,
  fetchUpcomingIpos,
  fetchNepseTopBrokers,
  NEPSE_INDEX_SERIES_KEYS,
} from '@/lib/nepse'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'NEPSE market today: live index, turnover heatmap and top stocks',
  description: 'Live NEPSE trading floor for Nepal Stock Exchange: all listed securities, sector pulse, turnover heatmap, benchmark indices, brokers and daily gainers and losers.',
  path: '/market',
  keywords: [
    'NEPSE today',
    'NEPSE live',
    'Nepal Stock Exchange',
    'NEPSE index',
    'NEPSE turnover heatmap',
    'NEPSE brokers list',
    'NEPSE floor sheet',
    'upcoming IPO Nepal',
    'नेप्से आजको बजार',
  ],
})

export const revalidate = 300

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const refreshValue = (await searchParams).refresh
  const refreshToken = typeof refreshValue === 'string' ? refreshValue : undefined
  const forceRefresh = Boolean(refreshToken)
  const [stocks, summary, indices, status, topStocks, history, indexHistories, sectorMap, ipos, dividends, disclosures, brokers] = await Promise.all([
    fetchNepseStocks(forceRefresh),
    fetchNepseMarketSummary(forceRefresh),
    fetchNepseIndices(forceRefresh),
    fetchNepseMarketStatus(forceRefresh),
    fetchNepseTopStocks(forceRefresh),
    fetchNepseMarketHistory(234, forceRefresh),
    fetchNepseIndexHistories(60, NEPSE_INDEX_SERIES_KEYS, forceRefresh),
    fetchNepseSectorMap(forceRefresh),
    fetchUpcomingIpos(forceRefresh),
    fetchNepseDividendHistory(forceRefresh),
    fetchNepseDisclosures(forceRefresh),
    fetchNepseTopBrokers(forceRefresh),
  ])

  return (
    <MarketBoard
      stocks={stocks}
      summary={summary}
      indices={indices}
      isOpen={typeof status?.is_open === 'boolean' ? status.is_open : null}
      lastChecked={typeof status?.last_checked === 'string' ? status.last_checked : undefined}
      topGainers={topStocks?.topGainers ?? []}
      topLosers={topStocks?.topLosers ?? []}
      history={history}
      indexHistory={indexHistories.NEPSE ?? []}
      indexHistories={indexHistories}
      sectorMap={sectorMap}
      ipos={ipos}
      dividends={dividends.slice(0, 6)}
      disclosures={disclosures.slice(0, 6)}
      brokers={brokers}
      refreshToken={refreshToken}
    />
  )
}
