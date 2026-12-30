'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { economyMessages, economyLabel, economyDate, economyNumber } from '@/lib/economy-messages'

import { useEffect, useState } from 'react'
import { Coins, Droplet, Droplets, Flame, FlaskConical, Fuel, Gem, Maximize2 } from 'lucide-react'
import { LineChart } from '@/components/charts'
import { formatNprExact } from '@/lib/currency'
import { cutoffIsoDate, fmtIsoShort } from '@/lib/date-series'
import { kathmanduTodayIso } from '@/lib/time'
import type { WbDataPoint } from '@/lib/api'
import type { CommodityPrices, PricePoint } from '@/lib/commodity-prices'

type PriceKey = 'gold' | 'acidGold' | 'silver' | 'petrol' | 'diesel' | 'kerosene' | 'lpg'

export type CommodityModalPayload = {
  label: string
  value: string
  unit?: string
  data: WbDataPoint[]
  color: string
  icon: React.ElementType
  rangeMode: 'period'
  formatValue: (v: number) => string
  sourceName: string
  sourceUrl: string
  carryForward: boolean
  lineType: 'monotone' | 'stepAfter'
  higherIsCostly: boolean
}

type CommodityMeta = {
  key: PriceKey
  label: string
  unit: string
  color: string
  icon: React.ElementType
  isFuel: boolean
  sourceName: string
  sourceUrl: string
}

const COMMODITIES: CommodityMeta[] = [
  { key: 'gold', label: 'Gold', unit: 'per tola', color: '#c8952a', icon: Coins, isFuel: false, sourceName: 'FENEGOSIDA', sourceUrl: 'https://www.fenegosida.org' },
  { key: 'acidGold', label: 'Acid gold', unit: 'per tola', color: '#b45309', icon: FlaskConical, isFuel: false, sourceName: 'FENEGOSIDA', sourceUrl: 'https://www.fenegosida.org' },
  { key: 'silver', label: 'Silver', unit: 'per tola', color: '#8f9bb3', icon: Gem, isFuel: false, sourceName: 'FENEGOSIDA', sourceUrl: 'https://www.fenegosida.org' },
  { key: 'petrol', label: 'Petrol', unit: 'per litre', color: '#e11d48', icon: Fuel, isFuel: true, sourceName: 'Nepal Oil Corporation (NOC)', sourceUrl: 'https://noc.org.np' },
  { key: 'diesel', label: 'Diesel', unit: 'per litre', color: '#6366f1', icon: Droplets, isFuel: true, sourceName: 'Nepal Oil Corporation (NOC)', sourceUrl: 'https://noc.org.np' },
  { key: 'kerosene', label: 'Kerosene', unit: 'per litre', color: '#e0a351', icon: Droplet, isFuel: true, sourceName: 'Nepal Oil Corporation (NOC)', sourceUrl: 'https://noc.org.np' },
  { key: 'lpg', label: 'LPG', unit: 'per cylinder', color: '#16a34a', icon: Flame, isFuel: true, sourceName: 'Nepal Oil Corporation (NOC)', sourceUrl: 'https://noc.org.np' },
]

function seriesFor(prices: CommodityPrices, key: PriceKey): PricePoint[] {
  if (key === 'gold') return prices.metals.gold
  if (key === 'acidGold') return prices.metals.acidGold ?? []
  if (key === 'silver') return prices.metals.silver
  return prices.fuel[key]
}

const shortDate = (iso: string, includeYear = false): string => fmtIsoShort(iso, includeYear)
const shiftIsoDays = (iso: string, days: number): string => cutoffIsoDate(iso, days) || iso

/** Build strictly the trailing 1-month (30-day) sparkline for each card. */
function oneMonthPreview(series: PricePoint[], isFuel: boolean): PricePoint[] {
  if (!series.length) return []
  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date))
  const latestDate = sorted[sorted.length - 1].date
  const today = kathmanduTodayIso()
  const anchorEnd = isFuel && today > latestDate ? today : latestDate
  const cutoff = shiftIsoDays(anchorEnd, 30)
  const inMonth = sorted.filter(point => point.date >= cutoff && point.date <= anchorEnd)
  const prior = [...sorted].reverse().find(point => point.date < cutoff) ?? null
  const result = [...inMonth]

  if (isFuel) {
    if (prior && (result.length === 0 || result[0].date > cutoff)) {
      result.unshift({ date: cutoff, value: prior.value })
    }
    const last = result[result.length - 1]
    if (last && last.date < anchorEnd) {
      result.push({ date: anchorEnd, value: last.value })
    }
  } else if (result.length < 2 && prior) {
    result.unshift(prior)
  }

  return result
}

