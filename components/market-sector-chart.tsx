'use client'
import { marketNumber } from '@/lib/market-messages'
import { useLanguage } from '@/components/language-provider'

import { useMemo, useState, type ReactNode } from 'react'
import { Activity, LineChart as LineChartIcon } from 'lucide-react'
import { MarketChart, MarketRangeSelector, MARKET_RANGES, rangeMarketPoints, type MarketRangeSelection } from '@/components/market-chart-system'
import type { NepseSectorPerformancePoint } from '@/lib/nepse'

export type SectorChartRange = MarketRangeSelection

type Props = {
  history: NepseSectorPerformancePoint[]
  sector: string
  baseValue?: number
  eyebrow?: string
  title?: string
  subtitle?: string
  emptyMessage?: string
  footnote?: string
  defaultRange?: SectorChartRange
  headerAction?: ReactNode
}

export function MarketSectorChart({
  history,
  sector,
  baseValue = 100,
  eyebrow = 'Sector trend',
  title = 'Constituent performance',
  subtitle,
  emptyMessage = 'Sector price history is unavailable.',
  footnote = 'Source: YONepse monthly price archive.',
  defaultRange = '1Y',
  headerAction,
}: Props) {
  const { locale: uiLocale } = useLanguage()
  const subtitleText = subtitle ?? `Equal-weighted, rebased to ${baseValue} · not an official sector index`
  const [range, setRange] = useState<SectorChartRange>(defaultRange)
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const visibleHistory = useMemo(() => {
    const visible = rangeMarketPoints(history, range, customStart, customEnd)
    const baseline = visible[0]?.value ?? baseValue
    return visible.map(point => ({
      ...point,
      value: baseline > 0 ? (point.value / baseline) * baseValue : point.value,
    }))
  }, [history, range, baseValue, customStart, customEnd])

  const chartData = useMemo(() => visibleHistory.map(point => ({ date: point.date, value: point.value })), [visibleHistory])

  const latest = visibleHistory[visibleHistory.length - 1]
  const first = visibleHistory[0]
  const change = first && latest && first.value > 0 ? ((latest.value - first.value) / first.value) * 100 : 0

  return (
    <section className="panel" style={{ marginBottom: '.75rem', padding: '1rem 1.1rem' }}>
      <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem' }}>
        <div>
          <p className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: '.3rem', marginBottom: '.2rem' }}><LineChartIcon size={12} /> {eyebrow}</p>
          <h2 style={{ margin: 0, fontSize: 'var(--type-body)' }}>{title}</h2>
          <p className="muted">{subtitleText}</p>
        </div>
        {(latest || headerAction) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '.85rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {latest && <div style={{ textAlign: 'right' }}><strong style={{ display: 'block', fontSize: 'var(--type-lead)', fontVariantNumeric: 'tabular-nums' }}>{marketNumber(latest.value.toFixed(2), uiLocale)}</strong><span className={change >= 0 ? 'positive' : 'negative'} style={{ fontSize: 'var(--type-caption)', fontWeight: 700 }}>{change >= 0 ? '+' : ''}{marketNumber(change.toFixed(2), uiLocale)}% over {range}</span></div>}
            {headerAction}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.5rem', marginTop: '.8rem' }}>
        <MarketRangeSelector
          value={range}
          onChange={next => setRange(next as SectorChartRange)}
          ranges={MARKET_RANGES}
          minDate={history[0]?.date}
          maxDate={history[history.length - 1]?.date}
          onCustomRange={(start, end) => { setCustomStart(start); setCustomEnd(end) }}
        />
      </div>

      {chartData.length > 1 ? <div style={{ marginTop: '.35rem' }}><MarketChart data={chartData} height={250} formatValue={value => value.toFixed(baseValue <= 20 ? 2 : 0)} /></div> : <div style={{ height: 180, display: 'grid', placeItems: 'center', color: 'var(--text-tertiary)', fontSize: 'var(--type-label)' }}><span><Activity size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '.35rem' }} />{emptyMessage}</span></div>}
      <p className="muted" style={{ margin: '.2rem 0 0', fontSize: 'var(--type-micro)' }}>{footnote}</p>
    </section>
  )
}
