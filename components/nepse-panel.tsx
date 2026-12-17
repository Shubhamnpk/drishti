'use client'

import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, ExternalLink, Activity, BarChart3, ChevronDown, ChevronUp } from 'lucide-react'
import { fetchNepseStocks, fetchNepseMarketSummary, fetchNepseMarketStatus, fetchNepseIndex, fetchUpcomingIpos, formatNprAmount, formatNumber, type NepseUpcomingIpo } from '@/lib/nepse'
import type { NepseIndex, NepseMarketSummary, NepseStock } from '@/lib/types'

export function findMatchingStock(stocks: NepseStock[], companyName: string): NepseStock | null {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const target = normalize(companyName)
  // split company name into tokens, try symbol or companyName match
  const tokens = companyName.toLowerCase().split(/[\s&]+/).filter(t => t.length > 2)
  // exact symbol match attempts
  const symbolHints: Record<string, string> = {
    'nepal telecom': 'NTC',
    'rastriya banijya bank': 'RBB',
    'citizen investment trust': 'CIT',
    'salt trading corporation': 'STC',
    'nepal electricity authority': 'NEA',
  }
  const hint = Object.entries(symbolHints).find(([k]) => target.includes(normalize(k)))?.[1]
  if (hint) {
    const bySymbol = stocks.find(s => s.symbol.toLowerCase() === hint.toLowerCase())
    if (bySymbol) return bySymbol
  }
  // token match
  for (const t of tokens) {
    const hit = stocks.find(s => s.symbol.toLowerCase() === t || normalize(s.companyName).includes(normalize(t)))
    if (hit && t.length > 3) return hit
  }
  // full phrase contained
  const hit = stocks.find(s => normalize(s.companyName).includes(target.slice(0, 10)) || target.includes(normalize(s.companyName).slice(0, 10)))
  return hit ?? null
}

