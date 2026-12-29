import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { JUDICIARY_SOURCES, parseDailyCourtReport, type DailyCourtReport, type DailyCourtResult } from '@/lib/judiciary'

const REFRESH_MS = 15 * 60_000
const RETRY_MS = 5 * 60_000
let lastGood: { report: DailyCourtReport; capturedAt: string } | null = null
let cache: { value: DailyCourtResult; expires: number } | null = null
let pending: Promise<DailyCourtResult> | null = null

async function readReport(): Promise<DailyCourtResult> {
  const checkedAt = new Date().toISOString()
  try {
    const response = await fetch(JUDICIARY_SOURCES.daily, {
      cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { Accept: 'text/html', 'User-Agent': 'Drishti-Nepal-Public-Data/1.0' },
    })
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || Number(response.headers.get('content-length')) > 500_000) throw new Error('Court report unavailable')
    const report = parseDailyCourtReport(await response.text())
    if (!report) throw new Error('Court report format unavailable')
    const capturedAt = new Date().toISOString()
    lastGood = { report, capturedAt }
    const value: DailyCourtResult = { status: 'available', checkedAt, ...lastGood }
    cache = { value, expires: Date.now() + REFRESH_MS }
    return value
  } catch {
    const value: DailyCourtResult = lastGood ? { status: 'stale', checkedAt, ...lastGood } : { status: 'unavailable', checkedAt }
    cache = { value, expires: Date.now() + RETRY_MS }
    return value
  }
}

/** Only one date/aggregate page; no form submissions, judge data, case details,
 * crawling or anti-bot workarounds. Concurrent requests share one refresh. */
export async function GET(request: Request) {
  const manual = new URL(request.url).searchParams.get('refresh') === '1'
  const refreshDue = manual && cache && Date.now() - Date.parse(cache.value.checkedAt) >= RETRY_MS
  if (!cache || cache.expires <= Date.now() || refreshDue) {
    pending ??= readReport().finally(() => { pending = null })
    await pending
  }
  const value: DailyCourtResult = cache?.value ?? { status: 'unavailable', checkedAt: new Date().toISOString() }
  return NextResponse.json(value, { headers: manual ? { 'Cache-Control': 'no-store' } : cdnCache(value.status === 'available' ? 900 : 300, 300) })
}