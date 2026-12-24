import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { searchDatasets } from '@/lib/opendatanepal'
import { fetchNepseStocks } from '@/lib/nepse'
import { formatNpr } from '@/lib/currency'
import { searchGovernmentAgencies } from '@/lib/government-agencies'
import { normalizeSearchText, rankSearchFields } from '@/lib/search-ranking'

// GET only, cacheable: results are per-query-key, so the CDN stores one entry
// per `?q=`. Stock prices go stale in hours anyway; dropping `force-dynamic`
// and `private, no-store` means the search API stops paying function CPU on
// every keystroke-triggered fetch.

type SearchHit = {
  id: string
  kind: 'stock' | 'dataset' | 'agency'
  label: string
  sub: string
  href: string
  external?: boolean
  stock?: { price: string; change: string; turnover: string; positive: boolean }
}

function normalize(value: string): string {
  return normalizeSearchText(value)
}

function stockScore(query: string, stock: { symbol: string; companyName: string; sector?: string; asset_type?: string }): number {
  return rankSearchFields(query, [
    { text: stock.symbol, weight: 1.55 },
    { text: stock.companyName, weight: 1.2 },
    { text: `${stock.sector ?? ''} ${stock.asset_type ?? ''}`, weight: 0.35 },
  ])
}

export async function GET(request: Request) {
  const query = normalize(new URL(request.url).searchParams.get('q') ?? '')
  if (query.length < 2) return NextResponse.json({ hits: [] }, { headers: cdnCache(600) })

  const [stocks, datasets] = await Promise.all([
    fetchNepseStocks().catch(() => []),
    searchDatasets(query, 8).catch(() => []),
  ])

  const stockHits: SearchHit[] = stocks
    .map(stock => ({ stock, score: stockScore(query, stock) }))
    .filter(row => row.score > 0)
    .sort((a, b) => b.score - a.score || a.stock.symbol.localeCompare(b.stock.symbol))
    .slice(0, 15)
    .map(({ stock }) => ({
      id: `stock:${stock.symbol}`,
      kind: 'stock',
      label: `${stock.symbol} · ${stock.companyName}`,
      sub: `${stock.sector || stock.asset_type || 'NEPSE listed security'} · ${stock.asset_type || 'Listed security'}`,
      href: `/market/${encodeURIComponent(stock.symbol)}`,
      stock: {
        price: formatNpr(stock.ltp),
        change: `${stock.percentChange >= 0 ? '+' : ''}${stock.percentChange.toFixed(2)}%`,
        turnover: formatNpr(stock.turnover),
        positive: stock.percentChange >= 0,
      },
    }))

  const datasetHits: SearchHit[] = datasets.slice(0, 8).map(dataset => ({
    id: `dataset:${dataset.id}`,
    kind: 'dataset',
    label: dataset.title,
    sub: `${dataset.organization?.title || 'Open Data Nepal'} · ${dataset.resources?.length ?? 0} resources`,
    href: `https://opendatanepal.com/dataset/${encodeURIComponent(dataset.name)}`,
    external: true,
  }))

  const agencyHits: SearchHit[] = searchGovernmentAgencies(query, 6).map(agency => ({
    id: `agency:${agency.id}`,
    kind: 'agency',
    label: `${agency.name}${agency.acronym ? ` (${agency.acronym})` : ''}`,
    sub: `${agency.categoryLabel} · ${agency.address}`,
    href: `/agencies?q=${encodeURIComponent(agency.acronym || agency.name)}`,
  }))

  return NextResponse.json({ hits: [...agencyHits, ...stockHits, ...datasetHits] }, {
    headers: cdnCache(600),
  })
}
