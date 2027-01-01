'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeMessage, placeName, placeNumber, placeDigits } from '@/lib/place-locale'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, Compass, Home, MapPin, Maximize2, Mountain, Users } from 'lucide-react'
import {
  KIND_LABEL, bundledPlaceAreas, fetchDailyForecast, fetchDistrictGeoMeta, fetchDistrictPalikaCensus,
  fetchRecommendedPlaces, fetchWikiSummary, findDistrict, findPalika, findProvinceByName, palikaCensusOf, palikaKey,
  palikasOfDistrict, provinceOfDistrict, wmoText, type DailyForecast, type DistrictGeoMeta, type NearbyPlace,
  type WikiSummary,
} from '@/lib/places'
import { canonDistrictKey } from '@/lib/district-geo'
import { palikaPostalCode } from '@/lib/postal-codes'
import { PostalCodeTag } from '@/components/postal-code-tag'
import { PROVINCE_INFO } from '@/lib/province-info'
import type { LocalCensusFacts } from '@/lib/palika-census'
import { fetchNsoPalikaExtra, nsoDistrictCode, nsoMunicipalityCode, nsoProvinceCodeForName, type NsoPalikaExtra } from '@/lib/nso-census'
import { NsoTopChart } from '@/components/census/top-chart'
import { OnDemandNsoTopics } from '@/components/census/population-details'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { pm25Band } from '@/lib/condition'
import { PlaceAboutPanel, PlaceWeatherPanel } from '@/components/place-panels'
import { LocalAgencyDirectory } from '@/components/agencies/local-directory'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { LocalLeadershipCard } from '@/components/leadership/strip'
import { DistrictStatCards, type DistrictPalikaValue } from '@/components/district-stat-map'

const DistrictMap = dynamic(() => import('@/components/district-map').then(m => m.DistrictMap), { ssr: false })

