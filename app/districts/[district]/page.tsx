'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Compass, GraduationCap, Home, MapPin, Maximize2, Mountain, Users,
} from 'lucide-react'
import {
  KIND_LABEL, KIND_ORDER, fetchDailyForecast, fetchDistrictGeoMeta, fetchDistrictPalikaCensus,
  fetchPlaceAreas, fetchRecommendedPlaces, fetchWikiSummary, findDistrict, findProvinceByName, palikaCensusOf,
  palikaKey, palikasOfDistrict, provinceOfDistrict, wmoText, type DailyForecast, type DistrictGeoMeta, type NearbyPlace,
  type PlaceArea, type PlaceAreas, type WikiSummary,
} from '@/lib/places'
import { canonDistrictKey } from '@/lib/district-geo'
import { districtPostalCode } from '@/lib/postal-codes'
import { PostalCodeTag } from '@/components/postal-code-tag'
import { PROVINCE_INFO } from '@/lib/province-info'
import { fetchBipadDistrictProfile, fetchBipadDistrictVulnerability, type DistrictProfile, type DistrictVulnerability, type PalikaCensus } from '@/lib/bipad'
import { fetchNsoAgePopulation, fetchNsoAreaExtra, nsoDistrictCode, nsoProvinceCodeForName, type NsoAreaExtra, type NsoNationalPopulation } from '@/lib/nso-census'
import { censusInstitutionalGap, districtFacts } from '@/lib/district-facts'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { pm25Band } from '@/lib/condition'
import { PlaceAboutPanel, PlaceWeatherPanel } from '@/components/place-panels'
import { AgeStructurePanel } from '@/components/age-structure-panel'
import { OnDemandNsoTopics } from '@/components/national-population-details'
import { GovernmentAgencyDirectory } from '@/components/government-agency-directory'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { DistrictLeadersPanel } from '@/components/leadership-strip'
import { DistrictStatCards, type DistrictPalikaValue } from '@/components/district-stat-map'

const DistrictMap = dynamic(() => import('@/components/district-map').then(m => m.DistrictMap), { ssr: false })

const nf = new Intl.NumberFormat('en-IN')

