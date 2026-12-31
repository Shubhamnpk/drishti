'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeMessage, placeName, placeNumber, placeDigits } from '@/lib/place-locale'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Building2, ChevronDown, Compass, GraduationCap, Home,
  MapPin, Maximize2, Mountain, Users,
} from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { PROVINCE_INFO } from '@/lib/province-info'
import {
  KIND_LABEL, KIND_ORDER, bundledPlaceAreas, fetchDailyForecast, fetchNearbyPlaces, fetchProvinceAttractions,
  fetchWikiSummary, findProvince, wmoText, type DailyForecast, type NearbyPlace,
  type ProvinceAttraction, type WikiSummary,
} from '@/lib/places'
import { canonDistrictKey, fetchBipadDistricts, type BipadDistrict } from '@/lib/district-geo'
import { fetchBipadDistrictVulnerability, type DistrictVulnerability } from '@/lib/bipad'
import { districtFacts, provinceFacts } from '@/lib/district-facts'
import { fetchNsoAgePopulation, fetchNsoAreaExtra, nsoProvinceCodeForSlug, type NsoAreaExtra, type NsoNationalPopulation } from '@/lib/nso-census'
import {
  fetchClimateSummary, fetchCurrentPm25, fetchCurrentWeather,
  type ClimateSummary, type CurrentWeather,
} from '@/lib/meteo'
import { pm25Band } from '@/lib/condition'
import { PlaceAboutPanel, PlaceWeatherPanel } from '@/components/place-panels'
import { AgeStructurePanel } from '@/components/age-structure-panel'
import { OnDemandNsoTopics } from '@/components/national-population-details'
import { GovernmentAgencyDirectory } from '@/components/government-agency-directory'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { SortableTh, TableShell, useTableSort } from '@/components/data-table'
import { sortRows } from '@/lib/table-sort'
import { ProvinceLeadership } from '@/components/leadership-strip'
import { ProvinceStatCards } from '@/components/province-stat-map'

const ProvinceMap = dynamic(() => import('@/components/province-map').then(m => m.ProvinceMap), { ssr: false })

const KIND_COLOR = {
  metropolitan: 'var(--accent)',
  sub_metropolitan: '#1a9e7a',
  municipality: '#e0a351',
  rural_municipality: '#8b5cf6',
} as const

type DistrictRow = {
  name: string
  slug: string
  population: number | null
  households: number | null
  literacy: number | null
  areaSqKm: number | null
  density: number | null
  units: number
}

type DistrictSortKey = 'name' | 'population' | 'households' | 'literacy' | 'area' | 'density' | 'units'

