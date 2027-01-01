'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber } from '@/lib/market-messages'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Building2, Crown, Landmark, MapPin, Search, Star } from 'lucide-react'
import { BrokerAvatar } from '@/components/market/broker-avatar'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { formatNpr, formatNum } from '@/lib/currency'
import { sortRows, type SortKind } from '@/lib/table-sort'
import { cn } from '@/lib/utils'
import type { NepseBroker } from '@/lib/nepse'

type SortKey = 'broker' | 'turnover30d' | 'session' | 'avg' | 'branches' | 'coverage' | 'rating'
type Metric = '30d' | 'session'
type Place = 1 | 2 | 3

const SORT_KINDS: Record<SortKey, SortKind> = {
  broker: 'text',
  turnover30d: 'number',
  session: 'number',
  avg: 'number',
  branches: 'number',
  coverage: 'text',
  rating: 'number',
}

const SORT_ACCESSORS: Record<SortKey, (broker: NepseBroker) => string | number | null | undefined> = {
  broker: broker => broker.memberName,
  turnover30d: broker => broker.turnover30d,
  session: broker => broker.latestTurnover,
  avg: broker => broker.turnover30d / 30,
  branches: broker => broker.branchCount,
  coverage: broker => broker.districts.join(', '),
  rating: broker => broker.rating?.averageRating ?? null,
}

const PODIUM_STYLE: Record<Place, { card: string; rank: string; base: string }> = {
  1: {
    card: 'border-amber-400/45 bg-amber-300/10',
    rank: 'bg-amber-600',
    base: 'h-11 border-amber-400/40 bg-amber-300/20 text-amber-700 sm:h-16 dark:text-amber-300',
  },
  2: {
    card: 'border-slate-400/35 bg-slate-300/10',
    rank: 'bg-slate-500',
    base: 'h-7 border-slate-400/35 bg-slate-300/20 text-slate-600 sm:h-11 dark:text-slate-300',
  },
  3: {
    card: 'border-orange-400/35 bg-orange-300/10',
    rank: 'bg-orange-700',
    base: 'h-5 border-orange-400/35 bg-orange-300/20 text-orange-700 sm:h-8 dark:text-orange-300',
  },
}

const METRIC_LABEL: Record<Metric, string> = {
  '30d': '30-day turnover',
  session: 'latest session turnover',
}

function metricValue(broker: NepseBroker, metric: Metric): number {
  return metric === '30d' ? broker.turnover30d : broker.latestTurnover
}

