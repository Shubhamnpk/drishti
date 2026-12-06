/**
 * Open-end mutual funds (SIP / NAV schemes) and the fund managers behind them.
 *
 * Open-end funds are not exchange-traded: units are bought from and redeemed
 * with the fund manager at the daily NAV, so they carry no volume, turnover or
 * OHLC. They arrive in the NEPSE mirror with `asset_type:
 * "open_ended_mutual_fund"` and a NAV-like `ltp`, which is why they need their
 * own surface instead of a stock page.
 *
 * Scheme metadata, NAV history, returns and disclosed holdings come from the
 * community Capitals mirror (capitals.nepsetrading.com), which reads each AMC's
 * own NAV disclosure. Zero key, GET only.
 */

const MF_BASE = 'https://capitals.nepsetrading.com/api'
const MF_REVALIDATE_SECONDS = 3600

type Rec = Record<string, unknown>

function str(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

async function mfJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${MF_BASE}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: MF_REVALIDATE_SECONDS },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export type FundAllocation = {
  capitalMarket: number | null
  fixedIncome: number | null
  cash: number | null
}

export type FundScheme = {
  symbol: string
  name: string
  fundType: 'open_end' | 'close_end' | 'other'
  manager: string
  managerSlug: string | null
  /** Latest published NAV per unit (the price an investor buys or redeems at). */
  nav: number | null
  /** Last traded price, only meaningful for closed-end schemes. */
  ltp: number | null
  monthlyNav: number | null
  navAsOf: string | null
  units: number | null
  paidUp: number | null
  faceValue: number | null
  allotmentDate: string | null
  maturityDate: string | null
  matured: boolean
  holdingsCount: number | null
  allocation: FundAllocation
  expectedDividendPct: number | null
  dataStatus: string | null
}

export type OpenEndFund = FundScheme

export type FundNavPoint = { date: string; nav: number }

export type FundIndexPoint = { date: string; value: number }

export type FundReturnPeriod = {
  period: string
  available: boolean
  returnPct: number | null
  annualized: boolean
  startDate: string | null
  startNav: number | null
}

export type FundReturns = {
  available: boolean
  points: number
  asOf: string | null
  latestNav: number | null
  basis: string | null
  periods: FundReturnPeriod[]
  sinceInception: {
    available: boolean
    returnPct: number | null
    annualized: boolean
    startDate: string | null
    spanYears: number | null
  } | null
}

export type FundHolding = {
  symbol: string
  name: string | null
  quantity: number | null
  ltp: number | null
  marketValue: number | null
  changePct: number | null
}

export type OpenEndFundDetail = {
  fund: OpenEndFund | null
  nav: FundNavPoint[]
  returns: FundReturns | null
  holdings: FundHolding[]
}

export type FundManager = {
  slug: string
  name: string
  website: string | null
  navUrl: string | null
  reportsUrl: string | null
  /** Every scheme the house runs, open and closed end. */
  schemes: FundScheme[]
  openEnd: OpenEndFund[]
  schemeCount: number
  openEndCount: number
  /** Paid-up capital across the open-end schemes, in rupees. */
  paidUp: number
  allocation: FundAllocation
  /** Equal-weighted average move since month-end NAV across reporting funds. */
  monthMove: number | null
  expectedDividendPct: number | null
}

export type FundManagerDetail = FundManager & {
  index: FundIndexPoint[]
  holdings: FundHolding[]
}

function fundType(value: unknown): FundScheme['fundType'] {
  const type = (str(value) ?? '').toLowerCase()
  if (type === 'open_end') return 'open_end'
  if (type === 'close_end') return 'close_end'
  return 'other'
}