export default function ProvincePage() {
  const { locale, t } = useLanguage()
  const nf = useMemo(() => placeNumber(locale), [locale])
  const params = useParams()
  const slug = String(params?.province ?? '')
  const province = useMemo(() => findProvince(slug), [slug])
  const info = province ? PROVINCE_INFO[province.name] : undefined

  const areas = useMemo(bundledPlaceAreas, [])
  const [bipad, setBipad] = useState<BipadDistrict[]>([])
  const [nsoAge, setNsoAge] = useState<NsoNationalPopulation | null>(null)
  const [districtIds, setDistrictIds] = useState<Record<string, number>>({})
  // Undefined until the age panel is first opened; then fetched once.
  const [vuln, setVuln] = useState<DistrictVulnerability | null | undefined>(undefined)
  const vulnRequestedRef = useRef(false)
  // Undefined until the age panel is first opened; then NSO detail is fetched once.
  const [nso, setNso] = useState<NsoAreaExtra | null | undefined>(undefined)
  const nsoRequestedRef = useRef(false)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [pm, setPm] = useState<number | null>(null)
  const [daily, setDaily] = useState<DailyForecast[]>([])
  const [climate, setClimate] = useState<ClimateSummary | null>(null)
  const [wiki, setWiki] = useState<WikiSummary | null>(null)
  const [nearby, setNearby] = useState<NearbyPlace[]>([])
  const [attractions, setAttractions] = useState<ProvinceAttraction[]>([])
  const [loading, setLoading] = useState(true)
  const [censusLoading, setCensusLoading] = useState(true)
  const { sort, toggleSort } = useTableSort<DistrictSortKey>(
    { key: 'population', dir: -1 },
    { name: 'text', population: 'number', households: 'number', literacy: 'number', area: 'number', density: 'number', units: 'number' },
  )

  useEffect(() => {
    if (!province || !info) {
      setLoading(false)
      setCensusLoading(false)
      return
    }
    let cancelled = false

    setBipad([])
    setNsoAge(null)
    setDistrictIds({})
    setVuln(undefined)
    vulnRequestedRef.current = false
    setNso(undefined)
    nsoRequestedRef.current = false
    setWeather(null)
    setPm(null)
    setDaily([])
    setClimate(null)
    setWiki(null)
    setNearby([])
    setAttractions([])
    setLoading(true)
    setCensusLoading(true)

    const provinceDistricts = DISTRICTS.filter(d => d.province === province.name)
    const at = { lat: info.lat, lon: info.lon }

    ;(async () => {
      const [bipadRows, wikiSummary] = await Promise.all([
        fetchBipadDistricts(),
        fetchWikiSummary(`${province.name} Province`, province.name),
      ])
      if (cancelled) return

      setBipad(bipadRows)
      setWiki(wikiSummary)

      const byKey = new Map(
        bipadRows
          .filter(d => d.province === province.name)
          .map(d => [canonDistrictKey(d.name), d]),
      )
      const idsBySlug: Record<string, number> = {}
      for (const d of provinceDistricts) {
        const id = byKey.get(canonDistrictKey(d.name))?.id
        if (id != null) idsBySlug[d.slug] = id
      }
      setDistrictIds(idsBySlug)

      // District/province census totals come from the bundled NSO snapshot, so
      // they render complete even if a live call fails. The one live census call
      // here is the official NSO province age series.
      const pc = nsoProvinceCodeForSlug(province.slug)
      const jobs: Promise<void>[] = [
        (pc != null
          ? fetchNsoAgePopulation({ province: pc }).then(a => { if (!cancelled) setNsoAge(a) }).catch(() => {})
          : Promise.resolve()
        ).then(() => { if (!cancelled) setCensusLoading(false) }),
        fetchCurrentWeather(at).then(v => { if (!cancelled) setWeather(v) }),
        fetchCurrentPm25(at).then(v => { if (!cancelled) setPm(v) }),
        fetchDailyForecast(at.lat, at.lon, 5).then(v => { if (!cancelled) setDaily(v) }),
        fetchClimateSummary(at).then(v => { if (!cancelled) setClimate(v) }),
        fetchNearbyPlaces(at.lat, at.lon, 10000, 4).then(v => { if (!cancelled) setNearby(v) }),
        fetchProvinceAttractions(info.wikidata, 12).then(v => { if (!cancelled) setAttractions(v) }),
      ]

      await Promise.all(jobs)
      if (!cancelled) setLoading(false)
    })().catch(() => {
      if (!cancelled) {
        setLoading(false)
        setCensusLoading(false)
      }
    })

    return () => { cancelled = true }
  }, [province, info])

  if (!province) {
    return (
      <main className="content-wrap">
        <p className="eyebrow">{t(placeMessages["Not found"])}</p>
        <h1>{t(placeMessages["Province not found"])}</h1>
        <p className="muted">
          There is no province at &ldquo;{slug}&rdquo;. <Link href="/places" className="text-accent">{t(placeMessages["Browse all places"])}</Link>.
        </p>
      </main>
    )
  }

  const provinceDistricts = DISTRICTS
    .filter(d => d.province === province.name)
    .sort((a, b) => a.name.localeCompare(b.name))
  const units = LOCAL_UNITS.filter(u => u.province === province.name)
  const kindCounts = KIND_ORDER.map(kind => ({
    kind,
    count: units.filter(u => u.kind === kind).length,
  }))
  const metroUnits = units
    .filter(u => u.kind === 'metropolitan' || u.kind === 'sub_metropolitan')
    .sort((a, b) => a.name.localeCompare(b.name))
  const groupedUnits = KIND_ORDER
    .map(kind => ({ kind, items: units.filter(u => u.kind === kind).sort((a, b) => a.name.localeCompare(b.name)) }))
    .filter(group => group.items.length)

  const rows: DistrictRow[] = provinceDistricts.map(district => {
    const facts = districtFacts(district.name)
    const areaSqKm = areas?.districts[district.slug]?.areaSqKm ?? facts?.areaSqKm ?? null
    const districtUnits = LOCAL_UNITS.filter(u => u.district === district.name).length
    return {
      name: district.name,
      slug: district.slug,
      population: facts?.population ?? null,
      households: facts?.households ?? null,
      literacy: facts?.literacy ?? null,
      areaSqKm,
      density: facts?.population != null && areaSqKm && areaSqKm > 0 ? facts.population / areaSqKm : null,
      units: districtUnits,
    }
  })

  const sortedRows = sortRows(rows, sort, {
    name: row => row.name,
    population: row => row.population,
    households: row => row.households,
    literacy: row => row.literacy,
    area: row => row.areaSqKm,
    density: row => row.density,
    units: row => row.units,
  })

  // Published NSO province totals (bundled snapshot), never a sum of whichever
  // live district fetches happened to succeed. Literacy is the published
  // province rate, not a mean of district percentages.
  const pfacts = provinceFacts(province.name)
  const sums = {
    population: pfacts?.population ?? 0,
    male: pfacts?.male ?? nsoAge?.male ?? 0,
    female: pfacts?.female ?? nsoAge?.female ?? 0,
    households: pfacts?.households ?? 0,
    year: pfacts ? '2021' : '',
  }

  const provinceAreaRow = areas?.provinces[province.slug]
  const districtArea = rows.reduce((sum, row) => sum + (row.areaSqKm ?? 0), 0)
  const provinceArea = provinceAreaRow?.areaSqKm ?? districtArea
  const density = sums.population > 0 && provinceArea > 0 ? sums.population / provinceArea : null
  const literacy = pfacts?.literacy ?? null
  const avgHousehold = sums.households > 0 ? sums.population / sums.households : null
  const sexRatio = sums.female > 0 ? (sums.male / sums.female) * 100 : null

  const ageBands = (nsoAge?.ageBands ?? [])
    .slice()
    .sort((a, b) => (parseInt(a.band, 10) || 0) - (parseInt(b.band, 10) || 0))

  const mostPopulous = [...rows]
    .filter(row => row.population != null)
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0]
  const largest = [...rows]
    .filter(row => row.areaSqKm != null)
    .sort((a, b) => (b.areaSqKm ?? 0) - (a.areaSqKm ?? 0))[0]
  const mostLiterate = [...rows]
    .filter(row => row.literacy != null)
    .sort((a, b) => (b.literacy ?? 0) - (a.literacy ?? 0))[0]
  const mostUnits = [...rows].sort((a, b) => b.units - a.units)[0]

  const highlights = [
    mostPopulous && { label: 'Most populous district', value: mostPopulous.name, note: `${nf.format(mostPopulous.population ?? 0)} people`, href: `/districts/${mostPopulous.slug}` },
    largest && { label: 'Largest district', value: largest.name, note: `${nf.format(Math.round(largest.areaSqKm ?? 0))} km²`, href: `/districts/${largest.slug}` },
    mostLiterate && { label: 'Highest literacy', value: mostLiterate.name, note: `${(mostLiterate.literacy ?? 0).toFixed(1)}%`, href: `/districts/${mostLiterate.slug}` },
    mostUnits && { label: 'Most local units', value: mostUnits.name, note: `${mostUnits.units} units`, href: `/districts/${mostUnits.slug}` },
  ].filter((item): item is { label: string; value: string; note: string; href: string } => Boolean(item))

  const bipadByKey = new Map(
    bipad
      .filter(d => d.province === province.name)
      .map(d => [canonDistrictKey(d.name), d]),
  )
  const mapDistricts = rows.flatMap(row => {
    const geo = bipadByKey.get(canonDistrictKey(row.name))
    const local = areas?.districts[row.slug]
    const lat = geo?.lat ?? local?.lat
    const lon = geo?.lon ?? local?.lon
    return lat != null && lon != null
      ? [{ name: row.name, slug: row.slug, lat, lon, population: row.population }]
      : []
  })

  const condition = wmoText(weather?.weather_code)
  const pmBand = pm25Band(pm)
  const unitTotal = Math.max(1, units.length)
  const provincePcode = provinceAreaRow?.pcode
  const nearbyFiltered = nearby.filter(place => place.title.toLowerCase() !== (info?.capital ?? '').toLowerCase())
  const hasAttractions = attractions.length > 0
  const placeCards = hasAttractions
    ? attractions.map(place => ({
      title: place.title,
      extract: place.extract,
      image: place.image,
      url: place.url,
      note: `${place.sitelinks} Wikipedia editions`,
    }))
    : nearbyFiltered.map(place => ({
      title: place.title,
      extract: place.extract,
      image: place.image,
      url: place.url,
      note: `${place.distanceKm} km from ${info?.capital ?? 'the capital'}`,
    }))

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label={t(placeMessages["Breadcrumb"])}>
        <Link href="/places"><ArrowLeft size={13} /> {t(placeMessages["All places"])}</Link>
        <span>/</span>
        <Link href="/nepal">{t(placeMessages["Nepal"])}</Link>
        <span>/</span>
        <strong>{placeName(province.name, 'province', locale)}</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">{locale === 'ne' ? placeName(province.name, 'province', locale) : (info?.region ?? 'Nepal')} {t(placeMessages["· Province"])}</p>
          <h1>{placeName(province.name, 'province', locale)} {t(placeMessages.Province)}</h1>
          <p className="place-ne">{locale === 'ne' ? province.name : placeName(province.name, 'province', 'ne')}</p>
          <p className="lede">
            {locale === 'ne' ? t({en:'Census, districts, local government, geography and weather for {name} Province.',ne:'{name} प्रदेशको जनगणना, जिल्ला, स्थानीय सरकार, भूगोल र मौसम।'}, {name:placeName(province.name,'province',locale)}) : wiki?.extract
              ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
              : `Census, districts, local government, geography and weather for ${province.name} Province.`}
          </p>
          <div className="place-hero-tags">
            {info && <span className="place-tag"><MapPin size={12} /> {locale === 'ne' ? info.capitalNe : info.capital} {t(placeMessages["· capital"])}</span>}
            <span className="place-tag">{nf.format(provinceDistricts.length)} {t(placeMessages["districts"])}</span>
            <span className="place-tag">{nf.format(units.length)} {t(placeMessages["local units"])}</span>
            {provinceArea > 0 && <span className="place-tag">{nf.format(Math.round(provinceArea))} km²</span>}
            {provincePcode && <span className="place-tag">{provincePcode}</span>}
            {sums.year && <span className="place-tag">{sums.year === '2021' ? t(placeMessages['Census 2021']) : t(placeMessages.Census)+' '+placeDigits(sums.year,locale)}</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            <img src={wiki.image} alt={province.name} loading="lazy" />
            <figcaption>{t(placeMessages["Photo: Wikimedia Commons"])}</figcaption>
          </figure>
        )}
      </section>

      <ProvinceStatCards
        provinceName={province.name}
        cards={[
          { metric: 'population', label: t(placeMessages["Population"]), value: sums.population ? nf.format(sums.population) : t(placeMessages["N/A"]), note: sums.year ? `Census ${sums.year}` : t(placeMessages["Summed from districts"]) },
          { metric: 'households', label: t(placeMessages["Households"]), value: sums.households ? nf.format(sums.households) : t(placeMessages["N/A"]), note: avgHousehold ? `${avgHousehold.toFixed(1)} people / home` : '' },
          { metric: 'literacy', label: t(placeMessages["Literacy"]), value: literacy != null ? `${literacy.toFixed(1)}%` : t(placeMessages["N/A"]), note: t(placeMessages["age 5+"]) },
          { metric: 'area', label: t(placeMessages["Area"]), value: provinceArea > 0 ? `${nf.format(Math.round(provinceArea))} km²` : t(placeMessages["N/A"]), note: `${nf.format(provinceDistricts.length)} districts` },
          { metric: 'density', label: t(placeMessages["Density"]), value: density != null ? `${nf.format(Math.round(density))}/km²` : t(placeMessages["N/A"]), note: sexRatio != null ? `${sexRatio.toFixed(0)} males per 100 females` : '' },
          { metric: 'localUnits', label: t(placeMessages["Local units"]), value: nf.format(units.length), note: `${kindCounts.find(k => k.kind === 'metropolitan')?.count ?? 0} metropolitan` },
        ]}
      />

      {highlights.length > 0 && (
        <section className="province-highlights" aria-label={t(placeMessages["Province highlights"])}>
          {highlights.map(item => (
            <Link key={item.label} href={item.href} className="panel province-highlight">
              <span className="eyebrow">{t(placeMessage(item.label))}</span>
              <strong>{placeName(item.value,'district',locale)}</strong>
              <small>{item.note} <ArrowRight size={11} /></small>
            </Link>
          ))}
        </section>
      )}

      <div className="place-two">
        <PlaceAboutPanel
          title={`About ${province.name}`}
          summary={info && sums.year === '2021' ? t({
            en: '{name} Province has {districts} districts and {units} local units. Its capital is {capital}. The official 2021 census recorded {population} residents in {households} households.',
            ne: '{name} प्रदेशमा {districts} जिल्ला र {units} स्थानीय तह छन्। यसको राजधानी {capital} हो। राष्ट्रिय जनगणना २०७८ अनुसार {households} घरपरिवारमा {population} जनसङ्ख्या छ।',
          }, { name: placeName(province.name, 'province', locale), districts: nf.format(provinceDistricts.length), units: nf.format(units.length), capital: locale === 'ne' ? info.capitalNe : info.capital, population: nf.format(sums.population), households: nf.format(sums.households) }) : undefined}
          wiki={wiki}
          emptyText={loading ? t(placeMessages["Loading summary…"]) : t(placeMessages["No Wikipedia summary available for this province."])}
        />
        <PlaceWeatherPanel
          title={t(placeMessages["Capital weather"])}
          subtitle={locale === 'ne' ? info?.capitalNe : info?.capital}
          weather={weather}
          condition={condition}
          pm25={pm}
          pmBand={pmBand}
          daily={daily}
          emptyText={loading ? t(placeMessages["Loading weather…"]) : t(placeMessages["Weather unavailable right now."])}
        >
          {climate && (
            <div className="climate-strip">
              <div><span>{t(placeMessages["12-month mean"])}</span><strong>{climate.meanTemp != null ? `${climate.meanTemp.toFixed(1)}°C` : t(placeMessages["N/A"])}</strong></div>
              <div><span>{t(placeMessages["12-month rainfall"])}</span><strong>{climate.totalPrecip != null ? `${nf.format(Math.round(climate.totalPrecip))} mm` : t(placeMessages["N/A"])}</strong></div>
              <div><span>{t(placeMessages["Rain days"])}</span><strong>{climate.rainDays != null ? climate.rainDays : t(placeMessages["N/A"])}</strong></div>
            </div>
          )}
        </PlaceWeatherPanel>
      </div>

      <AgeStructurePanel
        male={sums.male}
        female={sums.female}
        censusYear={sums.year}
        ageBands={ageBands}
        ariaLabel={`Population by age band and gender, census ${sums.year}`}
        vulnerability={vuln}
        nso={nso}
        placeLabel={`${province.name} Province`}
        topicDetails={<OnDemandNsoTopics codes={{ province: nsoProvinceCodeForSlug(slug) ?? undefined }} placeLabel={`${province.name} Province`} />}
        onExpand={() => {
          // On demand only: NSO detail loads in one province call when the age
          // section is first opened; vulnerability below follows the same rule.
          if (!nsoRequestedRef.current) {
            nsoRequestedRef.current = true
            const pc = nsoProvinceCodeForSlug(slug)
            if (pc != null) {
              fetchNsoAreaExtra({ province: pc })
                .then(setNso)
                .catch(() => setNso(null))
            } else setNso(null)
          }
          // Census 2021 vulnerability loads for the province's districts only
          // when the age section is first opened, once.
          if (vulnRequestedRef.current) return
          vulnRequestedRef.current = true
          const ids = Object.values(districtIds)
          if (!ids.length) { setVuln(null); return }
          Promise.all(ids.map(id => fetchBipadDistrictVulnerability(id).catch(() => null)))
            .then(results => {
              const list = results.filter((v): v is DistrictVulnerability => v != null)
              if (!list.length) { setVuln(null); return }
              const wMean = (pick: (v: DistrictVulnerability) => number | null, weight: (v: DistrictVulnerability) => number) => {
                let sum = 0
                let wsum = 0
                for (const v of list) {
                  const x = pick(v)
                  if (x == null) continue
                  const w = weight(v)
                  sum += x * w
                  wsum += w
                }
                return wsum > 0 ? sum / wsum : null
              }
              setVuln({
                censusYear: list[0].censusYear,
                units: list.reduce((s, v) => s + v.units, 0),
                population: list.reduce((s, v) => s + v.population, 0),
                households: list.reduce((s, v) => s + v.households, 0),
                hdi: wMean(v => v.hdi, v => v.population),
                lifeExpectancy: wMean(v => v.lifeExpectancy, v => v.population),
                percapita: wMean(v => v.percapita, v => v.population),
                internetPct: wMean(v => v.internetPct, v => v.households),
                tapWaterPct: wMean(v => v.tapWaterPct, v => v.households),
                flushToiletPct: wMean(v => v.flushToiletPct, v => v.households),
              })
            })
            .catch(() => setVuln(null))
        }}
      />

      <div className="province-map-grid">
        <section>
          <div className="panel-head province-section-head">
            <div>
              <h3><MapPin size={16} /> {t(placeMessages["Province map"])}</h3>
            </div>
            <Link
              href={`/map?lat=${info?.lat ?? 28}&lon=${info?.lon ?? 84}&zoom=8&from=${encodeURIComponent(`/provinces/${province.slug}`)}`}
              className="text-button"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-label)', fontWeight: 650 }}
            >
              <Compass size={13} /> {t(placeMessages["Open national map"])} <ArrowRight size={12} />
            </Link>
          </div>
          <div className="place-map-box province-map-box">
            {info && <Link
              href={`/map?lat=${info.lat}&lon=${info.lon}&zoom=8&from=${encodeURIComponent(`/provinces/${province.slug}`)}`}
              className="place-map-expand"
              aria-label={`Expand ${province.name} map in national map`}
              title={t(placeMessages["Expand in national map"])}
            ><Maximize2 size={16} /></Link>}
            {info && (
              <ProvinceMap
                geoSlug={info.geoSlug}
                capital={{ name: info.capital, lat: info.lat, lon: info.lon }}
                districts={mapDistricts}
                attractions={attractions}
              />
            )}
          </div>
          <div className="province-map-legend">
            {info && <span><i className="map-dot is-capital" /> {locale === 'ne' ? info.capitalNe : info.capital} {t(placeMessages["capital"])}</span>}
            <span><i className="map-dot is-district" /> {t(placeMessages["District centre"])}</span>
            {hasAttractions && <span><i className="map-dot is-attraction" /> {t(placeMessages["Popular place"])}</span>}
          </div>
        </section>

        <section className="panel province-admin">
          <div className="panel-head"><h3><Building2 size={16} /> {t(placeMessages["Administration"])}</h3></div>
          <dl className="province-admin-list">
            <div><dt>{t(placeMessages["Capital"])}</dt><dd>{info ? (locale === 'ne' ? info.capitalNe : info.capital) : t(placeMessages['N/A'])}</dd></div>
            <div><dt>{t(placeMessages["Districts"])}</dt><dd>{nf.format(provinceDistricts.length)}</dd></div>
            <div><dt>{t(placeMessages["Local units"])}</dt><dd>{nf.format(units.length)}</dd></div>
            <div><dt>{t(placeMessages["OCHA code"])}</dt><dd>{provincePcode ?? 'N/A'}</dd></div>
          </dl>
          <div
            className="province-kind-bar"
            role="img"
            aria-label={`Local unit mix: ${kindCounts.map(kind => `${nf.format(kind.count)} ${t(placeMessage(KIND_LABEL[kind.kind]))}`).join(', ')}`}
          >
            {kindCounts.filter(kind => kind.count > 0).map(kind => (
              <span
                key={kind.kind}
                style={{ width: `${(kind.count / unitTotal) * 100}%`, background: KIND_COLOR[kind.kind] }}
                title={`${nf.format(kind.count)} ${t(placeMessage(KIND_LABEL[kind.kind]))}`}
              />
            ))}
          </div>
          <div className="province-kind-legend">
            {kindCounts.map(kind => (
              <span key={kind.kind}>
                <i style={{ background: KIND_COLOR[kind.kind] }} />
                {t(placeMessage(KIND_LABEL[kind.kind]))} {nf.format(kind.count)}
              </span>
            ))}
          </div>
          {metroUnits.length > 0 && (
            <>
              <p className="province-admin-label">{t(placeMessages["Metropolitan & sub-metropolitan"])}</p>
              <div className="province-unit-chips">
                {metroUnits.map(unit => {
                  const district = provinceDistricts.find(d => d.name === unit.district)
                  return district ? (
                    <Link key={unit.slug} href={`/districts/${district.slug}/${unit.slug}`} className="province-unit-chip">
                      {placeName(unit.name,'palika',locale,unit.district)}
                      <ArrowRight size={10} />
                    </Link>
                  ) : null
                })}
              </div>
            </>
          )}
        </section>
      </div>

      <details open className="province-districts-section place-fold">
        <summary>
          <span className="place-fold-title place-fold-title-lg">{t(placeMessages["Districts in"])} {placeName(province.name,'province',locale)}</span>
          <span className="muted place-fold-note">{nf.format(provinceDistricts.length)} {t(placeMessages["districts · click a district for its full profile"])}</span>
          <ChevronDown size={16} className="place-fold-chevron" />
        </summary>
        <TableShell minWidth={780}>
          <table className="data-table">
            <thead>
              <tr>
                <SortableTh label={t(placeMessages["District"])} column="name" sort={sort} onSort={toggleSort} align="left" />
                <SortableTh label={t(placeMessages["Population"])} column="population" sort={sort} onSort={toggleSort} />
                <SortableTh label={t(placeMessages["Households"])} column="households" sort={sort} onSort={toggleSort} />
                <SortableTh label={t(placeMessages["Literacy"])} column="literacy" sort={sort} onSort={toggleSort} />
                <SortableTh label={t(placeMessages["Area"])} column="area" sort={sort} onSort={toggleSort} />
                <SortableTh label={t(placeMessages["Density"])} column="density" sort={sort} onSort={toggleSort} />
                <SortableTh label={t(placeMessages["Local units"])} column="units" sort={sort} onSort={toggleSort} />
              </tr>
            </thead>
            <tbody>
              {sortedRows.map(row => (
                <tr key={row.slug}>
                  <td className="is-left">
                    <Link href={`/districts/${row.slug}`} className="province-district-link">
                      {placeName(row.name,'district',locale)}
                      <ArrowRight size={11} />
                    </Link>
                  </td>
                  <td>{row.population != null ? nf.format(row.population) : censusLoading ? '…' : t(placeMessages["N/A"])}</td>
                  <td>{row.households != null ? nf.format(row.households) : censusLoading ? '…' : t(placeMessages["N/A"])}</td>
                  <td>{row.literacy != null ? `${row.literacy.toFixed(1)}%` : censusLoading ? '…' : t(placeMessages["N/A"])}</td>
                  <td>{row.areaSqKm != null ? nf.format(Math.round(row.areaSqKm)) : t(placeMessages["N/A"])}</td>
                  <td>{row.density != null ? nf.format(Math.round(row.density)) : t(placeMessages["N/A"])}</td>
                  <td>{nf.format(row.units)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="is-left">{t(placeMessages["Province total"])}</td>
                <td>{sums.population ? nf.format(sums.population) : t(placeMessages["N/A"])}</td>
                <td>{sums.households ? nf.format(sums.households) : t(placeMessages["N/A"])}</td>
                <td>{literacy != null ? `${literacy.toFixed(1)}%` : t(placeMessages["N/A"])}</td>
                <td>{provinceArea > 0 ? nf.format(Math.round(provinceArea)) : t(placeMessages["N/A"])}</td>
                <td>{density != null ? nf.format(Math.round(density)) : t(placeMessages["N/A"])}</td>
                <td>{nf.format(units.length)}</td>
              </tr>
            </tfoot>
          </table>
        </TableShell>
        <p className="province-table-note">
          {t(placeMessages["Population, households and literacy are the official NSO Census 2021 district and province totals (including the institutional population), from the bundled NSO snapshot. Area is the DataNepal / OCHA COD boundary figure."])}
        </p>
      </details>

      <details className="panel province-unit-browser">
        <summary>
          <span><Building2 size={15} /> {t(placeMessages["All"])} {nf.format(units.length)} {t(placeMessages["local units"])}</span>
          <small>{t(placeMessages["Grouped by type · each opens the local unit inside its district"])}</small>
          <ChevronDown size={15} className="province-unit-chevron" />
        </summary>
        {groupedUnits.map(group => (
          <div key={group.kind} className="palika-group">
            <p className="palika-group-title">{t(placeMessage(KIND_LABEL[group.kind]))} <span>({nf.format(group.items.length)})</span></p>
            <div className="palika-grid">
              {group.items.map(unit => {
                const district = provinceDistricts.find(d => d.name === unit.district)
                return district ? (
                  <Link key={`${unit.district}-${unit.slug}`} href={`/districts/${district.slug}/${unit.slug}`} className="palika-card">
                    <strong>{placeName(unit.name,'palika',locale,unit.district)}</strong>
                    <span>{placeName(unit.district,'district',locale)}</span>
                    <ArrowRight size={13} />
                  </Link>
                ) : null
              })}
            </div>
          </div>
        ))}
      </details>

      {placeCards.length > 0 && info && (
        <section className="place-nearby">
          <div className="section-heading province-section-head">
            <h2>{hasAttractions ? `Popular places in ${province.name}` : `Around ${info.capital}`}</h2>
            <span className="muted">
              {hasAttractions
                ? t(placeMessages["Ranked by Wikipedia language editions · marked on the map"])
                : t(placeMessages["Landmarks within ~10 km of the provincial capital"])}
            </span>
          </div>
          <div className="nearby-grid">
            {placeCards.map(place => (
              <a key={place.title} href={place.url} target="_blank" rel="noreferrer" className="nearby-card">
                {place.image && <img src={place.image} alt={place.title} loading="lazy" />}
                <div>
                  <strong>{place.title}</strong>
                  <span className="nearby-dist">{place.note}</span>
                  {place.extract && <p>{excerpt(place.extract)}</p>}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <ProvinceLeadership province={province.name} />

      <div className="place-civic-row">
        <GovernmentAgencyDirectory scope="province" place={province.name} />
        <PlaceActiveProjects province={province.name} />
      </div>

      <p className="place-sources">
        Sources: NSO Census 2021 official province and district totals (bundled snapshot) · administrative areas, Nepali names and OCHA codes via DataNepal / OCHA COD ·
        weather, air quality and rolling 12-month climate via Open-Meteo · text and images via Wikipedia / Wikimedia Commons ·
        popular places ranked from Wikidata sitelinks · provincial capitals from the national map layer ·
        active projects from the Drishti national project registry, each with its own official source.
      </p>
    </main>
  )
}

function excerpt(value: string): string {
  const text = value.trim()
  return text.length > 180 ? `${text.slice(0, 177)}…` : text
}


