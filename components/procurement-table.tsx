'use client'

import { useMemo, useState } from 'react'
import { Search, FileText, Building2, CalendarDays } from 'lucide-react'
import { formatNpr } from '@/lib/currency'
import type { OcdsTender } from '@/lib/ocds'

const PAGE_SIZE = 60

export function ProcurementTable({ tenders }: { tenders: OcdsTender[] }) {
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q
      ? tenders.filter(t =>
          `${t.title} ${t.buyer} ${t.ocid}`.toLowerCase().includes(q)
        )
      : tenders
    return base
  }, [tenders, query])

  const shown = filtered.slice(0, visible)

  return (
    <div>
      <div className="flex gap-3 items-center flex-wrap mt-3">
        <label className="flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-[10px] bg-card border border-line text-tertiary shadow-sm max-w-[320px] w-full focus-within:border-accent">
          <Search size={16} className="shrink-0" />
          <input
            aria-label="Search tenders"
            placeholder="Search by work, office, or OCID…"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setVisible(PAGE_SIZE)
            }}
            className="min-w-0 w-full border-0 outline-none bg-transparent text-ink text-[0.78rem] placeholder:text-tertiary"
          />
        </label>
        {query && (
          <button
            onClick={() => setQuery('')}
            className="text-[0.72rem] font-semibold px-[0.55rem] py-[0.3rem] text-primary bg-primary-50 rounded-[6px] cursor-pointer"
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-[0.68rem] leading-[1.55] text-secondary">
          {filtered.length.toLocaleString()} of {tenders.length.toLocaleString()} shown
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 px-6 py-10 text-center bg-sunken rounded-lg border border-dashed border-line">
          <p className="m-0 font-semibold text-[0.85rem]">No tenders match this search.</p>
          <p className="mt-[0.3rem] mb-0 text-[0.76rem] leading-[1.55] text-secondary">Try a road office, work type, or shorter keyword.</p>
        </div>
      ) : (
        <>
          <div className="mt-[0.9rem]">
            {shown.map(t => (
              <div
                className="w-full border-0 border-b border-line-light bg-transparent grid grid-cols-[1.8fr_1fr_auto] min-[901px]:grid-cols-[2.4fr_1fr_1.3fr_0.8fr] items-start gap-3 text-left px-2 py-[0.85rem] rounded-md text-ink transition-colors hover:bg-sunken"
                key={t.ocid}
              >
                <div className="flex items-center gap-[0.6rem] min-w-0">
                  <div className="w-[34px] h-[34px] grid place-items-center shrink-0 rounded-md text-primary bg-primary/10">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <strong className="block text-[0.78rem] leading-[1.35]">{t.title}</strong>
                    <span className="text-tertiary flex items-center gap-1 text-[0.64rem] mt-[0.2rem]">
                      <Building2 size={11} className="shrink-0" /> {t.buyer}
                    </span>
                  </div>
                </div>
                <div>
                  <small className="block text-[0.64rem] text-tertiary mt-[0.15rem]">Estimate</small>
                  <strong className="block text-[0.8rem]">{t.amount != null ? formatNpr(t.amount) : 'Not disclosed'}</strong>
                </div>
                <div className="hidden min-[901px]:block">
                  <small className="block text-[0.64rem] text-tertiary mt-[0.15rem]">Bid window</small>
                  <strong className="flex items-center gap-1 text-[0.8rem]">
                    <CalendarDays size={12} className="text-tertiary shrink-0" />
                    {t.tenderStart || '-'} → {t.tenderEnd || '-'}
                  </strong>
                </div>
                <div>
                  <small className="block text-[0.64rem] text-tertiary mt-[0.15rem]">Status</small>
                  <strong className="block text-[0.8rem] capitalize">{t.status}</strong>
                </div>
              </div>
            ))}
          </div>
          {visible < filtered.length && (
            <button
              onClick={() => setVisible(v => v + PAGE_SIZE)}
              className="mt-4 w-full inline-flex items-center justify-center gap-[0.4rem] px-4 py-[0.55rem] rounded-md border border-line bg-elevated text-ink text-[0.78rem] font-semibold shadow-sm transition-all hover:border-accent hover:text-accent hover:shadow cursor-pointer"
            >
              Show more ({(filtered.length - visible).toLocaleString()} remaining)
            </button>
          )}
        </>
      )}
    </div>
  )
}
