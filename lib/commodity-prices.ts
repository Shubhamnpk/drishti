/**
 * Everyday prices: gold, acid gold and silver (FENEGOSIDA) plus fuel (Nepal Oil Corporation).
 *
 * Both are server-side only. The FENEGOSIDA site is a Vite SPA that calls
 * `api.fenegosida.org`; the office publishes one record per metal/weight per
 * trading day and keeps years of history behind `monthwisehistory?date=YYYY-MM`.
 * NOC's site is a Next.js front end on a Laravel API whose `/fuel-prices` route
 * returns every retail revision it has stored (Kathmandu depot, all fuel types).
 *
 * Everything here is cached through the `/api/commodity-prices` route so the
 * browser never talks to either origin directly (neither sends CORS headers).
 */

const FENE_BASE = 'https://api.fenegosida.org/api/website/v1/Dashboard'
const NOC_FUEL = 'https://noc.org.np/api/fuel-prices?per_page=1000'

/** Months of metal history to keep. One `monthwisehistory` request per month. */
const METAL_MONTHS = 12

/** Devanagari markers in FENEGOSIDA's `rateType` (सुन = gold, चाँदी = silver, तोला = tola). */
const GOLD = '\u0938\u0941\u0928'
const SILVER = '\u091A\u093E\u0901\u0926\u0940'
const TOLA = '\u0924\u094B\u0932\u093E'
/** Acid-processed gold has its own rows, and since Dec 2026 they carry
 *  placeholder rates (0, then 1). They must never overwrite the hallmarked
 *  headline gold rate for the same date. */
const ACID_GOLD = '\u0924\u0947\u091C\u093E\u092C\u0940'

export type PricePoint = { date: string; value: number }

export type CommodityPrices = {
  metals: {
    updatedAt: string | null
    gold: PricePoint[]
    silver: PricePoint[]
    acidGold: PricePoint[]
    goldLatest: number | null
    silverLatest: number | null
    acidGoldLatest: number | null
    goldPrevious: number | null
    silverPrevious: number | null
    acidGoldPrevious: number | null
  }
  fuel: {
    updatedAt: string | null
    petrol: PricePoint[]
    diesel: PricePoint[]
    kerosene: PricePoint[]
    lpg: PricePoint[]
  }
}

type MetalRow = { todayDate: string; rateType: string; baseRatePerGram?: number }
type MetalTodayRow = {
  todayDate: string
  rateType: string
  todayBaseRatePerGram?: number
  yestardayBaseRatePerGram?: number
}
type FuelRow = {
  price: string
  price_date: string
  fuel_type?: { slug?: string; name?: string } | null
  location?: { name?: string } | null
}

function emptyPrices(): CommodityPrices {
  return {
    metals: { updatedAt: null, gold: [], silver: [], acidGold: [], goldLatest: null, silverLatest: null, acidGoldLatest: null, goldPrevious: null, silverPrevious: null, acidGoldPrevious: null },
    fuel: { updatedAt: null, petrol: [], diesel: [], kerosene: [], lpg: [] },
  }
}

/** Today's date in Nepal, as YYYY-MM-DD. */
function kathmanduToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** The last `count` months, newest last, as YYYY-MM. */
function recentMonths(count: number): string[] {
  const [year, month] = kathmanduToday().split('-').map(Number)
  const months: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1))
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

async function getJson<T>(url: string, revalidate: number): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0' },
      next: { revalidate },
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

/** One dated series out of the flat FENEGOSIDA rows. The acid gold variant
 *  gets its own series, kept apart from the hallmarked headline rate. */
function metalSeries(rows: MetalRow[], metal: string, acidGold = false): PricePoint[] {
  const byDate = new Map<string, number>()
  for (const row of rows) {
    if (!row.rateType?.includes(metal) || !row.rateType.includes(TOLA)) continue
    if (acidGold !== row.rateType.includes(ACID_GOLD)) continue
    const value = Number(row.baseRatePerGram)
    if (!Number.isFinite(value) || value <= 0) continue
    // Acid rows carried placeholder rates (0, then 1) from Dec 2026. A real
    // per-tola rate is six figures, so anything under 1000 is unpublished.
    if (acidGold && value < 1000) continue
    byDate.set(String(row.todayDate).slice(0, 10), value)
  }
  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }))
}