export default function DistrictPage() {
  const params = useParams()
  const slug = String(params?.district ?? '')
  const district = useMemo(() => findDistrict(slug), [slug])

  const [area, setArea] = useState<PlaceArea | null>(null)
  const [palikaAreas, setPalikaAreas] = useState<PlaceAreas['palikas']>({})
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
  const [census, setCensus] = useState<Record<string, PalikaCensus>>({})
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
    setWeather(null); setPm(null); setDaily([]); setWiki(null); setNearby([]); setCensus({})
    setPalikaAreas({})

    ;(async () => {
      const [areas, meta] = await Promise.all([
        fetchPlaceAreas().catch(() => ({ provinces: {}, districts: {}, palikas: {} } as PlaceAreas)),
        fetchDistrictGeoMeta().catch(() => ({} as Record<string, DistrictGeoMeta>)),
      ])
      if (cancelled) return
      const districtArea = areas.districts[district.slug] ?? null
      setArea(districtArea)
      setPalikaAreas(areas.palikas)
      const g = meta[canonDistrictKey(district.name)]
      setBipadId(g?.id ?? null)
      const lat = g?.lat ?? districtArea?.lat ?? null
      const lon = g?.lon ?? districtArea?.lon ?? null
      if (lat != null && lon != null) setCoords({ lat, lon })

      const jobs: Promise<void>[] = []
      if (g?.id != null) {
        jobs.push(fetchBipadDistrictProfile(g.id).then(p => { if (!cancelled) setProfile(p) }))
        jobs.push(fetchDistrictPalikaCensus(g.id).then(c => { if (!cancelled) setCensus(c.byName) }))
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
  }, [district])

  if (!district) {
    return (
      <main className="content-wrap">
        <p className="eyebrow">Not found</p>
        <h1>District not found</h1>
        <p className="muted">There is no district at “{slug}”. <Link href="/places" className="text-accent">Browse all places</Link>.</p>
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
    const c = palikaCensusOf(census, p.name)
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
  // snapshot), never the BIPAD palika sum, which omits institutional residents.
  const facts = districtFacts(district.name)
  const avgHousehold = facts?.population != null && facts.households ? facts.population / facts.households : null
  const sexMale = facts?.male ?? nsoAge?.male ?? profile?.male ?? 0
  const sexFemale = facts?.female ?? nsoAge?.female ?? profile?.female ?? 0
  const institutionalGap = facts && profile ? censusInstitutionalGap(facts, profile) : null
  const ageBands = (nsoAge?.ageBands ?? profile?.ageBands ?? [])
    .slice()
    .sort((a, b) => (parseInt(a.band, 10) || 0) - (parseInt(b.band, 10) || 0))

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/places"><ArrowLeft size={13} /> All places</Link>
        <span>/</span>
        <Link href="/nepal">Nepal</Link>
        <span>/</span>
        {provinceSlug ? <Link href={`/provinces/${provinceSlug}`}>{province}</Link> : <span>{province}</span>}
        <span>/</span>
        <strong>{district.name}</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">{province} Province · District</p>
          <h1>{district.name}</h1>
          {area?.nameNe && <p className="place-ne">{area.nameNe}</p>}
          <p className="lede">
            {wiki?.extract
              ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
              : `Census, weather and places around ${district.name}.`}
          </p>
          <div className="place-hero-tags">
            {area?.areaSqKm != null && <span className="place-tag">{Math.round(area.areaSqKm).toLocaleString('en-IN')} km²</span>}
            <span className="place-tag">{palikas.length} local units</span>
            {(() => {
              const code = districtPostalCode(district.name)
              return code ? <PostalCodeTag code={code} title={`${district.name} district post office code (click to copy)`} /> : null
            })()}
            {facts?.censusYear && <span className="place-tag">Census {facts.censusYear}</span>}
            {coords && <span className="place-tag"><MapPin size={12} /> {coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            <img src={wiki.image} alt={`${district.name}`} loading="lazy" />
            <figcaption>Photo: Wikimedia Commons</figcaption>
          </figure>
        )}
      </section>

      <DistrictStatCards
        districtName={district.name} districtSlug={district.slug} provinceName={province}
        placeLabel={`${district.name} district`}
        palikas={palikaMapValues}
        cards={[
          { metric: 'population', label: 'Population', value: facts?.population != null ? nf.format(facts.population) : 'N/A', note: 'NSO district total' },
          { metric: 'households', label: 'Households', value: facts?.households != null ? nf.format(facts.households) : 'N/A', note: avgHousehold ? `${avgHousehold.toFixed(1)} people / home` : '' },
          { metric: 'literacy', label: 'Literacy', value: facts?.literacy != null ? `${facts.literacy.toFixed(1)}%` : 'N/A', note: 'age 5+, NSO published' },
          { metric: 'area', label: 'Area', value: area?.areaSqKm != null ? `${Math.round(area.areaSqKm).toLocaleString('en-IN')} km²` : 'N/A', note: `${palikas.length} local units` },
        ]}
      />

      {institutionalGap && institutionalGap.population > 0 && (
        <p className="muted" style={{ fontSize: '.78rem', marginTop: '.5rem' }}>
          The {profile ? nf.format(profile.population) : ''} people in {district.name}&apos;s palika rows ({profile?.units} local units) plus{' '}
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
          wiki={wiki}
          emptyText={loading ? 'Loading summary…' : 'No Wikipedia summary available for this district.'}
        />
        <PlaceWeatherPanel
          title="Weather today"
          weather={weather}
          condition={condition}
          pm25={pm}
          pmBand={pmBand}
          daily={daily}
          emptyText={loading ? 'Loading weather…' : 'Weather unavailable right now.'}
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

      {coords && (
        <section className="place-map-section">
          <div className="panel-head" style={{ marginBottom: '.6rem' }}>
            <h3><MapPin size={16} /> {district.name} in {province}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
              <Link
                href={`/map?lat=${coords.lat}&lon=${coords.lon}&zoom=10&from=${encodeURIComponent(`/districts/${district.slug}`)}`}
                className="text-button"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.72rem', fontWeight: 650 }}
              >
                <Compass size={13} /> Open national map <ArrowRight size={12} />
              </Link>
              {provinceSlug && <Link href={`/provinces/${provinceSlug}`} className="text-button">Province profile <ArrowRight size={13} /></Link>}
            </div>
          </div>
          <div className="place-map-box">
            <Link
              href={`/map?lat=${coords.lat}&lon=${coords.lon}&zoom=10&from=${encodeURIComponent(`/districts/${district.slug}`)}`}
              className="place-map-expand"
              aria-label={`Expand ${district.name} map in national map`}
              title="Expand in national map"
            ><Maximize2 size={16} /></Link>
            <DistrictMap
              geoSlug={provinceGeoSlug}
              districtName={district.name}
              districtSlug={district.slug}
              center={coords}
              palikas={palikaMarkers}
              places={nearbyMarkers}
              focus="district"
            />
          </div>
          <div className="province-map-legend">
            <span><i className="map-dot is-selected" /> {district.name} district</span>
            <span><i className="map-dot is-palika" /> Local units</span>
            {palikaMarkers.length > 0 && <span><i className="map-dot is-palika" /> Local unit</span>}
            {nearbyMarkers.length > 0 && <span><i className="map-dot is-attraction" /> Nearby place</span>}
          </div>
        </section>
      )}

      <section className="place-palikas">
        <div className="section-heading" style={{ marginBottom: '.8rem' }}>
          <h2>Local units</h2>
          <span className="muted">{palikas.length} municipalities &amp; rural municipalities</span>
        </div>
        {grouped.map(g => (
          <div key={g.kind} className="palika-group">
            <p className="palika-group-title">{KIND_LABEL[g.kind]} <span>({g.items.length})</span></p>
            <div className="palika-grid">
              {g.items.map(p => {
                const c = palikaCensusOf(census, p.name)
                return (
                  <Link key={p.slug} href={`/districts/${district.slug}/${p.slug}`} className="palika-card">
                    <strong>{p.name}</strong>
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
            <h2>Popular &amp; nearby places</h2>
            <span className="muted">Top landmarks and attractions in and around {district.name}, ranked by notability and proximity</span>
          </div>
          <div className="nearby-grid">
            {nearby.map(n => (
              <a key={n.title} href={n.url} target="_blank" rel="noreferrer" className="nearby-card">
                {n.image && <img src={n.image} alt={n.title} loading="lazy" />}
                <div>
                  <strong>{n.title}</strong>
                  <span className="nearby-dist">
                    {n.distanceKm} km away{n.sitelinks ? ` · ${n.sitelinks} Wikipedia editions` : ''}
                  </span>
                  <p>{excerpt(n.extract)}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="place-civic-row">
        <GovernmentAgencyDirectory scope="district" place={district.name} />
        <PlaceActiveProjects district={district.name} />
      </div>

      <p className="place-sources">
        Sources: NSO Census 2021 official district totals (bundled snapshot) · palika rows via BIPAD / NDRRMA · area &amp; names via DataNepal (COD) · weather &amp; air quality via Open-Meteo ·
        text and images via Wikipedia / Wikimedia Commons · active projects from the Drishti national project registry, each with its own official source.
      </p>
    </main>
  )
}

function excerpt(s: string): string {
  const t = s.trim()
  return t.length > 180 ? `${t.slice(0, 177)}…` : t
}


