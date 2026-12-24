import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { fetchNepseIndexHistories } from '@/lib/nepse'

export const revalidate = 3600

export async function GET() {
  const histories = await fetchNepseIndexHistories('all', ['NEPSE'])
  const history = histories.NEPSE ?? []
  if (!history.length) {
    return NextResponse.json({ error: 'Index history unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
  return NextResponse.json({ history }, { headers: cdnCache(3600) })
}
