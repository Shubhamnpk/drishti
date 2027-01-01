'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber, marketDate } from '@/lib/market-messages'

import Link from 'next/link'
import { MarketBackLink } from '@/components/market/back-link'
import { Activity, ArrowDownRight, ArrowUpRight, Building2, ExternalLink, Landmark, MapPin, Phone, Star } from 'lucide-react'
import { BrokerAvatar } from '@/components/market/broker-avatar'
import { formatNpr, formatNum } from '@/lib/currency'
import { fmtIsoDate } from '@/lib/date-series'
import type { NepseBroker, NepseBrokerActivity } from '@/lib/nepse'

type Props = {
  broker: NepseBroker
  activity: NepseBrokerActivity | null
  rank: { byTurnover30d: number; of: number }
  marketSessionTurnover: number
}

const fmtDate = (iso?: string) => fmtIsoDate(iso)

function signed(value: number): string {
  return `${value >= 0 ? '+' : ''}${formatNpr(value)}`
}

function FlowList({ title, eyebrow, rows, side }: {
  title: string
  eyebrow: string
  rows: { symbol: string; companyName: string; amount: number; qty: number }[]
  side: 'buy' | 'sell'
}) {
  const { locale: uiLocale } = useLanguage()
  const max = Math.max(1, ...rows.map(row => row.amount))
  return (
    <section className="panel" style={{ padding: '1rem 1.1rem' }}>
      <p className="eyebrow" style={{ marginBottom: '.2rem' }}>{eyebrow}</p>
      <h2 style={{ margin: 0, fontSize: 'var(--type-copy)' }}>{title}</h2>
      <div style={{ marginTop: '.55rem' }}>
        {rows.length === 0 && <p className="muted" style={{ marginTop: '.4rem' }}>No matched {side === 'buy' ? 'purchases' : 'sales'} in the latest session.</p>}
        {rows.map((row, index) => (
          <Link
            key={row.symbol}
            href={`/market/${row.symbol}`}
            style={{ display: 'block', padding: '.45rem .1rem', borderTop: index ? '1px solid var(--border-light)' : 0, color: 'inherit', textDecoration: 'none' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: 'var(--type-caption)' }}>
              <strong>{row.symbol}</strong>
              <span>{marketNumber(formatNpr(row.amount), uiLocale)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', marginTop: '.1rem', color: 'var(--text-tertiary)', fontSize: 'var(--type-micro)' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.companyName}</span>
              <span>{marketNumber(formatNum(row.qty), uiLocale)} shares</span>
            </div>
            <div style={{ height: 4, marginTop: '.3rem', borderRadius: 99, background: 'var(--bg-sunken)', overflow: 'hidden' }}>
              <span style={{ display: 'block', height: '100%', width: `${row.amount / max * 100}%`, background: side === 'buy' ? 'var(--accent)' : 'var(--danger)' }} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function MarketBrokerDetail({ broker, activity, rank, marketSessionTurnover }: Props) {
  const { locale: uiLocale } = useLanguage()
  const sessionTurnover = activity ? activity.buyAmount + activity.sellAmount : broker.latestTurnover
  const sessionShare = activity?.shareOfMarket
    ?? (marketSessionTurnover > 0 ? broker.latestTurnover / marketSessionTurnover * 100 : 0)
  const bought = activity
    ? [...activity.symbols].sort((a, b) => b.buyAmount - a.buyAmount).filter(row => row.buyAmount > 0).slice(0, 5)
      .map(row => ({ symbol: row.symbol, companyName: row.companyName, amount: row.buyAmount, qty: row.buyQty }))
    : []
  const sold = activity
    ? [...activity.symbols].sort((a, b) => b.sellAmount - a.sellAmount).filter(row => row.sellAmount > 0).slice(0, 5)
      .map(row => ({ symbol: row.symbol, companyName: row.companyName, amount: row.sellAmount, qty: row.sellQty }))
    : []
  const netUp = (activity?.netAmount ?? 0) >= 0
  const buyShare = activity?.buyShare ?? 50
  const sellShare = activity?.sellShare ?? 50

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', margin: '1rem 0 .8rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
        <MarketBackLink />
        <span>/</span>
        <Link href="/market/brokers" style={{ color: 'inherit', textDecoration: 'none' }}><LocalizedText message={marketMessages["Brokers"]} /></Link>
        <span>/</span>
        <span>#{broker.memberCode}</span>
      </div>

      <div className="stock-hero panel">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="relative shrink-0">
            <BrokerAvatar broker={broker} className="h-12 w-12 rounded-2xl text-base sm:h-16 sm:w-16 sm:text-xl" />
            <span className="absolute -bottom-1.5 -right-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-type-micro font-bold text-primary-foreground shadow-[0_0_0_2px_var(--bg-elevated)]">
              #{broker.memberCode}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {broker.membershipType && <span className="stock-meta-chip">{broker.membershipType}</span>}
              {broker.isDealer && <span className="stock-meta-chip"><LocalizedText message={marketMessages["Dealer"]} /></span>}
              {broker.branchCount > 0 && <span className="stock-meta-chip">{broker.branchCount} {broker.branchCount === 1 ? marketLabel("branch", uiLocale) : 'branches'}</span>}
            </div>

            <h1 style={{ margin: '.45rem 0 0', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)', letterSpacing: '-.045em', lineHeight: 1.05 }}>{broker.memberName}</h1>
            <p style={{ margin: '.25rem 0 0', color: 'var(--text-secondary)', fontSize: 'var(--type-support)' }}><LocalizedText message={marketMessages["NEPSE member broker"]} />{' '}{broker.memberCode}
              {broker.districts.length ? ` · ${broker.districts.join(', ')}` : ''}
            </p>
            <p className="muted" style={{ marginTop: '.32rem' }}><LocalizedText message={marketMessages["Latest session"]} />{' '}{activity ? marketDate(fmtDate(activity.date), uiLocale) : marketLabel("N/A", uiLocale)} · ranked #{rank.byTurnover30d}{' '}<LocalizedText message={marketMessages["of"]} />{' '}{rank.of} active members by 30-day turnover
            </p>

            <div className="stock-day-grid">
              {[
                { label: '30-day turnover', value: formatNpr(broker.turnover30d) },
                { label: 'Avg / session', value: formatNpr(broker.turnover30d / 30) },
                { label: 'Session value (gross)', value: formatNpr(sessionTurnover) },
                { label: 'Contracts today', value: activity ? formatNum(activity.contracts) : 'N/A' },
              ].map(item => (
                <div key={item.label}>
                  <span>{marketLabel(item.label, uiLocale)}</span>
                  <strong>{item.label === 'Phone' ? item.value : marketNumber(item.value, uiLocale)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stock-hero-price">
          <span className="stock-card-label"><LocalizedText message={marketMessages["30-day turnover"]} /></span>
          <strong>{marketNumber(formatNpr(broker.turnover30d), uiLocale)}</strong>
          <span className="positive">
            <ArrowUpRight size={15} /> #{rank.byTurnover30d}{' '}<LocalizedText message={marketMessages["of"]} />{' '}{rank.of}
          </span>
          <small><LocalizedText message={marketMessages["Session market share"]} />{' '}<b>{sessionShare ? `${marketNumber(sessionShare.toFixed(2), uiLocale)}%` : marketLabel("N/A", uiLocale)}</b>
          </small>
        </div>
      </div>

      <div className="stock-chart-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Latest session"]} /></p>
              <h3><LocalizedText message={marketMessages["Buy and sell flow"]} /></h3>
              <p className="muted"><LocalizedText message={marketMessages["Matched floor-sheet contracts on"]} />{' '}{activity ? marketDate(fmtDate(activity.date), uiLocale) : 'the latest trading day'}.</p>
            </div>
            <Activity size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>

          {activity ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', marginTop: '.85rem', fontSize: 'var(--type-caption)' }}>
                <span className="positive"><LocalizedText message={marketMessages["Buy"]} />{' '}{marketNumber(buyShare.toFixed(1), uiLocale)}%</span>
                <span className="negative"><LocalizedText message={marketMessages["Sell"]} />{' '}{marketNumber(sellShare.toFixed(1), uiLocale)}%</span>
              </div>
              <div
                role="img"
                aria-label={`${buyShare.toFixed(1)}% bought, ${sellShare.toFixed(1)}% sold`}
                style={{ display: 'flex', height: 10, marginTop: '.35rem', overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}
              >
                <span style={{ width: `${buyShare}%`, background: 'var(--accent)' }} />
                <span style={{ width: `${sellShare}%`, background: 'var(--danger)' }} />
              </div>

              <div className="stock-fin-stats" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
                <div><span><LocalizedText message={marketMessages["Bought"]} /></span><strong>{marketNumber(formatNpr(activity.buyAmount), uiLocale)}</strong></div>
                <div><span><LocalizedText message={marketMessages["Sold"]} /></span><strong>{marketNumber(formatNpr(activity.sellAmount), uiLocale)}</strong></div>
                <div><span><LocalizedText message={marketMessages["Net"]} /></span><strong className={netUp ? 'positive' : 'negative'}>{marketNumber(signed(activity.netAmount), uiLocale)}</strong></div>
                <div><span><LocalizedText message={marketMessages["Contracts"]} /></span><strong>{marketNumber(formatNum(activity.contracts), uiLocale)}</strong></div>
              </div>

              <div className="stock-snapshot" style={{ marginTop: '.9rem' }}>
                {[
                  { icon: <ArrowUpRight size={13} />, label: 'Shares bought', value: formatNum(activity.buyQty) },
                  { icon: <ArrowDownRight size={13} />, label: 'Shares sold', value: formatNum(activity.sellQty) },
                  { icon: <Landmark size={13} />, label: 'Market share', value: `${activity.shareOfMarket.toFixed(2)}%` },
                  { icon: <Building2 size={13} />, label: 'Symbols traded', value: formatNum(activity.symbols.length) },
                  { icon: <Activity size={13} />, label: 'Session rank', value: activity.sessionRank ? `#${activity.sessionRank.byTurnover} of ${activity.sessionRank.of}` : 'N/A' },
                ].map(row => (
                  <div key={row.label} className="stock-snapshot-row">
                    <span>{row.icon}{row.label}</span>
                    <strong>{row.label === 'Phone' ? row.value : marketNumber(row.value, uiLocale)}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="muted" style={{ marginTop: '.8rem' }}><LocalizedText message={marketMessages["The latest floor sheet has no matched contract for this broker. Turnover figures above still come from the mirror."]} /></p>
          )}
        </div>

        <div className="panel stock-about-card">
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Member"]} /></p>
              <h3><LocalizedText message={marketMessages["Broker profile"]} /></h3>
            </div>
            <Building2 size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2">
            {broker.rating ? (
              <span className="broker-rating">
                <Star size={12} aria-hidden />
                <strong>{marketNumber(broker.rating.averageRating.toFixed(2), uiLocale)}</strong>
                <span className="text-tertiary">from {broker.rating.totalRatings} {broker.rating.totalRatings === 1 ? 'rating' : 'ratings'}</span>
              </span>
            ) : <span className="text-type-caption text-tertiary"><LocalizedText message={marketMessages["No community rating yet"]} /></span>}
            <span className="text-type-micro text-tertiary"><LocalizedText message={marketMessages["ShareHub member feedback"]} /></span>
          </div>

          <div className="stock-snapshot">
            {[
              { icon: <Building2 size={13} />, label: 'Membership', value: broker.membershipType || 'N/A' },
              { icon: <MapPin size={13} />, label: 'Districts', value: broker.districts.length ? broker.districts.join(', ') : 'N/A' },
              { icon: <Landmark size={13} />, label: 'Branches', value: broker.branchCount ? formatNum(broker.branchCount) : 'N/A' },
              { icon: <Phone size={13} />, label: 'Phone', value: broker.phone || 'N/A' },
              { icon: <Star size={13} />, label: 'Share transfer', value: broker.rating?.averageShareTransferDays != null ? `${broker.rating.averageShareTransferDays.toFixed(1)} days` : 'N/A' },
              { icon: <Star size={13} />, label: 'Cash deposit', value: broker.rating?.averageCashDepositDays != null ? `${broker.rating.averageCashDepositDays.toFixed(1)} days` : 'N/A' },
            ].map(row => (
              <div key={row.label} className="stock-snapshot-row">
                <span>{row.icon}{row.label}</span>
                <strong>{row.label === 'Phone' ? row.value : marketNumber(row.value, uiLocale)}</strong>
              </div>
            ))}
          </div>

          <div className="stock-about-foot">
            {broker.tmsLink ? (
              <a href={`https://${broker.tmsLink}`} target="_blank" rel="noreferrer" className="text-button" style={{ paddingLeft: 0 }}><LocalizedText message={marketMessages["Trading terminal"]} />{' '}<ExternalLink size={11} />
              </a>
            ) : <span />}
            <a href="https://www.nepalstock.com" target="_blank" rel="noreferrer" className="text-button" style={{ paddingRight: 0 }}><LocalizedText message={marketMessages["Official NEPSE"]} />{' '}<ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>

      <div className="lower-grid" style={{ marginBottom: '.75rem' }}>
        <FlowList title={marketLabel("Bought most", uiLocale)} eyebrow={marketLabel("Top purchases", uiLocale)} rows={bought} side="buy" />
        <FlowList title={marketLabel("Sold most", uiLocale)} eyebrow={marketLabel("Top sales", uiLocale)} rows={sold} side="sell" />
      </div>

      {activity && activity.largest.length > 0 && (
        <div className="panel" style={{ marginBottom: '.75rem' }}>
          <div className="panel-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Biggest contracts"]} /></p>
              <h3><LocalizedText message={marketMessages["Largest matched tickets"]} /></h3>
              <p className="muted"><LocalizedText message={marketMessages["The broker's eight largest contracts on"]} />{' '}{marketDate(fmtDate(activity.date), uiLocale)}.</p>
            </div>
            <Link href={`/market/floor-sheet?broker=${broker.memberCode}`} className="text-button" style={{ padding: 0, fontSize: 'var(--type-caption)' }}><LocalizedText message={marketMessages["Full floor sheet"]} />{' '}<ArrowUpRight size={11} />
            </Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="stock-data-table">
              <thead>
                <tr><th><LocalizedText message={marketMessages["Time"]} /></th><th><LocalizedText message={marketMessages["Symbol"]} /></th><th><LocalizedText message={marketMessages["Side"]} /></th><th><LocalizedText message={marketMessages["Counterparty"]} /></th><th><LocalizedText message={marketMessages["Shares"]} /></th><th><LocalizedText message={marketMessages["Rate"]} /></th><th><LocalizedText message={marketMessages["Amount"]} /></th></tr>
              </thead>
              <tbody>
                {activity.largest.map((trade, index) => (
                  <tr key={`${trade.time}-${index}`}>
                    <td>{trade.time}</td>
                    <td><Link href={`/market/${trade.symbol}`} className="market-symbol-link" style={{ fontWeight: 700 }}>{trade.symbol}</Link></td>
                    <td><strong className={trade.side === 'buy' ? 'positive' : 'negative'}>{trade.side === 'buy' ? marketLabel("Buy", uiLocale) : marketLabel("Sell", uiLocale)}</strong></td>
                    <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{trade.counterparty}</td>
                    <td>{marketNumber(formatNum(trade.qty), uiLocale)}</td>
                    <td>{marketNumber(formatNpr(trade.rate), uiLocale)}</td>
                    <td>{marketNumber(formatNpr(trade.amount), uiLocale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="muted" style={{ margin: '.8rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }}><LocalizedText message={marketMessages["Source: YONepse mirror of NEPSE (floor sheet, member list) and ShareHub member profiles, refreshed hourly. Buy and sell values are matched floor-sheet contracts for the latest trading day and can lag the official close. Informational only, not investment advice."]} /></p>
    </div>
  )
}
