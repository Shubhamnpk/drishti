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
  title: 'NEPSE market today',
  description: 'NEPSE trading floor: every listed security, the turnover heatmap, sector pulse, benchmark indices and the day\u2019s biggest movers.',
  path: '/market',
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
    fetchNepseIndexHistories('all', NEPSE_INDEX_SERIES_KEYS, forceRefresh),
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
