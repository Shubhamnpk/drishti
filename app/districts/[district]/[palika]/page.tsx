'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Cloud, Compass, ExternalLink, Home, MapPin, Maximize2, Mountain, Users } from 'lucide-react'
import {
  KIND_LABEL, fetchDailyForecast, fetchDistrictGeoMeta, fetchDistrictPalikaCensus,
  fetchPlaceAreas, fetchRecommendedPlaces, fetchWikiSummary, findDistrict, findPalika, findProvinceByName, palikaCensusOf, palikaKey,
  palikasOfDistrict, provinceOfDistrict, wmoText, type DailyForecast, type DistrictGeoMeta, type NearbyPlace,
  type PlaceArea, type PlaceAreas, type WikiSummary,
} from '@/lib/places'
import { canonDistrictKey } from '@/lib/district-geo'
import { PROVINCE_INFO } from '@/lib/province-info'
import type { PalikaCensus } from '@/lib/bipad'
import { fetchNsoPalikaExtra, nsoDistrictCode, nsoMunicipalityCode, nsoProvinceCodeForName, type NsoPalikaExtra } from '@/lib/nso-census'
import { NsoTopChart } from '@/components/nso-top-chart'
import { fetchCurrentWeather, fetchCurrentPm25, type CurrentWeather } from '@/lib/meteo'
import { skyKind, pm25Band } from '@/lib/condition'
import { WeatherIcon } from '@/components/weather-icon'
import { GovernmentAgencyDirectory } from '@/components/government-agency-directory'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { LocalLeadershipCard } from '@/components/leadership-strip'

const DistrictMap = dynamic(() => import('@/components/district-map').then(m => m.DistrictMap), { ssr: false })

const nf = new Intl.NumberFormat('en-IN')

