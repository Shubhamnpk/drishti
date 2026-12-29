'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import { fetchPlaceAreas, type PlaceAreas } from '@/lib/places'
import { PROVINCE_INFO } from '@/lib/province-info'
import { ProvinceMiniMap } from '@/components/province-mini-map'

const nf = new Intl.NumberFormat('en-IN')

export default function PlacesPage() {
  const [areas, setAreas] = useState<PlaceAreas>({ provinces: {}, districts: {}, palikas: {} })
  const [query, setQuery] = useState('')
  const [province, setProvince] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchPlaceAreas().then(a => { if (!cancelled) setAreas(a) }).catch(() => {})
    const params = new URLSearchParams(window.location.search)
    const requestedProvince = params.get('province')
    if (requestedProvince && PROVINCES.some(p => p.name === requestedProvince)) setProvince(requestedProvince)
    const requestedQuery = params.get('q')
    if (requestedQuery) setQuery(requestedQuery)
    return () => { cancelled = true }
  }, [])

  const palikaCount = useMemo(() => {
    const m = new Map<string, number>()
    for (const u of LOCAL_UNITS) m.set(u.district, (m.get(u.district) ?? 0) + 1)
    return m
  }, [])

  const provinceUnitCount = useMemo(() => {
    const m = new Map<string, number>()
    for (const u of LOCAL_UNITS) m.set(u.province, (m.get(u.province) ?? 0) + 1)
    return m
  }, [])

  const q = query.trim().toLowerCase()

  const provinceResults = useMemo(() => {
    return PROVINCES.filter(p => {
      if (province && p.name !== province) return false
      if (!q) return true
      const area = areas.provinces[p.slug]
      const info = PROVINCE_INFO[p.name]
      return p.name.toLowerCase().includes(q)
        || (area?.nameNe ?? '').toLowerCase().includes(q)
        || (info?.capital ?? '').toLowerCase().includes(q)
        || (info?.capitalNe ?? '').toLowerCase().includes(q)
        || (info?.region ?? '').toLowerCase().includes(q)
        || (area?.pcode ?? '').toLowerCase().includes(q)
    })
  }, [areas, province, q])

  const matchedProvinceNames = useMemo(
    () => new Set(provinceResults.map(p => p.name)),
    [provinceResults],
  )

  const districtResults = useMemo(() => {
    return DISTRICTS.filter(d => {
      if (province && d.province !== province) return false
      if (!q) return true
      const ne = areas.districts[d.slug]?.nameNe ?? ''
      if (d.name.toLowerCase().includes(q) || d.province.toLowerCase().includes(q) || ne.toLowerCase().includes(q)) {
        return true
      }
      return q !== '' && matchedProvinceNames.has(d.province)
    })
  }, [areas, matchedProvinceNames, province, q])

  const noResults = provinceResults.length === 0 && districtResults.length === 0

  return (
    <main className="content-wrap">
      <section className="districts-hero">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <p className="eyebrow">Explore Nepal</p>
            <h1>Provinces, districts &amp; local units</h1>
            <p className="lede">
              The whole administrative map in one place: seven provinces, 77 districts and every local unit inside them.
              Search by name or capital, filter to a province, then open any profile for census, weather, maps and places to visit.
            </p>
            <div className="districts-stats">
              <span><strong>{PROVINCES.length}</strong> provinces</span>
              <span><strong>{DISTRICTS.length}</strong> districts</span>
              <span><strong>{LOCAL_UNITS.length}</strong> local units</span>
              <Link href="/nepal" className="text-button">Full Nepal hierarchy <ArrowRight size={13} /></Link>
            </div>
          </div>
          <ProvinceMiniMap />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-[.9rem] mb-[1.2rem]">
        <label className="districts-search flex min-h-[44px] w-[min(400px,100%)] flex-none items-center gap-[.55rem] rounded-[10px] border border-transparent bg-sunken px-3 py-2 text-text-tertiary [transition:background_.2s_ease,border-color_.2s_ease,box-shadow_.2s_ease] focus-within:border-accent focus-within:bg-elevated focus-within:[box-shadow:0_0_0_3px_color-mix(in_srgb,_var(--accent)_12%,_transparent)] max-[700.01px]:w-full">
          <Search size={16} className="shrink-0" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search places"
            className="min-w-0 flex-1 border-0 bg-transparent text-[.8rem] text-text outline-none placeholder:text-text-tertiary max-[700.01px]:text-base"
            placeholder="Search a province, district, capital or Nepali name"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
        <div className="chip-list districts-chips">
          <button type="button" className={!province ? 'is-active' : ''} onClick={() => setProvince(null)}>All</button>
          {PROVINCES.map(p => (
            <button key={p.slug} type="button" className={province === p.name ? 'is-active' : ''} onClick={() => setProvince(p.name)}>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {noResults ? (
        <p className="muted" style={{ padding: '2rem 0' }}>No province or district matches “{query}”.</p>
      ) : (
        <>
          {provinceResults.length > 0 && (
            <section className="places-section" id="provinces">
              <div className="places-section-head">
                <h2>Provinces</h2>
                <span>{provinceResults.length} of {PROVINCES.length}</span>
              </div>
              <div className="districts-grid grid [grid-template-columns:repeat(auto-fill,_minmax(208px,_1fr))] gap-[.7rem] max-[640.01px]:grid-cols-2 max-[640.01px]:gap-2">
                {provinceResults.map(p => {
                  const area = areas.provinces[p.slug]
                  const info = PROVINCE_INFO[p.name]
                  const districts = DISTRICTS.filter(d => d.province === p.name)
                  const areaSqKm = area?.areaSqKm
                    ?? districts.reduce((sum, d) => sum + (areas.districts[d.slug]?.areaSqKm ?? 0), 0)
                  return (
                    <Link key={p.slug} href={`/provinces/${p.slug}`} className="district-card is-province relative flex flex-col gap-[.1rem] [padding:.9rem_1rem_1rem] [border:1px_solid_var(--border-light)] rounded-lg bg-elevated [box-shadow:var(--shadow-sm)] [transition:transform_.15s_ease,_border-color_.15s_ease,_box-shadow_.15s_ease] [&:hover]:[transform:translateY(-2px)] [&:hover]:[border-color:var(--accent)] [&:hover]:[box-shadow:var(--shadow-md)] [&.is-province]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)] [&.is-province:hover]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)]">
                      <span className="district-card-prov text-[0.58rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Province</span>
                      <strong className="[font-family:var(--font-serif)] font-medium text-[1.1rem] tracking-[-0.03em]">{p.name}</strong>
                      <span className="district-card-ne min-h-[1rem] text-text-secondary text-[0.74rem]">{area?.nameNe ?? ''}</span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-[0.7rem] tabular-nums">
                        {info?.capital ?? 'Nepal'} · {districts.length} districts · {provinceUnitCount.get(p.name) ?? 0} local units
                      </span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-[0.7rem] tabular-nums">
                        {areaSqKm > 0 ? `${nf.format(Math.round(areaSqKm))} km²` : 'Area -'} · {area?.pcode ?? 'No code'}
                      </span>
                      <span className="district-card-go inline-flex items-center gap-[0.3rem] mt-[0.65rem] text-accent text-[0.68rem] font-semibold"><MapPin size={13} /> Province profile <ArrowRight size={13} /></span>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          {districtResults.length > 0 && (
            <section className="places-section" id="districts">
              <div className="places-section-head">
                <h2>Districts</h2>
                <span>{districtResults.length} of {DISTRICTS.length}</span>
              </div>
              <div className="districts-grid grid [grid-template-columns:repeat(auto-fill,_minmax(208px,_1fr))] gap-[.7rem] max-[640.01px]:grid-cols-2 max-[640.01px]:gap-2">
                {districtResults.map(d => {
                  const area = areas.districts[d.slug]?.areaSqKm
                  return (
                    <Link key={d.slug} href={`/districts/${d.slug}`} className="district-card relative flex flex-col gap-[.1rem] [padding:.9rem_1rem_1rem] [border:1px_solid_var(--border-light)] rounded-lg bg-elevated [box-shadow:var(--shadow-sm)] [transition:transform_.15s_ease,_border-color_.15s_ease,_box-shadow_.15s_ease] [&:hover]:[transform:translateY(-2px)] [&:hover]:[border-color:var(--accent)] [&:hover]:[box-shadow:var(--shadow-md)] [&.is-province]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)] [&.is-province:hover]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)]">
                      <span className="district-card-prov text-[0.58rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">{d.province}</span>
                      <strong className="[font-family:var(--font-serif)] font-medium text-[1.1rem] tracking-[-0.03em]">{d.name}</strong>
                      <span className="district-card-ne min-h-[1rem] text-text-secondary text-[0.74rem]">{areas.districts[d.slug]?.nameNe ?? ''}</span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-[0.7rem] tabular-nums">
                        {area != null ? `${nf.format(Math.round(area))} km²` : 'Area -'}
                        <span aria-hidden> · </span>
                        {palikaCount.get(d.name) ?? 0} local units
                      </span>
                      <span className="district-card-go inline-flex items-center gap-[0.3rem] mt-[0.65rem] text-accent text-[0.68rem] font-semibold"><MapPin size={13} /> Explore <ArrowRight size={13} /></span>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  )
}
