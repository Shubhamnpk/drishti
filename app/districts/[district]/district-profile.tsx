'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeMessage, placeName, placeNumber, placeDigits } from '@/lib/place-locale'


import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Compass, GraduationCap, Home, MapPin, Maximize2, Mountain, Users,
} from 'lucide-react'
import {
  KIND_LABEL, KIND_ORDER, bundledPlaceAreas, fetchDailyForecast, fetchDistrictGeoMeta,
  fetchRecommendedPlaces, fetchWikiSummary, findDistrict, findProvinceByName,
  palikaKey, palikasOfDistrict, provinceOfDistrict, wmoText, type DailyForecast, type DistrictGeoMeta, type NearbyPlace,
  type WikiSummary,
} from '@/lib/places'
import { canonDistrictKey } from '@/lib/district-geo'
import { districtPostalCode } from '@/lib/postal-codes'
import { PostalCodeTag } from '@/components/postal-code-tag'
import { PROVINCE_INFO } from '@/lib/province-info'
import { fetchBipadDistrictProfile, fetchBipadDistrictVulnerability, type DistrictProfile, type DistrictVulnerability } from '@/lib/bipad'
import { fetchNsoAgePopulation, fetchNsoAreaExtra, nsoDistrictCode, nsoProvinceCodeForName, type NsoAreaExtra, type NsoNationalPopulation } from '@/lib/nso-census'
import { censusInstitutionalGap, districtFacts } from '@/lib/district-facts'
import type { LocalCensusFacts } from '@/lib/palika-census'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { pm25Band } from '@/lib/condition'
import { PlaceAboutPanel, PlaceWeatherPanel } from '@/components/place-panels'
import { AgeStructurePanel } from '@/components/census/age-structure'
import { OnDemandNsoTopics } from '@/components/census/population-details'
import { LocalAgencyDirectory } from '@/components/agencies/local-directory'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { DistrictLeadersPanel } from '@/components/leadership/strip'
import { DistrictStatCards, type DistrictPalikaValue } from '@/components/district-stat-map'

const DistrictMap = dynamic(() => import('@/components/district-map').then(m => m.DistrictMap), { ssr: false })

