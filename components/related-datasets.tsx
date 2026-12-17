'use client'

import { useEffect, useState } from 'react'
import { Database, ExternalLink, Search } from 'lucide-react'
import { searchDatasets } from '@/lib/opendatanepal'
import type { CkanDataset } from '@/lib/types'

export function RelatedDatasets({ query, title }: { query: string; title?: string }) {
  const [datasets, setDatasets] = useState<CkanDataset[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const res = await searchDatasets(query, 3)
        if (!cancelled) setDatasets(res)
      } catch {
        if (!cancelled) setDatasets([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    if (query) load()
    return () => { cancelled = true }
  }, [query])

  if (loading) {
    return (
      <div className="p-4 bg-sunken border border-line-light rounded-lg">
        <span className="text-[0.72rem] inline-flex items-center gap-[0.3rem] text-tertiary">
          <Search size={13} /> Finding datasets for “{query}” …
        </span>
      </div>
    )
  }

  if (!datasets.length) {
    return (
      <div className="p-4 bg-sunken border border-line-light rounded-lg">
        <strong className="block text-[0.78rem]">{title ?? 'Open Data Nepal'}</strong>
        <p className="mt-[0.3rem] mb-0 text-[0.72rem] leading-[1.5] text-secondary">
          No direct datasets for “{query}”. Explore the portal for broader {query.toLowerCase()} data.
        </p>
        <a
          href={`https://opendatanepal.com/dataset?query=${encodeURIComponent(query)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 mt-2 text-[0.68rem] font-semibold text-primary hover:underline"
        >
          Search portal <ExternalLink size={12} />
        </a>
      </div>
    )
  }

  return (
    <div className="p-4 bg-card border border-line-light rounded-lg shadow-sm">
      <strong className="block text-[0.78rem] mb-2">{title ?? `Datasets: ${query}`}</strong>
      <div className="flex flex-col gap-2">
        {datasets.map(d => (
          <a
            key={d.name}
            href={`https://opendatanepal.com/dataset/${d.name}`}
            target="_blank"
            rel="noreferrer"
            className="flex gap-[0.6rem] p-[0.6rem] no-underline text-inherit bg-sunken rounded-[8px] transition-colors hover:bg-border-light"
          >
            <span className="w-7 h-7 grid place-items-center shrink-0 bg-primary-50 text-primary rounded-[7px]">
              <Database size={14} />
            </span>
            <span className="min-w-0">
              <strong className="block text-[0.74rem] truncate">{d.title}</strong>
              <span className="block text-[0.64rem] mt-[0.1rem] text-tertiary">
                {d.organization?.title ?? 'Open Data Nepal'} · {d.resources?.length ?? 0} resources
              </span>
            </span>
            <ExternalLink size={12} className="text-tertiary ml-auto shrink-0 self-center" />
          </a>
        ))}
      </div>
      <a
        href={`https://opendatanepal.com/dataset?query=${encodeURIComponent(query)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 mt-[0.6rem] text-[0.68rem] font-semibold text-primary hover:underline"
      >
        View all for “{query}” <ExternalLink size={12} />
      </a>
    </div>
  )
}