export default function PalikaPage() {
  const params = useParams()
  const districtSlug = String(params?.district ?? '')
  const palikaSlug = String(params?.palika ?? '')
  const district = useMemo(() => findDistrict(districtSlug), [districtSlug])
  const palika = useMemo(() => (district ? findPalika(district.name, palikaSlug) : undefined), [district, palikaSlug])

  const [census, setCensus] = useState<PalikaCensus | null>(null)
  // Undefined until the NSO Census fold is first opened; then fetched once.
  const [nso, setNso] = useState<NsoPalikaExtra | null | undefined>(undefined)
  const nsoRequestedRef = useRef(false)
  const [area, setArea] = useState<PlaceArea | null>(null)
  const [palikaAreas, setPalikaAreas] = useState<PlaceAreas['palikas']>({})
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
    setCensus(null); setNso(undefined); nsoRequestedRef.current = false; setWeather(null); setPm(null); setDaily([]); setWiki(null); setNearby([]); setArea(null)
    setPalikaAreas({}); setDistrictCoords(null)

    ;(async () => {
      const [meta, areas] = await Promise.all([
        fetchDistrictGeoMeta().catch(() => ({} as Record<string, DistrictGeoMeta>)),
        fetchPlaceAreas().catch(() => ({ provinces: {}, districts: {}, palikas: {} } as PlaceAreas)),
      ])
      if (cancelled) return
      const pa = areas.palikas[palikaKey(district.name, palika.slug)] ?? null
      setArea(pa)
      setPalikaAreas(areas.palikas)
      const g = meta[canonDistrictKey(district.name)]
      const districtArea = areas.districts[district.slug] ?? null
      const districtLat = g?.lat ?? districtArea?.lat ?? null
      const districtLon = g?.lon ?? districtArea?.lon ?? null
      if (districtLat != null && districtLon != null) setDistrictCoords({ lat: districtLat, lon: districtLon })
      const censusId = g?.id ?? null

      let lat = pa?.lat ?? g?.lat ?? null
      let lon = pa?.lon ?? g?.lon ?? null

      if (censusId != null) {
        try {
          const c = await fetchDistrictPalikaCensus(censusId)
          if (cancelled) return
          const row = palikaCensusOf(c.byName, palika.name) ?? null
          setCensus(row)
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
  }, [district, palika])

  if (!district || !palika) {
    return (
      <main className="content-wrap">
        <p className="eyebrow">Not found</p>
        <h1>Local unit not found</h1>
        <p className="muted">
          <Link href="/places" className="text-accent">Browse all places</Link>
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
  const mapCenter = coords ?? districtCoords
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
  const avgHousehold = census && census.households > 0 ? census.population / census.households : null
  const sexTotal = (census?.male ?? 0) + (census?.female ?? 0)

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/places"><ArrowLeft size={13} /> All places</Link>
        <span>/</span>
        <Link href="/nepal">Nepal</Link>
        <span>/</span>
        {provinceSlug ? <Link href={`/provinces/${provinceSlug}`}>{province}</Link> : <span>{province}</span>}
        <span>/</span>
        <Link href={`/districts/${district.slug}`}>{district.name}</Link>
        <span>/</span>
        <strong>{palika.name}</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">{province} · {district.name} · {KIND_LABEL[palika.kind]}</p>
          <h1>{palika.name}</h1>
          <p className="lede">
            {wiki?.extract
              ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
              : `A ${KIND_LABEL[palika.kind].toLowerCase()} in ${district.name} district, ${province}.`}
          </p>
          <div className="place-hero-tags">
            <span className="place-tag">{KIND_LABEL[palika.kind]}</span>
            <span className="place-tag">{district.name} district</span>
            {area?.areaSqKm != null && <span className="place-tag">{Math.round(area.areaSqKm).toLocaleString('en-IN')} km²</span>}
            {census && <span className="place-tag">Census {census.censusYear}</span>}
            {coords && <span className="place-tag"><MapPin size={12} /> {coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            <img src={wiki.image} alt={palika.name} loading="lazy" />
            <figcaption>Photo: Wikimedia Commons</figcaption>
          </figure>
        )}
      </section>

      <section className="place-stats">
        <Stat icon={<Users size={15} />} label="Population" value={census ? nf.format(census.population) : 'N/A'} note="census 2021" />
        <Stat icon={<Home size={15} />} label="Households" value={census ? nf.format(census.households) : 'N/A'} note={avgHousehold ? `${avgHousehold.toFixed(1)} people / home` : ''} />
        <Stat icon={<Users size={15} />} label="Literacy" value={census?.literacy != null ? `${census.literacy.toFixed(1)}%` : 'N/A'} note="age 5+" />
        <Stat icon={<Mountain size={15} />} label="Area" value={area?.areaSqKm != null ? `${area.areaSqKm.toFixed(1)} km²` : 'N/A'} note={KIND_LABEL[palika.kind]} />
      </section>

      <LocalLeadershipCard district={district.name} palika={palika.slug} name={palika.name} />

      <div className="place-two">
        <section className="panel place-about">
          <div className="panel-head"><h3><BookOpen size={16} /> About {palika.name}</h3></div>
          {wiki ? (
            <>
              <p className="place-body">{wiki.extract}</p>
              <a href={wiki.url} target="_blank" rel="noreferrer" className="text-button">Read on Wikipedia <ExternalLink size={13} /></a>
            </>
          ) : (
            <p className="muted">{loading ? 'Loading summary…' : 'No Wikipedia summary available for this place.'}</p>
          )}
        </section>

        <section className="panel place-weather">
          <div className="panel-head"><h3><Cloud size={16} /> Weather today</h3></div>
          {weather ? (
            <>
              <div className="place-wx-now">
                <span className="wx-halo"><WeatherIcon kind={skyKind(condition)} size={42} /></span>
                <div>
                  <strong>{weather.temperature_2m != null ? `${Math.round(weather.temperature_2m)}°C` : 'N/A'}</strong>
                  <span>{condition}</span>
                  <small>
                    {weather.relative_humidity_2m != null ? `${Math.round(weather.relative_humidity_2m)}% humidity` : ''}
                    {pm != null ? ` · PM2.5 ${pm.toFixed(1)} µg/m³` : ''}
                  </small>
                </div>
                {pmBand && <span className={`status-badge ${pmBand.cls}`}><span className="status-dot" />{pmBand.label}</span>}
              </div>
              {daily.length > 0 && (
                <div className="forecast-row">
                  {daily.map((d, i) => (
                    <div key={d.date} className="forecast-day">
                      <span>{i === 0 ? 'Today' : new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                      <WeatherIcon kind={skyKind(wmoText(d.code))} size={26} />
                      <b>{d.max != null ? `${Math.round(d.max)}°` : 'N/A'}</b>
                      <small>{d.min != null ? `${Math.round(d.min)}°` : 'N/A'}</small>
                      {d.rainChance != null && <small>{d.rainChance}% rain</small>}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="muted">{loading ? 'Loading weather…' : 'Weather unavailable right now.'}</p>
          )}
        </section>
      </div>

      {sexTotal > 0 && (
        <section className="panel place-sex">
          <div className="panel-head"><h3>Population split</h3><span className="muted">Census {census?.censusYear}</span></div>
          <div className="sex-bar">
            <span style={{ width: `${((census?.male ?? 0) / sexTotal) * 100}%` }} className="sex-male" />
            <span style={{ width: `${((census?.female ?? 0) / sexTotal) * 100}%` }} className="sex-female" />
          </div>
          <div className="sex-legend">
            <span><i className="dot sex-male" /> Male {nf.format(census?.male ?? 0)}</span>
            <span><i className="dot sex-female" /> Female {nf.format(census?.female ?? 0)}</span>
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
          fetchNsoPalikaExtra({ province: pcCode, district: dcCode, municipality: mcCode })
            .then(setNso)
            .catch(() => setNso(null))
        }}
      >
        <summary className="place-age-summary" title="Click to expand official Census 2021 detail for this local unit">
          <div className="panel-head">
            <h3>Census 2021 in detail</h3>
            <span className="place-age-meta"><span className="muted">NSO · official</span><ChevronDown size={15} className="place-age-chevron" aria-hidden="true" /></span>
          </div>
        </summary>

        {nso === undefined && <p className="muted" style={{ fontSize: '.78rem', margin: 0 }}>Loading official Census 2021 detail from NSO…</p>}
        {nso === null && <p className="muted" style={{ fontSize: '.78rem', margin: 0 }}>Official Census detail could not be loaded right now.</p>}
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
                  <span style={{ fontSize: '.58rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                  <strong style={{ display: 'block', fontSize: '1.05rem', marginTop: '.1rem', color: c }}>{val ?? 'N/A'}</strong>
                </div>
              ))}
            </div>

            <p className="muted" style={{ fontSize: '.78rem', margin: '.7rem 0 0', lineHeight: 1.6 }}>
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
              <NsoTopChart title="Religion" items={nso.religion} placeLabel={`${palika.name}, ${district.name}`} />
              <NsoTopChart title="Caste / ethnicity" items={nso.caste} placeLabel={`${palika.name}, ${district.name}`} />
            </div>

            <p className="muted" style={{ fontSize: '.68rem', margin: '.6rem 0 0' }}>
              Official NSO Census 2021 figures for this local unit. Household figures combine NSO ward tables. The chart preview shows the top five groups; hover (or tap) a slice or its list row for the count behind the share, and click a chart to open every published group with downloads.
            </p>
          </div>
        )}
      </details>

      {mapCenter && (
        <section className="place-map-section">
          <div className="panel-head" style={{ marginBottom: '.6rem' }}>
            <h3><MapPin size={16} /> {palika.name} in {district.name}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
              <Link
                href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=11&from=${encodeURIComponent(`/districts/${district.slug}/${palika.slug}`)}`}
                className="text-button"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.72rem', fontWeight: 650 }}
              >
                <Compass size={13} /> Open national map <ArrowRight size={12} />
              </Link>
              <Link href={`/districts/${district.slug}`} className="text-button">District profile <ArrowRight size={13} /></Link>
            </div>
          </div>
          <div className="place-map-box">
            <Link
              href={`/map?lat=${mapCenter.lat}&lon=${mapCenter.lon}&zoom=11&from=${encodeURIComponent(`/districts/${district.slug}/${palika.slug}`)}`}
              className="place-map-expand"
              aria-label={`Expand ${palika.name} map in national map`}
              title="Expand in national map"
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
            <span><i className="map-dot is-district" /> {district.name} outline</span>
            <span><i className="map-dot is-selected" /> {palika.name} boundary</span>
            <span><i className="map-dot is-palika" /> Other local units (click to open)</span>
            {nearbyMarkers.length > 0 && <span><i className="map-dot is-attraction" /> Recommended place</span>}
          </div>
        </section>
      )}

      {nearby.length > 0 && (
        <section className="place-nearby">
          <div className="section-heading" style={{ marginBottom: '.8rem' }}>
            <h2>Popular &amp; nearby places</h2>
            <span className="muted">Top landmarks and attractions within ~15 km of {palika.name}</span>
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
                  <p>{n.extract.length > 180 ? `${n.extract.slice(0, 177)}…` : n.extract}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="place-civic-row">
        <GovernmentAgencyDirectory scope="palika" place={palika.name} districtName={district.name} />
        <PlaceActiveProjects district={district.name} />
      </div>

      <p className="place-sources">
        Sources: NSO Census 2021 via BIPAD / NDRRMA and the official NSO Census API · weather &amp; air quality via Open-Meteo · text and images via Wikipedia / Wikimedia Commons.
      </p>
    </main>
  )
}

const pc = (v: number | null | undefined) => (v == null ? null : `${Math.round(v * 10) / 10}%`)

function Stat({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note?: string }) {
  return (
    <div className="place-stat">
      <span className="place-stat-icon">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  )
}
