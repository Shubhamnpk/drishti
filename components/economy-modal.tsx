'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import { ArrowDownRight, ArrowUpRight, Check, Copy, Download, Image, Share2, Table2, X } from 'lucide-react'
import { BarChart, LineChart } from '@/components/charts'
import { exportChartCard } from '@/lib/chart-export'
import { formatNum, formatUsd } from '@/lib/currency'
import { cutoffIsoDate, fmtIsoDate, fmtIsoShort } from '@/lib/date-series'
import { SITE_URL } from '@/lib/site'
import type { WbDataPoint } from '@/lib/api'

const RANGE_OPTIONS = [
  { key: '2', label: '2Y' },
  { key: '3', label: '3Y' },
  { key: '5', label: '5Y' },
  { key: '10', label: '10Y' },
  { key: 'max', label: 'Max' },
] as const

const PERIOD_RANGE_OPTIONS = [
  { key: '1W', label: '1W', days: 7 },
  { key: '1M', label: '1M', days: 30 },
  { key: '6M', label: '6M', days: 182 },
  { key: '1Y', label: '1Y', days: 365 },
  { key: 'max', label: 'Max', days: null },
] as const

type RangeKey = typeof RANGE_OPTIONS[number]['key'] | typeof PERIOD_RANGE_OPTIONS[number]['key'] | 'custom'

export type EconomyModalData = {
  label: string
  value: string
  valueChange?: string
  valueChangePositive?: boolean
  unit?: string
  data: WbDataPoint[]
  color: string
  icon: React.ElementType
  /** Year forecasts begin: years below are actual, this year onward are forecasts. */
  forecastFrom?: number
  /** 'annual' (WB/IMF) uses 2Y..Max; 'period' uses 1W/1M/6M/1Y/Max for dated prices. */
  rangeMode?: 'annual' | 'period'
  /** Custom value formatter for chart tooltips, Y-axis, table, and summary cards. */
  formatValue?: (v: number) => string
  /** Override source metadata for attribution, table, CSV, and SVG footer. */
  sourceName?: string
  sourceUrl?: string
  /** Page the cited data belongs to (defaults to /economy). */
  path?: string
  /** Carry forward the active rate across short ranges for periodic price revisions. */
  carryForward?: boolean
  /** Curve interpolation mode in chart view. */
  lineType?: 'monotone' | 'stepAfter' | 'linear'
  /** Semantic direction for price series where increases are costly to households. */
  higherIsCostly?: boolean
}

export type EconomyModalSideOption = {
  id: string
  label: string
  value: string
  changePoints: string
  changePercent: string
  positive: boolean
  active: boolean
}

function rangeData(data: WbDataPoint[], range: RangeKey): WbDataPoint[] {
  const clean = data.filter(d => d.value != null)
  return range === 'max' || range === 'custom' ? clean : clean.slice(-Number(range))
}

function kathmanduTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const shiftIsoDays = (iso: string, days: number): string => cutoffIsoDate(iso, days) || iso

function formatIsoDate(iso?: string, includeYear = true, shortYear = false): string {
  if (!includeYear) return fmtIsoShort(iso, false)
  return shortYear ? fmtIsoShort(iso, true) : fmtIsoDate(iso)
}

function periodRangeData(
  data: WbDataPoint[],
  range: RangeKey,
  customStart: string,
  customEnd: string,
  carryForward = false,
): { points: WbDataPoint[]; carriedDates: Set<string>; unchangedSince: string | null } {
  const clean = data
    .filter(d => d.value != null)
    .sort((a, b) => a.year.localeCompare(b.year))
  const carriedDates = new Set<string>()
  if (!clean.length) return { points: [], carriedDates, unchangedSince: null }

  let result: WbDataPoint[]
  let unchangedSince: string | null = null

  if (range === 'custom') {
    result = clean.filter(d => (!customStart || d.year >= customStart) && (!customEnd || d.year <= customEnd))
  } else if (range === 'max') {
    result = clean
  } else {
    const preset = PERIOD_RANGE_OPTIONS.find(o => o.key === range) ?? PERIOD_RANGE_OPTIONS[1]
    const days = preset.days ?? 30
    const latestDate = clean[clean.length - 1].year
    const today = kathmanduTodayIso()
    const anchorEnd = carryForward && today > latestDate ? today : latestDate
    const cutoff = shiftIsoDays(anchorEnd, days)
    const inWindow = clean.filter(d => d.year >= cutoff && d.year <= anchorEnd)
    const prior = [...clean].reverse().find(d => d.year < cutoff) ?? null
    result = [...inWindow]

    if (carryForward) {
      if (prior && (result.length === 0 || result[0].year > cutoff)) {
        result.unshift({ year: cutoff, value: prior.value })
        carriedDates.add(cutoff)
      }
      const last = result[result.length - 1]
      if (last && last.year < anchorEnd) {
        result.push({ year: anchorEnd, value: last.value })
        carriedDates.add(anchorEnd)
      }
      if (inWindow.length === 0) unchangedSince = latestDate
    } else if (result.length < 2 && prior) {
      result.unshift(prior)
    }
  }

  const spansYears = result.length >= 2 && result[0].year.slice(0, 4) !== result[result.length - 1].year.slice(0, 4)
  const includeYear = range === '1Y' || range === 'max' || spansYears
  return {
    points: result.map(point => ({ ...point, label: formatIsoDate(point.year, includeYear, true) })),
    carriedDates,
    unchangedSince,
  }
}

