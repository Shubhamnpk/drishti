'use client'

import { useEffect, useState } from 'react'
import { Database, ExternalLink, Search } from 'lucide-react'
import { searchDatasets } from '@/lib/opendatanepal'
import type { CkanDataset } from '@/lib/types'
import { useLanguage } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { referenceUiMessage as message } from '@/lib/reference-ui-i18n'

export function RelatedDatasets({ query, title }: { query: string; title?: string }) {
  const { locale, t } = useLanguage()
  // Caller-supplied categories and source labels stay original, while the
  // interface prefix is localized.
  const displayTitle = title?.startsWith('Open data: ')
    ? t(message('Open data: {topic}'), { topic: title.slice('Open data: '.length) }) : title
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
        <span className="text-type-label inline-flex items-center gap-[0.3rem] text-tertiary">
          <Search size={13} /> {t(message('Finding datasets for “{query}” …'), { query })}
        </span>
      </div>
    )
  }

  if (!datasets.length) {
    return (
      <div className="p-4 bg-sunken border border-line-light rounded-lg">
        <strong className="block text-type-support">{displayTitle ?? 'Open Data Nepal'}</strong>
        <p className="mt-[0.3rem] mb-0 text-type-label leading-[1.5] text-secondary">
          {t(message('No direct datasets for “{query}”. Explore the portal for broader {broader} data.'), { query, broader: query.toLowerCase() })}
        </p>
        <a
          href={`https://opendatanepal.com/dataset?query=${encodeURIComponent(query)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 mt-2 text-type-caption font-semibold text-primary hover:underline"
        >
          {t(message("Search portal"))} <ExternalLink size={12} />
        </a>
      </div>
    )
  }

  return (
    <div className="p-4 bg-card border border-line-light rounded-lg shadow-sm">
      <strong className="block text-type-support mb-2">{displayTitle ?? t(message('Datasets: {query}'), { query })}</strong>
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
              <strong className="block text-type-label truncate">{d.title}</strong>
              <span className="block text-type-caption mt-[0.1rem] text-tertiary">
                {d.organization?.title ?? 'Open Data Nepal'} · {localizeDigits(d.resources?.length ?? 0, locale)} {t(message((d.resources?.length ?? 0) === 1 ? 'resource' : 'resources'))}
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
        className="inline-flex items-center gap-1 mt-[0.6rem] text-type-caption font-semibold text-primary hover:underline"
      >
        {t(message('View all for “{query}”'), { query })} <ExternalLink size={12} />
      </a>
    </div>
  )
}
