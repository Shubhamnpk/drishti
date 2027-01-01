'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { FolderKanban, Eye, ChevronRight, Map, X, CalendarDays } from 'lucide-react'
import dynamic from 'next/dynamic'
import { StatusBadge } from '@/components/shared'
import { DetailDrawer } from '@/components/detail-drawer'
import { DistrictDrilldown } from '@/components/district-drilldown'
import { projects, slugify, parseBudgetCr, utilizationPct, PROVINCES, PROJECT_FX_NOTE, PROJECT_FX_SOURCE } from '@/lib/data'
import { matchDistricts, projectMatchesProvince } from '@/lib/geo'
import { fetchWbProjectCount } from '@/lib/api'
import { formatNpr, formatNprText } from '@/lib/currency'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { useLanguage, LocalizedText } from '@/components/language-provider'
import { formatLocaleNumber, localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { statusMessage, categoryMessage, provinceMessage, sortMessage } from '@/lib/i18n-projects'
import { paginateProjects } from '@/lib/projects/pagination'

const NepalMapReal = dynamic(() => import('@/components/nepal-map-real').then(m => m.NepalMapReal), {
  ssr: false,
  loading: () => <div className="bg-sunken border border-line-light rounded-lg text-tertiary" style={{ padding: '2rem', textAlign: 'center', fontSize: 'var(--type-support)' }}><LocalizedText message={{en:'Loading map…',ne:'नक्सा लोड हुँदैछ…'}} /></div>,
})
import type { Project } from '@/lib/types'

const STATUS_FILTERS = ['All', 'Completed', 'On track', 'At risk', 'Delayed'] as const
const CATEGORY_FILTERS = ['All', 'Hydropower', 'Power', 'Highway', 'Airport', 'Irrigation', 'Water', 'Heritage', 'Sports', 'Rail', 'Conservation'] as const
const SORTS = ['Newest', 'Budget: high to low', 'Budget: low to high', 'Progress: high to low', 'Progress: low to high', 'Name A-Z'] as const

export default function ProjectsPage() {
  const { t, locale } = useLanguage()
  const num = (value: number) => locale === 'en' ? String(value) : formatLocaleNumber(value, locale)
  const searchQuery = (value: string) => normalizeNepaliDigits(value.normalize('NFKC')).trim().toLowerCase()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('All')
  const [catFilter, setCatFilter] = useState<(typeof CATEGORY_FILTERS)[number]>('All')
  const [provinceFilter, setProvinceFilter] = useState<string>('All')
  const [districtFilter, setDistrictFilter] = useState<string | null>(null)
  const [showMap, setShowMap] = useState(false)
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Newest')
  const [selected, setSelected] = useState<Project | null>(null)
  const [wbCount, setWbCount] = useState<number | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const provinceParam = params.get('province')
    const districtParam = params.get('district')
    const statusParam = params.get('status')
    if (provinceParam && (provinceParam === 'National' || (PROVINCES as readonly string[]).includes(provinceParam))) {
      setProvinceFilter(provinceParam)
    }
    if (districtParam) setDistrictFilter(districtParam)
    if (statusParam && (STATUS_FILTERS as readonly string[]).includes(statusParam)) {
      setStatusFilter(statusParam as (typeof STATUS_FILTERS)[number])
    }

    let cancelled = false
    fetchWbProjectCount().then(n => { if (!cancelled && n > 0) setWbCount(n) }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  const selectProvince = (p: string) => {
    setPage(1)
    setProvinceFilter(p)
    setDistrictFilter(null)
  }

  const provinceCounts = useMemo(() => {
    const c: Record<string, number> = { National: projects.filter(p => p.province === 'National').length }
    for (const pr of ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] as const) {
      c[pr] = projects.filter(p => projectMatchesProvince(p, pr)).length
    }
    return c
  }, [])

  const filtered = useMemo(() => {
    let out = projects.filter(
      x =>
        (statusFilter === 'All' || x.status === statusFilter) &&
        (catFilter === 'All' || x.category === catFilter) &&
        projectMatchesProvince(x, provinceFilter) &&
        (districtFilter == null || matchDistricts(`${x.name} ${x.location} ${x.ministry}`).includes(districtFilter)) &&
        searchQuery(`${x.name} ${x.ministry} ${x.location} ${x.category} ${categoryMessage(x.category).ne} ${provinceMessage(x.province ?? '').ne} ${statusMessage(x.status).ne}`).includes(searchQuery(query))
    )
    if (sort === 'Newest') {
      // Latest first means most recently updated, by the `updated` date on each card.
      // Two projects only carry a fiscal year ("FY 2082/83"), which has no day to parse,
      // so they sort as time 0 and sink to the end instead of pretending to be fresh.
      out = [...out].sort((a, b) => (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0))
    } else if (sort === 'Budget: high to low' || sort === 'Budget: low to high') {
      out = [...out].sort((a, b) => {
        const av = parseBudgetCr(a.budget) ?? -1
        const bv = parseBudgetCr(b.budget) ?? -1
        return sort === 'Budget: high to low' ? bv - av : av - bv
      })
    } else if (sort === 'Progress: high to low' || sort === 'Progress: low to high') {
      out = [...out].sort((a, b) => {
        const av = a.progress ?? -1
        const bv = b.progress ?? -1
        return sort === 'Progress: high to low' ? bv - av : av - bv
      })
    } else if (sort === 'Name A-Z') {
      out = [...out].sort((a, b) => a.name.localeCompare(b.name))
    }
    return out
  }, [query, statusFilter, catFilter, provinceFilter, districtFilter, sort])

  const { page: currentPage, totalPages, visible: visibleProjects, start: pageStart, end: pageEnd } = paginateProjects(filtered, page)
  const goToPage = (target: number) => {
    setPage(target)
    requestAnimationFrame(() => document.getElementById('project-results')?.scrollIntoView({ block: 'start' }))
  }

  const isConcreteProvince = (PROVINCES as readonly string[]).includes(provinceFilter)
  const provinceItems = useMemo(
    () => projects.filter(x => projectMatchesProvince(x, provinceFilter)),
    [provinceFilter]
  )

  const counts = {
    total: projects.length,
    onTrack: projects.filter(p => p.status === 'On track').length,
    atRisk: projects.filter(p => p.status === 'At risk').length,
    delayed: projects.filter(p => p.status === 'Delayed').length,
    completed: projects.filter(p => p.status === 'Completed').length,
  }
  const valuedProjects = projects.filter(project => parseBudgetCr(project.budget) != null)
  const totalProjectValuation = valuedProjects.reduce((total, project) => total + (parseBudgetCr(project.budget) ?? 0), 0) * 1e7
  const hasActiveFilters = Boolean(query.trim()) || statusFilter !== 'All' || catFilter !== 'All' || provinceFilter !== 'All' || districtFilter != null

  return (
    <div className="content-wrap">
      {/* ── Hero ── */}
      <header className="projects-header">
        <div><p className="eyebrow">{t({en:"PUBLIC INFRASTRUCTURE · NEPAL",ne:"सार्वजनिक पूर्वाधार · नेपाल"})}</p><h1>{t({en:"National projects",ne:"राष्ट्रिय आयोजना"})}</h1><p className="projects-intro">{t({en:"Follow major public works, their reported progress, budgets and latest evidence.",ne:"प्रमुख सार्वजनिक आयोजना, प्रतिवेदित प्रगति, बजेट र पछिल्ला प्रमाणहरू हेर्नुहोस्।"})}</p></div>
        <Link href="/map" className="projects-map-link"><Map size={16} /> {t({en:'Open national map',ne:'राष्ट्रिय नक्सा खोल्नुहोस्'})} <ChevronRight size={15} /></Link>
      </header>
      <section className="projects-summary project-portfolio-summary" aria-label={t({en:"Portfolio summary",ne:"आयोजनाहरूको सारांश"})}>
        <div><span>{t({en:"Projects tracked",ne:"अनुगमन गरिएका आयोजना"})}</span><strong>{num(counts.total)}</strong><small>{wbCount ? t({en:'+ {count} World Bank projects',ne:'+ {count} विश्व बैंकका आयोजना'}, {count:num(wbCount)}) : t({en:'National portfolio',ne:'राष्ट्रिय आयोजना समूह'})}</small></div>
        <div><span>{t({en:"Total project valuation",ne:"आयोजनाको कुल लागत"})}</span><strong>{localizeDigits(formatNpr(totalProjectValuation), locale)}</strong><small>{t({en:'{count} projects · estimates and approved costs',ne:'{count} आयोजना · अनुमानित र स्वीकृत लागत'}, {count:num(valuedProjects.length)})}</small></div>
        <div><span>{t({en:"On track",ne:"लक्ष्यअनुसार"})}</span><strong>{num(counts.onTrack)}</strong><small>{t({en:"Current status",ne:"हालको स्थिति"})}</small></div>
        <div><span>{t({en:"Need attention",ne:"ध्यान दिनुपर्ने"})}</span><strong>{num(counts.atRisk + counts.delayed)}</strong><small>{t({en:'{risk} at risk · {delayed} delayed',ne:'{risk} जोखिममा · {delayed} ढिलाइ'}, {risk:num(counts.atRisk),delayed:num(counts.delayed)})}</small></div>
        <div><span>{t({en:"Completed",ne:"सम्पन्न"})}</span><strong>{num(counts.completed)}</strong><small>{t({en:"Reported complete",ne:"सम्पन्न भएको प्रतिवेदन"})}</small></div>
      </section>
      <section id="tracker" className="projects-tracker" style={{ scrollMarginTop: 80 }}>
        <div className="section-heading"><div><p className="eyebrow">{t({en:"PROJECT DIRECTORY",ne:"आयोजना निर्देशिका"})}</p><h2>{t({en:"Explore the portfolio",ne:"आयोजनाहरू अन्वेषण गर्नुहोस्"})}</h2></div><span className="projects-result-count" aria-live="polite">{t({en:'{shown} of {total} projects match',ne:'{total} मध्ये {shown} आयोजना मिल्छन्'}, {shown:num(filtered.length),total:num(projects.length)})}</span></div>
        <details className="projects-data-note">
          <summary>{t({en:"About project data and reporting dates",ne:"आयोजना तथ्याङ्क र प्रतिवेदन मितिबारे"})}</summary>
          <p>{t({en:'National Pride figures use the NPC cumulative progress report through FY 2082/83; other projects may use different reporting dates.',ne:'राष्ट्रिय गौरवका आयोजनाका तथ्याङ्क राष्ट्रिय योजना आयोगको आ.व. २०८२/८३ सम्मको सञ्चित प्रगति प्रतिवेदनबाट लिइएका हुन्; अन्य आयोजनाका प्रतिवेदन मिति फरक हुन सक्छन्।'})} {PROJECT_FX_NOTE} <a href={PROJECT_FX_SOURCE} target="_blank" rel="noreferrer">{t({en:"Rate source",ne:"विनिमय दरको स्रोत"})}</a></p>
          <p><Link href="/blog/nepal-infrastructure-project-progress">{t({en:"How to read physical and financial progress",ne:"भौतिक र वित्तीय प्रगति कसरी बुझ्ने"})}</Link></p>
        </details>
        <SearchFilterBar
          className="projects-toolbar"
          query={query}
          onQueryChange={value => { setQuery(value); setPage(1) }}
          placeholder={t({en:"Search project, agency, location or sector",ne:"आयोजना, निकाय, स्थान वा क्षेत्र खोज्नुहोस्"})}
          filters={[
            { id: 'project-sector', label: t({en:'Sector',ne:'क्षेत्र'}), value: catFilter, onChange: value => { setCatFilter(value as typeof catFilter); setPage(1) }, options: CATEGORY_FILTERS.map(value => ({ value, label: value === 'All' ? t({en:'All sectors',ne:'सबै क्षेत्र'}) : t(categoryMessage(value)) })) },
            { id: 'project-province', label: t({en:'Province',ne:'प्रदेश'}), value: provinceFilter, onChange: selectProvince, options: [{ value: 'All', label: t({en:'All provinces',ne:'सबै प्रदेश'}) }, { value: 'National', label: t(provinceMessage('National')) }, ...PROVINCES.map(value => ({ value, label: t(provinceMessage(value)) }))] },
            { id: 'project-sort', label: t({en:'Sort',ne:'क्रम'}), value: sort, onChange: value => { setSort(value as typeof sort); setPage(1) }, options: SORTS.map(value => ({ value, label: t(sortMessage(value)) })) },
          ]}
          trailing={<button type="button" className={showMap ? 'projects-map-toggle is-active' : 'projects-map-toggle'} onClick={() => setShowMap(v => !v)} aria-expanded={showMap}><Map size={15} /> {showMap ? t({en:'Hide map',ne:'नक्सा लुकाउनुहोस्'}) : t({en:'Map',ne:'नक्सा'})}</button>}
        />
        <div className="projects-filter-row">
          <span className="projects-filter-label">{t({en:"Status",ne:"स्थिति"})}</span>
          <div className="projects-status-filters" aria-label={t({en:"Filter by status",ne:"स्थितिअनुसार फिल्टर"})}>
            {STATUS_FILTERS.map(f => <button key={f} type="button" aria-pressed={statusFilter === f} className={statusFilter === f ? 'selected' : ''} onClick={() => { setStatusFilter(f); setPage(1) }}>{t(statusMessage(f))}<span>{num(f !== 'All' ? projects.filter(p => p.status === f).length : projects.length)}</span></button>)}
          </div>
          {hasActiveFilters && <button type="button" className="projects-reset" onClick={() => { setQuery(''); setStatusFilter('All'); setCatFilter('All'); setSort('Newest'); selectProvince('All') }}>{t({en:'Clear filters',ne:'फिल्टर हटाउनुहोस्'})} <X size={13} /></button>}
        </div>
        {showMap && <div className="projects-map-panel"><NepalMapReal selected={provinceFilter} onSelect={selectProvince} counts={provinceCounts} /></div>}
        {isConcreteProvince && <DistrictDrilldown province={provinceFilter} items={provinceItems} selected={districtFilter} onSelect={value => { setDistrictFilter(value); setPage(1) }} />}
        {filtered.length === 0 ? (
          <div
            className="bg-sunken rounded-lg border border-dashed border-line"
            style={{
              marginTop: '1.5rem',
              padding: '2.5rem 1.5rem',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: 0, fontWeight: 600, fontSize: 'var(--type-support)' }}>{t({en:"No projects match this filter.",ne:"यो फिल्टरसँग मेल खाने आयोजना छैनन्।"})}</p>
            <p className="muted" style={{ margin: '.3rem 0 0' }}>
              {t({en:'Try adjusting search, status, or category.',ne:'खोजी, स्थिति वा क्षेत्र परिवर्तन गरी हेर्नुहोस्।'})}
            </p>
            <button
              onClick={() => {
                setQuery('')
                setStatusFilter('All')
                setCatFilter('All')
                selectProvince('All')
              }}
              className="text-primary bg-card rounded-[6px] border border-primary"
              style={{
                marginTop: '.75rem',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                padding: '.4rem .75rem',
              }}
            >
              {t({en:'Reset filters',ne:'फिल्टर रिसेट गर्नुहोस्'})}
            </button>
          </div>
        ) : (
          <div id="project-results" className="project-grid scroll-mt-24">
            {visibleProjects.map(p => (
              <div
                key={p.name}
                style={{ position: 'relative' }}
              >
                <Link
                  href={`/projects/${slugify(p.name)}`}
                  className="project-card"
                  style={{ display: 'block', textDecoration: 'none', height: '100%' }}
                >
                  <img src={p.image} alt={p.name} referrerPolicy="no-referrer" />
                  <div className="project-top">
                    <span className="project-sector"><FolderKanban size={13} /> {t(categoryMessage(p.category))}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <h3 className="project-card-title">{p.name}</h3>
                  <p className="project-card-location">{p.location}{p.province && p.province !== 'National' ? ', ' + t(provinceMessage(p.province)) : ''}</p>
                  <div className="project-progress">
                    <div><span>{t({en:"Reported progress",ne:"प्रतिवेदित प्रगति"})}</span><strong>{p.progress == null ? t(statusMessage('Not reported')) : localizeDigits(p.progress + '%',locale)}</strong></div>
                    {p.progress != null && <div className="progress-track project-progress-track"><span style={{ width: Math.min(100, Math.max(0, p.progress)) + '%' }} /></div>}
                  </div>
                  <div className="project-card-metrics">
                    <div><span>{t({en:"Approved budget",ne:"स्वीकृत बजेट"})}</span><strong>{localizeDigits(formatNprText(p.budget),locale)}</strong></div>
                    <div><span>{t({en:"Target",ne:"लक्ष्य"})}</span><strong>{localizeDigits(p.target,locale)}</strong></div>
                  </div>
                  <div className="project-card-updated">
                    <CalendarDays size={13} aria-hidden="true" />
                    <span><span className="text-text-tertiary">{t({en:"Last updated",ne:"अन्तिम अद्यावधिक"})}</span><strong>{localizeDigits(p.updated,locale)}</strong></span>
                  </div>
                  <div className="text-primary" style={{ display: 'flex', alignItems: 'center', gap: '.3rem', marginTop: '.7rem', fontSize: 'var(--type-caption)', fontWeight: 600 }}>
                    {t({en:'View details',ne:'विवरण हेर्नुहोस्'})} <ChevronRight size={13} />
                  </div>
                </Link>
                <button
                  type="button"
                  aria-label={t({en:'Quick view {name}',ne:'{name} को छोटो विवरण'},{name:p.name})}
                  title={t({en:'Quick view',ne:'छोटो विवरण'})}
                  onClick={e => {
                    e.preventDefault()
                    setSelected(p)
                  }}
                  className="project-quick-view"
                >
                  <Eye size={16} strokeWidth={2.4} />
                  <span>{t({en:"Quick view",ne:"छोटो विवरण"})}</span>
                </button>
              </div>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <nav aria-label={t({en:'Project pages',ne:'आयोजनाका पृष्ठहरू'})} className="mt-4 flex flex-wrap items-center justify-between gap-3 pb-2 text-type-label text-text-secondary">
            <span aria-live="polite">{t({en:'Showing {start}–{end} of {total} matching projects',ne:'मिलेका {total} आयोजनामध्ये {start}–{end} देखाइँदै'}, {start:num(pageStart),end:num(pageEnd),total:num(filtered.length)})}</span>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-label={t({en:'Previous page',ne:'अघिल्लो पृष्ठ'})} aria-controls="project-results" disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">{t({en:'Previous',ne:'अघिल्लो'})}</button>
              <span aria-live="polite">{t({en:'Page {page} of {total}',ne:'पृष्ठ {page} / {total}'}, {page:num(currentPage),total:num(totalPages)})}</span>
              <button type="button" aria-label={t({en:'Next page',ne:'अर्को पृष्ठ'})} aria-controls="project-results" disabled={currentPage === totalPages} onClick={() => goToPage(currentPage + 1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">{t({en:'Next',ne:'अर्को'})}</button>
            </div>
          </nav>
        )}
      </section>

      {selected && (
        <DetailDrawer selected={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
