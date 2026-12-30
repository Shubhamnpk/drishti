'use client'

import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Search, X } from 'lucide-react'
import { searchDatasets } from '@/lib/opendatanepal'
import type { CkanDataset } from '@/lib/types'
import { useLanguage } from '@/components/language-provider'
import { formatLocaleDate, localizeDigits, normalizeNepaliDigits, type Locale } from '@/lib/i18n'
import { referenceUiMessage as message } from '@/lib/reference-ui-i18n'

const CATEGORIES = [
  { id: 'all', label: 'All datasets', query: 'nepal' },
  { id: 'companies', label: 'Companies and industry', query: 'industry company registration' },
  { id: 'projects', label: 'Projects and aid', query: 'project aid hydropower' },
  { id: 'economy', label: 'Economy and finance', query: 'GDP budget trade inflation' },
] as const

type CategoryId = (typeof CATEGORIES)[number]['id']

function formatDate(value: string | undefined, locale: Locale) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return locale === 'ne'
    ? formatLocaleDate(date, locale, { day: 'numeric', month: 'short', year: 'numeric' })
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatsOf(dataset: CkanDataset) {
  const formats = [...new Set((dataset.resources ?? []).map((r) => r.format).filter(Boolean))]
  return formats.length ? formats.join(', ') : null
}

export function DatasetCatalog() {
  const { locale, t } = useLanguage()
  const [datasets, setDatasets] = useState<CkanDataset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryId>('all')
  const [attempt, setAttempt] = useState(0)
  const requestRef = useRef(0)

  useEffect(() => {
    const request = ++requestRef.current
    const effective = normalizeNepaliDigits(query.trim()) || CATEGORIES.find((c) => c.id === category)?.query || 'nepal'
    setLoading(true)
    const timer = setTimeout(() => {
      searchDatasets(effective, 20)
        .then((results) => {
          if (requestRef.current !== request) return
          setDatasets(results)
          setError(null)
        })
        .catch(() => {
          if (requestRef.current !== request) return
          setError('Open Data Nepal did not answer. The maintained datasets below are unaffected.')
        })
        .finally(() => {
          if (requestRef.current === request) setLoading(false)
        })
    }, 350)
    return () => clearTimeout(timer)
  }, [query, category, attempt])

  const pickCategory = (id: CategoryId, categoryQuery: string) => {
    setCategory(id)
    setQuery(categoryQuery === 'nepal' ? '' : categoryQuery)
  }

  const clear = () => {
    setQuery('')
    setCategory('all')
  }

  return (
    <div>
      <div className="led-toolbar">
        <label className="led-search">
          <Search size={16} aria-hidden />
          <span className="led-sr">{t(message("Search the Open Data Nepal catalog"))}</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(message("Search datasets: hydropower, budget, health"))}
            aria-label={t(message("Search the Open Data Nepal catalog"))}
          />
          {query ? (
            <button type="button" className="led-clear" onClick={clear} aria-label={t(message("Clear search"))}>
              <X size={14} aria-hidden />
            </button>
          ) : null}
        </label>
        <div className="chip-list led-pills" role="group" aria-label={t(message("Preset searches"))}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={category === cat.id && !query ? 'led-pill selected' : 'led-pill'}
              onClick={() => pickCategory(cat.id, cat.query)}
              aria-pressed={category === cat.id && !query}
            >
              {t(message(cat.label))}
            </button>
          ))}
        </div>
      </div>

      <p className="led-result-count" aria-live="polite">
        {loading
          ? t(message("Searching Open Data Nepal"))
          : error
            ? t(message("Catalog unavailable right now"))
            : t(message('{count} datasets found'), { count: localizeDigits(datasets.length, locale) })}
      </p>

      {loading ? (
        <div aria-hidden>
          <div className="sk ds-skel" />
          <div className="sk ds-skel" />
          <div className="sk ds-skel" />
        </div>
      ) : error ? (
        <div className="led-empty">
          <p>{t(message(error))}</p>
          <button type="button" className="outline-button" onClick={() => setAttempt((n) => n + 1)}>
            {t(message("Try again"))}
          </button>
        </div>
      ) : datasets.length === 0 ? (
        <div className="led-empty">
          <p>{t(message('No datasets found for “{query}”. Try a publisher name, or a broader word like “health”.'), { query })}</p>
          <button type="button" className="outline-button" onClick={clear}>
            {t(message("Clear search"))}
          </button>
        </div>
      ) : (
        <div>
          {datasets.map((dataset, i) => (
            <a
              key={dataset.name || dataset.id || i}
              className="ledger-row ds-row"
              href={`https://opendatanepal.com/dataset/${dataset.name}`}
              target="_blank"
              rel="noreferrer"
            >
              <span className="led-idx">{localizeDigits(String(i + 1).padStart(2, '0'), locale)}</span>
              <span className="led-main">
                <strong>{dataset.title || dataset.name}</strong>
                <span>
                  {dataset.organization?.title || t(message("Unknown publisher"))} · {localizeDigits(dataset.resources?.length ?? 0, locale)}{' '}
                  {t(message((dataset.resources?.length ?? 0) === 1 ? 'resource' : 'resources'))}
                </span>
              </span>
              <span className="led-cell">
                <small>{t(message("Format"))}</small>
                <strong>{formatsOf(dataset) ?? t(message("Not stated"))}</strong>
              </span>
              <span className="led-cell ds-tags-cell">
                <small>{t(message("Tags"))}</small>
                <strong>{dataset.tags?.slice(0, 3).map((t) => t.name).join(', ') || t(message("Not tagged"))}</strong>
              </span>
              <span className="led-cell">
                <small>{t(message("Modified"))}</small>
                <strong>{formatDate(dataset.metadata_modified, locale) ?? t(message("Not dated"))}</strong>
              </span>
              <ExternalLink size={15} className="led-ext" aria-hidden />
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