function toScheme(scheme: Rec, performance: Rec | null): FundScheme | null {
  const symbol = str(scheme.symbol)
  const name = str(scheme.name)
  if (!symbol || !name) return null
  return {
    symbol: symbol.toUpperCase(),
    name,
    fundType: fundType(scheme.fund_type),
    manager: str(scheme.manager) ?? 'Unknown manager',
    managerSlug: str(scheme.manager_slug),
    nav: num(performance?.weekly_nav) ?? num(performance?.monthly_nav),
    ltp: num(performance?.ltp),
    monthlyNav: num(performance?.monthly_nav),
    navAsOf: str(performance?.nav_as_of),
    units: num(scheme.units),
    paidUp: num(scheme.paid_up) ?? num(performance?.total_paid_up),
    faceValue: num(scheme.face_value),
    allotmentDate: str(scheme.allotment_date),
    maturityDate: str(scheme.maturity_date),
    matured: scheme.matured === true,
    holdingsCount: num(performance?.holdings_count),
    allocation: {
      capitalMarket: num(performance?.capital_market_pct),
      fixedIncome: num(performance?.fixed_income_pct),
      cash: num(performance?.cash_pct),
    },
    expectedDividendPct: num(performance?.expected_dividend_pct),
    dataStatus: str(performance?.data_status),
  }
}

function toFund(scheme: Rec, performance: Rec | null): OpenEndFund | null {
  const parsed = toScheme(scheme, performance)
  return parsed && parsed.fundType === 'open_end' ? parsed : null
}

async function fetchSchemeRows(): Promise<{ schemes: Rec[]; performance: Rec[] }> {
  const [schemes, performance] = await Promise.all([
    mfJson<Rec[]>('/schemes'),
    mfJson<Rec[] | Rec>('/performance'),
  ])
  return {
    schemes: Array.isArray(schemes) ? schemes : [],
    performance: Array.isArray(performance) ? performance : performance ? [performance] : [],
  }
}

function performanceMap(rows: Rec[]): Map<string, Rec> {
  const map = new Map<string, Rec>()
  for (const row of rows) {
    const symbol = str(row.symbol)
    if (symbol) map.set(symbol.toUpperCase(), row)
  }
  return map
}

/** Every open-end scheme with its latest NAV and portfolio mix, largest first. */
export async function fetchOpenEndFunds(): Promise<OpenEndFund[]> {
  const { schemes, performance } = await fetchSchemeRows()
  const bySymbol = performanceMap(performance)
  return schemes
    .flatMap(row => {
      const symbol = str(row.symbol)?.toUpperCase() ?? ''
      const fund = toFund(row, bySymbol.get(symbol) ?? null)
      return fund ? [fund] : []
    })
    .sort((a, b) => (b.paidUp ?? 0) - (a.paidUp ?? 0))
}