function csvCell(value: string | number): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function fileSlug(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'economy-data'
}

/** IMF WEO nominal GDP is published in billions; World Bank GDP is in dollars. */
function formatImfGdp(valueInBillions: number): string {
  return formatUsd(valueInBillions * 1_000_000_000)
}

function EconomyModalInner({
  modal,
  imfSource,
  onClose,
  sideOptions,
  onSelectSideOption,
}: {
  modal: EconomyModalData
  imfSource: string | null
  onClose: () => void
  sideOptions?: EconomyModalSideOption[]
  onSelectSideOption?: (id: string) => void
}) {
  const isPeriodModal = modal.rangeMode === 'period'
  const sortedKeys = [...new Set(modal.data.filter(point => point.value != null).map(point => point.year))]
    .sort((a, b) => (isPeriodModal ? a.localeCompare(b) : Number(a) - Number(b)))

  const [chartType, setChartType] = useState<'area' | 'line' | 'bar'>('area')
  const [timeRange, setTimeRange] = useState<RangeKey>(isPeriodModal ? (modal.path === '/market' ? '1W' : '1M') : 'max')
  const [customStart, setCustomStart] = useState(sortedKeys[0] ?? '')
  const [customEnd, setCustomEnd] = useState(sortedKeys[sortedKeys.length - 1] ?? '')
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart')
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [citationCopied, setCitationCopied] = useState(false)
  // Switching data inside an open modal (the market index sidebar) swaps the
  // content in place: every scroll position, including the sidebar's own,
  // stays exactly where the user left it. Only a change of rangeMode
  // (period vs annual data) invalidates the range selection, so reset the
  // affected state during render — the official "adjust state on prop
  // change" pattern, cheaper than the remount `key` this replaced.
  const [lastMode, setLastMode] = useState(modal.rangeMode)
  if (modal.rangeMode !== lastMode) {
    setLastMode(modal.rangeMode)
    setTimeRange(isPeriodModal ? (modal.path === '/market' ? '1W' : '1M') : 'max')
    setCustomStart(sortedKeys[0] ?? '')
    setCustomEnd(sortedKeys[sortedKeys.length - 1] ?? '')
    setViewMode('chart')
  }
  const chartRef = useRef<HTMLDivElement>(null)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  useEscapeScrollLock(true, () => {
    if (exportMenuOpen) setExportMenuOpen(false)
    else onClose()
  })

  useEffect(() => {
    if (!exportMenuOpen) return
    const dismissOutside = (event: PointerEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) setExportMenuOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside, true)
    return () => document.removeEventListener('pointerdown', dismissOutside, true)
  }, [exportMenuOpen])

  const formatValue = useCallback((v: number) => {
    if (modal.formatValue) return modal.formatValue(v)
    if (modal.label === 'GDP, nominal') return formatImfGdp(v)
    return modal.unit?.includes('%') ? `${v.toFixed(1)}%` : v >= 1e9 ? formatUsd(v) : formatNum(v)
  }, [modal])

  const periodSlice = isPeriodModal
    ? periodRangeData(modal.data, timeRange, customStart, customEnd, modal.carryForward)
    : null

  const modalShown = periodSlice
    ? periodSlice.points
    : rangeData(modal.data, timeRange).filter(point => timeRange !== 'custom' || ((customStart === '' || Number(point.year) >= Number(customStart)) && (customEnd === '' || Number(point.year) <= Number(customEnd))))

  const carriedDates = periodSlice?.carriedDates ?? new Set<string>()
  const modalHasActual = !!modal.forecastFrom && modalShown.some(d => Number(d.year) < modal.forecastFrom!)
  const modalHasForecast = !!modal.forecastFrom && modalShown.some(d => Number(d.year) >= modal.forecastFrom!)
  const modalSource = modal.sourceName ?? (modal.forecastFrom ? (imfSource ?? 'IMF World Economic Outlook') : 'World Bank Open Data')
  const modalSourceUrl = modal.sourceUrl ?? (modal.forecastFrom ? 'https://www.imf.org/en/Publications/WEO' : 'https://data.worldbank.org/country/nepal')
  const modalAccessed = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  const modalCitation = `Drishti. “${modal.label}.” ${modal.path && modal.path !== '/economy' ? 'Market data' : 'Economy data'}, ${SITE_URL}${modal.path ?? '/economy'}. Accessed ${modalAccessed}. Source: ${modalSource} (${modalSourceUrl}).`
  const modalUnit = modal.unit?.split(', solid')[0] ?? 'source units'

  const spanText = modalShown.length > 0
    ? `${isPeriodModal ? formatIsoDate(modalShown[0].year) : modalShown[0].year} – ${isPeriodModal ? formatIsoDate(modalShown[modalShown.length - 1].year) : modalShown[modalShown.length - 1].year}`
    : 'No observations'

  const numericPoints = modalShown.filter((d): d is { year: string; value: number; label?: string } => d.value != null && Number.isFinite(d.value))
  const sortedByVal = [...numericPoints].sort((a, b) => a.value - b.value)
  const low = sortedByVal[0] ?? null
  const high = sortedByVal[sortedByVal.length - 1] ?? null
  const firstPt = numericPoints[0] ?? null
  const lastPt = numericPoints[numericPoints.length - 1] ?? null
  const rangePct = firstPt && lastPt && firstPt.value !== 0
    ? ((lastPt.value - firstPt.value) / Math.abs(firstPt.value)) * 100
    : null
  const avgVal = numericPoints.length
    ? numericPoints.reduce((sum, p) => sum + p.value, 0) / numericPoints.length
    : null

  const rangeFlat = rangePct != null && Math.abs(rangePct) < 0.05
  const rangeUp = (rangePct ?? 0) > 0
  const rangeColor = rangeFlat || rangePct == null
    ? 'var(--text-secondary)'
    : modal.higherIsCostly
      ? (rangeUp ? 'var(--danger)' : 'var(--primary)')
      : (rangeUp ? 'var(--primary)' : 'var(--danger)')

  const downloadCsv = () => {
    const rows: (string | number)[][] = [
      [isPeriodModal ? 'date' : 'year', 'value', 'unit', 'status', 'indicator', 'source', 'source_url', 'citation'],
      ...modalShown.map(point => [
        point.year,
        point.value ?? '',
        modalUnit,
        isPeriodModal
          ? (carriedDates.has(point.year) ? 'carried' : 'published')
          : (modal.forecastFrom && Number(point.year) >= modal.forecastFrom ? 'forecast' : 'actual'),
        modal.label,
        modalSource,
        modalSourceUrl,
        modalCitation,
      ]),
    ]
    const csv = `\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}`
    const from = modalShown[0]?.year ?? 'empty'
    const to = modalShown[modalShown.length - 1]?.year ?? 'range'
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${fileSlug(modal.label)}-${from}-${to}.csv`)
  }

  const exportChart = async (format: 'svg' | 'png') => {
    const sourceSvg = chartRef.current?.querySelector('svg.recharts-surface') as SVGSVGElement | null
    if (!sourceSvg) return

    const rangeSpan = firstPt && lastPt
      ? `${isPeriodModal ? formatIsoDate(firstPt.year, false) : firstPt.year} → ${isPeriodModal ? formatIsoDate(lastPt.year, false) : lastPt.year}`
      : '-'
    const deltaLabel = rangePct != null
      ? (rangeFlat ? 'Unchanged over period' : `${rangeUp ? '▲ +' : '▼ '}${rangePct.toFixed(1)}% over period`)
      : undefined
    const obsLabel = `${numericPoints.length} observations${periodSlice?.unchangedSince ? ` · active rate since ${formatIsoDate(periodSlice.unchangedSince)}` : ''}`

    await exportChartCard({
      sourceSvg,
      format,
      filenameBase: `${fileSlug(modal.label)}-${modalShown[0]?.year ?? 'range'}-${modalShown[modalShown.length - 1]?.year ?? ''}`,
      title: modal.label,
      subtitle: `${spanText} · ${modalUnit}`,
      headlineValue: modal.value,
      deltaText: deltaLabel,
      deltaColor: rangeColor,
      accentColor: modal.color,
      observationsLabel: obsLabel,
      hasActualLegend: modalHasActual,
      hasForecastLegend: modalHasForecast,
      stats: [
        {
          label: 'Period change',
          value: rangePct != null ? (rangeFlat ? '0.0%' : `${rangeUp ? '+' : ''}${rangePct.toFixed(1)}%`) : '-',
          sublabel: rangeSpan,
          color: rangeColor,
        },
        {
          label: 'Highest',
          value: high ? formatValue(high.value) : '-',
          sublabel: high ? (isPeriodModal ? formatIsoDate(high.year) : high.year) : '-',
        },
        {
          label: 'Lowest',
          value: low ? formatValue(low.value) : '-',
          sublabel: low ? (isPeriodModal ? formatIsoDate(low.year) : low.year) : '-',
        },
        {
          label: 'Average',
          value: avgVal != null ? formatValue(avgVal) : '-',
          sublabel: numericPoints.length ? `across ${numericPoints.length} obs` : '-',
        },
      ],
      sourceName: modalSource,
      footerRight: `${SITE_URL.replace(/^https?:\/\//, '')}${modal.path ?? '/economy'} · ${modalAccessed}`,
    })
  }

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(modalCitation)
      setCitationCopied(true)
      window.setTimeout(() => setCitationCopied(false), 1800)
    } catch {
      setCitationCopied(false)
    }
  }

  const Icon = modal.icon
  const pillStyle = (active: boolean) => ({
    padding: '.34rem .62rem',
    borderRadius: 7,
    fontSize: '.64rem',
    fontWeight: 650,
    border: 'none',
    cursor: 'pointer',
    background: active ? 'var(--bg-elevated)' : 'transparent',
    color: active ? 'var(--text)' : 'var(--text-tertiary)',
    boxShadow: active ? 'var(--shadow-sm)' : 'none',
    transition: 'background .15s, color .15s, box-shadow .15s',
  } as const)

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, .48)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(.75rem, 3vw, 1.5rem)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="economy-modal-title"
        onClick={e => e.stopPropagation()}
        className={`grid max-h-[92vh] w-full overflow-hidden rounded-[20px] border border-[var(--border-light)] bg-[var(--bg)] shadow-2xl ${sideOptions?.length ? 'max-w-6xl grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_250px] sm:grid-rows-[auto_minmax(0,1fr)]' : 'max-w-[1000px] grid-cols-1 grid-rows-[auto_minmax(0,1fr)]'}`}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            padding: '1.1rem 1.4rem',
            borderBottom: '1px solid var(--border-light)',
          }}
          className={sideOptions?.length ? 'col-span-1 sm:col-span-2' : ''}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', minWidth: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: `${modal.color}14`,
                border: `1px solid ${modal.color}26`,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Icon size={18} style={{ color: modal.color }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3
                id="economy-modal-title"
                style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', fontWeight: 500, margin: 0, lineHeight: 1.2 }}
              >
                {modal.label}
              </h3>
              {modal.unit && (
                <span style={{ display: 'block', marginTop: '.15rem', fontSize: '.64rem', color: 'var(--text-tertiary)' }}>
                  {modal.unit}
                </span>
              )}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="flex flex-col items-end leading-tight" title={modal.valueChange ? `Day change: ${modal.valueChange}` : undefined}>
              <strong className="mr-1 text-[1.35rem] tracking-tight tabular-nums">{modal.value}</strong>
              {modal.valueChange && (
                <span className={`${modal.valueChangePositive ? 'positive' : 'negative'} text-[.62rem] font-bold tabular-nums`}>
                  {modal.valueChange}
                </span>
              )}
            </div>

            <div ref={exportMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Share and export"
                aria-controls="economy-export-menu"
                aria-expanded={exportMenuOpen}
                title="Share and export"
                onClick={e => { e.stopPropagation(); setExportMenuOpen(value => !value) }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '.35rem',
                  padding: '.44rem .68rem',
                  border: '1px solid var(--border-light)',
                  borderRadius: 9,
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  fontSize: '.66rem',
                  fontWeight: 650,
                  cursor: 'pointer',
                }}
              >
                <Share2 size={14} /> <span>Share</span>
              </button>

              {exportMenuOpen && (
                <div
                  id="economy-export-menu"
                  role="group"
                  aria-label="Share and export options"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + .45rem)',
                    right: 0,
                    zIndex: 10,
                    width: 248,
                    padding: '.45rem',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    background: 'var(--bg-elevated)',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div style={{ padding: '.45rem .55rem .55rem', borderBottom: '1px solid var(--border-light)', marginBottom: '.25rem' }}>
                    <strong style={{ display: 'block', fontSize: '.7rem', color: 'var(--text)' }}>Share &amp; export</strong>
                    <span style={{ display: 'block', marginTop: '.12rem', fontSize: '.58rem', color: 'var(--text-tertiary)' }}>
                      {modalShown.length} observations · {spanText}
                    </span>
                  </div>
                  <button
                    className="eco-export-item"
                    type="button"
                    onClick={() => { downloadCsv(); setExportMenuOpen(false) }}
                    style={{ display: 'flex', width: '100%', alignItems: 'center', gap: '.55rem', padding: '.52rem', border: 0, borderRadius: 7, color: 'var(--text)', textAlign: 'left', fontSize: '.68rem', cursor: 'pointer' }}
                  >
                    <Download size={14} style={{ color: 'var(--primary)' }} /> {viewMode === 'table' ? 'Download table (CSV)' : 'Download data (CSV)'}
                  </button>
                  {viewMode === 'chart' && (
                    <>
                      <button
                        className="eco-export-item"
                        type="button"
                        onClick={() => { void exportChart('png'); setExportMenuOpen(false) }}
                        style={{ display: 'flex', width: '100%', alignItems: 'center', gap: '.55rem', padding: '.52rem', border: 0, borderRadius: 7, color: 'var(--text)', textAlign: 'left', fontSize: '.68rem', cursor: 'pointer' }}
                      >
                        <Image size={14} style={{ color: 'var(--primary)' }} /> Export chart as PNG
                      </button>
                      <button
                        className="eco-export-item"
                        type="button"
                        onClick={() => { void exportChart('svg'); setExportMenuOpen(false) }}
                        style={{ display: 'flex', width: '100%', alignItems: 'center', gap: '.55rem', padding: '.52rem', border: 0, borderRadius: 7, color: 'var(--text)', textAlign: 'left', fontSize: '.68rem', cursor: 'pointer' }}
                      >
                        <Image size={14} style={{ color: 'var(--primary)' }} /> Export chart as SVG
                      </button>
                    </>
                  )}
                  <button
                    className="eco-export-item"
                    type="button"
                    onClick={() => void copyCitation()}
                    style={{ display: 'flex', width: '100%', alignItems: 'center', gap: '.55rem', padding: '.52rem', border: 0, borderRadius: 7, color: 'var(--text)', textAlign: 'left', fontSize: '.68rem', cursor: 'pointer' }}
                  >
                    {citationCopied ? <Check size={14} style={{ color: 'var(--primary)' }} /> : <Copy size={14} style={{ color: 'var(--primary)' }} />} {citationCopied ? 'Citation copied' : 'Copy citation'}
                  </button>
                  <div style={{ margin: '.25rem .55rem .3rem', paddingTop: '.42rem', borderTop: '1px solid var(--border-light)', fontSize: '.58rem', color: 'var(--text-tertiary)', lineHeight: 1.45 }}>
                    Source: <a href={modalSourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>{modalSource}</a>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              style={{
                background: 'var(--bg-sunken)',
                border: '1px solid var(--border-light)',
                borderRadius: 9,
                width: 32,
                height: 32,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 overflow-y-auto p-3 sm:p-5 sm:col-start-1 sm:row-start-2" style={{ padding: '1.1rem 1.4rem 1.25rem' }}>
          {/* Unified Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.55rem', marginBottom: '.75rem' }}>
            <div role="group" aria-label="Time range" style={{ display: 'inline-flex', flexWrap: 'wrap', background: 'var(--bg-sunken)', borderRadius: 9, padding: 3, border: '1px solid var(--border-light)' }}>
              {(isPeriodModal ? PERIOD_RANGE_OPTIONS : RANGE_OPTIONS).map(o => (
                <button key={o.key} type="button" onClick={() => setTimeRange(o.key)} style={pillStyle(timeRange === o.key)}>
                  {o.label}
                </button>
              ))}
              <button type="button" onClick={() => setTimeRange('custom')} style={pillStyle(timeRange === 'custom')}>
                Custom
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', flexWrap: 'wrap' }}>
              {viewMode === 'chart' && (
                <div aria-label="Chart type" style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: 3, border: '1px solid var(--border-light)', borderRadius: 9, background: 'var(--bg-sunken)' }}>
                  {(['area', 'line', 'bar'] as const).map(t => (
                    <button key={t} type="button" aria-pressed={chartType === t} onClick={() => setChartType(t)} style={{ ...pillStyle(chartType === t), textTransform: 'capitalize' }}>
                      {t}
                    </button>
                  ))}
                </div>
              )}

              <div aria-label="Data view" style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: 3, border: '1px solid var(--border-light)', borderRadius: 9, background: 'var(--bg-sunken)' }}>
                <button type="button" aria-pressed={viewMode === 'chart'} onClick={() => setViewMode('chart')} style={{ ...pillStyle(viewMode === 'chart'), display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}>
                  <Image size={12} /> Chart
                </button>
                <button type="button" aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')} style={{ ...pillStyle(viewMode === 'table'), display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}>
                  <Table2 size={12} /> Table
                </button>
              </div>
            </div>
          </div>

          {timeRange === 'custom' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '.6rem',
                flexWrap: 'wrap',
                marginBottom: '.75rem',
                padding: '.55rem .75rem',
                borderRadius: 10,
                background: 'var(--bg-sunken)',
                border: '1px solid var(--border-light)',
                fontSize: '.66rem',
                color: 'var(--text-secondary)',
              }}
            >
              {isPeriodModal ? (
                <>
                  <label>
                    From{' '}
                    <input
                      type="date"
                      aria-label="Start date"
                      min={sortedKeys[0]}
                      max={customEnd || sortedKeys[sortedKeys.length - 1]}
                      value={customStart}
                      onChange={e => setCustomStart(e.target.value)}
                      style={{ marginLeft: '.25rem', padding: '.28rem .48rem', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontSize: '.66rem' }}
                    />
                  </label>
                  <label>
                    To{' '}
                    <input
                      type="date"
                      aria-label="End date"
                      min={customStart || sortedKeys[0]}
                      max={sortedKeys[sortedKeys.length - 1]}
                      value={customEnd}
                      onChange={e => setCustomEnd(e.target.value)}
                      style={{ marginLeft: '.25rem', padding: '.28rem .48rem', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontSize: '.66rem' }}
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    From{' '}
                    <select
                      aria-label="Start year"
                      value={customStart}
                      onChange={e => setCustomStart(e.target.value)}
                      style={{ marginLeft: '.25rem', padding: '.28rem .48rem', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontSize: '.66rem' }}
                    >
                      {sortedKeys.map(year => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                  <label>
                    To{' '}
                    <select
                      aria-label="End year"
                      value={customEnd}
                      onChange={e => setCustomEnd(e.target.value)}
                      style={{ marginLeft: '.25rem', padding: '.28rem .48rem', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text)', fontSize: '.66rem' }}
                    >
                      {sortedKeys.map(year => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                </>
              )}
              <span style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }}>{modalShown.length} observations</span>
            </div>
          )}

          {/* Chart / Table Stage */}
          {viewMode === 'chart' ? (
            <div
              style={{
                padding: '.85rem .95rem .65rem',
                borderRadius: 14,
                border: '1px solid var(--border-light)',
                background: 'var(--bg-elevated)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.45rem', fontSize: '.58rem', color: 'var(--text-tertiary)' }}>
                <span>
                  {spanText}
                  {modalShown.length > 0 ? ` · ${modalShown.length} points` : ''}
                  {periodSlice?.unchangedSince ? ` · active rate since ${formatIsoDate(periodSlice.unchangedSince)}` : ''}
                </span>
                {(modalHasActual || modalHasForecast) && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.8rem', color: 'var(--text-secondary)' }}>
                    {modalHasActual && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}>
                        <span style={{ display: 'inline-block', width: 18, borderTop: '2px solid', borderTopColor: modal.color }} /> actual
                      </span>
                    )}
                    {modalHasForecast && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}>
                        <span style={{ display: 'inline-block', width: 18, borderTop: '2px dashed', borderTopColor: modal.color }} /> forecast
                      </span>
                    )}
                  </span>
                )}
              </div>

              {modalShown.length >= 2 ? (
                <div ref={chartRef}>
                  {chartType === 'bar' ? (
                    <BarChart
                      data={modalShown}
                      height={370}
                      color={modal.color}
                      showDelta
                      yAxis
                      forecastFrom={modal.forecastFrom}
                      formatValue={formatValue}
                    />
                  ) : (
                    <LineChart
                      data={modalShown}
                      color={modal.color}
                      height={370}
                      showArea={chartType === 'area'}
                      showDelta
                      yAxis
                      tightDomain={isPeriodModal}
                      forecastFrom={modal.forecastFrom}
                      lineType={modal.lineType}
                      formatValue={formatValue}
                    />
                  )}
                </div>
              ) : (
                <div style={{ height: 260, display: 'grid', placeItems: 'center', color: 'var(--text-tertiary)', fontSize: '.72rem' }}>
                  Not enough data points in this range.
                </div>
              )}
            </div>
          ) : (
            <div style={{ overflow: 'auto', maxHeight: 410, border: '1px solid var(--border-light)', borderRadius: 14, background: 'var(--bg-elevated)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.72rem', textAlign: 'left' }}>
                <caption style={{ padding: '.6rem .85rem', color: 'var(--text-secondary)', textAlign: 'left', fontSize: '.64rem' }}>
                  Underlying values for {spanText} · {modalUnit}
                </caption>
                <thead>
                  <tr style={{ background: 'var(--bg-sunken)', color: 'var(--text-secondary)', position: 'sticky', top: 0 }}>
                    <th scope="col" style={{ padding: '.55rem .85rem' }}>{isPeriodModal ? 'Date' : 'Year'}</th>
                    <th scope="col" style={{ padding: '.55rem .85rem' }}>Value ({modalUnit})</th>
                    <th scope="col" style={{ padding: '.55rem .85rem' }}>{isPeriodModal ? 'Status' : 'Series type'}</th>
                  </tr>
                </thead>
                <tbody>
                  {modalShown.map(point => (
                    <tr key={point.year} style={{ borderTop: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '.5rem .85rem', fontVariantNumeric: 'tabular-nums' }}>
                        {isPeriodModal ? formatIsoDate(point.year) : point.year}
                      </td>
                      <td style={{ padding: '.5rem .85rem', fontVariantNumeric: 'tabular-nums', fontWeight: 550 }}>
                        {modal.formatValue && point.value != null ? modal.formatValue(point.value) : point.value}
                      </td>
                      <td
                        style={{
                          padding: '.5rem .85rem',
                          color: isPeriodModal
                            ? (carriedDates.has(point.year) ? 'var(--text-tertiary)' : 'var(--text-secondary)')
                            : (modal.forecastFrom && Number(point.year) >= modal.forecastFrom ? 'var(--warning)' : 'var(--text-secondary)'),
                        }}
                      >
                        {isPeriodModal
                          ? (carriedDates.has(point.year) ? 'Active (carried)' : 'Published')
                          : (modal.forecastFrom && Number(point.year) >= modal.forecastFrom ? 'Forecast' : 'Actual')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4-Metric Summary Strip */}
          <div style={{ marginTop: '.85rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '.55rem' }}>
            <div style={{ padding: '.68rem .85rem', background: 'var(--bg-sunken)', borderRadius: 11, border: '1px solid var(--border-light)' }}>
              <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', fontWeight: 650, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                Period change
              </span>
              <strong style={{ display: 'flex', alignItems: 'center', gap: '.2rem', fontSize: '1rem', marginTop: '.2rem', color: rangeColor, fontVariantNumeric: 'tabular-nums' }}>
                {rangePct != null ? (
                  <>
                    {!rangeFlat && (rangeUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />)}
                    {rangeFlat ? '0.0%' : `${rangeUp ? '+' : ''}${rangePct.toFixed(1)}%`}
                  </>
                ) : '-'}
              </strong>
              <span style={{ display: 'block', fontSize: '.54rem', color: 'var(--text-tertiary)', marginTop: '.1rem' }}>
                {firstPt && lastPt ? `${isPeriodModal ? formatIsoDate(firstPt.year, false) : firstPt.year} → ${isPeriodModal ? formatIsoDate(lastPt.year, false) : lastPt.year}` : '-'}
              </span>
            </div>

            <div style={{ padding: '.68rem .85rem', background: 'var(--bg-sunken)', borderRadius: 11, border: '1px solid var(--border-light)' }}>
              <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', fontWeight: 650, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                Highest
              </span>
              <strong style={{ display: 'block', fontSize: '1rem', marginTop: '.2rem', color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                {high ? formatValue(high.value) : '-'}
              </strong>
              <span style={{ display: 'block', fontSize: '.54rem', color: 'var(--text-tertiary)', marginTop: '.1rem' }}>
                {high ? (isPeriodModal ? formatIsoDate(high.year) : high.year) : '-'}
              </span>
            </div>

            <div style={{ padding: '.68rem .85rem', background: 'var(--bg-sunken)', borderRadius: 11, border: '1px solid var(--border-light)' }}>
              <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', fontWeight: 650, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                Lowest
              </span>
              <strong style={{ display: 'block', fontSize: '1rem', marginTop: '.2rem', color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                {low ? formatValue(low.value) : '-'}
              </strong>
              <span style={{ display: 'block', fontSize: '.54rem', color: 'var(--text-tertiary)', marginTop: '.1rem' }}>
                {low ? (isPeriodModal ? formatIsoDate(low.year) : low.year) : '-'}
              </span>
            </div>

            <div style={{ padding: '.68rem .85rem', background: 'var(--bg-sunken)', borderRadius: 11, border: '1px solid var(--border-light)' }}>
              <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', fontWeight: 650, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                Average
              </span>
              <strong style={{ display: 'block', fontSize: '1rem', marginTop: '.2rem', color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                {avgVal != null ? formatValue(avgVal) : '-'}
              </strong>
              <span style={{ display: 'block', fontSize: '.54rem', color: 'var(--text-tertiary)', marginTop: '.1rem' }}>
                {numericPoints.length ? `across ${numericPoints.length} obs` : '-'}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', marginTop: '.8rem', fontSize: '.58rem', color: 'var(--text-tertiary)' }}>
            <span>
              Values: {modalUnit} · Source:{' '}
              <a href={modalSourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                {modalSource}
              </a>
            </span>
            <span>Press Esc to close · Use Share to export</span>
          </div>
        </div>
        {sideOptions && sideOptions.length > 0 && (
          <aside aria-label="Choose an index" className="max-h-36 overflow-y-auto border-t border-[var(--border-light)] bg-[var(--bg-sunken)] p-2.5 sm:col-start-2 sm:row-start-2 sm:max-h-none sm:border-l sm:border-t-0 sm:p-3">
            <p className="eyebrow" style={{ margin: '.2rem .35rem .55rem' }}>Indices</p>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-1">
              {sideOptions.map(option => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={option.active}
                  aria-label={`${option.label}: ${option.value} points, day change ${option.changePoints} points (${option.changePercent})`}
                  title={`Day change: ${option.changePoints} points (${option.changePercent})`}
                  onClick={() => onSelectSideOption?.(option.id)}
                  className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border px-2 py-2 text-left font-[inherit] text-[var(--text)] ${option.active ? 'border-[var(--accent)] bg-[var(--accent-light)]' : 'border-transparent bg-transparent'}`}
                >
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-[.68rem]">{option.label}</strong>
                    <span className="mt-0.5 block text-[.6rem] text-[var(--text-tertiary)]">{option.value}</span>
                  </span>
                  <span className={`mt-0.5 block shrink-0 whitespace-nowrap text-[.58rem] font-bold tabular-nums ${option.positive ? 'positive' : 'negative'}`}>
                    {option.changePercent}
                  </span>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

export function EconomyModal({
  modal,
  imfSource,
  onClose,
  sideOptions,
  onSelectSideOption,
}: {
  modal: EconomyModalData | null
  imfSource: string | null
  onClose: () => void
  sideOptions?: EconomyModalSideOption[]
  onSelectSideOption?: (id: string) => void
}) {
  if (!modal) return null
  // Deliberately NOT keyed by label/rangeMode: keying remounted the whole
  // dialog on every sidebar pick, resetting its scroll (and the sidebar's
  // own) to the top. EconomyModalInner adjusts its range state during render
  // when the data mode changes, so no remount is needed.
  return <EconomyModalInner modal={modal} imfSource={imfSource} onClose={onClose} sideOptions={sideOptions} onSelectSideOption={onSelectSideOption} />
}