export default function DistrictProfileView({ census }: { census: Record<string, LocalCensusFacts> }) {
  const { locale, t } = useLanguage()
  const nf = useMemo(() => placeNumber(locale), [locale])
  const params = useParams()
  const slug = String(params?.district ?? '')
  const district = useMemo(() => findDistrict(slug), [slug])

  const areas = useMemo(bundledPlaceAreas, [])
  const area = district ? areas.districts[district.slug] : null
  const palikaAreas = areas.palikas
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [profile, setProfile] = useState<DistrictProfile | null>(null)
  const [nsoAge, setNsoAge] = useState<NsoNationalPopulation | null>(null)
  const [bipadId, setBipadId] = useState<number | null>(null)
  // Undefined until the age panel is first opened; then fetched once.
  const [vuln, setVuln] = useState<DistrictVulnerability | null | undefined>(undefined)
  const vulnRequestedRef = useRef(false)
  // Undefined until the age panel is first opened; then NSO detail is fetched once.
  const [nso, setNso] = useState<NsoAreaExtra | null | undefined>(undefined)
  const nsoRequestedRef = useRef(false)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [pm, setPm] = useState<number | null>(null)
  const [daily, setDaily] = useState<DailyForecast[]>([])
  const [wiki, setWiki] = useState<WikiSummary | null>(null)
  const [nearby, setNearby] = useState<NearbyPlace[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!district) { setLoading(false); return }
    let cancelled = false
    setLoading(true)
    setProfile(null); setNsoAge(null); setBipadId(null); setVuln(undefined); vulnRequestedRef.current = false
    setNso(undefined); nsoRequestedRef.current = false
    setWeather(null); setPm(null); setDaily([]); setWiki(null); setNearby([])

    ;(async () => {
      const meta = await fetchDistrictGeoMeta().catch(() => ({} as Record<string, DistrictGeoMeta>))
      if (cancelled) return
      const districtArea = areas.districts[district.slug] ?? null
      const g = meta[canonDistrictKey(district.name)]
      setBipadId(g?.id ?? null)
      const lat = g?.lat ?? districtArea?.lat ?? null
      const lon = g?.lon ?? districtArea?.lon ?? null
      if (lat != null && lon != null) setCoords({ lat, lon })

      const jobs: Promise<void>[] = []
      if (g?.id != null) {
        jobs.push(fetchBipadDistrictProfile(g.id).then(p => { if (!cancelled) setProfile(p) }))
      }
      // Official NSO age bands sum to the published district total; the BIPAD
      // palika sum above is only a fallback and excludes institutional residents.
      const pc = nsoProvinceCodeForName(provinceOfDistrict(district.name))
      const dc = nsoDistrictCode(district.slug)
      if (pc != null && dc != null) {
        jobs.push(fetchNsoAgePopulation({ province: pc, district: dc }).then(a => { if (!cancelled) setNsoAge(a) }))
      }
      if (lat != null && lon != null) {
        const at = { lat, lon }
        jobs.push(fetchCurrentWeather(at).then(w => { if (!cancelled) setWeather(w) }))
        jobs.push(fetchCurrentPm25(at).then(v => { if (!cancelled) setPm(v) }))
        jobs.push(fetchDailyForecast(lat, lon, 5).then(d => { if (!cancelled) setDaily(d) }))
        jobs.push(fetchRecommendedPlaces({ lat, lon, districtName: district.name, radiusKm: 30, limit: 6 }).then(n => { if (!cancelled) setNearby(n) }))
      }
      jobs.push(fetchWikiSummary(`${district.name} District`, district.name).then(w => { if (!cancelled) setWiki(w) }))

      await Promise.all(jobs)
      if (!cancelled) setLoading(false)
    })().catch(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [district, areas])

  if (!district) {
    return (
      <main className="content-wrap">
        <p className="eyebrow">{t(placeMessages["Not found"])}</p>
        <h1>{t(placeMessages["District not found"])}</h1>
        <p className="muted">There is no district at “{slug}”. <Link href="/places" className="text-accent">{t(placeMessages["Browse all places"])}</Link>.</p>
      </main>
    )
  }

  const province = provinceOfDistrict(district.name)
  const provinceSlug = findProvinceByName(province)?.slug
  const provinceGeoSlug = PROVINCE_INFO[province]?.geoSlug ?? provinceSlug ?? 'bagmati'
  const palikas = palikasOfDistrict(district.name)
  const palikaMarkers = palikas.flatMap(p => {
    const pa = palikaAreas[palikaKey(district.name, p.slug)]
    return pa?.lat != null && pa?.lon != null
      ? [{ name: p.name, slug: p.slug, lat: pa.lat, lon: pa.lon }]
      : []
  })
  // A viewport centred on the bundled local-unit markers is available even
  // if the live BIPAD district centre fails. This is not an official centroid.
  const mapCenter = coords ?? (palikaMarkers.length ? {
    lat: (Math.min(...palikaMarkers.map(p => p.lat)) + Math.max(...palikaMarkers.map(p => p.lat))) / 2,
    lon: (Math.min(...palikaMarkers.map(p => p.lon)) + Math.max(...palikaMarkers.map(p => p.lon))) / 2,
  } : null)
  const nearbyMarkers = nearby.map(place => ({
    title: place.title,
    lat: place.lat,
    lon: place.lon,
    url: place.url,
    note: place.sitelinks ? `${place.distanceKm} km away · ${place.sitelinks} editions` : `${place.distanceKm} km away`,
    image: place.image,
    extract: place.extract,
  }))
  const palikaMapValues: DistrictPalikaValue[] = palikas.map(p => {
    const c = census[p.slug]
    const a = palikaAreas[palikaKey(district.name, p.slug)]
    return {
      slug: p.slug, name: p.name,
      population: c?.population ?? null, households: c?.households ?? null,
      literacy: c?.literacy ?? null, areaSqKm: a?.areaSqKm ?? null,
    }
  })
  const grouped = KIND_ORDER.map(kind => ({ kind, items: palikas.filter(p => p.kind === kind) })).filter(g => g.items.length)
  const pmBand = pm25Band(pm)
  const condition = wmoText(weather?.weather_code)
  // Headline census totals are the official NSO district figures (bundled
  // snapshot), never a local-level sum, which omits institutional residents.
  const facts = districtFacts(district.name)
  const avgHousehold = facts?.population != null && facts.households ? facts.population / facts.households : null
  const sexMale = facts?.male ?? nsoAge?.male ?? profile?.male ?? 0
  const sexFemale = facts?.female ?? nsoAge?.female ?? profile?.female ?? 0
  const localRows = Object.values(census)
  const localSum = localRows.length === palikas.length ? localRows.reduce((total, row) => ({
    population: total.population + row.population, households: total.households + row.households,
  }), { population: 0, households: 0 }) : null
  const institutionalGap = facts ? censusInstitutionalGap(facts, localSum) : null
  const ageBands = (nsoAge?.ageBands ?? profile?.ageBands ?? [])
    .slice()
    .sort((a, b) => (parseInt(a.band, 10) || 0) - (parseInt(b.band, 10) || 0))

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label={t(placeMessages.Breadcrumb)}>
        <Link href="/places"><ArrowLeft size={13} /> {t(placeMessages["All places"])}</Link>
        <span>/</span>
        <Link href="/nepal">{t(placeMessages["Nepal"])}</Link>
        <span>/</span>
        {provinceSlug ? <Link href={`/provinces/${provinceSlug}`}>{placeName(province,'province',locale)}</Link> : <span>{placeName(province,'province',locale)}</span>}
        <span>/</span>
        <strong>{placeName(district.name,'district',locale)}</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">{placeName(province,'province',locale)} {t(placeMessages['Province · District'])}</p>
          <h1>{placeName(district.name,'district',locale)} {t(placeMessages.District)}</h1>
          <p className="place-ne">{locale === 'ne' ? district.name : placeName(district.name,'district','ne')}</p>
          <p className="lede">
            {locale === 'ne' ? t({en:'Census, weather and places around {name}.',ne:'{name}को जनगणना, मौसम र वरपरका स्थानहरू।'},{name:placeName(district.name,'district',locale)}) : wiki?.extract
              ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
              : `Census, weather and places around ${district.name}.`}
          </p>
          <div className="place-hero-tags">
            {area?.areaSqKm != null && <span className="place-tag">{Math.round(area.areaSqKm).toLocaleString(locale === 'ne' ? 'ne-NP' : 'en-IN')} km²</span>}
            <span className="place-tag">{nf.format(palikas.length)} {t(placeMessages["local units"])}</span>
            {(() => {
              const code = districtPostalCode(district.name)
              return code ? <PostalCodeTag code={code} title={`${district.name} legacy district post office code (click to copy)`} prefix={t({en:'Legacy postal',ne:'पुरानो हुलाक'})} /> : null
            })()}
            {facts?.censusYear && <span className="place-tag">{facts.censusYear === '2021' ? t(placeMessages['Census 2021']) : t(placeMessages.Census)+' '+placeDigits(facts.censusYear ?? '',locale)}</span>}
            {coords && <span className="place-tag"><MapPin size={12} /> {coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            <img src={wiki.image} alt={`${district.name}`} loading="lazy" />
            <figcaption>{t(placeMessages["Photo: Wikimedia Commons"])}</figcaption>
          </figure>
        )}
      </section>

      <DistrictStatCards
        districtName={district.name} districtSlug={district.slug} provinceName={province}
        placeLabel={`${district.name} district`}
        palikas={palikaMapValues}
        cards={[
          { metric: 'population', label: t(placeMessages["Population"]), value: facts?.population != null ? nf.format(facts.population) : t(placeMessages["N/A"]), note: t(placeMessages["NSO district total"]) },
          { metric: 'households', label: t(placeMessages["Households"]), value: facts?.households != null ? nf.format(facts.households) : t(placeMessages["N/A"]), note: avgHousehold ? `${avgHousehold.toFixed(1)} people / home` : '' },
          { metric: 'literacy', label: t(placeMessages["Literacy"]), value: facts?.literacy != null ? `${facts.literacy.toFixed(1)}%` : t(placeMessages["N/A"]), note: locale === "ne" ? "५ वर्ष र माथि · राष्ट्रिय तथ्याङ्क कार्यालय" : "age 5+, NSO published" },
          { metric: 'area', label: t(placeMessages["Area"]), value: area?.areaSqKm != null ? `${Math.round(area.areaSqKm).toLocaleString(locale === 'ne' ? 'ne-NP' : 'en-IN')} km²` : t(placeMessages["N/A"]), note: `${nf.format(palikas.length)} local units` },
        ]}
      />

      {institutionalGap && institutionalGap.population > 0 && (
        <p className="muted" style={{ fontSize: 'var(--type-support)', marginTop: '.5rem' }}>
          The {localSum ? nf.format(localSum.population) : ''} people in {district.name}&apos;s palika rows ({nf.format(palikas.length)} local units) plus{' '}
          {nf.format(institutionalGap.population)} people living in institutions ({nf.format(Math.max(0, institutionalGap.households))} institutional households)
          make up the NSO district total above. Institutional residents are counted at district level and are not assigned to any palika.
        </p>
      )}

      <DistrictLeadersPanel
        districtSlug={district.slug}
        districtName={district.name}
        provinceName={province}
      />

      <div className="place-two">
        <PlaceAboutPanel
          title={`About ${district.name}`}
          summary={facts?.population != null && facts.households != null && facts.censusYear === '2021' ? t({
            en: '{name} District is in {province} Province and contains {units} local units. The official 2021 census counted {population} residents in {households} households.',
            ne: '{name} जिल्ला {province} प्रदेशमा पर्छ र यसमा {units} स्थानीय तह छन्। राष्ट्रिय जनगणना २०७८ अनुसार {households} घरपरिवारमा {population} जनसङ्ख्या छ।',
          }, { name: placeName(district.name, 'district', locale), province: placeName(province, 'province', locale), units: nf.format(palikas.length), population: nf.format(facts.population), households: nf.format(facts.households) }) : undefined}
          wiki={wiki}
          emptyText={loading ? t(placeMessages["Loading summary…"]) : t(placeMessages["No Wikipedia summary available for this district."])}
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

      <AgeStructurePanel
        male={sexMale}
        female={sexFemale}
        censusYear={facts?.censusYear ?? profile?.censusYear ?? undefined}
        ageBands={ageBands}
        ariaLabel={`District population by age band and gender, census ${facts?.censusYear ?? profile?.censusYear ?? 'unknown'}`}
        vulnerability={vuln}
        nso={nso}
        placeLabel={`${district.name} district`}
        topicDetails={<OnDemandNsoTopics codes={{ province: nsoProvinceCodeForName(province) ?? undefined, district: nsoDistrictCode(district.slug) ?? undefined }} placeLabel={`${district.name} district`} />}
        onExpand={() => {
          // On demand only: both Census 2021 extras load when the age section
          // is first opened, each once per district.
          if (!nsoRequestedRef.current) {
            nsoRequestedRef.current = true
            const pc = nsoProvinceCodeForName(province)
            if (pc != null) {
              fetchNsoAreaExtra({ province: pc, district: nsoDistrictCode(district.slug) ?? undefined })
                .then(setNso)
                .catch(() => setNso(null))
            } else setNso(null)
          }
          if (vulnRequestedRef.current || bipadId == null) return
          vulnRequestedRef.current = true
          fetchBipadDistrictVulnerability(bipadId)
            .then(v => setVuln(v))
            .catch(() => setVuln(null))
        }}
      />

      {mapCenter && (
        <section className="place-map-section">
          <div className="panel-head" style={{ marginBottom: '.6rem' }}>
            <h3><MapPin size={16} /> {t({en:'{district} in {province}',ne:'{province} प्रदेशमा {district} जिल्ला'},{district:placeName(district.name,'district',locale),province:placeName(province,'province',locale)})}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
              <Link
                href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=10&from=${encodeURIComponent(`/districts/${district.slug}`)}`}
                className="text-button"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-label)', fontWeight: 650 }}
              >
                <Compass size={13} /> {t(placeMessages["Open national map"])} <ArrowRight size={12} />
              </Link>
              {provinceSlug && <Link href={`/provinces/${provinceSlug}`} className="text-button">{t(placeMessages["Province profile"])} <ArrowRight size={13} /></Link>}
            </div>
          </div>
          <div className="place-map-box">
            <Link
              href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=10&from=${encodeURIComponent(`/districts/${district.slug}`)}`}
              className="place-map-expand"
              aria-label={`Expand ${district.name} map in national map`}
              title={t(placeMessages["Expand in national map"])}
            ><Maximize2 size={16} /></Link>
            <DistrictMap
              geoSlug={provinceGeoSlug}
              districtName={district.name}
              districtSlug={district.slug}
              center={mapCenter}
              palikas={palikaMarkers}
              places={nearbyMarkers}
              focus="district"
            />
          </div>
          <div className="province-map-legend">
            <span><i className="map-dot is-selected" /> {placeName(district.name,'district',locale)} {t(placeMessages['district'])}</span>
            <span><i className="map-dot is-palika" /> {t(placeMessages["Local units"])}</span>
            {palikaMarkers.length > 0 && <span><i className="map-dot is-palika" /> {t(placeMessages["Local unit"])}</span>}
            {nearbyMarkers.length > 0 && <span><i className="map-dot is-attraction" /> {t(placeMessages["Nearby place"])}</span>}
          </div>
        </section>
      )}

      <section className="place-palikas">
        <div className="section-heading" style={{ marginBottom: '.8rem' }}>
          <h2>{t(placeMessages["Local units"])}</h2>
          <span className="muted">{nf.format(palikas.length)} {t(placeMessages["municipalities & rural municipalities"])}</span>
        </div>
        {grouped.map(g => (
          <div key={g.kind} className="palika-group">
            <p className="palika-group-title">{t(placeMessage(KIND_LABEL[g.kind]))} <span>({nf.format(g.items.length)})</span></p>
            <div className="palika-grid">
              {g.items.map(p => {
                const c = census[p.slug]
                return (
                  <Link key={p.slug} href={`/districts/${district.slug}/${p.slug}`} className="palika-card">
                    <strong>{placeName(p.name,'palika',locale,district.name)}</strong>
                    <span>{c ? `${nf.format(c.population)} people` : KIND_LABEL[p.kind]}</span>
                    <ArrowRight size={13} />
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      {nearby.length > 0 && (
        <section className="place-nearby">
          <div className="section-heading" style={{ marginBottom: '.8rem' }}>
            <h2>{t(placeMessages["Popular & nearby places"])}</h2>
            <span className="muted">{t(placeMessages["Top landmarks and attractions in and around"])} {district.name}{t(placeMessages[", ranked by notability and proximity"])}</span>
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
                  <p>{excerpt(n.extract)}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="place-civic-row">
        <LocalAgencyDirectory scope="district" place={district.name} />
        <PlaceActiveProjects district={district.name} />
      </div>

      <p className="place-sources">
        Sources: NSO Census 2021 official district totals (bundled snapshot) · NSO Census 2021 local-level rows · additional data via BIPAD / NDRRMA · area &amp; names via DataNepal (COD) · weather &amp; air quality via Open-Meteo ·
        text and images via Wikipedia / Wikimedia Commons · active projects from the Drishti national project registry, each with its own official source.
      </p>
    </main>
  )
}

function excerpt(s: string): string {
  const t = s.trim()
  return t.length > 180 ? `${t.slice(0, 177)}…` : t
}