export function NepseTicker() {
  const [loading, setLoading] = useState(true)
  const [stocks, setStocks] = useState<NepseStock[]>([])
  const [summary, setSummary] = useState<NepseMarketSummary | null>(null)
  const [isOpen, setIsOpen] = useState<boolean | null>(null)
  const [ipos, setIpos] = useState<NepseUpcomingIpo[]>([])
  const [index, setIndex] = useState<NepseIndex | null>(null)
  const [openRow, setOpenRow] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [s, m, st, ip, ix] = await Promise.all([fetchNepseStocks(), fetchNepseMarketSummary(), fetchNepseMarketStatus(), fetchUpcomingIpos(), fetchNepseIndex()])
        if (cancelled) return
        setStocks(s)
        if (ix && ix.close > 0) setIndex(ix)
        if (ip.length) setIpos(ip.slice(0, 3))
        if (st && typeof st.is_open === 'boolean') setIsOpen(st.is_open)
        if (m) setSummary(m)
      } catch {
        // silent - ticker is supplemental
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="px-[0.9rem] py-[0.7rem] text-[0.72rem] flex items-center gap-[0.4rem] bg-sunken border border-line-light rounded-[10px] text-tertiary">
        <Activity size={13} /> Loading NEPSE live feed…
      </div>
    )
  }
  if (!stocks.length && !summary) return null

  const withMove = stocks.filter(s => (s.percentChange ?? 0) !== 0)
  const gainers = [...withMove].sort((a, b) => (b.percentChange ?? 0) - (a.percentChange ?? 0)).slice(0, 4)
  const losers = [...withMove].sort((a, b) => (a.percentChange ?? 0) - (b.percentChange ?? 0)).slice(0, 4)
  const adv = stocks.filter(s => (s.percentChange ?? 0) > 0).length
  const dec = stocks.filter(s => (s.percentChange ?? 0) < 0).length
  const idxUp = (index?.change ?? 0) >= 0
  const rangePos = index && index.high52 > index.low52
    ? Math.min(100, Math.max(0, ((index.close - index.low52) / (index.high52 - index.low52)) * 100))
    : null

  const moverRow = (g: NepseStock, good: boolean) => {
    const open = openRow === g.symbol
    return (
      <div key={g.symbol}>
        <button
          onClick={() => setOpenRow(open ? null : g.symbol)}
          className={`flex justify-between items-center w-full text-[0.7rem] px-[0.55rem] py-[0.42rem] cursor-pointer border border-transparent rounded-[8px] ${
            good ? 'bg-primary-50' : 'bg-danger-light'
          }`}
          aria-expanded={open}
        >
          <span className="text-left min-w-0">
            <span className="font-bold block text-ink">{g.symbol}</span>
            <span className="text-[0.6rem] block truncate max-w-[150px] text-tertiary">{g.companyName}</span>
          </span>
          <span className="text-right shrink-0">
            <span className={`font-bold inline-flex items-center gap-[0.2rem] ${good ? 'text-primary' : 'text-danger'}`}>
              {good ? <TrendingUp size={11} /> : <TrendingDown size={11} />} {good ? '+' : ''}{(g.percentChange ?? 0).toFixed(2)}%
            </span>
            <span className="text-[0.62rem] block text-secondary">{formatNprAmount(g.ltp)}</span>
          </span>
        </button>
        {open && (
          <div className="grid grid-cols-4 gap-[0.3rem] px-[0.55rem] pt-[0.45rem] pb-[0.55rem] text-[0.64rem] text-secondary">
            {[['Open', g.open], ['High', g.high], ['Low', g.low], ['Close', g.close]].map(([k, v]) => (
              <span key={k as string}>
                <span className="block text-[0.56rem] text-tertiary">{k}</span>
                <strong className="text-ink">{Number(v).toLocaleString()}</strong>
              </span>
            ))}
            <span className="col-span-full text-tertiary">
              Vol {formatNumber(g.volume)} · Turnover {formatNprAmount(g.turnover)}
            </span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="px-[0.95rem] py-[0.85rem] flex flex-col gap-[0.6rem] mt-3 bg-card border border-line-light rounded-lg shadow-sm">
      <div className="flex items-center gap-2 flex-wrap justify-between">
        <span className="inline-flex items-center gap-[0.35rem] text-[0.68rem] font-bold tracking-[0.08em] uppercase text-primary">
          <BarChart3 size={13} /> NEPSE Live
          <span
            className={`w-[6px] h-[6px] inline-block rounded-full ${
              isOpen === false
                ? 'bg-tertiary shadow-[0_0_0_3px_var(--bg-sunken)]'
                : 'bg-primary shadow-[0_0_0_3px_var(--primary-50)]'
            }`}
          />
          {isOpen != null && (
            <span
              className={`text-[0.58rem] font-bold tracking-[0.06em] px-[0.45rem] py-[0.1rem] rounded-[12px] ${
                isOpen ? 'bg-primary-50 text-primary' : 'bg-sunken text-tertiary'
              }`}
            >
              {isOpen ? 'Open' : 'Closed'}
            </span>
          )}
        </span>
        <a href="https://nepalstock.com" target="_blank" rel="noreferrer" className="text-[0.66rem] font-semibold inline-flex items-center gap-[0.2rem] text-primary hover:underline">
          Official <ExternalLink size={11} />
        </a>
        <button type="button" aria-expanded={expanded} aria-controls="nepse-live-details" onClick={() => setExpanded(value => !value)} className="text-[0.66rem] font-bold inline-flex items-center gap-[0.2rem] text-secondary">
          {expanded ? 'Hide market' : 'Expand market'} {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>
      {!expanded && (
        <div className="flex justify-between items-center gap-[0.6rem] flex-wrap px-[0.7rem] py-[0.55rem] bg-sunken rounded-[8px]">
          <span className="text-[0.64rem] text-secondary">NEPSE Index <strong className="text-ink">{index ? index.close.toFixed(2) : '-'}</strong>
            {index && <strong className={`ml-[0.3rem] ${idxUp ? 'text-primary' : 'text-danger'}`}>{idxUp ? '+' : ''}{index.changePct.toFixed(2)}%</strong>}
          </span>
          <span className="text-[0.64rem] text-tertiary">{stocks.length} securities · {summary ? `Turnover ${formatNprAmount(summary.totalTurnover)}` : 'Live figures'}</span>
        </div>
      )}
      <div id="nepse-live-details" hidden={!expanded}>
      {/* Index hero */}
      {index && (
        <div className="flex items-end justify-between gap-4 flex-wrap px-[0.8rem] py-[0.7rem] bg-sunken rounded-[10px]">
          <div>
            <span className="text-[0.6rem] tracking-[0.08em] uppercase font-bold text-tertiary">NEPSE Index</span>
            <div className="flex items-baseline gap-2">
              <strong className="text-[1.7rem] tracking-[-0.04em] leading-[1.1] text-ink">{index.close.toFixed(2)}</strong>
              <span className={`text-[0.72rem] font-bold ${idxUp ? 'text-primary' : 'text-danger'}`}>
                {idxUp ? '+' : ''}{index.change.toFixed(2)} ({idxUp ? '+' : ''}{index.changePct.toFixed(2)}%)
              </span>
            </div>
          </div>
          {rangePos != null && (
            <div className="flex-1 min-w-[200px]">
              <div className="flex justify-between text-[0.58rem] mb-[0.3rem] text-tertiary">
                <span>52W low {index.low52.toFixed(0)}</span>
                <strong className={idxUp ? 'text-primary' : 'text-danger'}>
                  {(((index.close - index.low52) / Math.max(1, index.high52 - index.low52)) * 100).toFixed(0)}% above low
                </strong>
                <span>52W high {index.high52.toFixed(0)}</span>
              </div>
              <div className="h-[10px] rounded-full bg-border-light relative overflow-visible">
                <span
                  className="absolute left-0 top-0 bottom-0 rounded-full"
                  style={{
                    width: `${rangePos}%`,
                    background: idxUp
                      ? 'linear-gradient(90deg, var(--primary-50), var(--primary))'
                      : 'linear-gradient(90deg, var(--danger-light), var(--danger))',
                  }}
                />
                <span
                  className="absolute -top-1 w-4 h-4 rounded-full bg-elevated border-[3px] shadow-sm"
                  style={{
                    left: `calc(${rangePos}% - 8px)`,
                    borderColor: idxUp ? 'var(--primary)' : 'var(--danger)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Breadth */}
      {(adv > 0 || dec > 0) && (
        <div>
          <div className="flex justify-between text-[0.62rem] font-bold mb-1">
            <span className="text-primary">▲ {adv} advances</span>
            <span className="text-danger">{dec} declines ▼</span>
          </div>
          <div className="flex h-[7px] rounded-full overflow-hidden bg-danger-light">
            <span className="bg-primary" style={{ width: `${(adv / Math.max(1, adv + dec)) * 100}%` }} />
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
          <div className="px-[0.6rem] py-2 bg-sunken rounded-[8px]">
            <span className="text-[0.6rem] tracking-[0.06em] uppercase text-tertiary">Turnover</span>
            <strong className="block text-[0.82rem] mt-[0.1rem]">{summary.totalTurnover ? formatNprAmount(summary.totalTurnover) : '-'}</strong>
          </div>
          <div className="px-[0.6rem] py-2 bg-sunken rounded-[8px]">
            <span className="text-[0.6rem] tracking-[0.06em] uppercase text-tertiary">Volume</span>
            <strong className="block text-[0.82rem] mt-[0.1rem]">{summary.totalVolume ? formatNumber(summary.totalVolume) : '-'}</strong>
          </div>
          <div className="px-[0.6rem] py-2 bg-sunken rounded-[8px]">
            <span className="text-[0.6rem] tracking-[0.06em] uppercase text-tertiary">Transactions</span>
            <strong className="block text-[0.82rem] mt-[0.1rem]">{summary.totalTrades ? formatNumber(summary.totalTrades) : '-'}</strong>
          </div>
          <div className="px-[0.6rem] py-2 bg-sunken rounded-[8px]">
            <span className="text-[0.6rem] tracking-[0.06em] uppercase text-tertiary">Volume</span>
            <strong className="block text-[0.82rem] mt-[0.1rem]">{summary.totalVolume ? formatNumber(summary.totalVolume) : '-'}</strong>
          </div>
          {summary.marketCap ? (
            <div className="px-[0.6rem] py-2 bg-sunken rounded-[8px]">
              <span className="text-[0.6rem] tracking-[0.06em] uppercase text-tertiary">Market cap{summary.scripsTraded ? ` · ${summary.scripsTraded} scrips` : ''}</span>
              <strong className="block text-[0.82rem] mt-[0.1rem]">{formatNprAmount(summary.marketCap)}</strong>
            </div>
          ) : null}
        </div>
      )}
      <div className="grid grid-cols-2 gap-[0.6rem]">
        <div>
          <span className="text-[0.6rem] font-bold tracking-[0.06em] uppercase text-primary">Top gainers · tap a row</span>
          <div className="flex flex-col gap-1 mt-[0.35rem]">
            {gainers.map(g => moverRow(g, true))}
          </div>
        </div>
        <div>
          <span className="text-[0.6rem] font-bold tracking-[0.06em] uppercase text-danger">Top losers · tap a row</span>
          <div className="flex flex-col gap-1 mt-[0.35rem]">
            {losers.map(g => moverRow(g, false))}
          </div>
        </div>
      </div>
      <span className="text-[0.6rem] text-tertiary">YONepse / Nepal Stock Exchange · revalidate 1h · supplemental to MoF annual figures</span>
      {ipos.length > 0 && (
        <div className="flex items-center gap-[0.45rem] flex-wrap px-[0.6rem] py-2 bg-primary-50 rounded-[8px]">
          <span className="text-[0.6rem] font-bold tracking-[0.06em] uppercase text-primary">IPO pipeline</span>
          {ipos.map((ip, i) => (
            <span key={`${ip.company}-${ip.date_range}-${i}`} className="text-[0.68rem] text-ink">
              <strong>{ip.company}</strong> <span className="text-secondary">· {ip.date_range}</span>
            </span>
          ))}
        </div>
      )}
      </div>
    </div>
  )
}

