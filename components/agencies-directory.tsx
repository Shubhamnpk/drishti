'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowRight,
  Building2,
  ChevronRight,
  LayoutGrid,
  List,
  MapPin,
  Network,
  Phone,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FEDERAL_AGENCIES,
  generateDistrictAgencies,
  generatePalikaAgencies,
  generateProvincialAgencies,
  getAgencyStats,
  type AgencyLevel,
  type GovernmentAgency,
} from '@/lib/government-agencies'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import { AgencyDetailModal, CATEGORY_ICONS, LEVEL_LABELS } from './agency-detail-modal'

const QUICK_HINTS = [
  { label: 'DAO', query: 'dao' },
  { label: 'Police 100', query: 'police' },
  { label: 'Malpot', query: 'malpot' },
  { label: 'Courts', query: 'court' },
  { label: 'Passport', query: 'passport' },
  { label: 'Tax & PAN', query: 'tax' },
  { label: 'Hospitals', query: 'hospital' },
]

const PAGE_SIZE = 48

export function AgenciesDirectory() {
  const searchParams = useSearchParams()
  const stats = useMemo(() => getAgencyStats(), [])

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [selectedLevel, setSelectedLevel] = useState<AgencyLevel | 'all'>(() => {
    const lvl = searchParams.get('level')
    return lvl === 'federal' || lvl === 'provincial' || lvl === 'district' || lvl === 'palika' ? lvl : 'all'
  })
  const [selectedProvince, setSelectedProvince] = useState<string>(() => {
    const prov = searchParams.get('province')
    if (!prov) return 'all'
    const match = PROVINCES.find(p => p.name.toLowerCase() === prov.toLowerCase() || p.slug === prov.toLowerCase())
    return match ? match.name : 'all'
  })
  const [selectedDistrict, setSelectedDistrict] = useState<string>(() => {
    const dist = searchParams.get('district')
    if (!dist) return 'all'
    const match = DISTRICTS.find(d => d.name.toLowerCase() === dist.toLowerCase() || d.slug === dist.toLowerCase())
    return match ? match.name : 'all'
  })
  const [selectedPalika, setSelectedPalika] = useState<string>(() => searchParams.get('palika') ?? 'all')
  const [selectedCategory, setSelectedCategory] = useState<string>(() => searchParams.get('category') ?? 'all')
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards')
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE)
  const [activeAgency, setActiveAgency] = useState<GovernmentAgency | null>(null)

  useEffect(() => {
    const q = searchParams.get('q')
    const lvl = searchParams.get('level')
    const prov = searchParams.get('province')
    const dist = searchParams.get('district')
    const cat = searchParams.get('category')

    if (q !== null) setQuery(q)
    if (lvl === 'federal' || lvl === 'provincial' || lvl === 'district' || lvl === 'palika' || lvl === 'all') {
      setSelectedLevel(lvl)
    }
    if (prov) {
      const match = PROVINCES.find(p => p.name.toLowerCase() === prov.toLowerCase() || p.slug === prov.toLowerCase())
      if (match) setSelectedProvince(match.name)
    }
    if (dist) {
      const match = DISTRICTS.find(d => d.name.toLowerCase() === dist.toLowerCase() || d.slug === dist.toLowerCase())
      if (match) setSelectedDistrict(match.name)
    }
    if (cat) setSelectedCategory(cat)
  }, [searchParams])

  const availableDistricts = useMemo(() => {
    if (selectedProvince === 'all') return DISTRICTS
    return DISTRICTS.filter(d => d.province === selectedProvince)
  }, [selectedProvince])

  const availablePalikas = useMemo(() => {
    if (selectedDistrict === 'all') return []
    return LOCAL_UNITS.filter(u => u.district === selectedDistrict)
  }, [selectedDistrict])

  const geoPool = useMemo(() => {
    const federal: GovernmentAgency[] = []
    const provincial: GovernmentAgency[] = []
    const district: GovernmentAgency[] = []
    const palika: GovernmentAgency[] = []

    for (const ag of FEDERAL_AGENCIES) {
      if (selectedProvince !== 'all' && ag.province !== selectedProvince) continue
      if (selectedDistrict !== 'all' && ag.district !== selectedDistrict) continue
      if (selectedPalika !== 'all' && ag.palika !== selectedPalika) continue
      federal.push(ag)
    }

    const provinces =
      selectedDistrict !== 'all'
        ? PROVINCES.filter(p => {
            const dist = DISTRICTS.find(d => d.name === selectedDistrict)
            return dist ? p.name === dist.province : false
          })
        : selectedProvince === 'all'
          ? PROVINCES
          : PROVINCES.filter(p => p.name === selectedProvince)

    for (const prov of provinces) {
      for (const ag of generateProvincialAgencies(prov.name)) {
        if (selectedDistrict !== 'all' && ag.district !== selectedDistrict) continue
        if (selectedPalika !== 'all' && ag.palika !== selectedPalika) continue
        provincial.push(ag)
      }
    }

    let districts = DISTRICTS
    if (selectedDistrict !== 'all') {
      districts = DISTRICTS.filter(d => d.name === selectedDistrict)
    } else if (selectedProvince !== 'all') {
      districts = DISTRICTS.filter(d => d.province === selectedProvince)
    }
    for (const dist of districts) {
      if (selectedPalika === 'all') {
        district.push(...generateDistrictAgencies(dist))
      }
    }

    let palikas = LOCAL_UNITS
    if (selectedPalika !== 'all' && selectedDistrict !== 'all') {
      palikas = LOCAL_UNITS.filter(u => u.district === selectedDistrict && u.name === selectedPalika)
    } else if (selectedDistrict !== 'all') {
      palikas = LOCAL_UNITS.filter(u => u.district === selectedDistrict)
    } else if (selectedProvince !== 'all') {
      palikas = LOCAL_UNITS.filter(u => u.province === selectedProvince)
    }
    for (const unit of palikas) {
      palika.push(...generatePalikaAgencies(unit))
    }

    return { federal, provincial, district, palika }
  }, [selectedProvince, selectedDistrict, selectedPalika])

  const levelPool = useMemo(() => {
    if (selectedLevel === 'federal') return geoPool.federal
    if (selectedLevel === 'provincial') return geoPool.provincial
    if (selectedLevel === 'district') return geoPool.district
    if (selectedLevel === 'palika') return geoPool.palika
    return [...geoPool.federal, ...geoPool.provincial, ...geoPool.district, ...geoPool.palika]
  }, [geoPool, selectedLevel])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const terms = q ? q.split(/\s+/).filter(Boolean) : []

    return levelPool.filter(agency => {
      if (selectedCategory !== 'all' && agency.category !== selectedCategory) return false
      if (terms.length === 0) return true

      const haystack = [
        agency.name,
        agency.nameNe,
        agency.acronym ?? '',
        agency.category,
        agency.categoryLabel,
        agency.level,
        agency.province ?? '',
        agency.district ?? '',
        agency.palika ?? '',
        agency.address,
        agency.phone ?? '',
        ...(agency.services ?? []),
        agency.description,
      ]
        .join(' ')
        .toLowerCase()

      return terms.every(term => haystack.includes(term))
    })
  }, [levelPool, query, selectedCategory])

  const displayed = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount])

  const resetFilters = () => {
    setQuery('')
    setSelectedLevel('all')
    setSelectedProvince('all')
    setSelectedDistrict('all')
    setSelectedPalika('all')
    setSelectedCategory('all')
    setVisibleCount(PAGE_SIZE)
  }

  const hasActiveFilters =
    query !== '' ||
    selectedLevel !== 'all' ||
    selectedProvince !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedPalika !== 'all' ||
    selectedCategory !== 'all'

  const totalGeo =
    geoPool.federal.length + geoPool.provincial.length + geoPool.district.length + geoPool.palika.length

  const tiers: Array<{ key: AgencyLevel | 'all'; label: string; count: number }> = [
    { key: 'all', label: 'All', count: totalGeo },
    { key: 'federal', label: 'Federal', count: geoPool.federal.length },
    { key: 'provincial', label: 'Provincial', count: geoPool.provincial.length },
    { key: 'district', label: 'District', count: geoPool.district.length },
    { key: 'palika', label: 'Local', count: geoPool.palika.length },
  ]

  return (
    <>
      <div className="content-wrap agencies-page">
        {/* Minimal Breadcrumbs */}
        <nav className="place-crumbs" aria-label="Breadcrumb" style={{ marginBottom: '.65rem' }}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/leadership">Government</Link>
          <span>/</span>
          <strong>Agencies</strong>
        </nav>

        {/* Clean Editorial Header */}
        <header className="agencies-hero">
          <div className="min-w-0 max-w-[680px]">
            <p className="eyebrow">PUBLIC OFFICES · NEPAL</p>
            <h1>Government Agencies</h1>
            <p className="[margin:.38rem_0_0] text-text-secondary text-[.92rem]">
              नेपाल सरकारका मन्त्रालय, विभाग, संवैधानिक निकाय, जिल्ला प्रशासन तथा स्थानीय सरकारहरू
            </p>
            <div className="agencies-hero-stats">
              <span><strong>{stats.totalFederal}</strong> federal bodies</span>
              <span>·</span>
              <span><strong>{stats.totalProvinces}</strong> provinces</span>
              <span>·</span>
              <span><strong>{stats.totalDistricts}</strong> districts</span>
              <span>·</span>
              <span><strong>{stats.totalPalikas.toLocaleString()}</strong> local units</span>
            </div>
          </div>

          <Link href="/leadership/organogram" className="agencies-hero-link">
            <Network size={14} /> State organogram <ArrowRight size={12} />
          </Link>
        </header>

        {/* Segmented Level Tabs + View Switch */}
        <div className="flex items-center justify-between flex-wrap gap-[.65rem] mb-[.9rem]">
          <div className="agencies-segmented" role="tablist" aria-label="Government tier">
            {tiers.map(tier => {
              const active = selectedLevel === tier.key
              return (
                <button
                  key={tier.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`agencies-seg-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedLevel(tier.key)
                    setVisibleCount(PAGE_SIZE)
                  }}
                >
                  {tier.label} <span>{tier.count.toLocaleString()}</span>
                </button>
              )
            })}
          </div>

          <div className="agencies-view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'cards' ? 'is-active' : ''}
              onClick={() => setViewMode('cards')}
              title="Card view"
            >
              <LayoutGrid size={13} /> Cards
            </button>
            <button
              type="button"
              className={viewMode === 'compact' ? 'is-active' : ''}
              onClick={() => setViewMode('compact')}
              title="List view"
            >
              <List size={13} /> List
            </button>
          </div>
        </div>

        {/* Unified Search & Inline Filters */}
        <section className="[border:1px_solid_var(--border-light)] rounded-[16px] bg-elevated [box-shadow:var(--shadow-sm)] mb-[1.15rem] overflow-hidden" aria-label="Search and filter">
          <label className="agencies-search-bar">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search government agencies</span>
            <input
              value={query}
              onChange={e => {
                setQuery(e.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              placeholder="Search office, acronym (DAO, NRB, MoF), citizen service, or place…"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setVisibleCount(PAGE_SIZE)
                }}
                className="agencies-search-clear"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center [gap:.5rem_.85rem] [padding:.62rem_1.05rem] [border-top:1px_solid_var(--border-light)] [background:color-mix(in_srgb,_var(--bg-sunken)_55%,_var(--bg-elevated))]">
            <div className="agencies-inline-select">
              <label htmlFor="agency-province-select">Province</label>
              <select
                id="agency-province-select"
                value={selectedProvince}
                onChange={e => {
                  setSelectedProvince(e.target.value)
                  setSelectedDistrict('all')
                  setSelectedPalika('all')
                  setVisibleCount(PAGE_SIZE)
                }}
              >
                <option value="all">All 7</option>
                {PROVINCES.map(p => (
                  <option key={p.slug} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="agencies-inline-select">
              <label htmlFor="agency-district-select">District</label>
              <select
                id="agency-district-select"
                value={selectedDistrict}
                onChange={e => {
                  const next = e.target.value
                  setSelectedDistrict(next)
                  setSelectedPalika('all')
                  if (next !== 'all') {
                    const match = DISTRICTS.find(d => d.name === next)
                    if (match) setSelectedProvince(match.province)
                  }
                  setVisibleCount(PAGE_SIZE)
                }}
              >
                <option value="all">
                  {selectedProvince === 'all' ? 'All 77' : `All in ${selectedProvince}`}
                </option>
                {availableDistricts.map(d => (
                  <option key={d.slug} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedDistrict !== 'all' && (
              <div className="agencies-inline-select">
                <label htmlFor="agency-palika-select">Local unit</label>
                <select
                  id="agency-palika-select"
                  value={selectedPalika}
                  onChange={e => {
                    setSelectedPalika(e.target.value)
                    setVisibleCount(PAGE_SIZE)
                  }}
                >
                  <option value="all">All ({availablePalikas.length})</option>
                  {availablePalikas.map(u => (
                    <option key={u.slug} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="agencies-inline-select">
              <label htmlFor="agency-sector-select">Sector</label>
              <select
                id="agency-sector-select"
                value={selectedCategory}
                onChange={e => {
                  setSelectedCategory(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
              >
                <option value="all">All sectors</option>
                {CATEGORY_ORDER.map(cat => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Quiet Quick Hints */}
        <div className="flex flex-wrap items-center [gap:.25rem_.65rem] mb-[1rem] text-[.71rem] text-text-tertiary">
          <span>Quick:</span>
          {QUICK_HINTS.map((item, idx) => {
            const active = query.trim().toLowerCase() === item.query
            return (
              <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '.65rem' }}>
                {idx > 0 && <span style={{ opacity: 0.35 }}>·</span>}
                <button
                  type="button"
                  className={`agencies-hint-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setQuery(active ? '' : item.query)
                    setVisibleCount(PAGE_SIZE)
                  }}
                >
                  {item.label}
                </button>
              </span>
            )
          })}
        </div>

        {/* Quiet Results Line */}
        <div className="agencies-results-bar">
          <span>
            Showing <strong>{displayed.length.toLocaleString()}</strong> of{' '}
            <strong>{filtered.length.toLocaleString()}</strong>{' '}
            {filtered.length === 1 ? 'office' : 'offices'}
          </span>

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="agencies-reset-link">
              <RotateCcw size={12} /> Reset filters
            </button>
          )}
        </div>

        {/* Results */}
        {displayed.length > 0 ? (
          <>
            {viewMode === 'cards' ? (
              <div className="agencies-grid">
                {displayed.map(agency => {
                  const isHotline = Boolean(agency.phone && /^\d{3,4}$/.test(agency.phone.trim()))

                  return (
                    <button
                      key={agency.id}
                      type="button"
                      className="agency-card"
                      data-ag-cat={agency.category}
                      onClick={() => setActiveAgency(agency)}
                    >
                      <div className="flex items-center gap-[.65rem] min-w-0">
                        <div className="agency-card-icon">
                          {CATEGORY_ICONS[agency.category] ?? <Building2 size={18} />}
                        </div>
                        <div className="agency-card-kicker">
                          <span>{LEVEL_LABELS[agency.level] ?? agency.level}</span>
                        </div>
                        {agency.acronym && (
                          <span className="shrink-0 [padding:.1rem_.38rem] rounded-[5px] bg-sunken text-text-secondary text-[.6rem] font-[750] tracking-[.04em]">{agency.acronym}</span>
                        )}
                      </div>

                      <div>
                        <h3 className="line-clamp-2 m-0 text-[.92rem] font-[650] leading-[1.35] tracking-[-.01em] text-text">{agency.name}</h3>
                        {agency.nameNe && agency.nameNe !== agency.name && (
                          <p className="truncate [margin:.2rem_0_0] text-[.72rem] text-text-secondary">{agency.nameNe}</p>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-[.5rem] text-[.7rem] text-text-tertiary">
                        <span className="agency-card-loc">
                          <MapPin size={12} style={{ flexShrink: 0 }} />
                          <span>{agency.address}</span>
                        </span>
                        {isHotline ? (
                          <span className="shrink-0 inline-flex items-center gap-[.2rem] text-[.64rem] font-bold text-[var(--ag-c,_var(--accent))]">
                            <Phone size={10} /> {agency.phone}
                          </span>
                        ) : (
                          <ChevronRight size={14} className="agency-card-arrow" />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col [border:1px_solid_var(--border-light)] rounded-[14px] bg-elevated overflow-hidden [box-shadow:var(--shadow-sm)]">
                {displayed.map(agency => (
                  <button
                    key={agency.id}
                    type="button"
                    className="agency-compact-row"
                    data-ag-cat={agency.category}
                    onClick={() => setActiveAgency(agency)}
                  >
                    <div className="gov-agency-row-icon">
                      {CATEGORY_ICONS[agency.category] ?? <Building2 size={15} />}
                    </div>

                    <div className="agency-compact-main">
                      <strong>{agency.name}</strong>
                      {agency.nameNe && agency.nameNe !== agency.name && <small>{agency.nameNe}</small>}
                    </div>

                    <span className="agency-compact-loc">{agency.address}</span>

                    <span className="agency-compact-meta">
                      {agency.acronym ? `${LEVEL_LABELS[agency.level]} · ${agency.acronym}` : LEVEL_LABELS[agency.level]}
                    </span>

                    <ChevronRight size={15} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            )}

            {visibleCount < filtered.length && (
              <div className="flex justify-center gap-[.6rem] flex-wrap mt-[1.75rem]">
                <button
                  type="button"
                  onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                  className="agencies-load-btn"
                >
                  Show more ({(filtered.length - visibleCount).toLocaleString()} remaining)
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="panel" style={{ padding: '3rem 1.25rem', textAlign: 'center' }}>
            <Building2
              size={30}
              style={{ margin: '0 auto .65rem', color: 'var(--text-tertiary)', display: 'block' }}
            />
            <h3 style={{ fontSize: '1rem', margin: '0 0 .3rem' }}>No matching offices</h3>
            <p className="muted" style={{ margin: '0 0 1rem', fontSize: '.78rem' }}>
              Try another keyword or clear your active filters.
            </p>
            <button type="button" onClick={resetFilters} className="agencies-load-btn">
              Clear filters
            </button>
          </div>
        )}
      </div>

      <AgencyDetailModal agency={activeAgency} onClose={() => setActiveAgency(null)} />
    </>
  )
}