/** One scheme's daily NAV series, oldest first. */
export async function fetchOpenEndFundNav(symbol: string): Promise<FundNavPoint[]> {
  const ticker = canonicalFundSymbol(symbol)
  const data = await mfJson<{ series?: Rec[] }>(`/schemes/${encodeURIComponent(ticker)}/nav-history`)
  const series = Array.isArray(data?.series) ? data.series : []
  return series
    .flatMap(row => {
      const date = str(row.date)
      const nav = num(row.nav)
      return date && nav != null && nav > 0 ? [{ date, nav }] : []
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

async function fetchFundReturns(symbol: string): Promise<FundReturns | null> {
  const ticker = canonicalFundSymbol(symbol)
  const data = await mfJson<Rec>(`/schemes/${encodeURIComponent(ticker)}/returns`)
  if (!data || typeof data !== 'object') return null
  const periods = Array.isArray(data.periods)
    ? (data.periods as Rec[]).map(row => ({
        period: str(row.period) ?? '',
        available: row.available === true,
        returnPct: num(row.return_pct),
        annualized: row.annualized === true,
        startDate: str(row.start_date),
        startNav: num(row.start_nav),
      }))
    : []
  const inception = (data.since_inception ?? null) as Rec | null
  return {
    available: data.available === true,
    points: num(data.points) ?? 0,
    asOf: str(data.as_of),
    latestNav: num(data.latest_nav),
    basis: str(data.basis),
    periods,
    sinceInception: inception
      ? {
          available: inception.available === true,
          returnPct: num(inception.return_pct),
          annualized: inception.annualized === true,
          startDate: str(inception.start_date),
          spanYears: num(inception.span_years),
        }
      : null,
  }
}

async function fetchFundHoldings(symbol: string): Promise<FundHolding[]> {
  const ticker = canonicalFundSymbol(symbol)
  const data = await mfJson<Rec | Rec[]>(`/schemes/${encodeURIComponent(ticker)}/holdings`)
  const rows = Array.isArray(data) ? data : Array.isArray(data?.holdings) ? (data.holdings as Rec[]) : []
  return rows
    .flatMap(row => {
      const holdingSymbol = str(row.stock_symbol)
      if (!holdingSymbol) return []
      return [{
        symbol: holdingSymbol.toUpperCase(),
        name: str(row.name),
        quantity: num(row.quantity),
        ltp: num(row.ltp),
        marketValue: num(row.market_value),
        changePct: num(row.change_pct),
      }]
    })
    .sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0))
}

/** Everything a fund page needs: scheme facts, NAV history, returns, holdings. */
export async function fetchOpenEndFundDetail(symbol: string): Promise<OpenEndFundDetail> {
  const ticker = canonicalFundSymbol(symbol)
  const [funds, nav, returns, holdings] = await Promise.all([
    fetchOpenEndFunds(),
    fetchOpenEndFundNav(ticker),
    fetchFundReturns(ticker),
    fetchFundHoldings(ticker),
  ])
  return {
    fund: funds.find(fund => fund.symbol === ticker) ?? null,
    nav,
    returns,
    holdings,
  }
}

function monthMove(fund: { nav: number | null; monthlyNav: number | null }): number | null {
  if (fund.nav == null || fund.monthlyNav == null || fund.monthlyNav <= 0) return null
  return ((fund.nav - fund.monthlyNav) / fund.monthlyNav) * 100
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
}

function weightedAllocation(funds: OpenEndFund[]): FundAllocation {
  const weightOf = (fund: OpenEndFund) => fund.paidUp ?? 0
  const pick = (key: keyof FundAllocation) => {
    let weight = 0
    let total = 0
    for (const fund of funds) {
      const value = fund.allocation[key]
      if (value == null) continue
      const w = weightOf(fund)
      weight += w
      total += value * w
    }
    return weight > 0 ? total / weight : null
  }
  return {
    capitalMarket: pick('capitalMarket'),
    fixedIncome: pick('fixedIncome'),
    cash: pick('cash'),
  }
}

function mergeHoldings(lists: FundHolding[][]): FundHolding[] {
  const merged = new Map<string, FundHolding>()
  for (const list of lists) {
    for (const holding of list) {
      const current = merged.get(holding.symbol)
      if (!current) {
        merged.set(holding.symbol, { ...holding })
        continue
      }
      current.marketValue = (current.marketValue ?? 0) + (holding.marketValue ?? 0)
      current.quantity = (current.quantity ?? 0) + (holding.quantity ?? 0)
      current.name = current.name ?? holding.name
      current.ltp = current.ltp ?? holding.ltp
    }
  }
  return [...merged.values()].sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0))
}

/** Every manager with its schemes and open-end aggregates, largest house first. */
export async function fetchFundManagers(): Promise<FundManager[]> {
  const [managersRaw, { schemes, performance }] = await Promise.all([
    mfJson<Rec[]>('/managers'),
    fetchSchemeRows(),
  ])
  const bySymbol = performanceMap(performance)
  const rows = schemes.flatMap(row => {
    const parsed = toScheme(row, bySymbol.get(str(row.symbol)?.toUpperCase() ?? '') ?? null)
    return parsed ? [parsed] : []
  })

  const meta = new Map<string, Rec>()
  for (const row of Array.isArray(managersRaw) ? managersRaw : []) {
    const slug = str(row.slug)
    if (slug) meta.set(slug, row)
  }

  const groups = new Map<string, FundScheme[]>()
  for (const scheme of rows) {
    const slug = scheme.managerSlug ?? scheme.manager
    const list = groups.get(slug) ?? []
    list.push(scheme)
    groups.set(slug, list)
  }

  return [...groups.entries()]
    .flatMap(([slug, group]) => {
      const info = meta.get(slug) ?? null
      const openEnd = group.filter((scheme): scheme is OpenEndFund => scheme.fundType === 'open_end')
      const paidUp = openEnd.reduce((sum, fund) => sum + (fund.paidUp ?? 0), 0)
      const moves = openEnd.map(monthMove).filter((value): value is number => value != null)
      const dividends = openEnd.flatMap(fund => fund.expectedDividendPct == null ? [] : [{ value: fund.expectedDividendPct, weight: fund.paidUp ?? 0 }])
      const dividendWeight = dividends.reduce((sum, item) => sum + item.weight, 0)
      return [{
        slug,
        name: str(info?.name) ?? group[0].manager,
        website: str(info?.website),
        navUrl: str(info?.nav_url),
        reportsUrl: str(info?.reports_url),
        schemes: group.sort((a, b) => (b.paidUp ?? 0) - (a.paidUp ?? 0)),
        openEnd: openEnd.sort((a, b) => (b.paidUp ?? 0) - (a.paidUp ?? 0)),
        schemeCount: group.length,
        openEndCount: openEnd.length,
        paidUp,
        allocation: weightedAllocation(openEnd),
        monthMove: average(moves),
        expectedDividendPct: dividendWeight > 0
          ? dividends.reduce((sum, item) => sum + item.value * item.weight, 0) / dividendWeight
          : null,
      }]
    })
    .sort((a, b) => (b.paidUp - a.paidUp) || (b.openEndCount - a.openEndCount) || (b.schemeCount - a.schemeCount))
}