export default function PalikaProfile({ districtCensus }: { districtCensus: Record<string, LocalCensusFacts> }) {
  const { locale, t } = useLanguage()
  const nf = useMemo(() => placeNumber(locale), [locale])
  const params = useParams()
  const districtSlug = String(params?.district ?? '')
  const palikaSlug = String(params?.palika ?? '')
  const district = useMemo(() => findDistrict(districtSlug), [districtSlug])
  const palika = useMemo(() => (district ? findPalika(district.name, palikaSlug) : undefined), [district, palikaSlug])

  const census = palika ? districtCensus[palika.slug] ?? null : null
  // Undefined until the NSO Census fold is first opened; then fetched once.
  const [nso, setNso] = useState<NsoPalikaExtra | null | undefined>(undefined)
  const [nsoLoading, setNsoLoading] = useState(false)
  const nsoRequestedRef = useRef(false)
  const areas = useMemo(bundledPlaceAreas, [])
  const area = district && palika ? areas.palikas[palikaKey(district.name, palika.slug)] : null
  const palikaAreas = areas.palikas
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [districtCoords, setDistrictCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [pm, setPm] = useState<number | null>(null)
  const [daily, setDaily] = useState<DailyForecast[]>([])
  const [wiki, setWiki] = useState<WikiSummary | null>(null)
  const [nearby, setNearby] = useState<NearbyPlace[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!district || !palika) { setLoading(false); return }
    let cancelled = false
    setLoading(true)
    setNso(undefined); setNsoLoading(false); nsoRequestedRef.current = false; setWeather(null); setPm(null); setDaily([]); setWiki(null); setNearby([]); setDistrictCoords(null)

    ;(async () => {
      const meta = await fetchDistrictGeoMeta().catch(() => ({} as Record<string, DistrictGeoMeta>))
      if (cancelled) return
      const pa = areas.palikas[palikaKey(district.name, palika.slug)] ?? null
      const g = meta[canonDistrictKey(district.name)]
      const districtArea = areas.districts[district.slug] ?? null
      const districtLat = g?.lat ?? districtArea?.lat ?? null
      const districtLon = g?.lon ?? districtArea?.lon ?? null
      if (districtLat != null && districtLon != null) setDistrictCoords({ lat: districtLat, lon: districtLon })
      const censusId = g?.id ?? null

      let lat = pa?.lat ?? g?.lat ?? null
      let lon = pa?.lon ?? g?.lon ?? null

      if (censusId != null && (pa?.lat == null || pa.lon == null)) {
        try {
          const c = await fetchDistrictPalikaCensus(censusId)
          if (cancelled) return
          const row = palikaCensusOf(c.byName, palika.name) ?? null
          if (row?.centroid?.length === 2) { lon = row.centroid[0]; lat = row.centroid[1] }
        } catch { /* census is optional */ }
      }
      if (cancelled) return

      if (lat != null && lon != null) {
        const at = { lat, lon }
        setCoords(at)
        await Promise.all([
          fetchCurrentWeather(at).then(w => { if (!cancelled) setWeather(w) }).catch(() => {}),
          fetchCurrentPm25(at).then(v => { if (!cancelled) setPm(v) }).catch(() => {}),
          fetchDailyForecast(lat, lon, 5).then(d => { if (!cancelled) setDaily(d) }).catch(() => {}),
          fetchRecommendedPlaces({ lat, lon, districtName: district.name, palikaName: palika.name, radiusKm: 15, limit: 6 }).then(n => { if (!cancelled) setNearby(n) }).catch(() => {}),
        ])
      }

      const w = await fetchWikiSummary(`${palika.name}, Nepal`, `${palika.name} ${district.name}`, palika.name)
      if (!cancelled) { setWiki(w); setLoading(false) }
    })().catch(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [district, palika, areas])

  if (!district || !palika) {
    return (
      <main className="content-wrap">
        <p className="eyebrow">{t(placeMessages["Not found"])}</p>
        <h1>{t(placeMessages["Local unit not found"])}</h1>
        <p className="muted">
          <Link href="/places" className="text-accent">{t(placeMessages["Browse all places"])}</Link>
        </p>
      </main>
    )
  }

  const province = provinceOfDistrict(district.name)
  const provinceSlug = findProvinceByName(province)?.slug
  const provinceGeoSlug = PROVINCE_INFO[province]?.geoSlug ?? provinceSlug ?? 'bagmati'
  const districtPalikas = palikasOfDistrict(district.name)
  const palikaMarkers = districtPalikas.flatMap(item => {
    const location = palikaAreas[palikaKey(district.name, item.slug)]
    return location?.lat != null && location?.lon != null
      ? [{ name: item.name, slug: item.slug, lat: location.lat, lon: location.lon }]
      : []
  })
  if (coords && !palikaMarkers.some(item => item.slug === palika.slug)) {
    palikaMarkers.push({ name: palika.name, slug: palika.slug, lat: coords.lat, lon: coords.lon })
  }
  const mapCenter = coords ?? (area?.lat != null && area.lon != null ? { lat: area.lat, lon: area.lon } : districtCoords)
  const nearbyMarkers = nearby.map(place => ({
    title: place.title,
    lat: place.lat,
    lon: place.lon,
    url: place.url,
    note: place.sitelinks ? `${place.distanceKm} km away · ${place.sitelinks} editions` : `${place.distanceKm} km away`,
    image: place.image,
    extract: place.extract,
  }))
  const pmBand = pm25Band(pm)
  const condition = wmoText(weather?.weather_code)
  const palikaMapValues: DistrictPalikaValue[] = palikasOfDistrict(district.name).map(p => {
    const c = districtCensus[p.slug]
    const a = palikaAreas[palikaKey(district.name, p.slug)]
    return {
      slug: p.slug, name: p.name,
      population: c?.population ?? null, households: c?.households ?? null,
      literacy: c?.literacy ?? null, areaSqKm: a?.areaSqKm ?? null,
    }
  })
  const avgHousehold = census && census.households > 0 ? census.population / census.households : null
  const sexTotal = (census?.male ?? 0) + (census?.female ?? 0)

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label={t(placeMessages["Breadcrumb"])}>
        <Link href="/places"><ArrowLeft size={13} /> {t(placeMessages["All places"])}</Link>
        <span>/</span>
        <Link href="/nepal">{t(placeMessages["Nepal"])}</Link>
        <span>/</span>
        {provinceSlug ? <Link href={`/provinces/${provinceSlug}`}>{placeName(province,'province',locale)}</Link> : <span>{placeName(province,'province',locale)}</span>}
        <span>/</span>
        <Link href={`/districts/${district.slug}`}>{placeName(district.name,'district',locale)}</Link>
        <span>/</span>
        <strong>{placeName(palika.name,'palika',locale,district.name)}</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">{placeName(province,'province',locale)} · {placeName(district.name,'district',locale)} · {t(placeMessage(KIND_LABEL[palika.kind]))}</p>
          <h1>{placeName(palika.name,'palika',locale,district.name)} {t(placeMessage(KIND_LABEL[palika.kind]))}</h1>
          <p className="place-ne">{locale === 'ne' ? palika.name : placeName(palika.name,'palika','ne',district.name)}</p>
          <p className="lede">
            {locale === 'ne' ? t({en:'Census, weather and places around {name}.',ne:'{name}को जनगणना, मौसम र वरपरका स्थानहरू।'},{name:placeName(palika.name,'palika',locale,district.name)}) : wiki?.extract
              ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
              : `A ${KIND_LABEL[palika.kind].toLowerCase()} in ${district.name} district, ${province}.`}
          </p>
          <div className="place-hero-tags">
            <span className="place-tag">{t(placeMessage(KIND_LABEL[palika.kind]))}</span>
            <span className="place-tag">{placeName(district.name,'district',locale)} {t(placeMessages['district'])}</span>
            {area?.areaSqKm != null && <span className="place-tag">{Math.round(area.areaSqKm).toLocaleString(locale === 'ne' ? 'ne-NP' : 'en-IN')} km²</span>}
            {(() => {
              const pc = palikaPostalCode(district.name, palika.name)
              if (!pc) return null
              const title = pc.isDistrictFallback
                ? `${district.name} legacy district post office code (click to copy)`
                : `${pc.office} legacy post office code (click to copy)`
              return <PostalCodeTag code={pc.code} title={title} prefix={pc.isDistrictFallback ? t({en:'Legacy district post',ne:'पुरानो जिल्ला हुलाक'}) : t({en:'Legacy postal',ne:'पुरानो हुलाक'})} />
            })()}
            {census && <span className="place-tag">{t(placeMessages['Census 2021'])}</span>}
            {coords && <span className="place-tag"><MapPin size={12} /> {coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            <img src={wiki.image} alt={palika.name} loading="lazy" />
            <figcaption>{t(placeMessages["Photo: Wikimedia Commons"])}</figcaption>
          </figure>
        )}
      </section>

      <DistrictStatCards
        districtName={district.name} districtSlug={district.slug} provinceName={province}
        placeLabel={palika.name} highlightSlug={palika.slug}
        palikas={palikaMapValues}
        cards={[
          { metric: 'population', label: t(placeMessages["Population"]), value: census ? nf.format(census.population) : t(placeMessages["N/A"]), note: t(placeMessages["census 2021"]) },
          { metric: 'households', label: t(placeMessages["Households"]), value: census ? nf.format(census.households) : t(placeMessages["N/A"]), note: avgHousehold ? `${avgHousehold.toFixed(1)} people / home` : '' },
          { metric: 'literacy', label: t(placeMessages["Literacy"]), value: census?.literacy != null ? `${census.literacy.toFixed(1)}%` : t(placeMessages["N/A"]), note: t(placeMessages["age 5+"]) },
          { metric: 'area', label: t(placeMessages["Area"]), value: area?.areaSqKm != null ? `${area.areaSqKm.toFixed(1)} km²` : t(placeMessages["N/A"]), note: t(placeMessage(KIND_LABEL[palika.kind])) },
        ]}
      />

      <LocalLeadershipCard district={district.name} palika={palika.slug} name={palika.name} />

      <div className="place-two">
        <PlaceAboutPanel
          title={`About ${palika.name}`}
          summary={census ? t({
            en: '{name} is a {kind} in {district} District, {province} Province. The official 2021 census recorded {population} residents in {households} households.',
            ne: '{name} {kind} {province} प्रदेशको {district} जिल्लामा पर्छ। राष्ट्रिय जनगणना २०७८ अनुसार {households} घरपरिवारमा {population} जनसङ्ख्या छ।',
          }, { name: placeName(palika.name,'palika',locale,district.name), kind: locale === 'ne' ? t(placeMessage(KIND_LABEL[palika.kind])) : KIND_LABEL[palika.kind].toLowerCase(), district: placeName(district.name,'district',locale), province: placeName(province,'province',locale), population: nf.format(census.population), households: nf.format(census.households) }) : undefined}
          wiki={wiki}
          emptyText={loading ? t(placeMessages["Loading summary…"]) : t(placeMessages["No Wikipedia summary available for this place."])}
        />
        <PlaceWeatherPanel
          title={t(placeMessages["Weather today"])}
          weather={weather}
          condition={condition}
          pm25={pm}
          pmBand={pmBand}
          daily={daily}
          emptyText={loading ? t(placeMessages["Loading weather…"]) : t(placeMessages["Weather unavailable right now."])}
        />
      </div>

      {sexTotal > 0 && (
        <section className="panel place-sex">
          <div className="panel-head"><h3>{t(placeMessages["Population split"])}</h3><span className="muted">{t(placeMessages['Census 2021'])}</span></div>
          <div className="sex-bar">
            <span style={{ width: `${((census?.male ?? 0) / sexTotal) * 100}%` }} className="sex-male" />
            <span style={{ width: `${((census?.female ?? 0) / sexTotal) * 100}%` }} className="sex-female" />
          </div>
          <div className="sex-legend">
            <span><i className="dot sex-male" /> {t(placeMessages["Male"])} {nf.format(census?.male ?? 0)}</span>
            <span><i className="dot sex-female" /> {t(placeMessages["Female"])} {nf.format(census?.female ?? 0)}</span>
          </div>
        </section>
      )}

      <details
        className="panel place-age-collapsible"
        onToggle={e => {
          // On demand only: the official NSO palika detail loads when this
          // Census fold is first opened, and only once.
          if (!e.currentTarget.open || nsoRequestedRef.current) return
          nsoRequestedRef.current = true
          const pcCode = nsoProvinceCodeForName(province)
          const dcCode = nsoDistrictCode(district.slug)
          const mcCode = nsoMunicipalityCode(district.slug, palika.slug)
          if (pcCode == null || dcCode == null || mcCode == null) { setNso(null); return }
          setNsoLoading(true)
          fetchNsoPalikaExtra({ province: pcCode, district: dcCode, municipality: mcCode })
            .then(setNso)
            .catch(() => setNso(null))
            .finally(() => setNsoLoading(false))
        }}
      >
        <summary className="place-age-summary" title={t(placeMessages["Click to expand official Census 2021 detail for this local unit"])}>
          <div className="panel-head">
            <h3>{t(placeMessages["Census 2021 in detail"])}</h3>
            <span className="place-age-meta"><span className="muted">{t(placeMessages["NSO · official"])}</span><ChevronDown size={15} className="place-age-chevron" aria-hidden="true" /></span>
          </div>
        </summary>

        {nso === undefined && <p className="muted" style={{ fontSize: 'var(--type-support)', margin: 0 }}>{nsoLoading ? t(placeMessages["Loading official Census 2021 detail from NSO…"]) : t({en: "Open this section to load additional official census tables.", ne: "थप आधिकारिक जनगणना तालिकाहरू हेर्न यो खण्ड खोल्नुहोस्।"})}</p>}
        {nso === null && <p className="muted" style={{ fontSize: 'var(--type-support)', margin: 0 }}>{t(placeMessages["Official Census detail could not be loaded right now."])}</p>}
        {nso && (
          <div>
            <div className="census-tile-grid">
              {([
                ['Literacy', pc(nso.literacy?.total), '#0d7c5f'],
                ['Women-led households', pc(nso.womenLedPct), '#7c3aed'],
                ['Internet households', pc(nso.internetPct), '#0891b2'],
                ['Tap water', pc(nso.tapWaterPct), '#0284c7'],
                ['Flush toilet', pc(nso.flushToiletPct), '#059669'],
                ['Disability', pc(nso.disabilityPct), '#2563eb'],
                ['Age 60 and over', pc(nso.age60PlusPct), '#b45309'],
                ['Absent abroad', pc(nso.absentAbroadPct), '#be185d'],
              ] as const).map(([label, val, c]) => (
                <div key={label} style={{ padding: '.55rem .7rem' }} className="bg-sunken rounded-[8px]">
                  <span style={{ fontSize: 'var(--type-caption)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                  <strong style={{ display: 'block', fontSize: 'var(--type-body)', marginTop: '.1rem', color: c }}>{val ?? 'N/A'}</strong>
                </div>
              ))}
            </div>

            <p className="muted" style={{ fontSize: 'var(--type-support)', margin: '.7rem 0 0', lineHeight: 1.6 }}>
              {[
                nso.literacy?.male != null && nso.literacy?.female != null
                  ? `Literacy: men ${pc(nso.literacy.male)} · women ${pc(nso.literacy.female)}`
                  : null,
                nso.wardLiteracy
                  ? `Ward literacy ranges from ${pc(nso.wardLiteracy.minPct)} in ward ${nso.wardLiteracy.minWard} to ${pc(nso.wardLiteracy.maxPct)} in ward ${nso.wardLiteracy.maxWard} (${nso.wardLiteracy.wards} wards)`
                  : null,
                nso.gasCookingPct != null ? `Gas cooking ${pc(nso.gasCookingPct)}` : null,
                nso.noToiletPct != null ? `No toilet ${pc(nso.noToiletPct)}` : null,
                nso.absentCountryPct != null ? `Absent elsewhere in Nepal ${pc(nso.absentCountryPct)}` : null,
              ].filter(Boolean).join(' · ')}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '.9rem', marginTop: '.85rem' }}>
              <NsoTopChart title={t(placeMessages["Religion"])} items={nso.religion} placeLabel={`${palika.name}, ${district.name}`} />
              <NsoTopChart title={t(placeMessages["Caste / ethnicity"])} items={nso.caste} placeLabel={`${palika.name}, ${district.name}`} />
            </div>

            <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.6rem 0 0' }}>
              {t(placeMessages["Official NSO Census 2021 figures for this local unit. Household figures combine NSO ward tables. The chart preview shows the top five groups; hover (or tap) a slice or its list row for the count behind the share, and click a chart to open every published group with downloads."])}
            </p>
            <OnDemandNsoTopics
              codes={{
                province: nsoProvinceCodeForName(province) ?? undefined,
                district: nsoDistrictCode(district.slug) ?? undefined,
                municipality: nsoMunicipalityCode(district.slug, palika.slug) ?? undefined,
              }}
              placeLabel={`${palika.name}, ${district.name}`}
            />
          </div>
        )}
      </details>

      {mapCenter && (
        <section className="place-map-section">
          <div className="panel-head" style={{ marginBottom: '.6rem' }}>
            <h3><MapPin size={16} /> {palika.name} in {placeName(district.name,'district',locale)}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
              <Link
                href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=11&from=${encodeURIComponent(`/districts/${district.slug}/${palika.slug}`)}`}
                className="text-button"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-label)', fontWeight: 650 }}
              >
                <Compass size={13} /> {t(placeMessages["Open national map"])} <ArrowRight size={12} />
              </Link>
              <Link href={`/districts/${district.slug}`} className="text-button">{t(placeMessages["District profile"])} <ArrowRight size={13} /></Link>
            </div>
          </div>
          <div className="place-map-box">
            <Link
              href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=11&from=${encodeURIComponent(`/districts/${district.slug}/${palika.slug}`)}`}
              className="place-map-expand"
              aria-label={`Expand ${palika.name} map in national map`}
              title={t(placeMessages["Expand in national map"])}
            ><Maximize2 size={16} /></Link>
            <DistrictMap
              geoSlug={provinceGeoSlug}
              districtName={district.name}
              districtSlug={district.slug}
              center={mapCenter}
              focus="palika"
              selectedPalikaName={palika.name}
              selectedPalikaSlug={palika.slug}
              palikas={palikaMarkers}
              places={nearbyMarkers}
            />
          </div>
          <div className="province-map-legend">
            <span><i className="map-dot is-district" /> {placeName(district.name,'district',locale)} {t(placeMessages['outline'])}</span>
            <span><i className="map-dot is-selected" /> {placeName(palika.name,'palika',locale,district.name)} {t(placeMessages['boundary'])}</span>
            <span><i className="map-dot is-palika" /> {t(placeMessages["Other local units (click to open)"])}</span>
            {nearbyMarkers.length > 0 && <span><i className="map-dot is-attraction" /> {t(placeMessages["Recommended place"])}</span>}
          </div>
        </section>
      )}

      {nearby.length > 0 && (
        <section className="place-nearby">
          <div className="section-heading" style={{ marginBottom: '.8rem' }}>
            <h2>{t(placeMessages["Popular & nearby places"])}</h2>
            <span className="muted">{t(placeMessages["Top landmarks and attractions within ~15 km of"])} {placeName(palika.name,'palika',locale,district.name)}</span>
          </div>
          <div className="nearby-grid">
            {nearby.map(n => (
              <a key={n.title} href={n.url} target="_blank" rel="noreferrer" className="nearby-card">
                {n.image && <img src={n.image} alt={n.title} loading="lazy" />}
                <div>
                  <strong>{n.title}</strong>
                  <span className="nearby-dist">
                    {nf.format(n.distanceKm)} {t(placeMessages["km away"])}{n.sitelinks ? ` · ${n.sitelinks} Wikipedia editions` : ''}
                  </span>
                  <p>{n.extract.length > 180 ? `${n.extract.slice(0, 177)}…` : n.extract}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="place-civic-row">
        <LocalAgencyDirectory scope="palika" place={palika.name} districtName={district.name} />
        <PlaceActiveProjects district={district.name} />
      </div>

      <p className="place-sources">
        Sources: NSO Census 2021 official local-level totals (bundled snapshot) and the official NSO Census API · area &amp; names via DataNepal (COD) · map enrichment via BIPAD / NDRRMA · weather &amp; air quality via Open-Meteo · text and images via Wikipedia / Wikimedia Commons.
      </p>
    </main>
  )
}

const pc = (v: number | null | undefined) => (v == null ? null : `${Math.round(v * 10) / 10}%`)
