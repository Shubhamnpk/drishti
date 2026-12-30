'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLanguage } from '@/components/language-provider'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { agencyLevelMessage, agencyCategoryMessage, tierName, agencyQuickMessage } from '@/lib/i18n-agencies'
import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'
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
  const { t, locale } = useLanguage()
  const num = (value:number) => localizeDigits(value.toLocaleString(),locale)
  const provinceLabel = (name:string) => locale==='ne' ? provinceNameNe(name)??name : name
  const districtLabel = (name:string) => locale==='ne' ? districtNameNe(name)??name : name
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
    const q = normalizeNepaliDigits(query.normalize('NFKC')).trim().toLowerCase()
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
        agencyCategoryMessage(agency.category).ne,
        agency.province ? provinceNameNe(agency.province) ?? '' : '',
        agency.district ? districtNameNe(agency.district) ?? '' : '',
        agency.district && agency.palika ? palikaNameNe(agency.district,agency.palika) ?? '' : '',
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
        .normalize('NFKC').toLowerCase()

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
        <nav className="place-crumbs" aria-label={t({en:"Breadcrumb",ne:"नेभिगेसन मार्ग"})} style={{ marginBottom: '.65rem' }}>
          <Link href="/">{t({en:"Home",ne:"गृहपृष्ठ"})}</Link>
          <span>/</span>
          <Link href="/leadership">{t({en:"Government",ne:"सरकार"})}</Link>
          <span>/</span>
          <strong>{t({en:"Agencies",ne:"सरकारी निकाय"})}</strong>
        </nav>

        {/* Clean Editorial Header */}
        <header className="agencies-hero">
          <div className="min-w-0 max-w-[680px]">
            <p className="eyebrow">{t({en:"PUBLIC OFFICES · NEPAL",ne:"सार्वजनिक कार्यालय · नेपाल"})}</p>
            <h1>{t({en:"Government Agencies",ne:"सरकारी निकायहरू"})}</h1>
            <p className="[margin:.38rem_0_0] text-text-secondary text-type-copy">
              नेपाल सरकारका मन्त्रालय, विभाग, संवैधानिक निकाय, जिल्ला प्रशासन तथा स्थानीय सरकारहरू
            </p>
            <div className="agencies-hero-stats">
              <span><strong>{localizeDigits(stats.totalFederal,locale)}</strong> {t({en:"federal bodies",ne:"संघीय निकाय"})}</span>
              <span>·</span>
              <span><strong>{localizeDigits(stats.totalProvinces,locale)}</strong> {t({en:"provinces",ne:"प्रदेश"})}</span>
              <span>·</span>
              <span><strong>{localizeDigits(stats.totalDistricts,locale)}</strong> {t({en:"districts",ne:"जिल्ला"})}</span>
              <span>·</span>
              <span><strong>{localizeDigits(stats.totalPalikas.toLocaleString(),locale)}</strong> {t({en:"local units",ne:"स्थानीय तह"})}</span>
            </div>
          </div>

          <Link href="/leadership/organogram" className="agencies-hero-link">
            <Network size={14} /> {t({en:"State organogram",ne:"राज्यको संगठन संरचना"})} <ArrowRight size={12} />
          </Link>
        </header>

        {/* Segmented Level Tabs + View Switch */}
        <div className="flex items-center justify-between flex-wrap gap-[.65rem] mb-[.9rem]">
          <div className="agencies-segmented" role="tablist" aria-label={t({en:"Government tier",ne:"सरकारको तह"})}>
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
                  {t(tierName(tier.key,tier.label))} <span>{num(tier.count)}</span>
                </button>
              )
            })}
          </div>

          <div className="agencies-view-toggle" role="group" aria-label={t({en:"View mode",ne:"दृश्य प्रकार"})}>
            <button
              type="button"
              className={viewMode === 'cards' ? 'is-active' : ''}
              onClick={() => setViewMode('cards')}
              title={t({en:"Card view",ne:"कार्ड दृश्य"})}
            >
              <LayoutGrid size={13} /> {t({en:"Cards",ne:"कार्ड"})}
            </button>
            <button
              type="button"
              className={viewMode === 'compact' ? 'is-active' : ''}
              onClick={() => setViewMode('compact')}
              title={t({en:"List view",ne:"सूची दृश्य"})}
            >
              <List size={13} /> {t({en:"List",ne:"सूची"})}
            </button>
          </div>
        </div>

        {/* Unified Search & Inline Filters */}
        <SearchFilterBar
          layout="directory"
          query={query}
          onQueryChange={value => { setQuery(value); setVisibleCount(PAGE_SIZE) }}
          searchLabel={t({ en: 'Search government agencies', ne: 'सरकारी निकाय खोज्नुहोस्' })}
          placeholder={t({ en: 'Search office, acronym (DAO, NRB, MoF), citizen service, or place…', ne: 'कार्यालय, संक्षिप्त नाम, नागरिक सेवा वा स्थान खोज्नुहोस्…' })}
          filters={[
            {
              id: 'agency-province-select',
              label: t({ en: 'Province', ne: 'प्रदेश' }),
              value: selectedProvince,
              options: [
                { value: 'all', label: t({ en: 'All 7', ne: 'सबै ७' }) },
                ...PROVINCES.map(p => ({ value: p.name, label: provinceLabel(p.name) })),
              ],
              onChange: (value: string) => {
                setSelectedProvince(value)
                setSelectedDistrict('all')
                setSelectedPalika('all')
                setVisibleCount(PAGE_SIZE)
              },
            },
            {
              id: 'agency-district-select',
              label: t({ en: 'District', ne: 'जिल्ला' }),
              value: selectedDistrict,
              options: [
                {
                  value: 'all',
                  label: selectedProvince === 'all'
                    ? t({ en: 'All 77', ne: 'सबै ७७' })
                    : t({ en: 'All in {name}', ne: '{name} का सबै' }, { name: provinceLabel(selectedProvince) }),
                },
                ...availableDistricts.map(d => ({ value: d.name, label: districtLabel(d.name) })),
              ],
              onChange: (value: string) => {
                setSelectedDistrict(value)
                setSelectedPalika('all')
                if (value !== 'all') {
                  const match = DISTRICTS.find(d => d.name === value)
                  if (match) setSelectedProvince(match.province)
                }
                setVisibleCount(PAGE_SIZE)
              },
            },
            ...(selectedDistrict !== 'all' ? [{
              id: 'agency-palika-select',
              label: t({ en: 'Local unit', ne: 'स्थानीय तह' }),
              value: selectedPalika,
              options: [
                { value: 'all', label: t({ en: 'All ({count})', ne: 'सबै ({count})' }, { count: num(availablePalikas.length) }) },
                ...availablePalikas.map(u => ({ value: u.name, label: locale === 'ne' ? palikaNameNe(u.district, u.name) ?? u.name : u.name })),
              ],
              onChange: (value: string) => {
                setSelectedPalika(value)
                setVisibleCount(PAGE_SIZE)
              },
            }] : []),
            {
              id: 'agency-sector-select',
              label: t({ en: 'Sector', ne: 'क्षेत्र' }),
              value: selectedCategory,
              options: [
                { value: 'all', label: t({ en: 'All sectors', ne: 'सबै क्षेत्र' }) },
                ...CATEGORY_ORDER.map(cat => ({ value: cat, label: t(agencyCategoryMessage(cat)) })),
              ],
              onChange: (value: string) => {
                setSelectedCategory(value)
                setVisibleCount(PAGE_SIZE)
              },
            },
          ]}
        />


        {/* Quiet Quick Hints */}
        <div className="flex flex-wrap items-center [gap:.25rem_.65rem] mb-[1rem] text-type-label text-text-tertiary">
          <span>{t({en:"Quick:",ne:"छिटो खोजी:"})}</span>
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
                  {t(agencyQuickMessage(item.label))}
                </button>
              </span>
            )
          })}
        </div>

        {/* Quiet Results Line */}
        <div className="agencies-results-bar">
          <span>
            {t({en:'Showing {shown} of {total} {unit}',ne:'{total} मध्ये {shown} कार्यालय देखाइएको छ'},{shown:num(displayed.length),total:num(filtered.length),unit:filtered.length===1?'office':'offices'})}
          </span>

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="agencies-reset-link">
              <RotateCcw size={12} /> {t({en:"Reset filters",ne:"फिल्टर रिसेट गर्नुहोस्"})}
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
                          <span>{t(agencyLevelMessage(agency.level))}</span>
                        </div>
                        {agency.acronym && (
                          <span className="shrink-0 [padding:.1rem_.38rem] rounded-[5px] bg-sunken text-text-secondary text-type-caption font-[750] tracking-[.04em]">{agency.acronym}</span>
                        )}
                      </div>

                      <div>
                        <h3 className="line-clamp-2 m-0 text-type-copy font-[650] leading-[1.35] tracking-[-.01em] text-text">{locale==='ne' ? agency.nameNe||agency.name : agency.name}</h3>
                        {agency.nameNe && agency.nameNe !== agency.name && (
                          <p className="truncate [margin:.2rem_0_0] text-type-label text-text-secondary">{locale==='ne' ? agency.name : agency.nameNe}</p>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-[.5rem] text-type-label text-text-tertiary">
                        <span className="agency-card-loc">
                          <MapPin size={12} style={{ flexShrink: 0 }} />
                          <span>{agency.address}</span>
                        </span>
                        {isHotline ? (
                          <span className="shrink-0 inline-flex items-center gap-[.2rem] text-type-caption font-bold text-[var(--ag-c,_var(--accent))]">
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
                      <strong>{locale==='ne' ? agency.nameNe||agency.name : agency.name}</strong>
                      {agency.nameNe && agency.nameNe !== agency.name && <small>{locale==='ne' ? agency.name : agency.nameNe}</small>}
                    </div>

                    <span className="agency-compact-loc">{agency.address}</span>

                    <span className="agency-compact-meta">
                      {agency.acronym ? `${t(agencyLevelMessage(agency.level))} · ${agency.acronym}` : t(agencyLevelMessage(agency.level))}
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
                  {t({en:'Show more ({count} remaining)',ne:'थप देखाउनुहोस् ({count} बाँकी)'},{count:num(filtered.length-visibleCount)})}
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
            <h3 style={{ fontSize: 'var(--type-body)', margin: '0 0 .3rem' }}>{t({en:"No matching offices",ne:"मेल खाने कार्यालय छैनन्"})}</h3>
            <p className="muted" style={{ margin: '0 0 1rem', fontSize: 'var(--type-support)' }}>
              {t({en:'Try another keyword or clear your active filters.',ne:'अर्को शब्द खोज्नुहोस् वा सक्रिय फिल्टर हटाउनुहोस्।'})}
            </p>
            <button type="button" onClick={resetFilters} className="agencies-load-btn">
              {t({en:'Clear filters',ne:'फिल्टर हटाउनुहोस्'})}
            </button>
          </div>
        )}
      </div>

      <AgencyDetailModal agency={activeAgency} onClose={() => setActiveAgency(null)} />
    </>
  )
}
