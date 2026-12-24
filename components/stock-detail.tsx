'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { cutoffIsoDate, fmtIsoDate, fmtIsoShort } from '@/lib/date-series'
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarDays,
  ExternalLink,
  FileText,
  Landmark,
  Layers,
  Mail,
  MapPin,
  Phone,
  TrendingUp,
} from 'lucide-react'
import { LineChart } from '@/components/charts'
import { DataTable, SortableTh, useTableSort, type DataTableColumn } from '@/components/data-table'
import { sortRows, type SortKind } from '@/lib/table-sort'
import { formatNpr, formatNum } from '@/lib/currency'
import { formatFiscalYearLabel } from '@/lib/fiscal-year'
import { groupReportsByFy } from '@/lib/nepse'
import { nepseDocumentUrl, documentName } from '@/lib/nepse-document'
import { FilingDocuments } from '@/components/filing-documents'
import type { PickerDocument } from '@/components/document-picker-modal'
import { formatPercent } from '@/lib/financials/compare'
import type {
  NepseCompanyFinancial,
  NepseCompanyProfile,
  NepseDisclosure,
  NepseDividendRecord,
  NepseFloorSheetSummary,
  NepseFloorSheetTrade,
  NepseReport,
  NepseStock,
} from '@/lib/types'
import type { NepsePricePoint } from '@/lib/nepse'

type Props = {
  stock: NepseStock
  sector: string
  history: NepsePricePoint[]
  peers: NepseStock[]
  profile: NepseCompanyProfile | null
  rank: { byTurnover: number; of: number } | null
  financials: NepseCompanyFinancial | null
  dividends: NepseDividendRecord[]
  disclosures: NepseDisclosure[]
  floorSheet: NepseFloorSheetSummary | null
}

const RANGES = [
  { key: '1W', days: 7 },
  { key: '1M', days: 30 },
  { key: '3M', days: 90 },
  { key: '6M', days: 182 },
  { key: '1Y', days: 365 },
  { key: 'Max', days: null },
] as const

