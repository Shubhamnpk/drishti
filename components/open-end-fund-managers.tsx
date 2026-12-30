'use client'
import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel, marketNumber } from '@/lib/market-messages'

import Link from 'next/link'
import { MarketBackLink } from '@/components/market-back-link'
import { ArrowUpRight, Building2, Info } from 'lucide-react'
import { formatNpr } from '@/lib/currency'
import type { FundAllocation, FundManager } from '@/lib/mutual-funds'

function signed(value: number, digits = 2) {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

function tone(value: number | null) {
  if (value == null || value === 0) return ''
  return value > 0 ? 'positive' : 'negative'
}

function MixBar({ allocation }: { allocation: FundAllocation }) {
  const equity = Math.max(0, Math.min(100, allocation.capitalMarket ?? 0))
  const fixed = Math.max(0, Math.min(100 - equity, allocation.fixedIncome ?? 0))
  const cash = Math.max(0, 100 - equity - fixed)
  return (
    <span aria-hidden style={{ display: 'flex', height: 5, width: '100%', overflow: 'hidden', borderRadius: 99, background: 'var(--bg-sunken)' }}>
      <span style={{ width: `${equity}%`, background: 'var(--accent)' }} />
      <span style={{ width: `${fixed}%`, background: 'var(--text-tertiary)' }} />
      <span style={{ width: `${cash}%`, background: 'var(--border)' }} />
    </span>
  )
}

export function OpenEndFundManagers({ managers }: { managers: FundManager[] }) {
  const { locale: uiLocale } = useLanguage()
  const withFunds = managers.filter(manager => manager.openEndCount > 0)
  const totalPaidUp = withFunds.reduce((sum, manager) => sum + manager.paidUp, 0)
  const totalSchemes = managers.reduce((sum, manager) => sum + manager.schemeCount, 0)
  const sorted = [...managers].sort((a, b) => (b.paidUp - a.paidUp) || (b.openEndCount - a.openEndCount) || (b.schemeCount - a.schemeCount))

  return (
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', margin: '1rem 0 .8rem', fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>
        <MarketBackLink />
        <span>/</span>
        <Link href="/market/open-end-funds" style={{ color: 'inherit', textDecoration: 'none' }}><LocalizedText message={marketMessages["Open-end funds"]} /></Link>
        <span>/</span>
        <span><LocalizedText message={marketMessages["Fund managers"]} /></span>
      </div>

      <section className="sector-hero">
        <div className="sector-hero-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: '.2rem' }}><LocalizedText message={marketMessages["Asset managers"]} /></p>
            <h1><LocalizedText message={marketMessages["Fund managers"]} /></h1>
            <p className="muted">{withFunds.length} houses run the {managers.reduce((sum, manager) => sum + manager.openEndCount, 0)} open-end schemes in the mirror · {managers.length} managers and {totalSchemes} mutual fund schemes in total</p>
          </div>
          <div className="sector-hero-move">
            <span className="eyebrow"><LocalizedText message={marketMessages["Open-end paid-up"]} /></span>
            <strong>{marketNumber(formatNpr(totalPaidUp), uiLocale)}</strong>
          </div>
        </div>
        <div className="sector-quick-stats">
          <div><span><LocalizedText message={marketMessages["Fund managers"]} /></span><strong>{withFunds.length}</strong></div>
          <div><span><LocalizedText message={marketMessages["Open-end schemes"]} /></span><strong>{managers.reduce((sum, manager) => sum + manager.openEndCount, 0)}</strong></div>
          <div><span><LocalizedText message={marketMessages["All schemes"]} /></span><strong>{totalSchemes}</strong></div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: '.75rem', padding: '.85rem 1rem', display: 'flex', gap: '.55rem', alignItems: 'flex-start' }}>
        <Info size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0, marginTop: 2 }} />
        <p className="muted" style={{ margin: 0, fontSize: 'var(--type-caption)', lineHeight: 1.65 }}><LocalizedText message={marketMessages["Every asset manager in the Capitals mirror appears here, including houses that only run closed-end funds. A closed-end scheme trades on NEPSE, so its symbol opens the market page; an open-end scheme is priced at NAV and opens its fund sheet. Paid-up and portfolio mix below cover open-end schemes only."]} /></p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '.6rem', marginBottom: '1rem' }}>
        {sorted.map(manager => (
          <Link
            key={manager.slug}
            href={`/market/open-end-funds/managers/${manager.slug}`}
            style={{ display: 'flex', flexDirection: 'column', gap: '.45rem', padding: '.85rem .95rem', borderRadius: 12, border: '1px solid var(--border-light)', background: 'var(--bg-elevated)', color: 'inherit', textDecoration: 'none' }}
          >
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', alignItems: 'flex-start' }}>
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 'var(--type-support)', lineHeight: 1.25 }}>{manager.name}</strong>
                <span style={{ display: 'block', marginTop: '.15rem', fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>
                  {manager.openEndCount} open-end · {manager.schemeCount} total
                </span>
              </span>
              <ArrowUpRight size={13} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
            </span>

            <span style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', alignItems: 'baseline' }}>
              <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-secondary)' }}>
                {manager.paidUp > 0 ? `${marketNumber(formatNpr(manager.paidUp), uiLocale)} paid-up` : 'Closed-end only'}
              </span>
              <strong className={tone(manager.monthMove)} style={{ fontSize: 'var(--type-caption)' }}>
                {manager.monthMove == null ? marketLabel("N/A", uiLocale) : `${marketNumber(signed(manager.monthMove), uiLocale)}%`}
              </strong>
            </span>

            {manager.paidUp > 0 && <MixBar allocation={manager.allocation} />}

            <span style={{ display: 'flex', gap: '.28rem', flexWrap: 'wrap' }}>
              {manager.schemes.slice(0, 6).map(scheme => (
                <span key={scheme.symbol} style={{ fontSize: 'var(--type-micro)', fontWeight: 700, padding: '.08rem .3rem', borderRadius: 4, background: 'var(--bg-sunken)', color: 'var(--text-secondary)' }}>{scheme.symbol}</span>
              ))}
              {manager.schemes.length > 6 && <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)' }}>+{manager.schemes.length - 6}</span>}
            </span>
          </Link>
        ))}
      </div>

      <p className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', margin: '0 0 1rem', fontSize: 'var(--type-caption)' }}>
        <Building2 size={13} />{' '}<LocalizedText message={marketMessages["Manager facts and scheme lists come from the Capitals mirror. A missing website is not an error, the mirror does not track every house."]} /></p>
    </div>
  )
}
