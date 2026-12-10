import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  ArrowLeft, ArrowRight, BookOpen, Building2, ChevronDown, Cloud, Compass, ExternalLink, GraduationCap,
  HeartPulse, Home, Landmark, MapPin, Maximize2, Mountain, Users,
} from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import {
  districtsOfProvince, fetchDailyForecast, fetchPlaceAreas, fetchProvinceAttractions, fetchWikiSummary,
  palikasOfDistrict, wmoText, KIND_LABEL, type PlaceAreas,
} from '@/lib/places'
import { PROVINCE_INFO } from '@/lib/province-info'
import {
  HOR_2082, HOR_PR_2082, NATIONAL_ASSEMBLY, PA_2079, PA_PR_2079, leaderById, leadershipCounts, partyShort,
} from '@/lib/leadership'
import { CABINET_AS_OF, CABINET_SOURCE, MINISTERS, PRIME_MINISTER } from '@/lib/cabinet'
import { fetchEconomyPeople, type WbDataPoint } from '@/lib/api'
import { fetchCurrentPm25, fetchCurrentWeather, NEPAL_DISTRICT_CENTERS } from '@/lib/meteo'
import { pm25Band, skyKind } from '@/lib/condition'
import { WeatherIcon } from '@/components/weather-icon'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { NepalMap } from '@/components/nepal-map-lazy'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Nepal',
  description:
    'Nepal as one country page: the Prime Minister and Council of Ministers, federal, provincial and local leadership counts, then all 7 provinces, 77 districts and 753 local units.',
  path: '/nepal',
})

export const revalidate = 3600

const nf = new Intl.NumberFormat('en-IN')

const KIND_COLOR = {
  metropolitan: 'var(--accent)',
  sub_metropolitan: '#1a9e7a',
  municipality: '#e0a351',
  rural_municipality: '#8b5cf6',
} as const

const KIND_LABEL_ORDER = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality'] as const

/** Latest point in a World Bank series (highest year wins, order independent). */
function latest(points: WbDataPoint[] | undefined): WbDataPoint | null {
  if (!points?.length) return null
  return points.reduce((best, point) => (Number(point.year) > Number(best.year) ? point : best), points[0])
}

function Stat({ icon, label, value, note }: { icon: ReactNode; label: string; value: string; note?: string }) {
  return (
    <div className="place-stat">
      <span className="place-stat-icon">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  )
}

const EXPLORE_LINKS: { href: string; title: string; note: string }[] = [
  { href: '/economy', title: 'Economy', note: 'Growth, inflation, debt, trade and jobs indicators from the World Bank and IMF' },
  { href: '/projects', title: 'Development projects', note: 'World Bank projects active across Nepal, by province and sector' },
  { href: '/market', title: 'NEPSE market', note: 'Benchmark index, sector heatmap and the full company board' },
  { href: '/environment', title: 'Environment', note: 'Live weather, air quality, river levels and earthquake feeds' },
  { href: '/disasters', title: 'Disasters and incidents', note: 'BIPAD alerts, incidents and losses by district' },
  { href: '/map', title: 'National map', note: 'Infrastructure, hydropower and hazards on one interactive map' },
  { href: '/bills', title: 'Parliament bills', note: 'Bills before the federal parliament and their status' },
  { href: '/procurement', title: 'Procurement', note: 'Public procurement notices from government agencies' },
  { href: '/agencies', title: 'Government agencies', note: 'Ministries, departments and commissions directory' },
  { href: '/datasets', title: 'Open datasets', note: 'The data catalogue behind this site, with sources' },
  { href: '/news', title: 'News', note: 'Current headlines from Nepali media' },
  { href: '/calendar', title: 'Calendar', note: 'Upcoming events, deadlines and public dates' },
]

