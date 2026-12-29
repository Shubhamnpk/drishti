'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Building2, ChevronDown, Search, X } from 'lucide-react'
import type { GovernmentAgency } from '@/lib/government-agencies'
import { AgencyDetailModal, CATEGORY_ICONS } from './agency-detail-modal'

export type Office = GovernmentAgency

const PREVIEW_COUNT = 8

function categoryLabel(category: string): string {
  switch (category) {
    case 'administration':
      return 'Administration'
    case 'security':
      return 'Police & security'
    case 'judiciary':
      return 'Courts'
    case 'revenue':
      return 'Revenue'
    case 'health':
      return 'Health'
    case 'local_government':
      return 'Local government'
    case 'constitutional':
      return 'Constitutional body'
    case 'ministry':
      return 'Ministry'
    case 'infrastructure':
      return 'Infrastructure'
    case 'utility':
      return 'Utility'
    default:
      return category.replaceAll('_', ' ')
  }
}

export function GovernmentAgencyDirectory({
  scope,
  place,
  districtName,
}: {
  scope: 'district' | 'province' | 'palika'
  place: string
  districtName?: string
}) {
  const [offices, setOffices] = useState<Office[]>([])
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeAgency, setActiveAgency] = useState<Office | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setUnavailable(false)

    let url = `/api/government-agencies?scope=${scope}&name=${encodeURIComponent(place)}`
    if (districtName) {
      url += `&district=${encodeURIComponent(districtName)}`
    }

    fetch(url, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Could not load offices')
        return response.json() as Promise<{ offices: Office[]; unavailable?: boolean }>
      })
      .then(data => {
        setOffices(data.offices ?? [])
        setUnavailable(Boolean(data.unavailable))
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOffices([])
          setUnavailable(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [scope, place, districtName])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const office of offices) {
      if (office.category) set.add(office.category)
    }
    return ['all', ...Array.from(set)]
  }, [offices])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return offices.filter(office => {
      const matchesCategory = selectedCategory === 'all' || office.category === selectedCategory
      if (!matchesCategory) return false
      if (!q) return true

      return [
        office.name,
        office.nameNe ?? '',
        office.acronym ?? '',
        office.category,
        office.address,
        ...(office.services ?? []),
        office.description ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [offices, selectedCategory, query])

  const scopeLabel =
    scope === 'province'
      ? `${place} Province`
      : scope === 'district'
        ? `${place} District`
        : `${place}${districtName ? `, ${districtName}` : ''}`

  const directoryHref = useMemo(() => {
    if (scope === 'province') return `/agencies?province=${encodeURIComponent(place)}`
    if (scope === 'district') return `/agencies?district=${encodeURIComponent(place)}`
    if (scope === 'palika' && districtName) {
      return `/agencies?district=${encodeURIComponent(districtName)}&q=${encodeURIComponent(place)}`
    }
    return '/agencies'
  }, [scope, place, districtName])

  const visible = expanded ? filtered : offices.slice(0, PREVIEW_COUNT)
  const canExpand = offices.length > PREVIEW_COUNT

  const toggleExpanded = () => {
    if (expanded) {
      setQuery('')
      setSelectedCategory('all')
    }
    setExpanded(value => !value)
  }

  return (
    <>
      <section className="gov-agency-directory" aria-labelledby="gov-agency-title">
        <div className="section-heading gov-agency-head">
          <div>
            <h2 id="gov-agency-title">Government agencies</h2>
            <span className="muted">
              {loading
                ? 'Loading offices…'
                : `${offices.length.toLocaleString()} ${offices.length === 1 ? 'office' : 'offices'} in ${scopeLabel}`}
            </span>
          </div>
          <Link href={directoryHref} className="text-button">
            National directory <ArrowRight size={12} />
          </Link>
        </div>

        {expanded && (
          <div className="flex flex-wrap items-center gap-[.5rem] mt-[.7rem]">
            <label className="gov-agency-search">
              <Search size={14} aria-hidden="true" />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search office, acronym, or service…"
                aria-label="Filter government offices"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="agencies-search-clear"
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </label>
            {categories.length > 2 && (
              <div className="flex flex-wrap gap-[.3rem]">
                {categories.map(category => (
                  <button
                    key={category}
                    type="button"
                    className={`gov-agency-pill${selectedCategory === category ? ' is-active' : ''}`}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category === 'all' ? 'All' : categoryLabel(category)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="gov-agency-list" aria-busy="true">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="gov-agency-row" style={{ pointerEvents: 'none' }}>
                <span className="sk" style={{ width: 32, height: 32, borderRadius: 9, flexShrink: 0 }} />
                <span className="gov-agency-row-body" style={{ gap: '.3rem' }}>
                  <span className="sk" style={{ width: '78%', height: 12 }} />
                  <span className="sk" style={{ width: '48%', height: 9 }} />
                </span>
              </div>
            ))}
          </div>
        ) : unavailable && offices.length === 0 ? (
          <p className="gov-agency-state">The office directory is temporarily unavailable. Please try again later.</p>
        ) : visible.length ? (
          <div className="gov-agency-list">
            {visible.map(office => {
              const isShortHotline = Boolean(office.phone && /^\d{3,4}$/.test(office.phone.trim()))
              return (
                <button
                  key={office.id}
                  type="button"
                  className="gov-agency-row"
                  data-ag-cat={office.category}
                  onClick={() => setActiveAgency(office)}
                >
                  <span className="gov-agency-row-icon">
                    {CATEGORY_ICONS[office.category] ?? <Building2 size={15} />}
                  </span>
                  <span className="gov-agency-row-body">
                    <span className="gov-agency-row-title">
                      <strong>{office.name}</strong>
                    </span>
                    <span className="gov-agency-row-meta">
                      <small>
                        {office.acronym ? `${office.acronym} · ` : ''}
                        {office.categoryLabel || categoryLabel(office.category)}
                        {isShortHotline ? ` · ${office.phone}` : ''}
                      </small>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="gov-agency-state">
            {query || selectedCategory !== 'all'
              ? 'No offices match your search.'
              : 'No mapped offices for this area yet.'}
          </p>
        )}

        {canExpand && (
          <button type="button" className="gov-agency-more" onClick={toggleExpanded} aria-expanded={expanded}>
            {expanded ? 'Show fewer offices' : `Show all ${offices.length.toLocaleString()} offices`}
            <ChevronDown size={14} className={expanded ? 'is-open' : ''} aria-hidden="true" />
          </button>
        )}
      </section>

      <AgencyDetailModal agency={activeAgency} onClose={() => setActiveAgency(null)} />
    </>
  )
}
