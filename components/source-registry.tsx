'use client'

import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  ExternalLink,
  Search,
  X,
} from 'lucide-react'
import type { Source } from '@/lib/types'
import { SOURCE_GROUPS, sourceGroup, sourceGroupAnchor, type SourceGroup } from '@/lib/source-groups'
import { useLanguage } from '@/components/language-provider'
import { localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { referenceUiMessage as message } from '@/lib/reference-ui-i18n'

function matches(source: Source, query: string) {
  const normalize = (v: string) => normalizeNepaliDigits(v).normalize('NFKC').toLowerCase()
  const group = message(sourceGroup(source))
  const haystack = normalize(`${source.title} ${source.publisher} ${source.type} ${source.date} ${group.en} ${group.ne}`)
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function SourceRegistry({ items }: { items: Source[] }) {
  const { locale, t } = useLanguage()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<SourceGroup | 'All'>('All')

  const counts = useMemo(() => {
    const map = new Map<SourceGroup, number>()
    for (const item of items) {
      const g = sourceGroup(item)
      map.set(g, (map.get(g) ?? 0) + 1)
    }
    return map
  }, [items])

  const visible = useMemo(
    () =>
      items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => (group === 'All' || sourceGroup(item) === group) && matches(item, query)),
    [items, group, query],
  )

  const sections = SOURCE_GROUPS.map((g) => ({
    group: g,
    rows: visible.filter(({ item }) => sourceGroup(item) === g),
  })).filter((s) => s.rows.length > 0)

  const clear = () => {
    setQuery('')
    setGroup('All')
  }

  return (
    <div>
      <div className="led-toolbar">
        <label className="led-search">
          <Search size={16} aria-hidden />
          <span className="led-sr">{t(message("Search sources by title, publisher or type"))}</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(message("Search sources: publisher, type, title"))}
            aria-label={t(message("Search sources by title, publisher or type"))}
          />
          {query ? (
            <button
              type="button"
              className="led-clear"
              onClick={() => setQuery('')}
              aria-label={t(message("Clear search"))}
            >
              <X size={14} aria-hidden />
            </button>
          ) : null}
        </label>
        <div className="chip-list led-pills" role="group" aria-label={t(message("Filter sources by group"))}>
          <button
            type="button"
            className={group === 'All' ? 'led-pill selected' : 'led-pill'}
            onClick={() => setGroup('All')}
            aria-pressed={group === 'All'}
          >
            {t(message("All"))} ({localizeDigits(items.length, locale)})
          </button>
          {SOURCE_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              className={group === g ? 'led-pill selected' : 'led-pill'}
              onClick={() => setGroup(g)}
              aria-pressed={group === g}
            >
              {t(message(g))} ({localizeDigits(counts.get(g) ?? 0, locale)})
            </button>
          ))}
        </div>
      </div>

      <p className="led-result-count" aria-live="polite">
        {t(message('Showing {visible} of {total} sources'), { visible: localizeDigits(visible.length, locale), total: localizeDigits(items.length, locale) })}
      </p>

      {visible.length === 0 ? (
        <div className="led-empty">
          <p>{t(message('No source matches “{query}”.'), { query })}</p>
          <button type="button" className="outline-button" onClick={clear}>
            {t(message("Clear search and filters"))}
          </button>
        </div>
      ) : (
        sections.map(({ group: g, rows }) => (
          <section key={g} id={sourceGroupAnchor(g)} className="led-group" aria-label={t(message(g))}>
            <div className="led-group-head">
              <h2>{t(message(g))}</h2>
              <span>{localizeDigits(rows.length, locale)}</span>
            </div>
            <div>
              {rows.map(({ item, index }) => (
                <a
                  className="ledger-row"
                  key={`${index}-${item.title}`}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="led-idx">{localizeDigits(String(index + 1).padStart(2, '0'), locale)}</span>
                  <span className="led-main">
                    <strong>{item.title}</strong>
                    <span>{item.publisher}</span>
                    <span className="led-mmeta">
                      {item.type} · {item.date}
                    </span>
                  </span>
                  <span className="led-tag">{item.type}</span>
                  <span className="led-date">{item.date}</span>
                  {item.verified ? (
                    <span className="led-check" title={t(message("Verified source"))}>
                      <BadgeCheck size={16} aria-label={t(message("Verified source"))} />
                    </span>
                  ) : (
                    <span className="led-unchecked">{t(message("Unchecked"))}</span>
                  )}
                  <ExternalLink size={15} className="led-ext" aria-hidden />
                </a>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
