'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber } from '@/lib/market-messages'

import { useEffect, useMemo, useState } from 'react'
import { Activity } from 'lucide-react'
import { Area, Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export const MARKET_RANGES = ['1W', '1M', '6M', '1Y', '5Y'] as const
export const MARKET_EXTRA_RANGES = ['2Y', '3Y', '6Y', '10Y', 'Max'] as const
export type MarketRange = (typeof MARKET_RANGES)[number] | (typeof MARKET_EXTRA_RANGES)[number]
export type MarketRangeSelection = MarketRange | 'Custom'

const RANGE_DAYS: Record<Exclude<MarketRange, 'Max'>, number> = { '1W': 7, '1M': 30, '6M': 183, '1Y': 365, '2Y': 730, '3Y': 1095, '5Y': 1826, '6Y': 2191, '10Y': 3652 }

export function rangeMarketPoints<T extends { date: string }>(points: T[], range: MarketRangeSelection, customStart?: string, customEnd?: string): T[] {
  if (range === 'Max' || !points.length) return points
  if (range === 'Custom') {
    if (!customStart || !customEnd || customStart > customEnd) return []
    return points.filter(point => point.date >= customStart && point.date <= customEnd)
  }
  const latest = new Date(`${points[points.length - 1]!.date}T00:00:00Z`)
  latest.setUTCDate(latest.getUTCDate() - RANGE_DAYS[range])
  const start = latest.toISOString().slice(0, 10)
  const slice = points.filter(point => point.date >= start)
  return slice.length > 1 ? slice : points.slice(-2)
}

export function MarketRangeSelector({ value, onChange, ranges = MARKET_RANGES, extraRanges = MARKET_EXTRA_RANGES, minDate, maxDate, onCustomRange, onOpenCustom }: {
  value: MarketRangeSelection
  onChange: (range: MarketRangeSelection) => void
  ranges?: readonly MarketRange[]
  extraRanges?: readonly MarketRange[]
  minDate?: string
  maxDate?: string
  onCustomRange?: (start: string, end: string) => void
  onOpenCustom?: () => void
}) {
  const { locale: uiLocale } = useLanguage()
  const [customOpen, setCustomOpen] = useState(false)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  useEffect(() => {
    if (!maxDate) return
    const defaultStart = new Date(`${maxDate}T00:00:00Z`)
    defaultStart.setUTCDate(defaultStart.getUTCDate() - 30)
    setStart(current => current || (minDate && defaultStart.toISOString().slice(0, 10) < minDate ? minDate : defaultStart.toISOString().slice(0, 10)))
    setEnd(current => current || maxDate)
  }, [minDate, maxDate])
  return <div className="relative flex items-center">
    <div className="market-chart-ranges" role="group" aria-label={marketLabel("Chart range", uiLocale)}>
      {ranges.map(range => <button key={range} type="button" onClick={() => { setCustomOpen(false); onChange(range) }} aria-pressed={value === range}>{marketLabel(range, uiLocale)}</button>)}
      <button type="button" className={value === 'Custom' ? 'is-active' : ''} onClick={() => {
        setCustomOpen(open => !open)
        onOpenCustom?.()
      }} aria-expanded={customOpen} aria-pressed={value === 'Custom'}><LocalizedText message={marketMessages["Custom"]} /></button>
    </div>
    {customOpen && <div className="market-chart-custom-range" role="group" aria-label={marketLabel("More chart ranges and custom dates", uiLocale)}>
      <div className="market-chart-extra-ranges" aria-label={marketLabel("More preset ranges", uiLocale)}>
        {extraRanges.map(range => <button key={range} type="button" aria-pressed={value === range} onClick={() => { setCustomOpen(false); onChange(range) }}>{range === 'Max' ? marketLabel("Max · all history", uiLocale) : marketLabel(range, uiLocale)}</button>)}
      </div>
      <div className="market-chart-custom-fields">
        <label><LocalizedText message={marketMessages["Start date"]} />{' '}<input type="date" value={start} min={minDate} max={end || maxDate} onChange={event => setStart(event.target.value)} /></label>
        <label><LocalizedText message={marketMessages["End date"]} />{' '}<input type="date" value={end} min={start || minDate} max={maxDate} onChange={event => setEnd(event.target.value)} /></label>
        <button type="button" disabled={!start || !end || start > end} onClick={() => { onCustomRange?.(start, end); onChange('Custom'); setCustomOpen(false) }}><LocalizedText message={marketMessages["Apply range"]} /></button>
      </div>
    </div>}
  </div>
}

export type MarketChartPoint = { date: string; value: number; volume?: number; volumeUp?: boolean }
type IndicatorKey = 'sma20' | 'sma50' | 'ema20' | 'ema50'
const INDICATOR_OPTIONS: { key: IndicatorKey; label: string; color: string; period: number; kind: 'sma' | 'ema' }[] = [
  { key: 'sma20', label: 'SMA 20', color: '#d97706', period: 20, kind: 'sma' },
  { key: 'sma50', label: 'SMA 50', color: '#7c3aed', period: 50, kind: 'sma' },
  { key: 'ema20', label: 'EMA 20', color: '#0891b2', period: 20, kind: 'ema' },
  { key: 'ema50', label: 'EMA 50', color: '#db2777', period: 50, kind: 'ema' },
]

function indicatorSeries(values: number[], period: number, kind: 'sma' | 'ema'): (number | null)[] {
  if (kind === 'sma') {
    let sum = 0
    return values.map((value, index) => {
      sum += value
      if (index >= period) sum -= values[index - period]!
      return index + 1 < period ? null : sum / period
    })
  }
  const result: (number | null)[] = []
  const alpha = 2 / (period + 1)
  let current = 0
  values.forEach((value, index) => {
    if (index < period - 1) {
      current += value
      result.push(null)
      if (index === period - 2) current += 0
    } else if (index === period - 1) {
      current = (current + value) / period
      result.push(current)
    } else {
      current = (value - current) * alpha + current
      result.push(current)
    }
  })
  return result
}

export function MarketChart({ data, color = '#138568', height = 250, formatValue = value => value.toFixed(2), onHover }: {
  data: MarketChartPoint[]
  color?: string
  height?: number
  formatValue?: (value: number) => string
  onHover?: (value: number | null) => void
}) {
  const { locale: uiLocale } = useLanguage()
  const [indicatorsOpen, setIndicatorsOpen] = useState(false)
  const [selectedIndicators, setSelectedIndicators] = useState<Set<IndicatorKey>>(() => new Set())
  const indicators = useMemo(() => INDICATOR_OPTIONS.filter(option => selectedIndicators.has(option.key)).map(option => ({
    ...option,
    values: indicatorSeries(data.map(point => point.value), option.period, option.kind),
  })), [data, selectedIndicators])
  const chartData = useMemo(() => data.map((point, index) => Object.fromEntries([
    ['date', point.date],
    ['value', point.value],
    ['volume', point.volume],
    ['volumeColor', point.volumeUp === false ? '#dc4c6499' : '#13856899'],
    ['volumeTone', point.volumeUp === false ? '#dc4c64' : '#138568'],
    ...indicators.map(indicator => [indicator.key, indicator.values[index]]),
  ])), [data, indicators])
  const hasVolume = data.some(point => point.volume != null)
  const toggleIndicator = (key: IndicatorKey) => setSelectedIndicators(current => {
    const next = new Set(current)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
  return <div className="relative w-full">
    <div className="market-chart-indicator-control">
      <button type="button" aria-expanded={indicatorsOpen} onClick={() => setIndicatorsOpen(open => !open)}><Activity size={12} />{' '}<LocalizedText message={marketMessages["Indicators"]} />{selectedIndicators.size > 0 ? ` · ${selectedIndicators.size}` : ''}</button>
      {indicatorsOpen && <div className="market-chart-indicator-popover" role="group" aria-label={marketLabel("Technical indicators", uiLocale)}>
        {INDICATOR_OPTIONS.map(option => <label key={option.key}>
          <input type="checkbox" checked={selectedIndicators.has(option.key)} onChange={() => toggleIndicator(option.key)} />
          <span style={{ background: option.color }} />{marketLabel(option.label, uiLocale)}
        </label>)}
      </div>}
    </div>
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={chartData} margin={{ top: 12, right: 8, bottom: 2, left: 0 }} onMouseMove={state => {
      const index = state.activeTooltipIndex
      onHover?.(typeof index === 'number' ? data[index]?.value ?? null : null)
    }} onMouseLeave={() => onHover?.(null)}>
      <CartesianGrid vertical={false} stroke="var(--border-light)" strokeDasharray="3 3" />
      <XAxis dataKey="date" tick={{ fill: 'var(--text-tertiary)', fontSize: 9 }} tickLine={false} axisLine={false} minTickGap={32} tickFormatter={value => marketNumber(String(value).slice(5), uiLocale)} />
      <YAxis yAxisId="price" domain={['auto', 'auto']} width={52} tick={{ fill: 'var(--text-tertiary)', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={value => marketNumber(formatValue(Number(value)), uiLocale)} />
      {hasVolume && <YAxis yAxisId="volume" orientation="right" hide domain={[0, (max: number) => max * 5]} />}
      <Tooltip content={({ active, payload, label }) => {
        if (!active || !payload?.length) return null
        return <div style={{ minWidth: 110, padding: '.45rem .55rem', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-elevated)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-md)', fontSize: 'var(--type-caption)' }}>
          <div style={{ marginBottom: '.3rem', color: 'var(--text-tertiary)', fontWeight: 700 }}>{String(label)}</div>
          {payload.map((item, index) => {
            const isVolume = item.dataKey === 'volume'
            const point = item.payload as { volumeTone?: string } | undefined
            const raw = Number(item.value)
            const itemColor = isVolume ? point?.volumeTone : item.color
            return <div key={`${String(item.dataKey)}-${index}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '.8rem', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}><i style={{ width: 7, height: 7, borderRadius: '50%', background: itemColor || color }} />{String(item.name || item.dataKey)}</span>
              <strong style={{ color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{!Number.isFinite(raw) ? marketLabel("N/A", uiLocale) : isVolume ? raw.toLocaleString() : marketNumber(formatValue(raw), uiLocale)}</strong>
            </div>
          })}
        </div>
      }} />
      {hasVolume && <Bar yAxisId="volume" dataKey="volume" name={marketLabel("Volume", uiLocale)} maxBarSize={10} isAnimationActive={false}>
        {chartData.map((point, index) => <Cell key={`volume-${index}`} fill={String(point.volumeColor)} />)}
      </Bar>}
      <Area yAxisId="price" type="monotone" dataKey="value" name={marketLabel("Price", uiLocale)} stroke={color} strokeWidth={2} fill={color} fillOpacity={.08} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
      {indicators.map(indicator => <Line key={indicator.key} yAxisId="price" type="monotone" dataKey={indicator.key} name={indicator.label} stroke={indicator.color} strokeWidth={1.4} dot={false} connectNulls isAnimationActive={false} />)}
    </ComposedChart>
    </ResponsiveContainer>
  </div>
}