export function EverydayPrices({ onExpand }: { onExpand?: (modal: CommodityModalPayload) => void }) {
  const { locale: uiLocale } = useLanguage()
  const [prices, setPrices] = useState<CommodityPrices | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/commodity-prices')
      .then(res => {
        if (!res.ok) throw new Error('Unavailable')
        return res.json() as Promise<CommodityPrices>
      })
      .then(payload => { if (!cancelled) setPrices(payload) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [])

  if (failed) return <p className="muted"><LocalizedText message={economyMessages["Gold, silver and fuel prices are unavailable right now."]} /></p>

  if (!prices) {
    return (
      <div className="grid-auto" aria-busy="true" aria-label={economyLabel("Loading everyday prices", uiLocale)}>
        {[0, 1, 2, 3, 4, 5].map(i => (
          <span key={i} className="sk" style={{ display: 'block', width: '100%', height: 175, borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="grid-auto">
        {COMMODITIES.map(item => {
          const series = seriesFor(prices, item.key)
          const latest = series.at(-1)
          const preview = oneMonthPreview(series, item.isFuel)
          const firstPreview = preview[0]
          const lastPreview = preview[preview.length - 1]
          const monthChange = firstPreview && lastPreview && firstPreview.value > 0
            ? ((lastPreview.value - firstPreview.value) / firstPreview.value) * 100
            : null
          const flat = monthChange != null && Math.abs(monthChange) < 0.05
          const up = (monthChange ?? 0) > 0
          const spansYears = preview.length >= 2 && preview[0].date.slice(0, 4) !== preview[preview.length - 1].date.slice(0, 4)
          const sparkData = preview.map(point => ({
            year: point.date,
            label: shortDate(point.date, spansYears),
            value: point.value,
          }))
          const Icon = item.icon

          const handleOpen = () => {
            if (!onExpand || !series.length) return
            onExpand({
              label: item.label,
              value: latest ? formatNprExact(latest.value) : '-',
              unit: `${item.unit}${latest ? ` · ${shortDate(latest.date, true)}` : ''}`,
              data: series.map(point => ({ year: point.date, value: point.value })),
              color: item.color,
              icon: item.icon,
              rangeMode: 'period',
              formatValue: formatNprExact,
              sourceName: item.sourceName,
              sourceUrl: item.sourceUrl,
              carryForward: item.isFuel,
              lineType: item.isFuel ? 'stepAfter' : 'monotone',
              higherIsCostly: true,
            })
          }

          const clickable = Boolean(onExpand && series.length)

          return (
            <div
              key={item.key}
              role={clickable ? 'button' : undefined}
              tabIndex={clickable ? 0 : undefined}
              aria-label={clickable ? `${item.label}: ${latest ? formatNprExact(latest.value) : 'unavailable'} ${item.unit}. Click for full history.` : undefined}
              onClick={clickable ? handleOpen : undefined}
              onKeyDown={clickable ? e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleOpen()
                }
              } : undefined}
              onMouseEnter={e => {
                if (clickable) {
                  e.currentTarget.style.borderColor = item.color
                  e.currentTarget.style.boxShadow = `0 4px 16px ${item.color}15`
                }
              }}
              onMouseLeave={e => {
                if (clickable) {
                  e.currentTarget.style.borderColor = 'var(--border-light)'
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
                }
              }}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-lg)',
                padding: '1rem 1.1rem',
                boxShadow: 'var(--shadow-sm)',
                cursor: clickable ? 'pointer' : undefined,
                transition: 'box-shadow .15s, border-color .15s',
                position: 'relative',
              }}
            >
              {clickable && (
                <Maximize2 size={12} style={{ position: 'absolute', top: '.7rem', right: '.7rem', color: 'var(--text-tertiary)' }} />
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.45rem' }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: `${item.color}15`, display: 'grid', placeItems: 'center' }}>
                  <Icon size={15} style={{ color: item.color }} />
                </div>
                <span style={{ fontSize: 'var(--type-label)', color: 'var(--text-secondary)', fontWeight: 500 }}>{economyLabel(item.label, uiLocale)}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 'var(--type-title-sm)', letterSpacing: '-.03em', color: latest ? 'var(--text)' : 'var(--text-tertiary)' }}>
                  {latest ? economyNumber(formatNprExact(latest.value), uiLocale) : '-'}
                </strong>
                <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
                  {economyLabel(item.unit, uiLocale)}{latest ? ` · ${economyDate(shortDate(latest.date), uiLocale)}` : ''}
                </span>
              </div>

              {sparkData.length >= 2 ? (
                <>
                  <div style={{ marginTop: '.5rem' }}>
                    <LineChart
                      data={sparkData}
                      color={item.color}
                      height={72}
                      showArea
                      tightDomain
                      lineType={item.isFuel ? 'stepAfter' : 'monotone'}
                      formatValue={v => formatNprExact(v)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
                    <span>{economyDate(shortDate(preview[0].date, spansYears), uiLocale)}</span>
                    <span>{economyDate(shortDate(preview[preview.length - 1].date, spansYears), uiLocale)}</span>
                  </div>
                </>
              ) : (
                <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.75rem 0 .3rem' }}><LocalizedText message={economyMessages["History builds up as new rates are published."]} /></p>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', marginTop: '.25rem' }}>
                {monthChange != null ? (
                  <span style={{
                    color: flat ? 'var(--text-tertiary)' : up ? 'var(--danger)' : 'var(--primary)',
                    fontWeight: 600,
                  }}>
                    {flat
                      ? (latest ? `Unchanged in 1M · since ${economyDate(shortDate(latest.date), uiLocale)}` : 'Unchanged in 1M')
                      : `${up ? '↑' : '↓'} ${economyNumber(Math.abs(monthChange).toFixed(1), uiLocale)}% over 1M`}
                  </span>
                ) : (
                  <span>{series.length ? economyLabel("Latest published rate", uiLocale) : economyLabel("Not published yet", uiLocale)}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: '.45rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', lineHeight: 1.5 }}><LocalizedText message={economyMessages["Showing the last 1 month on each card · Click any card for 1W, 1M, 6M, and 1Y history."]} /></div>
    </div>
  )
}
