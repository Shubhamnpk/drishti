import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { MarketSectorDetail } from '@/components/market-sector-detail'
import { fetchNepseSectorMap, fetchNepseSectorPerformance, fetchNepseStocks } from '@/lib/nepse'
import { isOpenEndFund } from '@/lib/mutual-funds'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ sector: string }> }

function routeSector(value: string): string {
  try { return decodeURIComponent(value).trim() } catch { return value.trim() }
}

/** The open-end funds are not a traded sector, so route them to their own board. */
function isOpenEndRoute(name: string): boolean {
  return /open[-_ ]?end/i.test(name)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sector } = await params
  const name = routeSector(sector)
  return pageMetadata({
    title: `${name} sector on NEPSE`,
    description: `${name} constituents, market breadth, session movers and turnover on the Nepal Stock Exchange.`,
    path: `/market/sector/${encodeURIComponent(name)}`,
  })
}

export default async function SectorPage({ params }: Props) {
  const { sector: rawSector } = await params
  const sector = routeSector(rawSector)
  if (isOpenEndRoute(sector)) redirect('/market/open-end-funds')

  const [stocks, sectorMap] = await Promise.all([fetchNepseStocks(), fetchNepseSectorMap()])
  const rows = stocks.filter(stock =>
    !isOpenEndFund(stock.asset_type) &&
    (sectorMap[stock.symbol.toUpperCase()] ?? stock.sector ?? 'Others').trim().toLocaleLowerCase() === sector.toLocaleLowerCase(),
  )
  if (!rows.length) notFound()

  const performance = await fetchNepseSectorPerformance(rows.map(stock => stock.symbol), 12)
  const marketTurnover = stocks.reduce((sum, stock) => sum + stock.turnover, 0)
  return <MarketSectorDetail sector={sector} rows={rows} marketTurnover={marketTurnover} performance={performance} />
}
