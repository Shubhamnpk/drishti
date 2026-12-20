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

function matches(source: Source, query: string) {
  const haystack = `${source.title} ${source.publisher} ${source.type} ${source.date}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function SourceRegistry({ items }: { items: Source[] }) {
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
          <span className="led-sr">Search sources by title, publisher or type</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sources: publisher, type, title"
            aria-label="Search sources by title, publisher or type"
          />
          {query ? (
            <button
              type="button"
              className="led-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden />
            </button>
          ) : null}
        </label>
        <div className="chip-list led-pills" role="group" aria-label="Filter sources by group">
          <button
            type="button"
            className={group === 'All' ? 'led-pill selected' : 'led-pill'}
            onClick={() => setGroup('All')}
            aria-pressed={group === 'All'}
          >
            All ({items.length})
          </button>
          {SOURCE_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              className={group === g ? 'led-pill selected' : 'led-pill'}
              onClick={() => setGroup(g)}
              aria-pressed={group === g}
            >
              {g} ({counts.get(g) ?? 0})
            </button>
          ))}
        </div>
      </div>

      <p className="led-result-count" aria-live="polite">
        Showing {visible.length} of {items.length} sources
      </p>

      {visible.length === 0 ? (
        <div className="led-empty">
          <p>No source matches &ldquo;{query}&rdquo;.</p>
          <button type="button" className="outline-button" onClick={clear}>
            Clear search and filters
          </button>
        </div>
      ) : (
        sections.map(({ group: g, rows }) => (
          <section key={g} id={sourceGroupAnchor(g)} className="led-group" aria-label={g}>
            <div className="led-group-head">
              <h2>{g}</h2>
              <span>{rows.length}</span>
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
                  <span className="led-idx">{String(index + 1).padStart(2, '0')}</span>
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
                    <span className="led-check" title="Verified source">
                      <BadgeCheck size={16} aria-label="Verified source" />
                    </span>
                  ) : (
                    <span className="led-unchecked">Unchecked</span>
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