/**
 * Equal-weighted NAV index across a set of schemes, rebased to face value (10)
 * at each scheme's first NAV. `value` is the mean growth of every scheme that
 * has started publishing by that date, so new launches join without a jump.
 */
export function buildFundIndex(series: { symbol: string; points: FundNavPoint[] }[], baseValue = 10): FundIndexPoint[] {
  const tracks = series
    .filter(item => item.points.length > 1)
    .map(item => ({
      points: item.points.slice().sort((a, b) => (a.date < b.date ? -1 : 1)),
      cursor: -1,
      base: item.points[0].nav,
    }))
  if (tracks.length < 2) return []

  const dates = [...new Set(tracks.flatMap(track => track.points.map(point => point.date)))].sort()
  const out: FundIndexPoint[] = []
  for (const date of dates) {
    let live = 0
    let sum = 0
    for (const track of tracks) {
      while (track.cursor + 1 < track.points.length && track.points[track.cursor + 1].date <= date) track.cursor += 1
      if (track.cursor < 0 || track.base <= 0) continue
      live += 1
      sum += track.points[track.cursor].nav / track.base
    }
    if (live < 2) continue
    out.push({ date, value: (sum / live) * baseValue })
  }
  return out
}

/** The all-scheme open-end NAV index shown on the fund hub. */
export async function fetchOpenEndFundIndex(): Promise<FundIndexPoint[]> {
  const funds = await fetchOpenEndFunds()
  const series = await Promise.all(
    funds.map(async fund => ({ symbol: fund.symbol, points: await fetchOpenEndFundNav(fund.symbol) })),
  )
  return buildFundIndex(series)
}

/** One manager with its NAV index and portfolio aggregated across its funds. */
export async function fetchFundManagerDetail(slug: string): Promise<FundManagerDetail | null> {
  const managers = await fetchFundManagers()
  const manager = managers.find(item => item.slug === slug)
  if (!manager) return null

  const [series, holdings] = await Promise.all([
    Promise.all(manager.openEnd.map(async fund => ({ symbol: fund.symbol, points: await fetchOpenEndFundNav(fund.symbol) }))),
    Promise.all(manager.openEnd.map(fund => fetchFundHoldings(fund.symbol))),
  ])
  return {
    ...manager,
    index: buildFundIndex(series),
    holdings: mergeHoldings(holdings).slice(0, 15),
  }
}

/** True when a NEPSE mirror row is an open-end fund rather than a traded security. */
export function isOpenEndFund(assetType: string | undefined | null): boolean {
  return (assetType ?? '').trim().toLowerCase() === 'open_ended_mutual_fund'
}

/**
 * The NEPSE mirror and the Capitals scheme list disagree on three tickers.
 * Resolve the mirror spelling to the scheme symbol the fund endpoints use.
 */
const FUND_ALIASES: Record<string, string> = {
  ELIS: 'NICAES',
  GSYM: 'GSYA',
  NADDF: 'NICADF',
}

export function canonicalFundSymbol(symbol: string): string {
  const ticker = symbol.trim().toUpperCase()
  return FUND_ALIASES[ticker] ?? ticker
}

/** Move since the last month-end NAV, shared by the fund board and heatmap. */
export function fundMonthMove(fund: { nav: number | null; monthlyNav: number | null }): number | null {
  return monthMove(fund)
}