export default async function NepalPage() {
  const [wiki, people, areasResult, weather, pm25, daily, provinceAttractions] = await Promise.all([
    fetchWikiSummary('Nepal'),
    fetchEconomyPeople().catch(() => null),
    fetchPlaceAreas().catch(() => ({ provinces: {}, districts: {}, palikas: {} }) as PlaceAreas),
    fetchCurrentWeather(NEPAL_DISTRICT_CENTERS.Kathmandu).catch(() => null),
    fetchCurrentPm25(NEPAL_DISTRICT_CENTERS.Kathmandu).catch(() => null),
    fetchDailyForecast(NEPAL_DISTRICT_CENTERS.Kathmandu.lat, NEPAL_DISTRICT_CENTERS.Kathmandu.lon, 5).catch(() => []),
    Promise.all(
      PROVINCES.map(province => {
        const info = PROVINCE_INFO[province.name]
        return info ? fetchProvinceAttractions(info.wikidata, 8).catch(() => []) : Promise.resolve([])
      }),
    ).catch(() => PROVINCES.map(() => [])),
  ])

  const pop = latest(people?.population)
  const literacy = latest(people?.literacy)
  const lifeExpectancy = latest(people?.lifeExpectancy)

  const districtAreas = DISTRICTS.map(d => areasResult.districts[d.slug]?.areaSqKm ?? null)
  const totalArea = districtAreas.filter((v): v is number => v != null && v > 0).reduce((sum, v) => sum + v, 0)
  const density = pop && totalArea > 0 ? pop.value! / totalArea : null

  // Every cabinet member is also a House member (FPTP or PR), so lib/cabinet.ts
  // carries the verified join into the leadership directory for photo, seat and party.
  const pmLeader = leaderById(PRIME_MINISTER.leaderId)

  const counts = leadershipCounts()

  // Combined party tallies across constituency and proportional seats, keyed
  // by the short label so spelling variants of the same party merge.
  const mergeTally = (lists: { name: string; seats: number }[][]) => {
    const merged = new Map<string, number>()
    for (const list of lists) {
      for (const party of list) {
        const label = partyShort(party.name)
        merged.set(label, (merged.get(label) ?? 0) + party.seats)
      }
    }
    return [...merged.entries()].sort((a, b) => b[1] - a[1])
  }
  const federalTally = mergeTally([HOR_2082.parties, HOR_PR_2082.parties])
  const nationalTally = mergeTally([
    NATIONAL_ASSEMBLY.parties.filter(party => party.name).map(party => ({ name: party.name as string, seats: party.seats })),
  ])
  const nationalNominated = NATIONAL_ASSEMBLY.parties.find(party => !party.name)?.seats ?? 0
  const provincialTally = mergeTally([PA_2079.parties, PA_PR_2079.parties])

  // National map data: every province's most-linked popular places, deduped
  // across provinces and ranked by Wikipedia language editions, plus each
  // district centre point from the DataNepal places snapshot.
  const attractionByTitle = new Map<string, (typeof provinceAttractions)[number][number]>()
  for (const list of provinceAttractions) {
    for (const place of list) {
      const key = place.title.toLowerCase()
      const existing = attractionByTitle.get(key)
      if (!existing || place.sitelinks > existing.sitelinks) attractionByTitle.set(key, place)
    }
  }
  const popularPlaces = [...attractionByTitle.values()]
    .sort((a, b) => b.sitelinks - a.sitelinks)
    .slice(0, 28)
    .map(place => ({
      title: place.title,
      lat: place.lat,
      lon: place.lon,
      url: place.url,
      note: place.extract ? place.extract.split('. ')[0] : undefined,
      image: place.image,
      extract: place.extract,
      sitelinks: place.sitelinks,
    }))
  const mapDistricts = DISTRICTS.flatMap(district => {
    const area = areasResult.districts[district.slug]
    return area?.lat != null && area?.lon != null
      ? [{ name: district.name, slug: district.slug, lat: area.lat, lon: area.lon }]
      : []
  })
  const geoSlugs = PROVINCES
    .map(province => PROVINCE_INFO[province.name]?.geoSlug)
    .filter((slug): slug is string => Boolean(slug))
  const capitalPoint = NEPAL_DISTRICT_CENTERS.Kathmandu
  const kindCounts = KIND_LABEL_ORDER.map(kind => ({
    kind,
    count: LOCAL_UNITS.filter(u => u.kind === kind).length,
  }))
  const metroUnits = LOCAL_UNITS.filter(u => u.kind === 'metropolitan' || u.kind === 'sub_metropolitan')
  const condition = weather ? wmoText(weather.weather_code) : 'Unknown'
  const pmBand = pm25Band(pm25)
  const lede = wiki?.extract
    ? wiki.extract.split('. ').slice(0, 2).join('. ') + (wiki.extract.split('. ').length > 2 ? '.' : '')
    : 'Seven provinces, 77 districts and 753 local units, with the federal government, provincial assemblies and every elected ward committee in between.'

  return (
    <main className="content-wrap">
      <nav className="place-crumbs" aria-label="Breadcrumb">
        <Link href="/places"><ArrowLeft size={13} /> All places</Link>
        <span>/</span>
        <strong>Nepal</strong>
      </nav>

      <section className="place-hero">
        <div className="place-hero-copy">
          <p className="eyebrow">Federal Democratic Republic of Nepal</p>
          <h1>Nepal</h1>
          <p className="place-ne">नेपाल</p>
          <p className="lede">{lede}</p>
          <div className="place-hero-tags">
            <span className="place-tag"><Home size={12} /> Kathmandu · capital</span>
            <span className="place-tag">{PROVINCES.length} provinces</span>
            <span className="place-tag">{DISTRICTS.length} districts</span>
            <span className="place-tag">{nf.format(LOCAL_UNITS.length)} local units</span>
            {totalArea > 0 && <span className="place-tag">{nf.format(Math.round(totalArea))} km²</span>}
            {pop && <span className="place-tag">Population {pop.year}</span>}
          </div>
        </div>
        {wiki?.image && (
          <figure className="place-hero-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wiki.image} alt="Nepal" loading="lazy" />
            <figcaption>Photo: Wikimedia Commons</figcaption>
          </figure>
        )}
      </section>

      <section className="place-stats province-facts">
        <Stat icon={<Users size={15} />} label="Population" value={pop?.value ? nf.format(Math.round(pop.value)) : 'N/A'} note={pop ? `World Bank ${pop.year}` : 'World Bank'} />
        <Stat icon={<GraduationCap size={15} />} label="Adult literacy" value={literacy?.value != null ? `${literacy.value.toFixed(1)}%` : 'N/A'} note={literacy ? `World Bank ${literacy.year}` : ''} />
        <Stat icon={<HeartPulse size={15} />} label="Life expectancy" value={lifeExpectancy?.value != null ? `${lifeExpectancy.value.toFixed(1)} years` : 'N/A'} note={lifeExpectancy ? `World Bank ${lifeExpectancy.year}` : ''} />
        <Stat icon={<Mountain size={15} />} label="Area" value={totalArea > 0 ? `${nf.format(Math.round(totalArea))} km²` : 'N/A'} note="77 districts summed" />
        <Stat icon={<MapPin size={15} />} label="Density" value={density != null ? `${nf.format(Math.round(density))}/km²` : 'N/A'} note={pop ? `Population ${pop.year}` : ''} />
        <Stat icon={<Building2 size={15} />} label="Local units" value={nf.format(LOCAL_UNITS.length)} note={`${kindCounts.find(k => k.kind === 'metropolitan')?.count ?? 0} metropolitan`} />
      </section>

      <div className="place-two">
        <section className="panel place-about">
          <div className="panel-head"><h3><BookOpen size={16} /> About Nepal</h3></div>
          {wiki ? (
            <>
              <p className="place-body">{wiki.extract}</p>
              <a href={wiki.url} target="_blank" rel="noreferrer" className="text-button">Read on Wikipedia <ExternalLink size={13} /></a>
            </>
          ) : (
            <p className="muted">No Wikipedia summary available right now.</p>
          )}
        </section>

        <section className="panel place-weather">
          <div className="panel-head">
            <h3><Cloud size={16} /> Capital weather</h3>
            <span className="muted">Kathmandu</span>
          </div>
          {weather ? (
            <>
              <div className="place-wx-now">
                <span className="wx-halo"><WeatherIcon kind={skyKind(condition)} size={42} /></span>
                <div>
                  <strong>{weather.temperature_2m != null ? `${Math.round(weather.temperature_2m)}°C` : 'N/A'}</strong>
                  <span>{condition}</span>
                  <small>
                    {weather.relative_humidity_2m != null ? `${Math.round(weather.relative_humidity_2m)}% humidity` : ''}
                    {pm25 != null ? ` · PM2.5 ${pm25.toFixed(1)} µg/m³` : ''}
                  </small>
                </div>
                {pmBand && <span className={`status-badge ${pmBand.cls}`}><span className="status-dot" />{pmBand.label}</span>}
              </div>
              {daily.length > 0 && (
                <div className="forecast-row">
                  {daily.map((day, index) => (
                    <div key={day.date} className="forecast-day">
                      <span>{index === 0 ? 'Today' : new Date(day.date).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                      <WeatherIcon kind={skyKind(wmoText(day.code))} size={26} />
                      <b>{day.max != null ? `${Math.round(day.max)}°` : 'N/A'}</b>
                      <small>{day.min != null ? `${Math.round(day.min)}°` : 'N/A'}</small>
                      {day.rainChance != null && <small>{day.rainChance}% rain</small>}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="muted">Weather unavailable right now.</p>
          )}
        </section>
      </div>

      <section className="panel nepal-cabinet" aria-labelledby="nepal-cabinet-title">
        <div className="panel-head">
          <h3 id="nepal-cabinet-title"><Landmark size={16} /> Council of Ministers</h3>
          <span className="place-tag">Government of Nepal · {CABINET_AS_OF}</span>
        </div>

        <article className="rep-row nepal-pm">
          <div className="rep-person">
            {pmLeader?.photo && (
              <Link href={`/leadership/${pmLeader.id}`} className="rep-photo-link" aria-label={`${PRIME_MINISTER.name} profile`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="rep-photo" src={pmLeader.photo} alt="" width={140} height={170} />
              </Link>
            )}
            <div>
              {pmLeader ? (
                <Link href={`/leadership/${pmLeader.id}`} className="rep-name-link">
                  <strong>{PRIME_MINISTER.name}</strong>
                </Link>
              ) : (
                <strong>{PRIME_MINISTER.name}</strong>
              )}
              <small>
                Prime Minister{PRIME_MINISTER.alsoHolds ? `, also ${PRIME_MINISTER.alsoHolds}` : ''} · in office since{' '}
                {PRIME_MINISTER.tookOffice}
                {pmLeader ? ` · MP for ${pmLeader.area}` : ''}
              </small>
            </div>
          </div>
          <span className="place-tag">{pmLeader ? partyShort(pmLeader.party) : 'RSP'}</span>
        </article>

        <div className="nepal-ministers">
          {MINISTERS.map(minister => {
            const leader = leaderById(minister.leaderId)
            return (
              <article key={minister.name} className="nepal-minister">
                <div className="rep-person">
                  {leader?.photo && (
                    <Link href={`/leadership/${leader.id}`} className="rep-photo-link" aria-label={`${minister.name} profile`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="rep-photo" src={leader.photo} alt="" loading="lazy" width={140} height={170} />
                    </Link>
                  )}
                  <div>
                    {leader ? (
                      <Link href={`/leadership/${leader.id}`} className="rep-name-link">
                        <strong>{minister.name}</strong>
                      </Link>
                    ) : (
                      <strong>{minister.name}</strong>
                    )}
                    <span>{minister.portfolio.replace(/^Minister of /, '')}</span>
                    <small>
                      {leader ? `${leader.id.startsWith('pr-') ? 'PR MP' : 'MP'} · ${leader.area} · ` : ''}Since {minister.tookOffice}
                    </small>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <p className="rep-note">
          The Prime Minister also holds the Defence portfolio, so the council is {MINISTERS.length + 1} people over{' '}
          {MINISTERS.length + 2} portfolios. Portfolios and start dates as published by the Office of the Prime
          Minister and Council of Ministers, checked {CABINET_AS_OF}. Photos, seats and party lines come from each
          minister&apos;s House of Representatives record in the leadership directory, linked from their name and
          photo.{' '}
          <a href={CABINET_SOURCE} target="_blank" rel="noreferrer" className="text-button">
            OPMCM ministers list <ExternalLink size={12} />
          </a>
        </p>
      </section>

      <section className="panel nepal-leadership" aria-labelledby="nepal-leadership-title">
        <div className="panel-head">
          <h3 id="nepal-leadership-title"><Landmark size={16} /> Leadership of Nepal</h3>
          <Link href="/leadership" className="text-button">All elected leaders <ArrowRight size={13} /></Link>
        </div>

        <h4 className="rep-subhead">Federal: House of Representatives (2082 BS)</h4>
        <div className="rep-tally">
          {federalTally.map(([label, seats]) => (
            <span key={label} className="rep-tally-item">
              <b>{seats}</b> {label}
            </span>
          ))}
        </div>
        <p className="rep-note">
          All {counts.federal} seats: {counts.federalFptp} constituency winners from the Election Commission and{' '}
          {counts.federalPr} proportional members from the Federal Parliament member registry. The commission
          publishes proportional party votes but no elected proportional names, so the registry is the source
          for those.{' '}
          <Link href="/leadership?tier=federal" className="text-button">Federal members <ArrowRight size={12} /></Link>
        </p>

        <h4 className="rep-subhead">National Assembly (upper house, staggered terms)</h4>
        <div className="rep-tally">
          {nationalTally.map(([label, seats]) => (
            <span key={label} className="rep-tally-item">
              <b>{seats}</b> {label}
            </span>
          ))}
          {nationalNominated > 0 && (
            <span className="rep-tally-item">
              <b>{nationalNominated}</b> Nominated
            </span>
          )}
        </div>
        <p className="rep-note">
          {counts.nationalAssembly} of {counts.nationalAssemblySeats} seats are filled in the current registry
          list: {counts.nationalAssembly - nationalNominated} elected on staggered six-year terms and{' '}
          {nationalNominated} nominated. Source: National Assembly secretariat member registry. The registry
          publishes no election symbol or vote count, so none is shown for upper house members.{' '}
          <Link href="/leadership?tier=federal&chamber=na" className="text-button">National Assembly members <ArrowRight size={12} /></Link>
        </p>

        <h4 className="rep-subhead">Provincial assemblies (2079 BS, still current)</h4>
        <div className="rep-tally">
          {provincialTally.map(([label, seats]) => (
            <span key={label} className="rep-tally-item">
              <b>{seats}</b> {label}
            </span>
          ))}
        </div>
        <p className="rep-note">
          {counts.provincial} elected members across the seven assemblies: {counts.provincialFptp} constituency
          winners from the Election Commission and {counts.provincialPr} proportional members from the published
          assembly lists, cross-checked against the commission&apos;s provincial proportional party votes.{' '}
          <Link href="/leadership?tier=provincial" className="text-button">Provincial members <ArrowRight size={12} /></Link>
        </p>

        <h4 className="rep-subhead">Local government (2079 BS)</h4>
        <p className="rep-note" style={{ marginTop: 0 }}>
          {nf.format(counts.local)} elected local office-holders: mayors and chairpersons, deputies, ward
          chairpersons and ward members (open, female and dalit female) in all 753 units.{' '}
          <Link href="/leadership?tier=local" className="text-button">Local leaders <ArrowRight size={12} /></Link>
          {counts.vacant > 0 && <> · {counts.vacant} local seats are marked vacant because the holder moved to parliament.</>}
        </p>
      </section>

      <section className="panel province-admin nepal-admin">
        <div className="panel-head"><h3><Building2 size={16} /> Administration</h3></div>
        <dl className="province-admin-list">
          <div><dt>Capital</dt><dd>Kathmandu</dd></div>
          <div><dt>Provinces</dt><dd>{PROVINCES.length}</dd></div>
          <div><dt>Districts</dt><dd>{DISTRICTS.length}</dd></div>
          <div><dt>Local units</dt><dd>{LOCAL_UNITS.length}</dd></div>
        </dl>
        <div
          className="province-kind-bar"
          role="img"
          aria-label={`Local unit mix: ${kindCounts.map(k => `${k.count} ${KIND_LABEL[k.kind]}`).join(', ')}`}
        >
          {kindCounts.filter(k => k.count > 0).map(k => (
            <span
              key={k.kind}
              style={{ width: `${(k.count / LOCAL_UNITS.length) * 100}%`, background: KIND_COLOR[k.kind] }}
              title={`${k.count} ${KIND_LABEL[k.kind]}`}
            />
          ))}
        </div>
        <div className="province-kind-legend">
          {kindCounts.map(k => (
            <span key={k.kind}>
              <i style={{ background: KIND_COLOR[k.kind] }} />
              {KIND_LABEL[k.kind]} {k.count}
            </span>
          ))}
        </div>
        <p className="province-admin-label">Metropolitan &amp; sub-metropolitan</p>
        <div className="province-unit-chips">
          {metroUnits.map(unit => {
            const district = DISTRICTS.find(d => d.name === unit.district)
            return district ? (
              <Link key={`${unit.district}-${unit.slug}`} href={`/districts/${district.slug}/${unit.slug}`} className="province-unit-chip">
                {unit.name}
                <ArrowRight size={10} />
              </Link>
            ) : null
          })}
        </div>
      </section>

      <section className="panel nepal-map-panel" aria-labelledby="nepal-map-title">
        <div className="panel-head">
          <h3 id="nepal-map-title"><MapPin size={16} /> Nepal map</h3>
          <Link
            href={`/map?lat=${capitalPoint.lat}&lon=${capitalPoint.lon}&zoom=7&from=${encodeURIComponent('/nepal')}`}
            className="text-button"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', fontSize: '.72rem', fontWeight: 650 }}
          >
            <Compass size={13} /> Open national map <ArrowRight size={12} />
          </Link>
        </div>
        <div className="place-map-box province-map-box">
          <Link
            href={`/map?lat=${capitalPoint.lat}&lon=${capitalPoint.lon}&zoom=7&from=${encodeURIComponent('/nepal')}`}
            className="place-map-expand"
            aria-label="Expand Nepal map in national map"
            title="Expand in national map"
          >
            <Maximize2 size={16} />
          </Link>
          <NepalMap
            geoSlugs={geoSlugs}
            capital={{ name: 'Kathmandu', lat: capitalPoint.lat, lon: capitalPoint.lon }}
            districts={mapDistricts}
            attractions={popularPlaces}
          />
        </div>
        <div className="province-map-legend">
          <span><i className="map-dot is-capital" /> Kathmandu capital</span>
          <span><i className="map-dot is-district" /> District centre</span>
          {popularPlaces.length > 0 && <span><i className="map-dot is-attraction" /> Popular place</span>}
        </div>
        <p className="rep-note">
          Province outlines, all 77 district centres and the most linked landmarks and destinations in each
          province. Select a pin for its Wikipedia summary, or open a district marker for that district page.
        </p>
      </section>

      <section className="province-districts-section" aria-labelledby="nepal-hierarchy-title">
        <div className="section-heading province-section-head">
          <h2 id="nepal-hierarchy-title">Provinces, districts and palikas</h2>
          <span className="muted">Open a district for its palikas, then any palika for its full profile</span>
        </div>
      </section>

      {PROVINCES.map(province => {
        const districts = districtsOfProvince(province.name)
        const info = PROVINCE_INFO[province.name]
        const unitCount = districts.reduce((sum, d) => sum + palikasOfDistrict(d.name).length, 0)
        return (
          <section key={province.slug} className="panel nepal-province" aria-labelledby={`nepal-${province.slug}`}>
            <div className="panel-head">
              <h2 id={`nepal-${province.slug}`}>
                <Link href={`/provinces/${province.slug}`} className="rep-name-link">
                  {province.name} Province
                </Link>
              </h2>
              <span className="place-tag">
                {info ? `Capital ${info.capital}` : 'Nepal'} · {districts.length} districts · {unitCount} local units
              </span>
            </div>

            <details className="place-fold place-fold-inner">
              <summary>
                <span className="place-fold-title place-fold-title-sm">{districts.length} districts</span>
                <ChevronDown size={14} className="place-fold-chevron" />
              </summary>
              <div className="nepal-districts">
              {districts.map(district => {
                const palikas = palikasOfDistrict(district.name)
                return (
                  <article key={district.slug} className="nepal-district">
                    <div className="nepal-district-head">
                      <Link href={`/districts/${district.slug}`} className="rep-name-link">
                        <strong>{district.name}</strong>
                      </Link>
                      <span>
                        {palikas.length} local unit{palikas.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <details className="nepal-palikas">
                      <summary>Show palikas</summary>
                      <ul>
                        {palikas.map(unit => (
                          <li key={unit.slug}>
                            <Link href={`/districts/${district.slug}/${unit.slug}`}>
                              {unit.name}
                              <small> · {KIND_LABEL[unit.kind]}</small>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </article>
                )
              })}
              </div>
            </details>
          </section>
        )
      })}

      <PlaceActiveProjects />

      <section className="panel nepal-explore" aria-labelledby="nepal-explore-title">
        <div className="panel-head">
          <h3 id="nepal-explore-title"><Compass size={16} /> Explore Nepal in depth</h3>
        </div>
        <div className="nepal-explore-grid">
          {EXPLORE_LINKS.map(link => (
            <Link key={link.href} href={link.href} className="nepal-explore-card">
              <strong>{link.title}</strong>
              <span>{link.note}</span>
              <ArrowRight size={14} className="nepal-explore-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <p className="place-sources">
        Sources: population, literacy and life expectancy via World Bank · area summed from DataNepal district areas ·
        capital weather via Open-Meteo · text and image via Wikipedia / Wikimedia Commons · Council of Ministers via
        the Office of the Prime Minister and Council of Ministers ({CABINET_AS_OF}) · elected leaders via the Election
        Commission of Nepal result feed (federal 2082 BS; provincial and local 2079 BS), with proportional members
        from the Federal Parliament member registry (House) and the published assembly member lists (provinces) ·
        hierarchy (7 / 77 / 753) via DataNepal places snapshot in lib/geo-constants · map province outlines via
        COD-AB / OCHA geometry in public/geo/provinces, district centres via DataNepal and popular places via
        Wikidata and Wikipedia.
      </p>
    </main>
  )
}