const PERIODS = [
  { label: '1 week', days: 7 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
  { label: '6 months', days: 182 },
  { label: '1 year', days: 365 },
  { label: '5 years', days: null },
] as const

type RangeKey = (typeof RANGES)[number]['key']
type DataTab = 'financials' | 'dividends' | 'floor' | 'news'
type PeerSortKey = 'symbol' | 'company' | 'ltp' | 'change' | 'turnover'

const PEER_SORT_KINDS: Record<PeerSortKey, SortKind> = {
  symbol: 'text',
  company: 'text',
  ltp: 'number',
  change: 'number',
  turnover: 'number',
}

const PEER_SORT_ACCESSORS: Record<PeerSortKey, (stock: NepseStock) => string | number | null | undefined> = {
  symbol: stock => stock.symbol,
  company: stock => stock.companyName,
  ltp: stock => stock.ltp,
  change: stock => stock.percentChange,
  turnover: stock => stock.turnover,
}

type FinSortKey = 'period' | 'eps' | 'pe' | 'profit' | 'qoq' | 'netWorth'
type DivSortKey = 'fiscalYear' | 'bonus' | 'cash' | 'total' | 'announced'
type FloorSortKey = 'time' | 'shares' | 'rate' | 'amount'

const FIN_SORT_KINDS: Record<FinSortKey, SortKind> = { period: 'number', eps: 'number', pe: 'number', profit: 'number', qoq: 'number', netWorth: 'number' }
const DIV_SORT_KINDS: Record<DivSortKey, SortKind> = { fiscalYear: 'text', bonus: 'number', cash: 'number', total: 'number', announced: 'text' }
const FLOOR_SORT_KINDS: Record<FloorSortKey, SortKind> = { time: 'text', shares: 'number', rate: 'number', amount: 'number' }

const DIV_SORT_ACCESSORS: Record<DivSortKey, (row: NepseDividendRecord) => string | number | null | undefined> = {
  fiscalYear: row => row.fiscalYear,
  bonus: row => row.bonus,
  cash: row => row.cash,
  total: row => row.total,
  announced: row => row.announce,
}

const FLOOR_SORT_ACCESSORS: Record<FloorSortKey, (trade: NepseFloorSheetTrade) => string | number | null | undefined> = {
  time: trade => trade.time,
  shares: trade => trade.qty,
  rate: trade => trade.rate,
  amount: trade => trade.amount,
}

const SECTOR_LABELS: Record<string, string> = {
  open_ended_mutual_fund: 'Open-end mutual funds',
  'Corporate Debenture': 'Corporate debentures',
  'Development Bank Limited': 'Development banks',
  'Hotels And Tourism': 'Hotels & tourism',
  'Life Insurance': 'Life insurance',
  'Non-Life Insurance': 'Non-life insurance',
  'Manufacturing And Processing': 'Manufacturing',
  'Mutual Fund': 'Mutual funds',
  'Promotor Share': 'Promoter shares',
  'Government Bond': 'Government bonds',
  'Commercial Banks': 'Commercial banks',
  'Hydro Power': 'Hydropower',
  Tradings: 'Trading',
  Investment: 'Investment',
  Finance: 'Finance',
  Others: 'Others',
}

function sectorLabel(name: string): string {
  return SECTOR_LABELS[name] ?? name
}

function signed(value: number, digits = 2): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(digits)}`
}

const fmtDate = (iso?: string) => fmtIsoDate(iso)
const shortDate = (iso?: string) => fmtIsoShort(iso, false)
const cutoffDate = cutoffIsoDate

function pointsFor(points: NepsePricePoint[], days: number | null): NepsePricePoint[] {
  if (days == null) return points
  const latest = points[points.length - 1]?.date
  if (!latest) return []
  const cutoff = cutoffDate(latest, days)
  const slice = cutoff ? points.filter(point => point.date >= cutoff) : points
  return slice.length > 1 ? slice : points.slice(-2)
}

function rangeReturn(points: NepsePricePoint[], days: number | null): number | null {
  const slice = pointsFor(points, days)
  if (slice.length < 2) return null
  const first = slice[0].close
  const last = slice[slice.length - 1].close
  return first > 0 ? ((last - first) / first) * 100 : null
}

/** Keep Max charts responsive without losing the first/last session. */
function samplePoints(points: NepsePricePoint[], limit = 720): NepsePricePoint[] {
  if (points.length <= limit) return points
  const step = (points.length - 1) / (limit - 1)
  return Array.from({ length: limit }, (_, index) => points[Math.round(index * step)])
}

function rangeLabel(date: string, range: RangeKey): string {
  return fmtIsoShort(date, range === 'Max')
}

function reportOrder(report: NepseReport): number {
  const fy = Number((report.fy.match(/\d{4}/) ?? ['0'])[0])
  if (report.type === 'Annual Report') return fy * 10 + 5
  const quarter = report.quarter.toLowerCase()
  const q = quarter.includes('first') ? 1 : quarter.includes('second') ? 2 : quarter.includes('third') ? 3 : quarter.includes('fourth') ? 4 : 0
  return fy * 10 + q
}

function reportPeriod(report: NepseReport): string {
  if (report.type === 'Annual Report') return `Annual ${report.fy}`
  return `${report.quarter || 'Quarterly'} ${report.fy}`
}

/** Every PDF for a report, newest first, as the picker expects it. */
function reportDocuments(report: NepseReport): PickerDocument[] {
  return [...(report.documents ?? [])]
    .filter(document => document.path)
    .sort((a, b) => String(b.submitted_date ?? '').localeCompare(String(a.submitted_date ?? '')))
    .map(document => ({
      url: nepseDocumentUrl(document.path),
      name: documentName(document.path),
      submittedDate: document.submitted_date || undefined,
    }))
}

function reportPeriodKey(report: NepseReport): { fy: number; rank: number } | null {
  if (report.type === 'Annual Report') return null
  const fy = Number((report.fy.match(/\d{4}/) ?? ['0'])[0])
  const rank = reportOrder(report) - fy * 10
  return fy > 0 && rank >= 1 && rank <= 4 ? { fy, rank } : null
}

/** More filled fields wins when the feed lists the same period twice. */
function reportCompleteness(report: NepseReport): number {
  return [report.eps, report.pe, report.profit, report.revenue, report.net_worth_per_share, report.paid_up_capital]
    .filter(value => value != null && Number.isFinite(value)).length
}

type QuarterChange = { percent: number; period: number }

/**
 * Quarter-on-quarter profit change.
 *
 * NEPSE prints profit year to date, so Q2 already contains Q1. Comparing the
 * printed figures would describe the growth of a running total, not of the
 * quarter. This derives the quarter-only amount (this filing minus the previous
 * quarter's running total) and compares it with the previous quarter-only amount.
 * Duplicate copies of a period share one result; the most complete copy feeds it.
 */
function buildQuarterChanges(reports: NepseReport[]): Map<NepseReport, QuarterChange | null> {
  const best = new Map<string, NepseReport>()
  for (const report of reports) {
    const key = reportPeriodKey(report)
    if (!key) continue
    const id = `${key.fy}-${key.rank}`
    const current = best.get(id)
    if (!current || reportCompleteness(report) >= reportCompleteness(current)) best.set(id, report)
  }

  const ordered = [...best.entries()]
    .map(([id, report]) => ({ id, report, ...reportPeriodKey(report)! }))
    .sort((a, b) => a.fy - b.fy || a.rank - b.rank)

  const changeById = new Map<string, QuarterChange | null>()
  let previous: { fy: number; rank: number; cumulative: number | null; period: number | null } | null = null
  for (const entry of ordered) {
    const cumulative = entry.report.profit
    let period: number | null = null
    if (cumulative != null) {
      if (entry.rank === 1) period = cumulative
      else if (previous && previous.fy === entry.fy && previous.rank === entry.rank - 1 && previous.cumulative != null) {
        period = cumulative - previous.cumulative
      }
    }
    const percent = period != null && previous && previous.fy === entry.fy && previous.rank === entry.rank - 1 && previous.period != null && previous.period !== 0
      ? ((period - previous.period) / Math.abs(previous.period)) * 100
      : null
    changeById.set(entry.id, percent == null || period == null ? null : { percent, period })
    previous = { fy: entry.fy, rank: entry.rank, cumulative, period }
  }

  const result = new Map<NepseReport, QuarterChange | null>()
  for (const report of reports) {
    const key = reportPeriodKey(report)
    result.set(report, key ? changeById.get(`${key.fy}-${key.rank}`) ?? null : null)
  }
  return result
}

function pctText(value: number | null | undefined): string {
  return value == null ? 'N/A' : `${value.toFixed(2)}%`
}

function PositionBar({ label, low, high, value, tone }: {
  label: string
  low: number
  high: number
  value: number
  tone?: 'up' | 'down'
}) {
  const [hover, setHover] = useState<number | null>(null)
  const span = high - low
  const position = span > 0 ? Math.min(100, Math.max(0, ((value - low) / span) * 100)) : 50
  const active = hover ?? position
  const hoverPrice = hover == null ? null : low + (hover / 100) * span
  const outside = value > high ? 'above range' : value < low ? 'below range' : null

  return (
    <div className={`stock-position${tone === 'down' ? ' down' : ''}`}>
      <div className="stock-position-head">
        <span className="stock-card-label">{label}</span>
        <span className={hover == null ? undefined : 'positive'}>
          {hoverPrice == null
            ? `${formatNpr(value)} · ${outside ?? `${position.toFixed(0)}%`}`
            : `${formatNpr(hoverPrice)} · ${active.toFixed(0)}%`}
        </span>
      </div>
      <div
        className="stock-position-track"
        onMouseMove={event => {
          const rect = event.currentTarget.getBoundingClientRect()
          if (rect.width <= 0) return
          setHover(Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)))
        }}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label={`${label}: ${position.toFixed(0)}% of the ${formatNpr(low)} to ${formatNpr(high)} range`}
      >
        <span className="stock-position-fill" style={{ width: `${position}%` }} />
        {hover != null && <i className="stock-position-guide" style={{ left: `${hover}%` }} />}
        <b className="stock-position-marker" style={{ left: `calc(${position}% - 7px)` }} />
      </div>
      <div className="stock-position-labels">
        <span>{formatNpr(low)}</span>
        <span>{formatNpr(high)}</span>
      </div>
    </div>
  )
}

export function StockDetail({ stock, sector, history, peers, profile, rank, financials, dividends, disclosures, floorSheet }: Props) {
  const [range, setRange] = useState<RangeKey>('3M')
  const [dataTab, setDataTab] = useState<DataTab>('financials')
  const [aboutOpen, setAboutOpen] = useState(false)
  const [focusPrice, setFocusPrice] = useState<number | null>(null)
  const [openFys, setOpenFys] = useState<Set<string>>(() => new Set())
  const [fullHistory, setFullHistory] = useState<NepsePricePoint[] | null>(null)
  const [maxLoading, setMaxLoading] = useState(false)
  const { sort: peerSort, toggleSort: togglePeerSort } = useTableSort<PeerSortKey>({ key: 'turnover', dir: -1 }, PEER_SORT_KINDS)
  const { sort: finSort, toggleSort: toggleFinSort } = useTableSort<FinSortKey>({ key: 'period', dir: 0 }, FIN_SORT_KINDS)
  const { sort: divSort, toggleSort: toggleDivSort } = useTableSort<DivSortKey>({ key: 'announced', dir: 0 }, DIV_SORT_KINDS)
  const { sort: floorSort, toggleSort: toggleFloorSort } = useTableSort<FloorSortKey>({ key: 'amount', dir: 0 }, FLOOR_SORT_KINDS)
  const latest = history[history.length - 1] ?? null
  const price = stock.ltp > 0 ? stock.ltp : (latest?.close ?? 0)
  const previousClose = stock.open > 0 ? stock.open : (history.length > 1 ? history[history.length - 2].close : price)
  const dayChange = price - previousClose
  const dayPct = stock.percentChange ?? (previousClose > 0 ? (dayChange / previousClose) * 100 : 0)
  const dayUp = dayPct >= 0
  const activePrice = focusPrice ?? price

  const chartHistory = fullHistory ?? history

  const pickRange = (next: RangeKey) => {
    setRange(next)
    if (next !== 'Max' || fullHistory || maxLoading) return
    setMaxLoading(true)
    fetch(`/api/market/stock/${encodeURIComponent(stock.symbol)}/history`)
      .then(res => (res.ok ? res.json() : null))
      .then((payload: { history?: NepsePricePoint[] } | null) => {
        if (payload?.history?.length) setFullHistory(payload.history)
      })
      .catch(() => {})
      .finally(() => setMaxLoading(false))
  }

  const selected = useMemo(() => {
    const days = RANGES.find(item => item.key === range)?.days ?? null
    return pointsFor(chartHistory, days)
  }, [chartHistory, range])

  const chartPoints = useMemo(() => samplePoints(selected), [selected])
  const volumePoints = useMemo(() => samplePoints(chartPoints, 72), [chartPoints])
  const selectedFirst = selected[0]?.close ?? 0
  const selectedLast = selected[selected.length - 1]?.close ?? 0
  const selectedPct = selectedFirst > 0 ? ((selectedLast - selectedFirst) / selectedFirst) * 100 : 0
  const selectedUp = selectedPct >= 0
  const selectedHigh = selected.length ? Math.max(...selected.map(point => point.close)) : 0
  const selectedLow = selected.length ? Math.min(...selected.map(point => point.close)) : 0

  const yearPoints = pointsFor(history, 365)
  const yearHigh = yearPoints.length ? Math.max(...yearPoints.map(point => point.close)) : (stock.high || price)
  const yearLow = yearPoints.length ? Math.min(...yearPoints.map(point => point.close)) : (stock.low || price)
  const yearPct = rangeReturn(history, 365)

  const dayLow = Math.min(stock.low || price, price)
  const dayHigh = Math.max(stock.high || price, price)
  const maxVolume = Math.max(1, ...chartPoints.map(point => point.volume))
  const asOf = latest?.date ?? ''
  const turnover = stock.turnover ?? 0
  const volume = stock.volume ?? 0
  const trades = stock.trades ?? 0
  const marketCap = stock.marketCap ?? 0

  const reports = financials ? [...financials.reports].sort((a, b) => reportOrder(b) - reportOrder(a)) : []
  const latestReport = reports[0] ?? null
  const quarterChanges = useMemo(() => buildQuarterChanges(financials?.reports ?? []), [financials])
  const latestChange = latestReport ? quarterChanges.get(latestReport) ?? null : null
  const latestDocuments = useMemo<PickerDocument[]>(
    () => (latestReport ? reportDocuments(latestReport) : []),
    [latestReport],
  )
  const aboutSummary = profile?.profile?.trim()
    || `${stock.companyName} is listed in the ${sectorLabel(sector)} group on NEPSE.${profile?.address ? ` Its corporate office is at ${profile.address}.` : ''}${profile?.contact_person ? ` The exchange profile names ${profile.contact_person} as the contact person.` : ''}`
  const latestDividend = dividends[0] ?? null
  const fyGroups = [...groupReportsByFy(reports)].reverse()
  const sortedPeers = sortRows(peers, peerSort, PEER_SORT_ACCESSORS)
  const finSortAccessors: Record<FinSortKey, (report: NepseReport) => string | number | null | undefined> = {
    period: report => reportOrder(report),
    eps: report => report.eps,
    pe: report => report.pe,
    profit: report => report.profit,
    qoq: report => quarterChanges.get(report)?.percent ?? null,
    netWorth: report => report.net_worth_per_share,
  }
  const sortedDividends = sortRows(dividends, divSort, DIV_SORT_ACCESSORS)
  const sortedTrades = floorSheet ? sortRows(floorSheet.largest, floorSort, FLOOR_SORT_ACCESSORS) : []
  const peerColumns: DataTableColumn<NepseStock, PeerSortKey>[] = [
    {
      key: 'symbol', label: 'Symbol', align: 'left',
      render: peer => <Link href={`/market/${peer.symbol}`} className="market-symbol-link" style={{ fontWeight: 700 }}>{peer.symbol}</Link>,
    },
    {
      key: 'company', label: 'Company', align: 'left', className: 'data-table-company',
      render: peer => peer.companyName,
    },
    { key: 'ltp', label: 'LTP', render: peer => formatNpr(peer.ltp) },
    {
      key: 'change', label: 'Change',
      render: peer => <strong className={(peer.percentChange ?? 0) >= 0 ? 'positive' : 'negative'}>{signed(peer.percentChange ?? 0)}%</strong>,
    },
    { key: 'turnover', label: 'Turnover', render: peer => formatNpr(peer.turnover) },
  ]

  useEffect(() => {
    const latestFy = fyGroups[0]?.fy
    if (!latestFy) return
    setOpenFys(current => current.size ? current : new Set([latestFy]))
  }, [financials?.symbol])

  const pillStyle = (active: boolean): CSSProperties => ({
    padding: '.3rem .62rem',
    borderRadius: 999,
    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
    background: active ? 'var(--accent-light)' : 'transparent',
    color: active ? 'var(--accent)' : 'var(--text-secondary)',
    fontSize: '.64rem',
    fontWeight: 700,
    whiteSpace: 'nowrap',
  })

  return (
    <div className="content-wrap">
      <Link
        href="/market"
        className="text-secondary"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '.4rem', fontSize: '.76rem', fontWeight: 600, marginBottom: '1rem' }}
      >
        <ArrowLeft size={15} /> Back to market
      </Link>

      <div className="stock-hero panel">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', flexWrap: 'wrap' }}>
            <span className="stock-sector-pill">{sectorLabel(sector)}</span>
            <span className="stock-meta-chip">NEPSE listed</span>
            {rank && <span className="stock-meta-chip">#{rank.byTurnover} by turnover</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '.7rem', flexWrap: 'wrap', marginTop: '.5rem' }}>
            <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.7rem)', letterSpacing: '-.05em', lineHeight: 1 }}>{stock.symbol}</h1>
            <span style={{ fontSize: '.86rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>NEPSE</span>
          </div>
          <p style={{ margin: '.16rem 0 0', color: 'var(--text-secondary)', fontSize: '.8rem' }}>{stock.companyName}</p>
          <p className="muted" style={{ marginTop: '.32rem' }}>
            Latest session {asOf ? fmtDate(asOf) : 'N/A'} &middot; previous close {formatNpr(previousClose)}
          </p>

          <div className="stock-day-grid">
            {[
              { label: 'Open', value: formatNpr(stock.open || previousClose) },
              { label: 'Day high', value: formatNpr(stock.high || price) },
              { label: 'Day low', value: formatNpr(stock.low || price) },
              { label: 'Prev. close', value: formatNpr(previousClose) },
            ].map(item => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="stock-hero-price">
          <span className="stock-card-label">Last traded price</span>
          <strong>{formatNpr(activePrice)}</strong>
          <span className={dayUp ? 'positive' : 'negative'}>
            {dayUp ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
            {signed(dayChange)} ({signed(dayPct)}%)
          </span>
          <small>
            1Y return <b className={yearPct != null && yearPct >= 0 ? 'positive' : yearPct != null ? 'negative' : undefined}>{yearPct == null ? 'N/A' : `${signed(yearPct)}%`}</b>
          </small>
        </div>
      </div>

      <div className="stock-chart-grid">
        <div className="panel stock-price-panel">
          <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.6rem' }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Price history</p>
              <h3>{range} performance</h3>
              {range === 'Max' && maxLoading && (
                <p className="muted" style={{ margin: '.15rem 0 0', fontSize: '.6rem' }}>Loading the full archive…</p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '.25rem', flexWrap: 'wrap' }}>
              {RANGES.map(item => (
                <button key={item.key} type="button" onClick={() => pickRange(item.key)} style={pillStyle(range === item.key)}>
                  {item.key}
                </button>
              ))}
            </div>
          </div>

          {selected.length > 1 ? (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '.55rem', marginTop: '.7rem' }}>
                <strong className={selectedUp ? 'positive' : 'negative'} style={{ fontSize: '1.2rem', letterSpacing: '-.03em' }}>{signed(selectedPct)}%</strong>
                <span style={{ fontSize: '.66rem', color: 'var(--text-tertiary)' }}>{fmtDate(selected[0].date)} – {fmtDate(selected[selected.length - 1].date)}</span>
              </div>
              <div style={{ marginTop: '.35rem' }}>
                <LineChart
                  data={chartPoints.map(point => ({ year: point.date, value: point.close, label: rangeLabel(point.date, range) }))}
                  color={selectedUp ? 'var(--accent)' : 'var(--danger)'}
                  height={225}
                  yAxis
                  showDelta
                  onHover={setFocusPrice}
                  formatValue={value => formatNpr(value)}
                />
              </div>
              <div className="stock-chart-stats">
                <div><span>Range return</span><strong className={selectedUp ? 'positive' : 'negative'}>{signed(selectedPct)}%</strong></div>
                <div><span>Range high</span><strong>{formatNpr(selectedHigh)}</strong></div>
                <div><span>Range low</span><strong>{formatNpr(selectedLow)}</strong></div>
                <div><span>Sessions</span><strong>{selected.length}</strong></div>
              </div>
              <div style={{ marginTop: '1rem' }}>
                <div className="stock-volume-head">
                  <span className="stock-card-label">Daily volume</span>
                  <span className="stock-volume-summary">{volumePoints.length} sessions · {formatNum(maxVolume)} peak shares</span>
                </div>
                <div className="stock-volume-bars" role="img" aria-label={`Share volume across ${volumePoints.length} sampled sessions in the ${range} range`}>
                  {volumePoints.map(point => (
                    <span
                      key={point.date}
                      title={`${fmtDate(point.date)} · ${formatNum(point.volume)} shares · ${formatNpr(point.turnover)} traded`}
                      style={{ height: `${Math.max(3, (point.volume / maxVolume) * 100)}%` }}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', minHeight: 260, color: 'var(--text-tertiary)', fontSize: '.74rem' }}>
              Price history is unavailable for this security.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Session snapshot</p>
              <h3>Key numbers</h3>
            </div>
            <Activity size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <div className="stock-snapshot">
            {[
              { icon: <Activity size={13} />, label: 'Volume', value: volume ? `${formatNum(volume)} shares` : 'N/A' },
              { icon: <Landmark size={13} />, label: 'Turnover', value: turnover ? formatNpr(turnover) : 'N/A' },
              { icon: <BarChart3 size={13} />, label: 'Trades', value: trades ? formatNum(trades) : 'N/A' },
              { icon: <Layers size={13} />, label: 'Market cap', value: marketCap ? formatNpr(marketCap) : 'N/A' },
              { icon: <Building2 size={13} />, label: 'Sector', value: sectorLabel(sector) },
              { icon: <TrendingUp size={13} />, label: 'Turnover rank', value: rank ? `#${rank.byTurnover} of ${rank.of}` : 'N/A' },
            ].map(row => (
              <div key={row.label} className="stock-snapshot-row">
                <span>{row.icon}{row.label}</span>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>

          <div className="stock-snapshot-ranges">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '.5rem' }}>
              <span className="stock-card-label">Price position</span>
              <span style={{ fontSize: '.55rem', color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}>
                {focusPrice == null ? 'Live close' : 'Hover preview'}
              </span>
            </div>
            <PositionBar label="52-week" low={yearLow} high={yearHigh} value={activePrice} tone={yearPct != null && yearPct < 0 ? 'down' : 'up'} />
            <PositionBar label="Today" low={dayLow} high={dayHigh} value={activePrice} tone={dayUp ? 'up' : 'down'} />
            <p style={{ margin: '.45rem 0 0', fontSize: '.54rem', color: 'var(--text-tertiary)', lineHeight: 1.45 }}>
              Hover the price chart to move both markers.
            </p>
          </div>
        </div>
      </div>

      <div className="lower-grid" style={{ marginBottom: '.75rem' }}>
        <div className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Momentum</p>
              <h3>Returns by period</h3>
              <p className="muted">Price change over the last twelve months of sessions.</p>
            </div>
            <CalendarDays size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <div style={{ marginTop: '.75rem' }}>
            {PERIODS.map(period => {
              const value = rangeReturn(history, period.days)
              const width = value == null ? 0 : Math.min(100, Math.abs(value) * 4)
              return (
                <div key={period.label} className="stock-return-row">
                  <span>{period.label}</span>
                  <span className="progress-track stock-return-track">
                    <i
                      className={value != null && value < 0 ? 'negative' : 'positive'}
                      style={{ width: `${Math.max(value == null ? 0 : 3, width)}%`, background: value != null && value < 0 ? 'var(--danger)' : 'var(--accent)' }}
                    />
                  </span>
                  <strong className={value == null ? undefined : value >= 0 ? 'positive' : 'negative'}>{value == null ? 'N/A' : `${signed(value)}%`}</strong>
                </div>
              )
            })}
          </div>
        </div>

        <div className="panel stock-about-card">
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Company</p>
              <h3>About {stock.symbol}</h3>
            </div>
            <Building2 size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>

          <p className={`stock-about-text${aboutOpen ? ' expanded' : ''}`}>{aboutSummary}</p>

          <div className="stock-contact stock-about-contact">
            {profile?.address && <span><MapPin size={12} /> {profile.address}</span>}
            {(profile?.phone || profile?.email) && (
              <span><Phone size={12} /> {[profile.phone, profile.email].filter(Boolean).join(' · ')}</span>
            )}
            {aboutOpen && profile?.contact_person && <span><Building2 size={12} /> {profile.contact_person}</span>}
            {aboutOpen && profile?.fax && <span><FileText size={12} /> Fax {profile.fax}</span>}
            {aboutOpen && profile?.address_type && <span><Layers size={12} /> {profile.address_type}</span>}
          </div>

          <div className="stock-about-foot">
            <button type="button" className="text-button" style={{ paddingLeft: 0 }} onClick={() => setAboutOpen(value => !value)}>
              {aboutOpen ? 'Show less' : 'More'}
            </button>
            <a href="https://www.nepalstock.com" target="_blank" rel="noreferrer" className="text-button" style={{ paddingRight: 0 }}>
              Official NEPSE <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: '.75rem' }}>
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Company data</p>
            <h3>Filings, payouts &amp; trading</h3>
            <p className="muted">Switch between reported results, dividends, the latest floor sheet and company disclosures.</p>
          </div>
          <div className="stock-data-tabs" role="tablist" aria-label="Company data">
            {([
              { key: 'financials' as const, label: 'Financials', count: reports.length },
              { key: 'dividends' as const, label: 'Dividends', count: dividends.length },
              { key: 'floor' as const, label: 'Floor sheet', count: floorSheet?.contracts ?? 0 },
              { key: 'news' as const, label: 'News', count: disclosures.length },
            ]).map(tab => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={dataTab === tab.key}
                onClick={() => setDataTab(tab.key)}
                className={`stock-data-tab${dataTab === tab.key ? ' active' : ''}`}
              >
                {tab.label}{tab.count > 0 ? ` · ${tab.count}` : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="stock-tab-panel">
          {dataTab === 'financials' && (
            latestReport ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.55rem' }}>
                  <span className="stock-card-label">Latest reported results</span>
                  <span className="muted" style={{ marginTop: 0, fontSize: '.58rem' }}>
                    {reportPeriod(latestReport)}
                    {latestDocuments.length > 0 && (
                      <>
                        {' · '}
                        <FilingDocuments
                          documents={latestDocuments}
                          title={`${stock.companyName} · ${reportPeriod(latestReport)}`}
                          label="Open source PDF"
                          style={{ color: 'var(--accent)', fontSize: '.58rem' }}
                        />
                      </>
                    )}
                  </span>
                </div>
                <div className="stock-fin-stats">
                  <div><span>Latest EPS</span><strong>{latestReport.eps == null ? 'N/A' : formatNpr(latestReport.eps)}</strong></div>
                  <div><span>P/E ratio</span><strong>{latestReport.pe == null ? 'N/A' : latestReport.pe.toFixed(2)}</strong></div>
                  <div><span>Net worth / share</span><strong>{latestReport.net_worth_per_share == null ? 'N/A' : formatNpr(latestReport.net_worth_per_share)}</strong></div>
                  <div>
                    <span>Profit</span>
                    <strong>{latestReport.profit == null ? 'N/A' : formatNpr(latestReport.profit)}</strong>
                    {latestChange && (
                      <small style={{ display: 'block', marginTop: '.15rem', fontSize: '.52rem', color: 'var(--text-tertiary)' }}>
                        QoQ <b className={latestChange.percent >= 0 ? 'positive' : 'negative'}>{formatPercent(latestChange.percent)}</b>
                      </small>
                    )}
                  </div>
                </div>
                <div className="stock-fy-groups">
                  {fyGroups.map(group => {
                    const rows = sortRows([...(group.annual ? [group.annual] : []), ...group.quarters], finSort, finSortAccessors)
                    return (
                      <details
                        key={group.fy}
                        className="stock-fy-group"
                        open={openFys.has(group.fy)}
                        onToggle={event => {
                          const open = event.currentTarget.open
                          setOpenFys(current => {
                            const next = new Set(current)
                            if (open) next.add(group.fy)
                            else next.delete(group.fy)
                            return next
                          })
                        }}
                      >
                        <summary>
                          <strong>FY {formatFiscalYearLabel(group.fy, group.fyNepali)}</strong>
                          <span>
                            <small>Net result</small>
                            <b className={group.total == null ? undefined : group.total >= 0 ? 'positive' : 'negative'}>{group.total == null ? 'N/A' : formatNpr(group.total)}</b>
                          </span>
                          <span>
                            <small>YoY</small>
                            <b className={group.yoy == null ? undefined : group.yoy >= 0 ? 'positive' : 'negative'}>{group.yoy == null ? 'N/A' : `${signed(group.yoy)}%`}</b>
                          </span>
                          <small className="stock-fy-basis">{group.totalBasis === 'annual' ? 'Annual report' : group.totalBasis === 'quarters' ? 'Quarter total' : 'No profit data'} · {group.quarters.length} quarter filings</small>
                        </summary>
                        <div style={{ overflowX: 'auto' }}>
                          <table className="stock-data-table">
                            <thead>
                              <tr>
                                <SortableTh label="Period" column="period" sort={finSort} onSort={toggleFinSort} align="left" />
                                <SortableTh label="EPS" column="eps" sort={finSort} onSort={toggleFinSort} />
                                <SortableTh label="P/E" column="pe" sort={finSort} onSort={toggleFinSort} />
                                <SortableTh label="Profit" column="profit" sort={finSort} onSort={toggleFinSort} />
                                <SortableTh label="QoQ" column="qoq" sort={finSort} onSort={toggleFinSort} />
                                <SortableTh label="Net worth" column="netWorth" sort={finSort} onSort={toggleFinSort} />
                                <th scope="col">Source</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((report, index) => {
                                const change = quarterChanges.get(report) ?? null
                                return (
                                  <tr key={`${group.fy}-${report.quarter}-${report.type}-${index}`}>
                                    <td>{report.type === 'Annual Report' ? `Annual ${report.fy}` : reportPeriod(report)}</td>
                                    <td>{report.eps == null ? 'N/A' : formatNpr(report.eps)}</td>
                                    <td>{report.pe == null ? 'N/A' : report.pe.toFixed(2)}</td>
                                    <td className={report.profit != null && report.profit < 0 ? 'negative' : undefined}>{report.profit == null ? 'N/A' : formatNpr(report.profit)}</td>
                                    <td title={change ? `Quarter-only profit ${formatNpr(change.period)}` : undefined}>
                                      {change
                                        ? <span className={change.percent >= 0 ? 'positive' : 'negative'}>{formatPercent(change.percent)}</span>
                                        : <span className="muted">N/A</span>}
                                    </td>
                                    <td>{report.net_worth_per_share == null ? 'N/A' : formatNpr(report.net_worth_per_share)}</td>
                                    <td>
                                      {report.documents?.length
                                        ? (
                                          <FilingDocuments
                                            documents={reportDocuments(report)}
                                            title={`${stock.companyName} · ${reportPeriod(report)}`}
                                            label="PDF"
                                            style={{ color: 'var(--accent)' }}
                                          />
                                        )
                                        : <span className="muted">N/A</span>}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    )
                  })}
                </div>
                <p className="muted" style={{ margin: '.35rem 0 0', fontSize: '.55rem', lineHeight: 1.45 }}>
                  QoQ compares quarter-only profit with the previous quarter. NEPSE reports profit year to date, so Q4 is the full-year total. A PDF source opens the filing on NEPSE. Click a column heading to sort.
                </p>
              </>
            ) : (
              <p className="muted" style={{ marginTop: '.2rem' }}>Financial reports are not published in the market feed for this symbol.</p>
            )
          )}

          {dataTab === 'dividends' && (
            dividends.length > 0 ? (
              <>
                {latestDividend && (
                  <div className="stock-fin-stats" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                    <div><span>Fiscal year</span><strong>{latestDividend.fiscalYear || 'N/A'}</strong></div>
                    <div><span>Bonus</span><strong>{pctText(latestDividend.bonus)}</strong></div>
                    <div><span>Total</span><strong>{pctText(latestDividend.total)}</strong></div>
                  </div>
                )}
                <div style={{ overflowX: 'auto' }}>
                  <table className="stock-data-table">
                    <thead>
                      <tr>
                        <SortableTh label="Fiscal year" column="fiscalYear" sort={divSort} onSort={toggleDivSort} align="left" />
                        <SortableTh label="Bonus" column="bonus" sort={divSort} onSort={toggleDivSort} />
                        <SortableTh label="Cash" column="cash" sort={divSort} onSort={toggleDivSort} />
                        <SortableTh label="Total" column="total" sort={divSort} onSort={toggleDivSort} />
                        <SortableTh label="Announced" column="announced" sort={divSort} onSort={toggleDivSort} />
                      </tr>
                    </thead>
                    <tbody>
                      {sortedDividends.map((row, index) => (
                        <tr key={`${row.fiscalYear}-${row.announce}-${index}`}>
                          <td>{row.fiscalYear || 'N/A'}</td>
                          <td>{pctText(row.bonus)}</td>
                          <td>{pctText(row.cash)}</td>
                          <td><strong>{pctText(row.total)}</strong></td>
                          <td title={row.bookclose ? `Book closure ${fmtDate(row.bookclose)}` : undefined}>{fmtDate(row.announce)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="muted" style={{ marginTop: '.2rem' }}>No dividend announcements are recorded for this symbol.</p>
            )
          )}

          {dataTab === 'floor' && (
            floorSheet ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.55rem' }}>
                  <span className="stock-card-label">Latest session contracts</span>
                  <span className="muted" style={{ marginTop: 0, fontSize: '.58rem' }}>Matched trades on {fmtDate(floorSheet.date)}</span>
                </div>
                <div className="stock-fin-stats">
                  <div><span>Contracts</span><strong>{formatNum(floorSheet.contracts)}</strong></div>
                  <div><span>Shares</span><strong>{formatNum(floorSheet.totalQty)}</strong></div>
                  <div><span>Traded value</span><strong>{formatNpr(floorSheet.totalAmount)}</strong></div>
                  <div><span>Average ticket</span><strong>{formatNpr(floorSheet.contracts ? floorSheet.totalAmount / floorSheet.contracts : 0)}</strong></div>
                </div>
                <div className="stock-floor-split">
                  <div>
                    <div className="sector-subhead"><span>Top buyers</span><span>Share</span></div>
                    {floorSheet.buyers.slice(0, 3).map(buyer => (
                      <div key={buyer.name} className="market-intel-row">
                        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '.58rem' }}>{buyer.name}</span>
                        <strong style={{ fontSize: '.6rem', whiteSpace: 'nowrap' }}>{buyer.share.toFixed(1)}%</strong>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="sector-subhead"><span>Top sellers</span><span>Share</span></div>
                    {floorSheet.sellers.slice(0, 3).map(seller => (
                      <div key={seller.name} className="market-intel-row">
                        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '.58rem' }}>{seller.name}</span>
                        <strong style={{ fontSize: '.6rem', whiteSpace: 'nowrap' }}>{seller.share.toFixed(1)}%</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="stock-data-table">
                    <thead>
                      <tr>
                        <SortableTh label="Time" column="time" sort={floorSort} onSort={toggleFloorSort} align="left" />
                        <SortableTh label="Shares" column="shares" sort={floorSort} onSort={toggleFloorSort} />
                        <SortableTh label="Rate" column="rate" sort={floorSort} onSort={toggleFloorSort} />
                        <SortableTh label="Amount" column="amount" sort={floorSort} onSort={toggleFloorSort} />
                      </tr>
                    </thead>
                    <tbody>
                      {sortedTrades.map((trade, index) => (
                        <tr key={`${trade.time}-${index}`}>
                          <td>{trade.time}</td>
                          <td>{formatNum(trade.qty)}</td>
                          <td>{formatNpr(trade.rate)}</td>
                          <td>{formatNpr(trade.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '.55rem' }}>
                  <Link href={`/market/floor-sheet?symbol=${stock.symbol}`} className="text-button" style={{ padding: 0, fontSize: '.58rem' }}>
                    Every {stock.symbol} contract this session <ExternalLink size={11} />
                  </Link>
                </div>
              </>
            ) : (
              <p className="muted" style={{ marginTop: '.2rem' }}>The latest floor sheet has no matched contract for this symbol.</p>
            )
          )}

          {dataTab === 'news' && (
            disclosures.length > 0 ? disclosures.map(item => (
              <div key={item.id} className="market-intel-row">
                <div style={{ minWidth: 0 }}>
                  <span className="market-intel-title" style={{ color: 'var(--text)', marginTop: 0 }}>{item.title}</span>
                  <span style={{ display: 'block', marginTop: '.15rem', fontSize: '.54rem', color: 'var(--text-tertiary)' }}>
                    {fmtDate(item.publishedAt)}{item.source ? ` · ${item.source}` : ''}
                  </span>
                </div>
                {item.documentUrl && (
                  <a href={item.documentUrl} target="_blank" rel="noreferrer" aria-label={`Open ${item.title}`} className="text-button" style={{ padding: 0 }}>
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            )) : (
              <p className="muted" style={{ marginTop: '.2rem' }}>No company disclosures are recorded for this symbol.</p>
            )
          )}
        </div>
      </div>

      {peers.length > 0 && (
        <div className="panel" style={{ marginBottom: '.75rem' }}>
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}>Sector peers</p>
              <h3>More in {sectorLabel(sector)}</h3>
              <p className="muted">Most-traded names in the same NEPSE group.</p>
            </div>
            <Layers size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <DataTable
            rows={sortedPeers}
            columns={peerColumns}
            sort={peerSort}
            onSort={togglePeerSort}
            rowKey={peer => peer.symbol}
            minWidth={520}
            className="stock-peer-table"
            empty="No listed peers in this sector."
          />
        </div>
      )}

      <p style={{ margin: '1rem 0 0', fontSize: '.62rem', color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
        Source: YONepse mirror of the Nepal Stock Exchange, refreshed hourly. Prices in NPR. Session figures cover the latest trading day and may lag the official close by minutes. Informational only, not investment advice.
      </p>
    </div>
  )
}
