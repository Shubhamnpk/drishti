'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeName, placeNumber } from '@/lib/place-locale'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import { fetchPlaceAreas, type PlaceAreas } from '@/lib/places'
import { PROVINCE_INFO } from '@/lib/province-info'
import { ProvinceMiniMap } from '@/components/province-mini-map'

export default function PlacesPage() {
  const { locale, t } = useLanguage()
  const nf = useMemo(() => placeNumber(locale), [locale])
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

  const q = query.trim().normalize('NFC').toLowerCase().replace(/[०-९]/g, digit => String('०१२३४५६७८९'.indexOf(digit)))

  const provinceResults = useMemo(() => {
    return PROVINCES.filter(p => {
      if (province && p.name !== province) return false
      if (!q) return true
      const area = areas.provinces[p.slug]
      const info = PROVINCE_INFO[p.name]
      return p.name.toLowerCase().includes(q)
        || placeName(p.name, 'province', 'ne').normalize('NFC').toLowerCase().includes(q)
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
      const ne = placeName(d.name, 'district', 'ne').normalize('NFC')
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
            <p className="eyebrow">{t(placeMessages["Explore Nepal"])}</p>
            <h1>{t(placeMessages["Provinces, districts & local units"])}</h1>
            <p className="lede">
              {t(placeMessages["The whole administrative map in one place: seven provinces, 77 districts and every local unit inside them. Search by name or capital, filter to a province, then open any profile for census, weather, maps and places to visit."])}
            </p>
            <div className="districts-stats">
              <span><strong>{nf.format(PROVINCES.length)}</strong> {t(placeMessages["provinces"])}</span>
              <span><strong>{nf.format(DISTRICTS.length)}</strong> {t(placeMessages["districts"])}</span>
              <span><strong>{nf.format(LOCAL_UNITS.length)}</strong> {t(placeMessages["local units"])}</span>
              <Link href="/nepal" className="text-button">{t(placeMessages["Full Nepal hierarchy"])} <ArrowRight size={13} /></Link>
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
            aria-label={t(placeMessages["Search places"])}
            className="min-w-0 flex-1 border-0 bg-transparent text-type-support text-text outline-none placeholder:text-text-tertiary max-[700.01px]:text-base"
            placeholder={t(placeMessages["Search a province, district, capital or Nepali name"])}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
        <div className="chip-list districts-chips">
          <button type="button" className={!province ? 'is-active' : ''} onClick={() => setProvince(null)}>{t(placeMessages["All"])}</button>
          {PROVINCES.map(p => (
            <button key={p.slug} type="button" className={province === p.name ? 'is-active' : ''} onClick={() => setProvince(p.name)}>
              {placeName(p.name, 'province', locale)}
            </button>
          ))}
        </div>
      </div>

      {noResults ? (
        <p className="muted" style={{ padding: '2rem 0' }}>{t({en: "No province or district matches “{query}”.", ne: "“{query}” सँग मिल्ने प्रदेश वा जिल्ला भेटिएन।"}, {query})}</p>
      ) : (
        <>
          {provinceResults.length > 0 && (
            <section className="places-section" id="provinces">
              <div className="places-section-head">
                <h2>{t(placeMessages["Provinces"])}</h2>
                <span>{t({en:"{count} of {total}",ne:"{total} मध्ये {count}"},{count:nf.format(provinceResults.length),total:nf.format(PROVINCES.length)})}</span>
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
                      <span className="district-card-prov text-type-caption tracking-[0.1em] uppercase font-bold text-text-tertiary">{t(placeMessages["Province"])}</span>
                      <strong className="[font-family:var(--font-serif)] font-medium text-type-lead tracking-[-0.03em]">{placeName(p.name, 'province', locale)}</strong>
                      <span className="district-card-ne min-h-[1rem] text-text-secondary text-type-label">{locale === 'ne' ? p.name : placeName(p.name, 'province', 'ne')}</span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-type-label tabular-nums">
                        {info ? (locale === 'ne' ? info.capitalNe : info.capital) : t(placeMessages.Nepal)} · {nf.format(districts.length)} {t(placeMessages["districts ·"])} {nf.format(provinceUnitCount.get(p.name) ?? 0)} {t(placeMessages["local units"])}
                      </span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-type-label tabular-nums">
                        {areaSqKm > 0 ? `${nf.format(Math.round(areaSqKm))} km²` : t(placeMessages["Area -"])} · {area?.pcode ?? t(placeMessages["No code"])}
                      </span>
                      <span className="district-card-go inline-flex items-center gap-[0.3rem] mt-[0.65rem] text-accent text-type-caption font-semibold"><MapPin size={13} /> {t(placeMessages["Province profile"])} <ArrowRight size={13} /></span>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          {districtResults.length > 0 && (
            <section className="places-section" id="districts">
              <div className="places-section-head">
                <h2>{t(placeMessages["Districts"])}</h2>
                <span>{t({en:"{count} of {total}",ne:"{total} मध्ये {count}"},{count:nf.format(districtResults.length),total:nf.format(DISTRICTS.length)})}</span>
              </div>
              <div className="districts-grid grid [grid-template-columns:repeat(auto-fill,_minmax(208px,_1fr))] gap-[.7rem] max-[640.01px]:grid-cols-2 max-[640.01px]:gap-2">
                {districtResults.map(d => {
                  const area = areas.districts[d.slug]?.areaSqKm
                  return (
                    <Link key={d.slug} href={`/districts/${d.slug}`} className="district-card relative flex flex-col gap-[.1rem] [padding:.9rem_1rem_1rem] [border:1px_solid_var(--border-light)] rounded-lg bg-elevated [box-shadow:var(--shadow-sm)] [transition:transform_.15s_ease,_border-color_.15s_ease,_box-shadow_.15s_ease] [&:hover]:[transform:translateY(-2px)] [&:hover]:[border-color:var(--accent)] [&:hover]:[box-shadow:var(--shadow-md)] [&.is-province]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)] [&.is-province:hover]:[box-shadow:inset_0_2px_0_var(--accent),_var(--shadow-sm)]">
                      <span className="district-card-prov text-type-caption tracking-[0.1em] uppercase font-bold text-text-tertiary">{placeName(d.province, 'province', locale)}</span>
                      <strong className="[font-family:var(--font-serif)] font-medium text-type-lead tracking-[-0.03em]">{placeName(d.name, 'district', locale)}</strong>
                      <span className="district-card-ne min-h-[1rem] text-text-secondary text-type-label">{locale === 'ne' ? d.name : placeName(d.name, 'district', 'ne')}</span>
                      <span className="district-card-meta mt-[0.3rem] text-text-tertiary text-type-label tabular-nums">
                        {area != null ? `${nf.format(Math.round(area))} km²` : t(placeMessages["Area -"])}
                        <span aria-hidden> · </span>
                        {nf.format(palikaCount.get(d.name) ?? 0)} {t(placeMessages["local units"])}
                      </span>
                      <span className="district-card-go inline-flex items-center gap-[0.3rem] mt-[0.65rem] text-accent text-type-caption font-semibold"><MapPin size={13} /> {t(placeMessages["Explore"])} <ArrowRight size={13} /></span>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
      <p className="place-sources">{locale === "ne" ? "नेपाली स्थाननाम: " : "Nepali place names: "}<a href="https://github.com/ritushishir/nepali-canonical" target="_blank" rel="noreferrer">Nepali Canonical Local Levels</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>), {locale === "ne" ? "nepal_geo बाट लिइएका; मौजुदा स्थान कोडसँग मिलाइएको।" : "via nepal_geo; joined to existing place slugs."}</p>
    </main>
  )
}
