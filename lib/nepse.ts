import { formatNpr, formatNum } from '@/lib/currency'
import type {
  NepseStock,
  NepseCompanyProfile,
  NepseCompanyFinancial,
  NepseMarketSummary,
  NepseData,
  NepseIndex,
  NepseReport,
  NepseDividendRecord,
  NepseDisclosure,
  NepseFloorSheetBroker,
  NepseFloorSheetSummary,
  NepseFloorSheetTrade,
} from './types'

// GitHub Pages can answer with an HTML error page for stale/missing shards; the raw
// host serves the committed JSON directly and sends `Access-Control-Allow-Origin: *`.
const BASE_URL = 'https://raw.githubusercontent.com/Shubhamnpk/yonepse/main/data'

const COMMON_HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  'Accept': 'application/json',
}

const MARKET_REVALIDATE_SECONDS = 300

async function fetchJson<T>(url: string, revalidate = 3600, forceRefresh = false): Promise<T | null> {
  try {
    const res = await fetch(url, forceRefresh
      ? { headers: COMMON_HEADERS, cache: 'no-store' }
      : { headers: COMMON_HEADERS, next: { revalidate } })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

const numOrNull = (v: unknown): number | null => {
  const n = Number(v)
  return v == null || v === '' || Number.isNaN(n) ? null : n
}

let dividendCache: Promise<NepseDividendRecord[]> | null = null
let disclosureCache: Promise<NepseDisclosure[]> | null = null
/** Floor sheet is one file per trading session; recycle hourly so a new
 *  session replaces yesterday's board without waiting for a restart. */
const FLOOR_SHEET_CACHE_MS = 60 * 60 * 1000
let floorSheetCache: { at: number; data: Promise<FloorSheetBundle | null> } | null = null

/** Shared TTL cache for the small feeds every market page reads. */
const MARKET_CACHE_MS = MARKET_REVALIDATE_SECONDS * 1000
let stocksCache: { at: number; data: Promise<NepseStock[]> } | null = null
let sectorMapCache: { at: number; data: Promise<Record<string, string>> } | null = null

export async function fetchNepseStocks(forceRefresh = false): Promise<NepseStock[]> {
  if (!forceRefresh && stocksCache && Date.now() - stocksCache.at < MARKET_CACHE_MS) return stocksCache.data
  const data = (async (): Promise<NepseStock[]> => {
    const raw = await fetchJson<Record<string, unknown>[]>(`${BASE_URL}/nepse_data.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
    if (!raw) return []
    return raw.map((r: Record<string, unknown>) => {
      const ltp = Number(r.ltp ?? 0)
      const previousClose = Number((r.open as number) ?? (r.previous_close as number) ?? ltp)
      // Equities quote market cap in Rs millions; open-ended funds quote absolute rupees.
      const quotedCap = Number(r.market_cap ?? 0)
      return {
        symbol: String(r.symbol ?? ''),
        companyName: String((r.companyName as string) ?? (r.name as string) ?? r.symbol ?? ''),
        ltp,
        percentChange: Number((r.percentChange as number) ?? (r.percent_change as number) ?? 0),
        volume: Number(r.volume ?? 0),
        turnover: Number(r.turnover ?? 0),
        open: previousClose,
        high: Number(r.high ?? 0),
        low: Number(r.low ?? 0),
        close: ltp,
        asset_type: String((r.asset_type as string) ?? ''),
        sector: String((r.sector as string) ?? (r.asset_type as string) ?? 'Others'),
        trades: Number(r.trades ?? 0),
        marketCap: quotedCap >= 1e6 ? quotedCap : quotedCap * 1e6,
      } as NepseStock
    })
  })()
  stocksCache = { at: Date.now(), data }
  return data
}

export async function fetchNepseMarketSummary(forceRefresh = false): Promise<NepseMarketSummary | null> {
  // Shape: [{detail: "Total Turnover Rs:", value: n}, ...] - NOT a keyed object.
  const rows = await fetchJson<{ detail: string; value: number }[]>(`${BASE_URL}/market/summary.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
  if (!rows) return null
  const get = (key: string): number => {
    const hit = rows.find(r => r.detail.toLowerCase().includes(key))
    return Number(hit?.value ?? 0) || 0
  }
  return {
    totalVolume: get('total traded shares'),
    totalTurnover: get('total turnover'),
    totalTrades: get('total transactions'),
    marketIndex: 0,
    indexChange: 0,
    scripsTraded: get('total scrips traded'),
    marketCap: get('total market capitalization'),
  }
}

/** Index series (NEPSE Index, Sensitive, Float…) with close/change/52W. 404-safe. */
export async function fetchNepseIndices(forceRefresh = false): Promise<NepseIndex[]> {
  const rows = await fetchJson<Record<string, unknown>[]>(`${BASE_URL}/market/indices.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
  if (!rows) return []
  return rows
    .filter(r => r.index)
    .map(r => {
      // The mirror exposes both `previousClose` and today's level. In some
      // snapshots `close` is also today's closing level; older snapshots
      // used it for the previous close, so keep it as a compatibility
      // fallback only.
      const feedChange = Number(r.change ?? 0)
      const feedPct = Number(r.perChange ?? 0)
      const previousClose = Number(r.previousClose ?? r.close ?? 0)
      const current = Number(r.currentValue ?? r.close ?? 0) || (previousClose > 0 ? previousClose + feedChange : 0)
      const change = previousClose > 0 && current > 0 ? current - previousClose : feedChange
      return {
        name: String(r.index ?? ''),
        close: current,
        change,
        changePct: previousClose > 0 ? (change / previousClose) * 100 : feedPct,
        previousClose,
        high: Number(r.high ?? 0),
        low: Number(r.low ?? 0),
        high52: Number(r.fiftyTwoWeekHigh ?? 0),
        low52: Number(r.fiftyTwoWeekLow ?? 0),
      }
    })
}

/** Headline NEPSE Index entry (close 2591.81 on 2026-10-12). */
export async function fetchNepseIndex(forceRefresh = false): Promise<NepseIndex | null> {
  const all = await fetchNepseIndices(forceRefresh)
  return all.find(i => i.name.toLowerCase().includes('nepse index')) ?? all[0] ?? null
}

/** Symbol → NEPSE sector classification (16 groups, 583 symbols). */
export async function fetchNepseSectorMap(forceRefresh = false): Promise<Record<string, string>> {
  if (!forceRefresh && sectorMapCache && Date.now() - sectorMapCache.at < MARKET_CACHE_MS) return sectorMapCache.data
  const data = (async (): Promise<Record<string, string>> => {
    const groups = await fetchJson<Record<string, { symbol?: unknown }[]>>(`${BASE_URL}/other/sector_codes.json`, 3600, forceRefresh)
    if (!groups) return {}
    const map: Record<string, string> = {}
    for (const [sector, rows] of Object.entries(groups)) {
      for (const row of rows ?? []) if (row.symbol) map[String(row.symbol).toUpperCase()] = sector
    }
    return map
  })()
  sectorMapCache = { at: Date.now(), data }
  return data
}

export type NepseBrokerRating = {
  averageRating: number
  totalRatings: number
  averageShareTransferDays: number | null
  averageCashDepositDays: number | null
}

export type NepseBroker = {
  memberCode: number
  memberName: string
  turnover30d: number
  latestTurnover: number
  membershipType: string
  phone: string
  districts: string[]
  branchCount: number
  tmsLink: string
  isDealer: boolean
  imageUrl?: string
  rating: NepseBrokerRating | null
}

/** Broker turnover rankings from the YONepse mirror. */
export async function fetchNepseTopBrokers(forceRefresh = false): Promise<NepseBroker[]> {
  const payload = await fetchJson<Record<string, unknown>[] | { value?: Record<string, unknown>[] }>(`${BASE_URL}/other/brokers.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
  const rows = Array.isArray(payload) ? payload : payload?.value ?? []
  return rows
    .filter(row => row.activeStatus === 'A')
    .map(row => {
      const rating = row.rating && typeof row.rating === 'object' ? row.rating as Record<string, unknown> : null
      const averageRating = Number(rating?.averageRating ?? 0)
      return {
        memberCode: Number(row.memberCode ?? 0),
        memberName: String(row.memberName ?? 'Unknown broker'),
        turnover30d: Number(row.thirtyDaysTurnover ?? 0),
        latestTurnover: Number(row.latestTurnover ?? 0),
        membershipType: String(row.membershipType ?? ''),
        phone: String(row.phone ?? ''),
        districts: Array.isArray(row.districts) ? row.districts.map(String) : [],
        branchCount: Number(row.branchCount ?? 0),
        tmsLink: String(row.tmsLink ?? ''),
        isDealer: row.isDealer === 'Y',
        imageUrl: typeof row.imageUrl === 'string' && row.imageUrl ? row.imageUrl : undefined,
        rating: averageRating > 0
          ? {
            averageRating,
            totalRatings: Number(rating?.totalRatings ?? 0),
            averageShareTransferDays: numOrNull(rating?.averageShareTransferDays),
            averageCashDepositDays: numOrNull(rating?.averageCashDepositDays),
          }
          : null,
      }
    })
    .sort((a, b) => b.turnover30d - a.turnover30d)
}

export type NepseMarketDay = {
  date: string
  turnover: number
  volume: number
  trades: number
  scrips: number
}

/** Daily turnover/volume/transactions, oldest first (mirror keeps ~234 sessions). */
export async function fetchNepseMarketHistory(days = 40, forceRefresh = false): Promise<NepseMarketDay[]> {
  const rows = await fetchJson<Record<string, unknown>[]>(`${BASE_URL}/market/history.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
  if (!rows) return []
  return rows.slice(0, days).map(r => ({
    date: String(r.businessDate ?? ''),
    turnover: Number(r.totalTurnover ?? 0),
    volume: Number(r.totalTradedShares ?? 0),
    trades: Number(r.totalTransactions ?? 0),
    scrips: Number(r.tradedScrips ?? 0),
  })).reverse()
}

export type NepseIndexPoint = { date: string; close: number }

type IndexShard = { dates?: string[]; series?: Record<string, unknown[][]> }

/** Archive series keys, keyed by the live index name shown in the hero. */
const INDEX_SERIES_BY_NAME: Record<string, string> = {
  'nepse index': 'NEPSE',
  'sensitive index': 'SENSIND',
  'float index': 'FLOATIND',
  'sensitive float index': 'SENSFLTIND',
  'banking sub-index': 'BANKSUBIND',
  'development bank index': 'DEVBANKIND',
  'finance index': 'FININD',
  'hotels and tourism index': 'HOTELIND',
  'hotel & tourism index': 'HOTELIND',
  'hydro power index': 'HYDPOWIND',
  'investment index': 'INVIDX',
  'life insurance index': 'LIFINSIND',
  'manufacturing and processing index': 'MANPROCIND',
  'microfinance index': 'MICRFININD',
  'mutual fund index': 'MUTUALIND',
  'non-life insurance index': 'NONLIFIND',
  'others index': 'OTHERSIND',
  'trading index': 'TRDIND',
}

/** All series published by the YONepse index history archive. */
export const NEPSE_INDEX_SERIES_KEYS = [...new Set(Object.values(INDEX_SERIES_BY_NAME))]

export const NEPSE_INDEX_LABEL_BY_SERIES_KEY: Record<string, string> = {
  NEPSE: 'NEPSE Index',
  SENSIND: 'Sensitive Index',
  FLOATIND: 'Float Index',
  SENSFLTIND: 'Sensitive Float Index',
  BANKSUBIND: 'Banking Sub-Index',
  DEVBANKIND: 'Development Bank Index',
  FININD: 'Finance Index',
  HOTELIND: 'Hotels and Tourism Index',
  HYDPOWIND: 'Hydro Power Index',
  INVIDX: 'Investment Index',
  LIFINSIND: 'Life Insurance Index',
  MANPROCIND: 'Manufacturing and Processing Index',
  MICRFININD: 'Microfinance Index',
  MUTUALIND: 'Mutual Fund Index',
  NONLIFIND: 'Non-Life Insurance Index',
  OTHERSIND: 'Others Index',
  TRDIND: 'Trading Index',
}

/** Map a live index name ("Sensitive Float Index") to its archive series key. */
export function indexSeriesKey(name: string): string | null {
  return INDEX_SERIES_BY_NAME[name.trim().toLowerCase()] ?? null
}

const INDEX_SHARD_TTL_MS = 6 * 60 * 60 * 1000
let indexManifestCache: { at: number; data: Promise<{ availableMonths?: string[] } | null> } | null = null
const indexShardCache = new Map<string, { at: number; data: Promise<IndexShard | null> }>()

function indexManifest(forceRefresh = false) {
  if (!forceRefresh && indexManifestCache && Date.now() - indexManifestCache.at < INDEX_SHARD_TTL_MS) return indexManifestCache.data
  const data = fetchJson<{ availableMonths?: string[] }>(`${BASE_URL}/indices/manifest.json`, 3600, forceRefresh)
  indexManifestCache = { at: Date.now(), data }
  return data
}

function indexShard(month: string, forceRefresh = false) {
  const hit = indexShardCache.get(month)
  if (!forceRefresh && hit && Date.now() - hit.at < INDEX_SHARD_TTL_MS) return hit.data
  const data = fetchJson<IndexShard>(`${BASE_URL}/indices/monthly/${month}.json`, 3600, forceRefresh)
  indexShardCache.set(month, { at: Date.now(), data })
  return data
}

/** Daily closes for several archive series in one pass over the monthly shards. */
export async function fetchNepseIndexHistories(monthsBack: number | 'all' = 12, seriesKeys = ['NEPSE'], forceRefresh = false): Promise<Record<string, NepseIndexPoint[]>> {
  try {
    const man = await indexManifest(forceRefresh)
    const availableMonths = man?.availableMonths ?? []
    const months = monthsBack === 'all' ? availableMonths : availableMonths.slice(-monthsBack)
    const shards: IndexShard[] = []
    for (let start = 0; start < months.length; start += 24) {
      const loaded = await Promise.all(months.slice(start, start + 24).map(month => indexShard(month, forceRefresh)))
      for (const shard of loaded) if (shard) shards.push(shard)
    }
    const out: Record<string, NepseIndexPoint[]> = {}
    for (const key of seriesKeys) out[key] = []
    for (const shard of shards) {
      const dates = shard.dates ?? []
      for (const key of seriesKeys) {
        for (const row of shard.series?.[key] ?? []) {
          const date = String(dates[Number(row[0])] ?? '')
          const close = Number(row[1] ?? 0)
          if (date && close > 0) out[key].push({ date, close })
        }
      }
    }
    for (const key of seriesKeys) out[key].sort((a, b) => (a.date < b.date ? -1 : 1))
    return out
  } catch {
    return {}
  }
}

/** Daily closes for one archive series (NEPSE, SENSIND, …). */
export async function fetchNepseIndexSeries(seriesKey = 'NEPSE', monthsBack = 12, forceRefresh = false): Promise<NepseIndexPoint[]> {
  const histories = await fetchNepseIndexHistories(monthsBack, [seriesKey], forceRefresh)
  return histories[seriesKey] ?? []
}

/** Daily NEPSE Index closes — kept for existing callers. */
export async function fetchNepseIndexHistory(monthsBack = 12, forceRefresh = false): Promise<NepseIndexPoint[]> {
  return fetchNepseIndexSeries('NEPSE', monthsBack, forceRefresh)
}

export type NepseMarketStatus = {
  is_open?: boolean
  status?: string
  [key: string]: unknown
}

/** Trading-day open/closed flag (same mirror, static JSON, keyless). */
export async function fetchNepseMarketStatus(forceRefresh = false): Promise<NepseMarketStatus | null> {
  return fetchJson<NepseMarketStatus>(`${BASE_URL}/market/status.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
}

export type NepseUpcomingIpo = {
  company: string
  units: string
  date_range: string
  announcement_date: string
  url?: string
  [key: string]: unknown
}

/** IPO pipeline (project-affected locals + general) - same mirror, keyless. */
export async function fetchUpcomingIpos(forceRefresh = false): Promise<NepseUpcomingIpo[]> {
  const data = await fetchJson<NepseUpcomingIpo[]>(`${BASE_URL}/ipo/upcoming.json`, 3600, forceRefresh)
  return data ?? []
}

/** Chronological sort for filings — the mirror ships newest-first, oldest-first, or mixed.
 *  Parses fy ("2025-2026" → 2025) and quarter names; annual reports sort after Q4. */
export function sortReportsByPeriod(reports: NepseReport[]): NepseReport[] {
  const qOrder = (r: NepseReport): number => {
    if (r.type === 'Annual Report') return 5
    const q = r.quarter.toLowerCase()
    if (q.includes('first')) return 1
    if (q.includes('second')) return 2
    if (q.includes('third')) return 3
    if (q.includes('fourth')) return 4
    return 0
  }
  const fyStart = (r: NepseReport): number => {
    const m = (r.fy || r.fy_nepali || '').match(/\d{4}/)
    return m ? Number(m[0]) : 0
  }
  return [...reports].sort((a, b) => fyStart(a) - fyStart(b) || qOrder(a) - qOrder(b))
}

export type FyGroup = {
  fy: string
  fyNepali?: string
  annual: NepseReport | null
  quarters: NepseReport[]
  /** Annual profit when filed, else the sum of that year's quarters. */
  total: number | null
  totalBasis: 'annual' | 'quarters' | null
  /** % change vs the previous FY with a total — null when not comparable. */
  yoy: number | null
}

/** Group filings by fiscal year with year-over-year profit comparison. */
export function groupReportsByFy(reports: NepseReport[]): FyGroup[] {
  const sorted = sortReportsByPeriod(reports)
  const order = new Map<string, FyGroup>()
  for (const r of sorted) {
    const key = r.fy || r.fy_nepali || 'Unknown'
    if (!order.has(key)) order.set(key, { fy: key, fyNepali: r.fy_nepali, annual: null, quarters: [], total: null, totalBasis: null, yoy: null })
    const g = order.get(key)!
    if (r.fy_nepali) g.fyNepali = r.fy_nepali
    if (r.type === 'Annual Report' && !g.annual) g.annual = r
    else g.quarters.push(r)
  }
  const groups = [...order.values()]
  let prevTotal: number | null = null
  for (const g of groups) {
    const qp = g.quarters.map(q => q.profit).filter((p): p is number => p != null)
    if (g.annual?.profit != null) {
      g.total = g.annual.profit
      g.totalBasis = 'annual'
    } else if (qp.length) {
      g.total = qp.reduce((a, b) => a + b, 0)
      g.totalBasis = 'quarters'
    }
    if (g.total != null && prevTotal != null && prevTotal !== 0) {
      g.yoy = ((g.total - prevTotal) / Math.abs(prevTotal)) * 100
    }
    if (g.total != null) prevTotal = g.total
  }
  return groups
}

export type NepsePricePoint = {
  date: string
  close: number
  volume: number
  turnover: number
  trades: number
}

type LtpShard = { dates?: (string | number)[]; series?: Record<string, unknown[][]> }

/**
 * The monthly LTP shards hold every symbol, so one download serves every stock
 * page. They change once a day at most, so keep them in process memory instead
 * of re-downloading ~200 KB per file on every render. Without this, a single
 * stock page pulls the whole archive (one file per month) each time.
 */
const LTP_SHARD_TTL_MS = 6 * 60 * 60 * 1000
let ltpManifestCache: { at: number; data: Promise<{ availableMonths?: string[] } | null> } | null = null
const ltpShardCache = new Map<string, { at: number; data: Promise<LtpShard | null> }>()

function ltpManifest() {
  if (ltpManifestCache && Date.now() - ltpManifestCache.at < LTP_SHARD_TTL_MS) return ltpManifestCache.data
  const data = fetchJson<{ availableMonths?: string[] }>(`${BASE_URL}/ltp/manifest.json`)
  ltpManifestCache = { at: Date.now(), data }
  return data
}

function ltpShard(month: string) {
  const hit = ltpShardCache.get(month)
  if (hit && Date.now() - hit.at < LTP_SHARD_TTL_MS) return hit.data
  const data = fetchJson<LtpShard>(`${BASE_URL}/ltp/monthly/${month}.json`)
  ltpShardCache.set(month, { at: Date.now(), data })
  return data
}

const LTP_HISTORY_CACHE_MAX = 60
const ltpHistoryCache = new Map<string, { at: number; data: Promise<NepsePricePoint[]> }>()

async function loadLtpHistory(sym: string, monthsBack: number): Promise<NepsePricePoint[]> {
  try {
    const man = await ltpManifest()
    const months = (man?.availableMonths ?? []).slice(-monthsBack)
    const files: { month: string; d: LtpShard }[] = []
    for (let start = 0; start < months.length; start += 24) {
      const chunk = months.slice(start, start + 24)
      const loaded = await Promise.all(chunk.map(async month => {
        const d = await ltpShard(month)
        return d ? { month, d } : null
      }))
      for (const item of loaded) if (item) files.push(item)
    }
    const pts: NepsePricePoint[] = []
    for (const f of files) {
      const dates = f.d.dates ?? []
      const rows = f.d.series?.[sym] ?? []
      for (const r of rows) {
        const day = String(dates[Number(r[0])] ?? '')
        const close = Number(r[1] ?? 0)
        if (!day || !(close > 0)) continue
        pts.push({
          date: /^\d{4}-/.test(day) ? day : `${f.month}-${day.padStart(2, '0')}`,
          close,
          volume: Number(r[2] ?? 0),
          turnover: Number(r[3] ?? 0),
          trades: Number(r[4] ?? 0),
        })
      }
    }
    return pts.sort((a, b) => (a.date < b.date ? -1 : 1))
  } catch {
    return []
  }
}

/** Recent daily prices for one symbol from monthly LTP shards (single source: yonepse).
 *  Reads the manifest, takes the last `monthsBack` months (~177KB/file), merges
 *  per-symbol [dateIndex, ltp, volume, turnover, trades] rows chronologically. */
export async function fetchLtpRecent(symbol: string, monthsBack = 3): Promise<NepsePricePoint[]> {
  const sym = symbol.toUpperCase()
  const cacheKey = `${sym}:${monthsBack}`
  const hit = ltpHistoryCache.get(cacheKey)
  if (hit && Date.now() - hit.at < LTP_SHARD_TTL_MS) return hit.data
  const data = loadLtpHistory(sym, monthsBack)
  if (ltpHistoryCache.size >= LTP_HISTORY_CACHE_MAX) {
    const oldest = ltpHistoryCache.keys().next().value
    if (oldest) ltpHistoryCache.delete(oldest)
  }
  ltpHistoryCache.set(cacheKey, { at: Date.now(), data })
  return data
}

/** Entire daily archive for one symbol (~20 years). Loaded on demand only. */
export async function fetchLtpFullHistory(symbol: string): Promise<NepsePricePoint[]> {
  return fetchLtpRecent(symbol, 1000)
}

export type NepseSectorPerformancePoint = { date: string; value: number }

/**
 * Equal-weighted sector performance rebased to 100, aggregated from the LTP
 * archive shards. This is a constituent-derived series, not an official NEPSE
 * sector sub-index.
 */
export async function fetchNepseSectorPerformance(symbols: string[], monthsBack = 12): Promise<NepseSectorPerformancePoint[]> {
  if (!symbols.length) return []
  const manifest = await fetchJson<{ availableMonths?: string[] }>(`${BASE_URL}/ltp/manifest.json`)
  const months = (manifest?.availableMonths ?? []).slice(-monthsBack)
  const shards = await Promise.all(months.map(async month => ({
    month,
    data: await fetchJson<{ dates?: (string | number)[]; series?: Record<string, unknown[][]> }>(`${BASE_URL}/ltp/monthly/${month}.json`),
  })))
  const wanted = new Set(symbols.map(symbol => symbol.toUpperCase()))
  const byDate = new Map<string, Map<string, number>>()
  for (const { month, data } of shards) {
    if (!data) continue
    const dates = data.dates ?? []
    for (const symbol of wanted) {
      for (const row of data.series?.[symbol] ?? []) {
        const day = String(dates[Number(row[0])] ?? '')
        const close = Number(row[1] ?? 0)
        if (!day || !(close > 0)) continue
        const date = /^\d{4}-/.test(day) ? day : `${month}-${day.padStart(2, '0')}`
        const values = byDate.get(date) ?? new Map<string, number>()
        values.set(symbol, close)
        byDate.set(date, values)
      }
    }
  }
  const previous = new Map<string, number>()
  const points: NepseSectorPerformancePoint[] = []
  let index = 100
  for (const [date, closes] of [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    let returnSum = 0
    let returnCount = 0
    for (const [symbol, close] of closes) {
      const last = previous.get(symbol)
      if (last && last > 0) {
        returnSum += (close - last) / last
        returnCount += 1
      }
      previous.set(symbol, close)
    }
    if (returnCount) {
      index *= 1 + returnSum / returnCount
      points.push({ date, value: Number(index.toFixed(4)) })
    }
  }
  return points
}

/** Dividend announcements (bonus + cash) from the mirror's 2,500-record history. */
export async function fetchNepseDividendHistory(forceRefresh = false): Promise<NepseDividendRecord[]> {
  if (forceRefresh || !dividendCache) {
    dividendCache = fetchJson<{ symbols?: unknown[]; columns?: unknown[]; records?: unknown[][] }>(
      `${BASE_URL}/dividend/history.json`,
      3600,
      forceRefresh,
    ).then(data => {
      const symbols = (data?.symbols ?? []).map(String)
      const columns = (data?.columns ?? []).map(String)
      const index = (name: string) => columns.indexOf(name)
      const cell = (row: unknown[], name: string): unknown => {
        const at = index(name)
        return at >= 0 ? row[at] : null
      }
      return (data?.records ?? [])
        .map(row => ({
          symbol: symbols[Number(cell(row, 'symbol'))] ?? '',
          bonus: numOrNull(cell(row, 'bonus')),
          cash: numOrNull(cell(row, 'cash')),
          total: numOrNull(cell(row, 'total')),
          announce: String(cell(row, 'announce') ?? ''),
          bookclose: String(cell(row, 'bookclose') ?? '') || null,
          fiscalYear: String(cell(row, 'fiscalYear') ?? ''),
        }))
        .filter(row => row.symbol)
        .sort((a, b) => b.announce.localeCompare(a.announce))
    })
  }
  return dividendCache
}

/** Company disclosures: board changes, AGMs, book closures and price-sensitive notices. */
export async function fetchNepseDisclosures(forceRefresh = false): Promise<NepseDisclosure[]> {
  if (forceRefresh || !disclosureCache) {
    disclosureCache = fetchJson<Record<string, unknown>[]>(`${BASE_URL}/notify/disclosures.json`, 3600, forceRefresh).then(rows =>
      (rows ?? [])
        .filter(row => row.title)
        .map(row => {
          const docs = Array.isArray(row.documents) ? row.documents : []
          const doc = docs.find(item => item && typeof item === 'object') as Record<string, unknown> | undefined
          return {
            id: Number(row.id ?? 0),
            symbol: String(row.symbol ?? '') || undefined,
            title: String(row.title ?? ''),
            body: String(row.body ?? ''),
            source: String(row.source ?? '') || undefined,
            publishedAt: String(row.publishedAt ?? ''),
            documentUrl: typeof doc?.fileUrl === 'string' ? doc.fileUrl : undefined,
          }
        })
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    )
  }
  return disclosureCache
}

type FloorSheetBundle = {
  date: string
  stocks: Record<string, { symbol?: string; name?: string }>
  brokers: Record<string, string>
  day: {
    transactions?: unknown[][]
    totalAmount?: number
    totalQty?: number
    totalTrades?: number
  }
}

/** One shared download of the latest session: manifest, lookups and the daily shard. */
function floorSheetBundle(): Promise<FloorSheetBundle | null> {
  if (floorSheetCache && Date.now() - floorSheetCache.at < FLOOR_SHEET_CACHE_MS) {
    return floorSheetCache.data
  }
  const data = (async (): Promise<FloorSheetBundle | null> => {
    const man = await fetchJson<{ latestDate?: string; availableDates?: string[] }>(`${BASE_URL}/floor_sheet/manifest.json`)
    const date = man?.latestDate ?? (man?.availableDates ?? [])[(man?.availableDates ?? []).length - 1] ?? ''
    if (!date) return null
    const [stocks, brokers, day] = await Promise.all([
      fetchJson<Record<string, { symbol?: string; name?: string }>>(`${BASE_URL}/floor_sheet/lookups/stocks.json`),
      fetchJson<Record<string, string>>(`${BASE_URL}/floor_sheet/lookups/brokers.json`),
      fetchJson<FloorSheetBundle['day']>(`${BASE_URL}/floor_sheet/daily/${date}.json`),
    ])
    if (!stocks || !brokers || !day) return null
    return { date, stocks, brokers, day }
  })()
  floorSheetCache = { at: Date.now(), data }
  return data
}

/** Per-symbol floor-sheet summary from the latest trading session. */
export async function fetchNepseFloorSheetSummary(symbol: string): Promise<NepseFloorSheetSummary | null> {
  const bundle = await floorSheetBundle()
  if (!bundle) return null

  const wanted = symbol.toUpperCase()
  const stockId = Object.keys(bundle.stocks).find(key => String(bundle.stocks[key]?.symbol ?? '').toUpperCase() === wanted)
  if (!stockId) return null

  const buyers = new Map<string, { qty: number; amount: number }>()
  const sellers = new Map<string, { qty: number; amount: number }>()
  const trades: NepseFloorSheetTrade[] = []
  let totalQty = 0
  let totalAmount = 0

  for (const raw of bundle.day.transactions ?? []) {
    if (!Array.isArray(raw) || Number(raw[1]) !== Number(stockId)) continue
    const qty = Number(raw[4] ?? 0)
    const rate = Number(raw[5] ?? 0)
    const amount = Number(raw[6] ?? 0)
    const time = String(raw[7] ?? '')
    const buyer = bundle.brokers[String(raw[2])] ?? `Broker ${raw[2]}`
    const seller = bundle.brokers[String(raw[3])] ?? `Broker ${raw[3]}`
    totalQty += qty
    totalAmount += amount
    const buyEntry = buyers.get(buyer) ?? { qty: 0, amount: 0 }
    buyEntry.qty += qty
    buyEntry.amount += amount
    buyers.set(buyer, buyEntry)
    const sellEntry = sellers.get(seller) ?? { qty: 0, amount: 0 }
    sellEntry.qty += qty
    sellEntry.amount += amount
    sellers.set(seller, sellEntry)
    trades.push({ time, qty, rate, amount, buyer, seller })
  }

  if (trades.length === 0) return null

  const rank = (map: Map<string, { qty: number; amount: number }>): NepseFloorSheetBroker[] =>
    [...map.entries()]
      .map(([name, value]) => ({
        name,
        qty: value.qty,
        amount: value.amount,
        share: totalAmount > 0 ? (value.amount / totalAmount) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)

  return {
    date: bundle.date,
    totalQty,
    totalAmount,
    contracts: trades.length,
    buyers: rank(buyers),
    sellers: rank(sellers),
    largest: [...trades].sort((a, b) => b.amount - a.amount).slice(0, 5),
  }
}

export type NepseBrokerStockFlow = {
  symbol: string
  companyName: string
  buyAmount: number
  sellAmount: number
  buyQty: number
  sellQty: number
  contracts: number
}

export type NepseBrokerContract = {
  time: string
  symbol: string
  side: 'buy' | 'sell'
  qty: number
  rate: number
  amount: number
  counterparty: string
}

export type NepseBrokerActivity = {
  date: string
  contracts: number
  buyAmount: number
  sellAmount: number
  buyQty: number
  sellQty: number
  netAmount: number
  marketAmount: number
  shareOfMarket: number
  buyShare: number
  sellShare: number
  sessionRank: { byTurnover: number; of: number } | null
  symbols: NepseBrokerStockFlow[]
  largest: NepseBrokerContract[]
}

/**
 * One broker's latest-session footprint, rebuilt from the daily floor sheet:
 * gross buy and sell value, net position, the symbols it touched and the
 * session rank across every active counterparty. Returns null when the mirror
 * has no floor sheet for the day or the broker did not trade.
 */
export async function fetchNepseBrokerActivity(memberCode: number): Promise<NepseBrokerActivity | null> {
  const bundle = await floorSheetBundle()
  if (!bundle) return null

  const code = String(memberCode)
  const transactions = bundle.day.transactions ?? []
  const symbolFlow = new Map<string, NepseBrokerStockFlow>()
  const largest: NepseBrokerContract[] = []
  const totals = new Map<string, number>()
  let contracts = 0
  let buyAmount = 0
  let sellAmount = 0
  let buyQty = 0
  let sellQty = 0
  let marketAmount = 0

  const flow = (stockId: string): NepseBrokerStockFlow => {
    const lookup = bundle.stocks[stockId]
    const symbol = String(lookup?.symbol ?? stockId)
    const entry = symbolFlow.get(symbol) ?? {
      symbol,
      companyName: String(lookup?.name ?? symbol),
      buyAmount: 0,
      sellAmount: 0,
      buyQty: 0,
      sellQty: 0,
      contracts: 0,
    }
    symbolFlow.set(symbol, entry)
    return entry
  }

  for (const raw of transactions) {
    if (!Array.isArray(raw)) continue
    const amount = Number(raw[6] ?? 0)
    const buyer = String(raw[2])
    const seller = String(raw[3])
    marketAmount += amount
    totals.set(buyer, (totals.get(buyer) ?? 0) + amount)
    totals.set(seller, (totals.get(seller) ?? 0) + amount)
    if (buyer !== code && seller !== code) continue

    const stockId = String(raw[1])
    const qty = Number(raw[4] ?? 0)
    const rate = Number(raw[5] ?? 0)
    const time = String(raw[7] ?? '')
    const entry = flow(stockId)
    entry.contracts += 1
    contracts += 1

    if (buyer === code) {
      buyAmount += amount
      buyQty += qty
      entry.buyAmount += amount
      entry.buyQty += qty
    }
    if (seller === code) {
      sellAmount += amount
      sellQty += qty
      entry.sellAmount += amount
      entry.sellQty += qty
    }

    largest.push({
      time,
      symbol: entry.symbol,
      side: buyer === code ? 'buy' : 'sell',
      qty,
      rate,
      amount,
      counterparty: bundle.brokers[buyer === code ? seller : buyer] ?? `Broker ${buyer === code ? seller : buyer}`,
    })
  }

  if (!contracts) return null

  const ordered = [...totals.entries()].sort((a, b) => b[1] - a[1])
  const rankIndex = ordered.findIndex(([key]) => key === code)
  const brokerTotal = buyAmount + sellAmount

  return {
    date: bundle.date,
    contracts,
    buyAmount,
    sellAmount,
    buyQty,
    sellQty,
    netAmount: buyAmount - sellAmount,
    marketAmount,
    // Gross value handled (buy plus sell) as a share of one-sided market
    // turnover, matching how the exchange quotes a member's turnover share.
    shareOfMarket: marketAmount > 0 ? (brokerTotal / (marketAmount * 2)) * 100 : 0,
    buyShare: brokerTotal > 0 ? (buyAmount / brokerTotal) * 100 : 0,
    sellShare: brokerTotal > 0 ? (sellAmount / brokerTotal) * 100 : 0,
    sessionRank: rankIndex >= 0 ? { byTurnover: rankIndex + 1, of: ordered.length } : null,
    symbols: [...symbolFlow.values()].sort((a, b) => (b.buyAmount + b.sellAmount) - (a.buyAmount + a.sellAmount)),
    largest: largest.sort((a, b) => b.amount - a.amount).slice(0, 8),
  }
}

export type NepseFloorSheetSymbol = { symbol: string; companyName: string; amount: number; qty: number; contracts: number }
export type NepseFloorSheetMember = { code: number; name: string; buyAmount: number; sellAmount: number; amount: number; contracts: number }
export type NepseFloorSheetHour = { hour: string; contracts: number; amount: number }

export type NepseFloorSheetOverview = {
  date: string
  contracts: number
  amount: number
  qty: number
  averageTicket: number
  largest: number
  brokerCount: number
  symbolCount: number
  symbols: NepseFloorSheetSymbol[]
  members: NepseFloorSheetMember[]
  hours: NepseFloorSheetHour[]
}

/** Whole-session aggregates from the latest floor sheet: symbols, members and hourly rhythm. */
export async function fetchNepseFloorSheetOverview(): Promise<NepseFloorSheetOverview | null> {
  const bundle = await floorSheetBundle()
  if (!bundle) return null

  const symbols = new Map<string, NepseFloorSheetSymbol>()
  const members = new Map<number, NepseFloorSheetMember>()
  const hours = new Map<string, NepseFloorSheetHour>()
  let contracts = 0
  let amount = 0
  let qty = 0
  let largest = 0

  const symbolEntry = (stockId: string): NepseFloorSheetSymbol => {
    const lookup = bundle.stocks[stockId]
    const symbol = String(lookup?.symbol ?? stockId)
    let entry = symbols.get(symbol)
    if (!entry) {
      entry = { symbol, companyName: String(lookup?.name ?? symbol), amount: 0, qty: 0, contracts: 0 }
      symbols.set(symbol, entry)
    }
    return entry
  }

  const memberEntry = (code: number): NepseFloorSheetMember => {
    let entry = members.get(code)
    if (!entry) {
      entry = {
        code,
        name: bundle.brokers[String(code)] ?? `Broker ${code}`,
        buyAmount: 0,
        sellAmount: 0,
        amount: 0,
        contracts: 0,
      }
      members.set(code, entry)
    }
    return entry
  }

  for (const raw of bundle.day.transactions ?? []) {
    if (!Array.isArray(raw)) continue
    const value = Number(raw[6] ?? 0)
    const shares = Number(raw[4] ?? 0)
    const hour = `${String(raw[7] ?? '').slice(0, 2)}:00`
    contracts += 1
    amount += value
    qty += shares
    if (value > largest) largest = value

    const entry = symbolEntry(String(raw[1]))
    entry.amount += value
    entry.qty += shares
    entry.contracts += 1

    const buyer = memberEntry(Number(raw[2]))
    buyer.buyAmount += value
    buyer.amount += value
    buyer.contracts += 1
    const seller = memberEntry(Number(raw[3]))
    seller.sellAmount += value
    seller.amount += value
    seller.contracts += 1

    const hourEntry = hours.get(hour) ?? { hour, contracts: 0, amount: 0 }
    hourEntry.contracts += 1
    hourEntry.amount += value
    hours.set(hour, hourEntry)
  }

  return {
    date: bundle.date,
    contracts,
    amount,
    qty,
    averageTicket: contracts ? amount / contracts : 0,
    largest,
    brokerCount: members.size,
    symbolCount: symbols.size,
    symbols: [...symbols.values()].sort((a, b) => b.amount - a.amount).slice(0, 12),
    members: [...members.values()].sort((a, b) => b.amount - a.amount).slice(0, 12),
    hours: [...hours.values()].sort((a, b) => a.hour.localeCompare(b.hour)),
  }
}

export type NepseFloorSheetContract = {
  time: string
  symbol: string
  companyName: string
  buyer: number
  buyerName: string
  seller: number
  sellerName: string
  qty: number
  rate: number
  amount: number
}

export type NepseFloorSheetSort = 'amount' | 'time' | 'qty'

export type NepseFloorSheetPage = {
  date: string
  total: number
  matched: number
  matchedAmount: number
  page: number
  pageSize: number
  pages: number
  contracts: NepseFloorSheetContract[]
}

/**
 * Filtered, sorted page of the latest floor sheet. Works on the raw transaction
 * tuples and only materialises the requested page, so a full-day scan stays cheap.
 */
export async function fetchNepseFloorSheetPage(query: {
  symbol?: string
  broker?: number
  minAmount?: number
  sort?: NepseFloorSheetSort
  page?: number
  pageSize?: number
} = {}): Promise<NepseFloorSheetPage | null> {
  const bundle = await floorSheetBundle()
  if (!bundle) return null

  const symbol = query.symbol?.trim().toUpperCase() ?? ''
  const broker = query.broker && query.broker > 0 ? query.broker : null
  const minAmount = query.minAmount && query.minAmount > 0 ? query.minAmount : 0
  const sort = query.sort ?? 'amount'
  const pageSize = Math.min(200, Math.max(10, query.pageSize ?? 50))
  const total = bundle.day.transactions?.length ?? 0

  const stockIds = symbol
    ? new Set(Object.keys(bundle.stocks).filter(key => String(bundle.stocks[key]?.symbol ?? '').toUpperCase() === symbol))
    : null
  if (stockIds && stockIds.size === 0) {
    return { date: bundle.date, total, matched: 0, matchedAmount: 0, page: 1, pageSize, pages: 0, contracts: [] }
  }

  const hits: unknown[][] = []
  let matchedAmount = 0
  for (const raw of bundle.day.transactions ?? []) {
    if (!Array.isArray(raw)) continue
    const value = Number(raw[6] ?? 0)
    if (minAmount && value < minAmount) continue
    if (stockIds && !stockIds.has(String(raw[1]))) continue
    if (broker != null && Number(raw[2]) !== broker && Number(raw[3]) !== broker) continue
    hits.push(raw)
    matchedAmount += value
  }

  if (sort === 'time') hits.sort((a, b) => String(b[7] ?? '').localeCompare(String(a[7] ?? '')))
  else if (sort === 'qty') hits.sort((a, b) => Number(b[4] ?? 0) - Number(a[4] ?? 0))
  else hits.sort((a, b) => Number(b[6] ?? 0) - Number(a[6] ?? 0))

  const pages = Math.ceil(hits.length / pageSize)
  const page = Math.min(Math.max(1, query.page ?? 1), Math.max(1, pages))
  const start = (page - 1) * pageSize

  return {
    date: bundle.date,
    total,
    matched: hits.length,
    matchedAmount,
    page,
    pageSize,
    pages,
    contracts: hits.slice(start, start + pageSize).map(raw => {
      const stockId = String(raw[1])
      const buyer = Number(raw[2] ?? 0)
      const seller = Number(raw[3] ?? 0)
      const lookup = bundle.stocks[stockId]
      return {
        time: String(raw[7] ?? ''),
        symbol: String(lookup?.symbol ?? stockId),
        companyName: String(lookup?.name ?? ''),
        buyer,
        buyerName: bundle.brokers[String(buyer)] ?? `Broker ${buyer}`,
        seller,
        sellerName: bundle.brokers[String(seller)] ?? `Broker ${seller}`,
        qty: Number(raw[4] ?? 0),
        rate: Number(raw[5] ?? 0),
        amount: Number(raw[6] ?? 0),
      }
    }),
  }
}

export async function fetchNepseTopStocks(forceRefresh = false): Promise<{ topGainers: NepseStock[]; topLosers: NepseStock[] } | null> {
  // Shape: {top_gainer: [...], top_loser: [...], top_turnover, top_trade, top_transaction}
  // rows: {symbol, ltp, cp, pointChange, percentageChange, securityName}
  const raw = await fetchJson<Record<string, Record<string, unknown>[]>>(`${BASE_URL}/market/top_stocks.json`, MARKET_REVALIDATE_SECONDS, forceRefresh)
  if (!raw) return null
  const mapRow = (r: Record<string, unknown>): NepseStock => ({
    symbol: String(r.symbol ?? ''),
    companyName: String(r.securityName ?? r.symbol ?? ''),
    ltp: Number(r.ltp ?? 0),
    percentChange: Number(r.percentageChange ?? 0),
    volume: 0,
    turnover: 0,
    open: Number(r.ltp ?? 0),
    high: Number(r.ltp ?? 0),
    low: Number(r.ltp ?? 0),
    close: Number(r.cp ?? r.ltp ?? 0),
    asset_type: '',
    sector: 'Others',
  })
  return {
    topGainers: (raw.top_gainer ?? []).map(mapRow),
    topLosers: (raw.top_loser ?? []).map(mapRow),
  }
}

export async function fetchNepseCompanyProfiles(): Promise<NepseCompanyProfile[]> {
  if (!profileCache) {
    profileCache = fetchJson<Record<string, unknown>[]>(`${BASE_URL}/company/profiles.json`).then(data =>
      (data ?? [])
        .filter(r => r.symbol)
        .map(r => ({
          symbol: String(r.symbol ?? ''),
          profile: String(r.profile ?? ''),
          id: Number(r.id ?? 0) || undefined,
          email: String(r.email ?? '') || undefined,
          phone: String(r.phone ?? '') || undefined,
          fax: String(r.fax ?? '') || undefined,
          contact_person: String(r.contact_person ?? '') || undefined,
          address: String(r.address ?? '') || undefined,
          address_type: String(r.address_type ?? '') || undefined,
          logo_path: String(r.logo_path ?? '') || undefined,
          status: String(r.status ?? '') || undefined,
        })),
    )
  }
  return profileCache
}

let finCache: Promise<NepseCompanyFinancial[]> | null = null
let profileCache: Promise<NepseCompanyProfile[]> | null = null

const REPORT_FIELDS = ['pe', 'eps', 'paid_up_capital', 'profit', 'revenue', 'net_worth_per_share'] as const

function reportCompleteness(report: NepseReport): number {
  return REPORT_FIELDS.filter(field => report[field] != null && Number.isFinite(report[field])).length
}

/** Newest document first key: submitted date, then the upload path itself. */
function reportRecency(report: NepseReport): string {
  let best = ''
  for (const doc of report.documents ?? []) {
    const key = `${doc.submitted_date ?? ''}|${doc.path}`
    if (key > best) best = key
  }
  return best
}

function rankReports(reports: NepseReport[]): NepseReport[] {
  return [...reports].sort((a, b) =>
    reportCompleteness(b) - reportCompleteness(a) || reportRecency(b).localeCompare(reportRecency(a)))
}

/** Fill blank fields and union documents from a duplicate copy into the keeper. */
function mergeReportInto(keeper: NepseReport, source: NepseReport): void {
  for (const field of REPORT_FIELDS) {
    if (keeper[field] == null && source[field] != null) keeper[field] = source[field]
  }
  keeper.fy_nepali ??= source.fy_nepali
  if (source.documents?.length) {
    const seen = new Set((keeper.documents ?? []).map(doc => doc.path))
    keeper.documents = [...(keeper.documents ?? []), ...source.documents.filter(doc => !seen.has(doc.path))]
  }
}

/**
 * The mirror is append-only scrape output: companies re-upload the same filing
 * (new timestamped PDF, sometimes re-parsed figures), and some copies land
 * under the wrong fiscal year. Collapse both shapes to one report per period
 * here so every consumer sees one row per quarter, with every copy's PDF kept.
 * Cross-year clones carry identical EPS and profit to the paisa, which two
 * real years apart essentially never do; the earliest fiscal year owns them.
 */
function dedupeReports(reports: NepseReport[]): NepseReport[] {
  const dropped = new Set<NepseReport>()
  const clones = new Map<string, NepseReport[]>()
  for (const report of reports) {
    if (report.eps == null || report.profit == null || report.profit === 0) continue
    const key = `${report.type}|${report.quarter}|${report.eps}|${report.profit}`
    const group = clones.get(key)
    if (group) group.push(report)
    else clones.set(key, [report])
  }
  for (const group of clones.values()) {
    if (new Set(group.map(report => report.fy)).size < 2) continue
    // Earliest fiscal year owns the clone; rankReports breaks ties within it.
    const earliest = [...group].map(report => report.fy).sort()[0]
    const owner = rankReports(group.filter(report => report.fy === earliest))[0]
    for (const report of group) {
      if (report === owner) continue
      dropped.add(report)
      mergeReportInto(owner, report)
    }
  }

  const periods = new Map<string, NepseReport[]>()
  for (const report of reports) {
    if (dropped.has(report)) continue
    const key = `${report.fy}|${report.quarter}|${report.type}`
    const group = periods.get(key)
    if (group) group.push(report)
    else periods.set(key, [report])
  }
  const mergedByWinner = new Map<NepseReport, NepseReport>()
  for (const group of periods.values()) {
    if (group.length < 2) continue
    const [winner, ...rest] = rankReports(group)
    const merged: NepseReport = { ...winner, documents: winner.documents ? [...winner.documents] : undefined }
    for (const copy of rest) mergeReportInto(merged, copy)
    mergedByWinner.set(group[0], merged)
    for (const copy of group.slice(1)) dropped.add(copy)
  }
  const out: NepseReport[] = []
  for (const report of reports) {
    if (dropped.has(report) && !mergedByWinner.has(report)) continue
    out.push(mergedByWinner.get(report) ?? report)
  }
  return out
}

/** 307 symbols with quarterly + annual reports. 5.6MB file — module-cached
 *  so SPA navigation never re-downloads it. Shape: {symbol, reports[]}. */
export async function fetchNepseCompanyFinancials(): Promise<NepseCompanyFinancial[]> {
  if (!finCache) {
    finCache = fetchJson<{ symbol?: unknown; reports?: Record<string, unknown>[] }[]>(
      `${BASE_URL}/company/financials.json`,
    ).then(data =>
      (data ?? [])
        .filter(r => r.symbol)
        .map(r => ({
          symbol: String(r.symbol ?? ''),
          reports: dedupeReports((r.reports ?? []).map(q => ({
            type: String(q.type ?? ''),
            quarter: String(q.quarter ?? ''),
            fy: String(q.fy ?? ''),
            fy_nepali: String(q.fy_nepali ?? '') || undefined,
            pe: numOrNull(q.pe),
            eps: numOrNull(q.eps),
            paid_up_capital: numOrNull(q.paid_up_capital),
            profit: numOrNull(q.profit),
            revenue: numOrNull(q.revenue),
            net_worth_per_share: numOrNull(q.net_worth_per_share),
            documents: Array.isArray(q.documents)
              ? (q.documents as Record<string, unknown>[])
                  .map(doc => ({
                    submitted_date: String(doc.submitted_date ?? '') || undefined,
                    path: String(doc.path ?? ''),
                  }))
                  .filter(doc => doc.path)
              : undefined,
          }))),
        })),
    )
  }
  return finCache
}

export async function fetchNepseData(forceRefresh = false): Promise<NepseData> {
  const [stocks, market, topStocks] = await Promise.all([
    fetchNepseStocks(forceRefresh),
    fetchNepseMarketSummary(forceRefresh),
    fetchNepseTopStocks(forceRefresh),
  ])

  return {
    stocks,
    market: market ?? {
      totalVolume: 0,
      totalTurnover: 0,
      totalTrades: 0,
      marketIndex: 0,
      indexChange: 0,
    },
    topGainers: topStocks?.topGainers ?? [],
    topLosers: topStocks?.topLosers ?? [],
  }
}

export function formatNprAmount(amount: unknown): string {
  return formatNpr(amount)
}

export function formatNumber(num: unknown): string {
  const n = Number(num)
  if (num == null || Number.isNaN(n)) return '-'
  return formatNum(n)
}

export function getSectorColor(sector: string): string {
  const colors: Record<string, string> = {
    'Commercial Banks': '#2563eb',
    'Development Banks': '#0891b2',
    'Finance': '#7c3aed',
    'Insurance': '#dc2626',
    'Microfinance': '#ea580c',
    'Hydropower': '#16a34a',
    'Trading': '#ca8a04',
    'Manufacturing': '#9333ea',
    'Hotels': '#ec4899',
    'TEA': '#64748b',
    'Others': '#6b7280',
  }
  return colors[sector] ?? colors['Others']
}