async function fetchMetals(): Promise<CommodityPrices['metals']> {
  const [today, months] = await Promise.all([
    getJson<MetalTodayRow[]>(`${FENE_BASE}/today`, 1800),
    Promise.all(recentMonths(METAL_MONTHS).map(month => getJson<MetalRow[]>(`${FENE_BASE}/monthwisehistory?date=${month}`, 21600))),
  ])

  const rows = months.flatMap(month => month ?? [])

  // The daily snapshot also carries yesterday's rate, which is a clean
  // "change since last revision" figure for the headline cards.
  const todayGold = today?.find(row => row.rateType?.includes(GOLD) && row.rateType.includes(TOLA) && !row.rateType.includes(ACID_GOLD))
  const todaySilver = today?.find(row => row.rateType?.includes(SILVER) && row.rateType.includes(TOLA) && !row.rateType.includes(ACID_GOLD))
  const todayAcidGold = today?.find(row => row.rateType?.includes(GOLD) && row.rateType.includes(TOLA) && row.rateType.includes(ACID_GOLD))

  const gold = metalSeries(rows, GOLD)
  const silver = metalSeries(rows, SILVER)
  const acidGold = metalSeries(rows, GOLD, true)
  const acidToday = todayAcidGold ? Number(todayAcidGold.todayBaseRatePerGram) : null
  const acidYesterday = todayAcidGold ? Number(todayAcidGold.yestardayBaseRatePerGram) : null

  return {
    updatedAt: today?.length ? String(today[0].todayDate).slice(0, 10) : gold.at(-1)?.date ?? null,
    gold,
    silver,
    acidGold,
    goldLatest: gold.at(-1)?.value ?? (todayGold ? Number(todayGold.todayBaseRatePerGram) : null),
    silverLatest: silver.at(-1)?.value ?? (todaySilver ? Number(todaySilver.todayBaseRatePerGram) : null),
    acidGoldLatest: acidGold.at(-1)?.value ?? (acidToday != null && acidToday >= 1000 ? acidToday : null),
    goldPrevious: todayGold ? Number(todayGold.yestardayBaseRatePerGram) : null,
    silverPrevious: todaySilver ? Number(todaySilver.yestardayBaseRatePerGram) : null,
    acidGoldPrevious: acidYesterday != null && acidYesterday >= 1000 ? acidYesterday : null,
  }
}

/** Collapse NOC's revision rows into one dated series per fuel type. */
function fuelSeries(rows: FuelRow[], slug: string): PricePoint[] {
  const byDate = new Map<string, number>()
  for (const row of rows) {
    if (row.fuel_type?.slug !== slug) continue
    const value = Number(row.price)
    if (!Number.isFinite(value) || value <= 0) continue
    byDate.set(String(row.price_date).slice(0, 10), value)
  }
  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }))
}

async function fetchFuel(): Promise<CommodityPrices['fuel']> {
  const payload = await getJson<{ data?: FuelRow[] }>(NOC_FUEL, 3600)
  // Kathmandu is the reference depot: it appears in every revision, so it gives
  // an unbroken series instead of the category-1/2/3 depot groupings.
  const rows = (payload?.data ?? []).filter(row => row.location?.name === 'Kathmandu')

  const petrol = fuelSeries(rows, 'petrol')
  const diesel = fuelSeries(rows, 'diesel')
  const kerosene = fuelSeries(rows, 'kerosene')
  const lpg = fuelSeries(rows, 'lp-gas')
  const newest = [petrol, diesel, kerosene, lpg].flat().map(point => point.date).sort()

  return {
    updatedAt: newest.at(-1) ?? null,
    petrol,
    diesel,
    kerosene,
    lpg,
  }
}

export async function fetchCommodityPrices(): Promise<CommodityPrices> {
  const [metals, fuel] = await Promise.all([fetchMetals(), fetchFuel()])
  if (!metals.gold.length && !metals.silver.length) return { metals: emptyPrices().metals, fuel }
  return { metals, fuel }
}
