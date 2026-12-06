'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Building2, ChevronDown, Search } from 'lucide-react'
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
          <Link href="/agencies" className="text-button">
            National directory <ArrowRight size={12} />
          </Link>
        </div>

        {expanded && (
          <div className="gov-agency-tools">
            <label className="gov-agency-search">
              <Search size={14} aria-hidden="true" />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search office or service…"
                aria-label="Filter government offices"
              />
            </label>
            {categories.length > 2 && (
              <div className="gov-agency-pills">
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
          <p className="gov-agency-state">Loading public offices…</p>
        ) : unavailable && offices.length === 0 ? (
          <p className="gov-agency-state">The office directory is temporarily unavailable. Please try again later.</p>
        ) : visible.length ? (
          <div className="gov-agency-list">
            {visible.map(office => (
              <button key={office.id} type="button" className="gov-agency-row" onClick={() => setActiveAgency(office)}>
                <span className="gov-agency-row-icon">
                  {CATEGORY_ICONS[office.category] ?? <Building2 size={15} />}
                </span>
                <span className="gov-agency-row-body">
                  <strong>{office.name}</strong>
                  <small>{office.categoryLabel || categoryLabel(office.category)}</small>
                </span>
              </button>
            ))}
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
