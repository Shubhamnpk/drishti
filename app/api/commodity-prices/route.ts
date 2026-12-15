// Gold/silver (FENEGOSIDA) and fuel (NOC) retail prices for /economy.
// Both sources are HTML/SPA front ends with JSON endpoints that send no CORS
// headers, so the browser reads them through this route instead.

import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { fetchCommodityPrices } from '@/lib/commodity-prices'

export const revalidate = 1800

export async function GET() {
  try {
    const prices = await fetchCommodityPrices()
    return NextResponse.json(prices, { headers: cdnCache(1800) })
  } catch {
    return NextResponse.json(
      { metals: { updatedAt: null, gold: [], silver: [], acidGold: [], goldLatest: null, silverLatest: null, acidGoldLatest: null, goldPrevious: null, silverPrevious: null, acidGoldPrevious: null }, fuel: { updatedAt: null, petrol: [], diesel: [], kerosene: [], lpg: [] } },
      { status: 200, headers: cdnCache(300) },
    )
  }
}
