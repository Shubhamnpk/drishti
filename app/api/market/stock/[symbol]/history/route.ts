import { NextResponse } from 'next/server'
import { fetchLtpFullHistory } from '@/lib/nepse'
import { cdnCache } from '@/lib/cache'

export const revalidate = 21600

type Props = { params: Promise<{ symbol: string }> }

/** Full daily price archive for one symbol, fetched when a visitor picks "Max". */
export async function GET(_request: Request, { params }: Props) {
  const { symbol } = await params
  const ticker = symbol.trim().toUpperCase()
  if (!/^[A-Z0-9]{1,20}$/.test(ticker)) {
    return NextResponse.json({ error: 'Invalid symbol.' }, { status: 400 })
  }
  const history = await fetchLtpFullHistory(ticker)
  return NextResponse.json({ symbol: ticker, history }, { headers: cdnCache(21600, 86400) })
}
