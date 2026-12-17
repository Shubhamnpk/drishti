'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ScrollText } from 'lucide-react'
import type { OcdsSummary } from '@/lib/ocds'

export function ProcurementTeaser() {
  const [summary, setSummary] = useState<OcdsSummary | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/procurement-summary')
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (!cancelled && j?.ok) setSummary(j.summary as OcdsSummary)
      })
      .catch(() => {
        // silent - teaser is supplemental
      })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="mb-3">
      <section className="panel">
        <div className="flex items-center gap-[0.9rem] flex-wrap">
          <div className="bg-primary-50 rounded-[12px] w-[42px] h-[42px] grid place-items-center shrink-0">
            <ScrollText size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-[220px]">
            <p className="m-0 text-accent text-[0.62rem] tracking-[0.16em] font-bold uppercase">PUBLIC PROCUREMENT · ARCHIVE</p>
            <strong className="text-[0.95rem] tracking-[-0.02em]">
              {summary ? `${summary.total.toLocaleString()} tenders from ${summary.buyers.toLocaleString()} offices` : 'Tender archive'}
            </strong>
            <p className="text-secondary mt-[0.15rem] mb-0 text-[0.68rem]">
              {summary
                ? `${summary.periodStart.slice(0, 4)}-${summary.periodEnd.slice(0, 4)} e-GP mirror · busiest: ${summary.topBuyers[0]?.buyer ?? '-'} · searchable by work, office, OCID`
                : 'Loading the e-GP mirror…'}
            </p>
          </div>
          <Link href="/procurement" className="outline-button no-underline">
            Explore archive <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  )
}