export function MarketBrokerDirectory({ brokers }: { brokers: NepseBroker[] }) {
  const { locale: uiLocale } = useLanguage()
  const [query, setQuery] = useState('')
  const [metric, setMetric] = useState<Metric>('30d')
  const { sort, setSort, toggleSort } = useTableSort<SortKey>({ key: 'turnover30d', dir: -1 }, SORT_KINDS)

  const total30d = brokers.reduce((sum, broker) => sum + broker.turnover30d, 0)
  const totalSession = brokers.reduce((sum, broker) => sum + broker.latestTurnover, 0)
  const max30d = Math.max(1, ...brokers.map(broker => broker.turnover30d))
  const maxSession = Math.max(1, ...brokers.map(broker => broker.latestTurnover))
  const branches = brokers.reduce((sum, broker) => sum + broker.branchCount, 0)
  const districts = new Set(brokers.flatMap(broker => broker.districts))
  const dealers = brokers.filter(broker => broker.isDealer).length
  const rated = brokers.filter(broker => broker.rating)

  const ranked = useMemo(
    () => [...brokers].sort((a, b) => metricValue(b, metric) - metricValue(a, metric)),
    [brokers, metric],
  )
  const ranked30d = useMemo(
    () => [...brokers].sort((a, b) => b.turnover30d - a.turnover30d),
    [brokers],
  )

  const podiumItems = ranked.length >= 3
    ? [{ broker: ranked[1], place: 2 as Place }, { broker: ranked[0], place: 1 as Place }, { broker: ranked[2], place: 3 as Place }]
    : ranked.map((broker, index) => ({ broker, place: (index + 1) as Place }))
  const podiumColumns = podiumItems.length >= 3 ? 'grid-cols-3' : podiumItems.length === 2 ? 'grid-cols-2' : 'grid-cols-1'

  const top5Sum = ranked30d.slice(0, 5).reduce((sum, broker) => sum + broker.turnover30d, 0)
  const top10Sum = ranked30d.slice(0, 10).reduce((sum, broker) => sum + broker.turnover30d, 0)
  const next5Sum = top10Sum - top5Sum
  const restSum = Math.max(0, total30d - top10Sum)
  const shareOfTotal = (value: number) => total30d > 0 ? (value / total30d) * 100 : 0

  const selectMetric = (next: Metric) => {
    setMetric(next)
    setSort({ key: next === '30d' ? 'turnover30d' : 'session', dir: -1 })
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = brokers.filter(broker => {
      if (!needle) return true
      return broker.memberName.toLowerCase().includes(needle)
        || String(broker.memberCode).includes(needle)
        || broker.districts.some(district => district.toLowerCase().includes(needle))
    })
    return sortRows(filtered, sort, SORT_ACCESSORS)
  }, [brokers, query, sort])

  const columns: DataTableColumn<NepseBroker, SortKey>[] = [
    {
      key: 'broker',
      label: 'Broker',
      align: 'left',
      render: broker => (
        <Link href={`/market/brokers/${broker.memberCode}`} className="group inline-flex items-center gap-2 text-inherit no-underline">
          <BrokerAvatar broker={broker} className="h-8 w-8 text-type-caption" />
          <span className="grid min-w-0 text-left">
            <strong className="text-type-caption transition-colors group-hover:text-primary">{broker.memberName}</strong>
            <small className="text-type-micro text-tertiary">
              #{broker.memberCode}{broker.isDealer ? ' · Dealer' : ''}{broker.rating ? ` · ★ ${marketNumber(broker.rating.averageRating.toFixed(1), uiLocale)}` : ''}
            </small>
          </span>
        </Link>
      ),
    },
    {
      key: 'turnover30d',
      label: '30-day turnover',
      render: broker => (
        <span className="grid justify-items-end gap-1">
          <strong className="text-type-caption">{marketNumber(formatNpr(broker.turnover30d), uiLocale)}</strong>
          <span className="block h-1 w-[88px] overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary/75" style={{ width: `${Math.max(3, (broker.turnover30d / max30d) * 100)}%` }} />
          </span>
          <span className="text-type-micro text-tertiary">{total30d > 0 ? `${marketNumber(shareOfTotal(broker.turnover30d).toFixed(1), uiLocale)}% of reported` : ''}</span>
        </span>
      ),
    },
    {
      key: 'session',
      label: 'Latest session',
      render: broker => (
        <span className="grid justify-items-end gap-1">
          <strong className="text-type-caption">{marketNumber(formatNpr(broker.latestTurnover), uiLocale)}</strong>
          <span className="block h-1 w-[88px] overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary/45" style={{ width: `${Math.max(3, (broker.latestTurnover / maxSession) * 100)}%` }} />
          </span>
          <span className="text-type-micro text-tertiary">{totalSession > 0 ? `${marketNumber((broker.latestTurnover / totalSession * 100).toFixed(1), uiLocale)}% of gross` : ''}</span>
        </span>
      ),
    },
    {
      key: 'avg',
      label: 'Avg / session',
      render: broker => (
        <span className="grid justify-items-end gap-0.5">
          <strong className="text-type-caption">{marketNumber(formatNpr(broker.turnover30d / 30), uiLocale)}</strong>
          <span className="text-type-micro text-tertiary"><LocalizedText message={marketMessages["30d spread"]} /></span>
        </span>
      ),
    },
    {
      key: 'branches',
      label: 'Branches',
      render: broker => broker.branchCount || 'N/A',
    },
    {
      key: 'coverage',
      label: 'Coverage',
      align: 'left',
      render: broker => broker.districts.length
        ? <span className="block max-w-[250px] truncate text-secondary">{broker.districts.join(', ')}</span>
        : <span className="text-tertiary"><LocalizedText message={marketMessages["Not listed"]} /></span>,
    },
    {
      key: 'rating',
      label: 'Rating',
      render: broker => broker.rating
        ? (
          <span className="inline-flex items-center gap-1 text-type-caption tabular-nums">
            <Star size={11} aria-hidden className="text-amber-500" />
            <strong>{marketNumber(broker.rating.averageRating.toFixed(1), uiLocale)}</strong>
            <span className="text-tertiary">({broker.rating.totalRatings})</span>
          </span>
        )
        : <span className="text-tertiary"><LocalizedText message={marketMessages["N/A"]} /></span>,
    },
  ]

  return (
    <div className="content-wrap">
      <div className="mb-3 mt-4 flex items-center gap-2 text-type-caption text-tertiary">
        <Link href="/market" aria-label={marketLabel("Back to market", uiLocale)} className="inline-flex items-center gap-1 text-inherit no-underline hover:text-foreground">
          <ArrowLeft size={14} />{' '}<LocalizedText message={marketMessages["Market"]} /></Link>
        <span>/</span>
        <span><LocalizedText message={marketMessages["Brokers"]} /></span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["NEPSE member brokers"]} /></p>
            <h1><LocalizedText message={marketMessages["Broker directory"]} /></h1>
            <p className="muted">
              {brokers.length} active members · {marketNumber(formatNpr(total30d), uiLocale)} traded over 30 days · {marketNumber(formatNum(branches), uiLocale)} branches across {districts.size} districts
            </p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow"><LocalizedText message={marketMessages["Latest session (gross)"]} /></span>
            <strong>{marketNumber(formatNpr(totalSession), uiLocale)}</strong>
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span><LocalizedText message={marketMessages["Active brokers"]} /></span><strong>{brokers.length}</strong></div>
          <div><span><LocalizedText message={marketMessages["Dealers"]} /></span><strong>{dealers}</strong></div>
          <div><span><LocalizedText message={marketMessages["Rated members"]} /></span><strong>{rated.length ? `${rated.length} · ${marketNumber((rated.reduce((sum, broker) => sum + (broker.rating?.averageRating ?? 0), 0) / rated.length).toFixed(2), uiLocale)} avg` : marketLabel("N/A", uiLocale)}</strong></div>
        </div>
      </section>

      <section className="relative mb-3 overflow-hidden rounded-[var(--radius-lg)] border border-border-light bg-card px-4 py-4 shadow-sm sm:px-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--accent-light),transparent_68%)] opacity-70" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Broker podium"]} /></p>
            <h2 className="m-0 text-type-body font-bold tracking-tight"><LocalizedText message={marketMessages["Leading members"]} /></h2>
            <p className="mt-0.5 text-type-caption text-muted-foreground"><LocalizedText message={marketMessages["Top three by"]} />{' '}{METRIC_LABEL[metric]}{' '}<LocalizedText message={marketMessages["· switch the metric to re-rank the podium"]} /></p>
          </div>
          <div role="group" aria-label={marketLabel("Podium metric", uiLocale)} className="inline-flex items-center gap-0.5 rounded-full border border-border-light bg-muted p-0.5">
            {(['30d', 'session'] as Metric[]).map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={metric === value}
                onClick={() => selectMetric(value)}
                className={cn(
                  'rounded-full px-3 py-1 text-type-caption font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                  metric === value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {value === '30d' ? marketLabel("30 days", uiLocale) : marketLabel("Latest session", uiLocale)}
              </button>
            ))}
          </div>
        </div>

        {podiumItems.length > 0 ? (
          <div className={cn('relative mx-auto mt-4 grid max-w-[880px] items-end gap-1.5 sm:mt-5 sm:gap-4', podiumColumns)}>
            {podiumItems.map(({ broker, place }) => {
              const style = PODIUM_STYLE[place]
              const meta = [
                broker.districts.slice(0, 2).join(', '),
                broker.branchCount ? `${broker.branchCount} ${broker.branchCount === 1 ? 'branch' : 'branches'}` : '',
              ].filter(Boolean).join(' · ')
              return (
                <Link
                  key={broker.memberCode}
                  href={`/market/brokers/${broker.memberCode}`}
                  className="group flex min-w-0 flex-col items-center text-inherit no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  title={`${broker.memberName} · ${marketNumber(formatNpr(metricValue(broker, metric)), uiLocale)} ${METRIC_LABEL[metric]}`}
                >
                  <div className={cn(
                    'flex w-full flex-col items-center rounded-2xl border px-1.5 py-3 text-center shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md sm:px-3 sm:py-4',
                    style.card,
                  )}>
                    <div className="relative">
                      {place === 1 && <Crown size={14} aria-hidden className="absolute -left-2.5 -top-3 text-amber-500" />}
                      <BrokerAvatar broker={broker} className="h-10 w-10 rounded-xl text-sm sm:h-14 sm:w-14 sm:text-base" />
                      <span className={cn(
                        'absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full text-type-micro font-extrabold text-white shadow-[0_0_0_2px_var(--bg-elevated)]',
                        style.rank,
                      )}>
                        {place}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-type-caption font-bold leading-tight sm:text-type-label">{broker.memberName}</p>
                    <p className="mt-0.5 hidden max-w-full truncate text-type-micro text-tertiary sm:block">{meta || `Broker #${broker.memberCode}`}</p>
                    <p className="mt-1.5 text-type-support font-bold leading-none tracking-tight tabular-nums sm:text-type-body">{marketNumber(formatNpr(metricValue(broker, metric)), uiLocale)}</p>
                    <p className="mt-1 text-type-micro text-muted-foreground tabular-nums sm:text-type-micro">
                      {metric === '30d'
                        ? `Latest session ${marketNumber(formatNpr(broker.latestTurnover), uiLocale)}`
                        : `30d ${marketNumber(formatNpr(broker.turnover30d), uiLocale)}`}
                    </p>
                  </div>
                  <div className={cn(
                    'mt-1.5 flex w-full items-start justify-center rounded-t-xl border border-b-0 pt-1.5 text-type-copy font-extrabold tabular-nums',
                    style.base,
                  )}>
                    {place}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <p className="relative mt-3 text-type-caption text-tertiary"><LocalizedText message={marketMessages["Broker rankings are unavailable."]} /></p>
        )}
      </section>

      <section className="panel" id="brokers">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: '.7rem' }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Leaderboard"]} /></p>
            <h2 style={{ margin: 0, fontSize: 'var(--type-body)' }}><LocalizedText message={marketMessages["All active member brokers"]} /></h2>
            <p className="muted"><LocalizedText message={marketMessages["Ranked by reported 30-day turnover. Open any broker for its latest session buy and sell flow."]} /></p>
          </div>
          <label className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
            <Search size={13} className="text-tertiary" aria-hidden />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={marketLabel("Name, code or district", uiLocale)}
              aria-label={marketLabel("Search brokers", uiLocale)}
              className="w-[190px] border-0 bg-transparent text-type-caption outline-none"
            />
          </label>
        </div>

        <DataTable
          rows={rows}
          columns={columns.map(col => ({ ...col, label: marketLabel(col.label, uiLocale) }))}
          sort={sort}
          onSort={toggleSort}
          rowKey={broker => String(broker.memberCode)}
          minWidth={1120}
          showIndex
          empty="No brokers match this search."
        />

        <p className="mt-2.5 text-type-caption text-tertiary">
          {rows.length}{' '}<LocalizedText message={marketMessages["of"]} />{' '}{brokers.length} brokers · turnover is the mirror's reported 30-day figure, and latest session covers the most recent trading day. Session figures count the buy and sell sides separately, so they run roughly twice the market's one-sided turnover.
        </p>
      </section>

      <div className="lower-grid" style={{ marginTop: '.75rem' }}>
        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div className="mb-2.5 flex items-center gap-1.5">
            <Landmark size={15} className="text-tertiary" aria-hidden />
            <h2 className="m-0 text-type-copy font-bold"><LocalizedText message={marketMessages["Concentration"]} /></h2>
          </div>

          <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <span className="block h-full bg-primary" style={{ width: `${shareOfTotal(top5Sum)}%` }} />
            <span className="block h-full border-l border-card bg-primary/45" style={{ width: `${shareOfTotal(next5Sum)}%` }} />
            <span className="block h-full border-l border-card bg-border" style={{ width: `${shareOfTotal(restSum)}%` }} />
          </div>
          <div className="mb-2.5 mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-type-micro text-tertiary">
            <span className="inline-flex items-center gap-1"><i className="inline-block h-[7px] w-[7px] rounded-sm bg-primary" />{' '}<LocalizedText message={marketMessages["Top 5"]} />{' '}{marketNumber(shareOfTotal(top5Sum).toFixed(1), uiLocale)}%</span>
            <span className="inline-flex items-center gap-1"><i className="inline-block h-[7px] w-[7px] rounded-sm bg-primary/45" />{' '}<LocalizedText message={marketMessages["Next 5"]} />{' '}{marketNumber(shareOfTotal(next5Sum).toFixed(1), uiLocale)}%</span>
            <span className="inline-flex items-center gap-1"><i className="inline-block h-[7px] w-[7px] rounded-sm bg-border" />{' '}<LocalizedText message={marketMessages["Others"]} />{' '}{marketNumber(shareOfTotal(restSum).toFixed(1), uiLocale)}%</span>
          </div>

          <div className="grid gap-2.5 text-type-caption">
            {[
              { label: 'Top 5 share of 30-day turnover', value: total30d ? `${shareOfTotal(top5Sum).toFixed(1)}%` : 'N/A' },
              { label: 'Top 10 share of 30-day turnover', value: total30d ? `${shareOfTotal(top10Sum).toFixed(1)}%` : 'N/A' },
              { label: 'Average 30-day turnover', value: brokers.length ? formatNpr(total30d / brokers.length) : 'N/A' },
            ].map(item => (
              <div key={item.label} className="flex items-baseline justify-between gap-3">
                <span className="text-muted-foreground">{marketLabel(item.label, uiLocale)}</span>
                <strong className="text-right tabular-nums">{item.label === 'Phone' ? item.value : marketNumber(item.value, uiLocale)}</strong>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground"><LocalizedText message={marketMessages["Busiest member"]} /></span>
              {ranked30d[0] ? (
                <Link href={`/market/brokers/${ranked30d[0].memberCode}`} className="inline-flex items-center gap-1 text-right font-bold text-primary no-underline hover:underline">
                  {ranked30d[0].memberName} <ArrowUpRight size={11} />
                </Link>
              ) : <strong><LocalizedText message={marketMessages["N/A"]} /></strong>}
            </div>
          </div>
        </section>

        <section className="panel" style={{ padding: '1rem 1.1rem' }}>
          <div className="mb-2.5 flex items-center gap-1.5">
            <MapPin size={15} className="text-tertiary" aria-hidden />
            <h2 className="m-0 text-type-copy font-bold"><LocalizedText message={marketMessages["Where members are based"]} /></h2>
          </div>
          <div style={{ display: 'grid', gap: '.4rem', fontSize: 'var(--type-caption)' }}>
            {[...districts]
              .map(district => ({ district, count: brokers.filter(broker => broker.districts.includes(district)).length }))
              .sort((a, b) => b.count - a.count)
              .slice(0, 8)
              .map(row => (
                <div key={row.district} className="broker-district-row">
                  <span>{row.district}</span>
                  <span className="progress-track broker-district-track"><i style={{ width: `${row.count / Math.max(1, brokers.length) * 100}%` }} /></span>
                  <strong>{row.count}</strong>
                </div>
              ))}
          </div>
          <p className="mt-2 text-type-caption text-tertiary"><LocalizedText message={marketMessages["A member can operate in more than one district, so counts overlap."]} /></p>
        </section>
      </div>

      <div className="panel" style={{ marginTop: '.75rem' }}>
        <div className="panel-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Going deeper"]} /></p>
            <h3><LocalizedText message={marketMessages["Browse by sector and security"]} /></h3>
          </div>
          <Building2 size={16} className="text-tertiary" aria-hidden />
        </div>
        <div className="grid-auto" style={{ marginTop: '.7rem' }}>
          {[
            { href: '/market', title: 'Market board', text: 'Every listed security, the heatmap and the day\u2019s movers' },
            { href: '/market/floor-sheet', title: 'Floor sheet', text: 'Every matched contract with broker, rate and value filters' },
            { href: '/market/sector/Hydro%20Power', title: 'Hydropower sector', text: 'Constituents, breadth and turnover for the largest group' },
          ].map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-[10px] bg-muted px-3 py-2.5 text-inherit no-underline transition-colors hover:bg-accent-light"
            >
              <strong className="flex items-center justify-between gap-1.5 text-type-label">
                {item.title} <ArrowUpRight size={12} />
              </strong>
              <span className="mt-0.5 block text-type-caption leading-relaxed text-secondary">{item.text}</span>
            </Link>
          ))}
        </div>
      </div>

      <p className="mt-3 text-type-caption leading-relaxed text-tertiary"><LocalizedText message={marketMessages["Source: YONepse mirror of NEPSE and ShareHub member profiles, refreshed hourly. 30-day turnover and latest session figures are reported by the mirror and may lag the official close. Informational only, not investment advice."]} /></p>
    </div>
  )
}
