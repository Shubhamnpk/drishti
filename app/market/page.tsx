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
} from '@/lib/nepse'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'NEPSE market today',
  description: 'NEPSE trading floor: every listed security, the turnover heatmap, sector pulse, benchmark indices and the day\u2019s biggest movers.',
  path: '/market',
})

export const revalidate = 300

export default async function MarketPage() {
  const [stocks, summary, indices, status, topStocks, history, indexHistories, sectorMap, ipos, dividends, disclosures, brokers] = await Promise.all([
    fetchNepseStocks(),
    fetchNepseMarketSummary(),
    fetchNepseIndices(),
    fetchNepseMarketStatus(),
    fetchNepseTopStocks(),
    fetchNepseMarketHistory(30),
    fetchNepseIndexHistories(60, ['NEPSE', 'SENSIND', 'FLOATIND', 'SENSFLTIND']),
    fetchNepseSectorMap(),
    fetchUpcomingIpos(),
    fetchNepseDividendHistory(),
    fetchNepseDisclosures(),
    fetchNepseTopBrokers(),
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
    />
  )
}
