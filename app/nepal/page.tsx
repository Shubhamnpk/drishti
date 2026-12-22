import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  ArrowLeft, ArrowRight, Banknote, Beef, Bird, Building2, CalendarDays, ChartLine, ChevronDown, Clock3, Compass,
  Construction, Database, ExternalLink, FileText, Flag, Flower2, GraduationCap, HeartPulse, Home, Landmark, Leaf,
  Languages, Map as MapIcon, MapPin, Maximize2, Mountain, Music2, Newspaper, Palette, Phone, ScrollText,
  Shield, Trophy, TrendingUp, TriangleAlert, Users,
} from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import {
  districtsOfProvince, fetchDailyForecast, fetchPlaceAreas, fetchProvinceAttractions, fetchWikiSummary,
  palikasOfDistrict, wmoText, KIND_LABEL, type PlaceAreas,
} from '@/lib/places'
import { PROVINCE_INFO } from '@/lib/province-info'
import { NEPAL_CABINET, NEPAL_LEADERSHIP, type NepalTally } from '@/lib/nepal-snapshot'
import { ORG_KEY_HOLDERS, ORG_PHOTOS } from '@/lib/organogram'
import { NepalMinisters } from '@/components/nepal-ministers'
import { partyBranding } from '@/lib/party-branding'
import { fetchWhoNpl, WHO_CODES } from '@/lib/who'
import { fetchCurrentPm25, fetchCurrentWeather, NEPAL_DISTRICT_CENTERS } from '@/lib/meteo'
import { pm25Band } from '@/lib/condition'
import { PlaceAboutPanel, PlaceWeatherPanel } from '@/components/place-panels'
import { PlaceActiveProjects } from '@/components/place-active-projects'
import { NepalTallyChips } from '@/components/nepal-tally-chips'
import { NepalMap } from '@/components/nepal-map-lazy'
import { pageMetadata } from '@/lib/seo'
import { NPR_CODE } from '@/lib/currency'
import { NepalFlag } from '@/components/language-flags'
import { districtFacts } from '@/lib/district-facts'
import { districtVital } from '@/lib/district-vital'
import { NationalPopulationDetails } from '@/components/national-population-details'

export const metadata = pageMetadata({
  title: 'Nepal',
  description:
    'Nepal as one country page: the Prime Minister and Council of Ministers, federal, provincial and local leadership counts, then all 7 provinces, 77 districts and 753 local units.',
  path: '/nepal',
})

export const revalidate = 3600

const nf = new Intl.NumberFormat('en-IN')

/** National Statistics Office, National Population and Housing Census 2021 key findings. Verified counts only. */
const CENSUS_POPULATION = 29164578
const CENSUS_LITERACY_RATE = 76.2
const CENSUS_DENSITY = 198

const COUNTRY_BASICS = [
  { label: 'Official language', value: 'Nepali', icon: Languages },
  { label: 'Currency', value: `Nepalese rupee (${NPR_CODE})`, icon: Banknote },
  { label: 'Time zone', value: 'Nepal Time · UTC+5:45', icon: Clock3 },
  { label: 'Calling code', value: '+977', icon: Phone },
] as const

const NATIONAL_SYMBOLS = [
  { label: 'National flag', value: 'Crimson double-pennon', icon: null },
  { label: 'National anthem', value: 'Sayaun Thunga Phool Ka', icon: Music2 },
  { label: 'National emblem', value: 'Coat of arms', icon: Shield },
  { label: 'National animal', value: 'Cow', icon: Beef },
  { label: 'National bird', value: 'Danphe · Himalayan monal', icon: Bird },
  { label: 'National flower', value: 'Rhododendron · Lali Gurans', icon: Flower2 },
  { label: 'National colour', value: 'Crimson', icon: Palette },
  { label: 'National sport', value: 'Volleyball', icon: Trophy },
] as const

/** Life expectancy is not a Census 2021 key figure, so it comes from the WHO
 *  Global Health Observatory series instead (both sexes, Nepal). */
function latestPoint(points: { year: string; value: number | null }[] | undefined): { year: string; value: number } | null {
  const real = (points ?? []).filter((point): point is { year: string; value: number } => typeof point.value === 'number' && Boolean(point.year))
  if (!real.length) return null
  return real.reduce((best, point) => (Number(point.year) > Number(best.year) ? point : best), real[0])
}

/** Whole days served since a cabinet start date, counted to the day the page
 *  was rendered. Dates in lib/cabinet.ts are the published OPMCM dates. */
function daysInOffice(since: string, asOf: Date): number {
  const start = new Date(`${since} UTC`)
  if (Number.isNaN(start.getTime())) return 0
  return Math.max(0, Math.floor((asOf.getTime() - start.getTime()) / 86_400_000))
}

function officeSpan(days: number): string {
  if (days < 1) return 'less than a day'
  if (days < 60) return `${days} day${days === 1 ? '' : 's'}`
  const months = Math.floor(days / 30.44)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'}`
  const years = Math.floor(months / 12)
  const rest = months % 12
  return `${years} year${years === 1 ? '' : 's'}${rest ? ` ${rest} month${rest === 1 ? '' : 's'}` : ''}`
}

const KIND_COLOR = {
  metropolitan: 'var(--accent)',
  sub_metropolitan: '#1a9e7a',
  municipality: '#e0a351',
  rural_municipality: '#8b5cf6',
} as const

const KIND_LABEL_ORDER = ['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality'] as const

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

/** Build the chip props on the server (slug and colour are not derivable in
 *  the client), then hand them to the client component that lazily renders
 *  the long tail behind "+N more". */
function TallyChips({ tally }: { tally: readonly NepalTally[] }) {
  return (
    <NepalTallyChips
      chips={tally.map(({ label, seats, slug }) => ({
        label,
        seats,
        href: `/parties/${slug}`,
        color: partyBranding(slug).color,
      }))}
    />
  )
}

const EXPLORE_LINKS = [
  { href: '/economy', title: 'Economy', note: 'Growth, inflation, debt, trade and jobs indicators from the World Bank and IMF', icon: TrendingUp },
  { href: '/projects', title: 'Development projects', note: 'World Bank projects active across Nepal, by province and sector', icon: Construction },
  { href: '/market', title: 'NEPSE market', note: 'Benchmark index, sector heatmap and the full company board', icon: ChartLine },
  { href: '/environment', title: 'Environment', note: 'Live weather, air quality, river levels and earthquake feeds', icon: Leaf },
  { href: '/disasters', title: 'Disasters and incidents', note: 'BIPAD alerts, incidents and losses by district', icon: TriangleAlert },
  { href: '/map', title: 'National map', note: 'Infrastructure, hydropower and hazards on one interactive map', icon: MapIcon },
  { href: '/bills', title: 'Parliament bills', note: 'Bills before the federal parliament and their status', icon: ScrollText },
  { href: '/procurement', title: 'Procurement', note: 'Public procurement notices from government agencies', icon: FileText },
  { href: '/agencies', title: 'Government agencies', note: 'Ministries, departments and commissions directory', icon: Building2 },
  { href: '/datasets', title: 'Open datasets', note: 'The data catalogue behind this site, with sources', icon: Database },
  { href: '/news', title: 'News', note: 'Current headlines from Nepali media', icon: Newspaper },
  { href: '/calendar', title: 'Calendar', note: 'Upcoming events, deadlines and public dates', icon: CalendarDays },
]

export default async function NepalPage() {
  const [wiki, areasResult, weather, pm25, daily, provinceAttractions, lifeExpSeries] = await Promise.all([
    fetchWikiSummary('Nepal'),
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
    fetchWhoNpl(WHO_CODES.LIFE_EXPECTANCY, 30).catch(() => []),
  ])

  const districtAreas = DISTRICTS.map(d => areasResult.districts[d.slug]?.areaSqKm ?? null)
  const totalArea = districtAreas.filter((v): v is number => v != null && v > 0).reduce((sum, v) => sum + v, 0)
  const lifeExp = latestPoint(lifeExpSeries)

  // Leadership tallies and the cabinet joins come from the frozen snapshot in
  // lib/nepal-snapshot.ts (rebuild with scripts/build-nepal-snapshot.ts), so this
  // page does not load the 35,000-record leadership directory to count parties.
  const { counts, federal: federalTally, national: nationalTally, nationalNominated, provincial: provincialTally, local: localTally } = NEPAL_LEADERSHIP
  const cabinet = NEPAL_CABINET
  const pm = cabinet.pm
  const cabinetAsOf = new Date()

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
  const nationalVitalRows = DISTRICTS.map(district => ({
    vital: districtVital(district.name),
    population: districtFacts(district.name)?.population ?? 0,
  })).filter(row => row.vital?.hdi != null && row.population > 0)
  const nationalHdi = nationalVitalRows.length
    ? nationalVitalRows.reduce((sum, row) => sum + (row.vital?.hdi ?? 0) * row.population, 0) / nationalVitalRows.reduce((sum, row) => sum + row.population, 0)
    : null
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
            <span className="place-tag">Population · Census 2021</span>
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
        <Stat icon={<Users size={15} />} label="Population" value={nf.format(CENSUS_POPULATION)} note="Census 2021" />
        <Stat icon={<GraduationCap size={15} />} label="Literacy rate" value={`${CENSUS_LITERACY_RATE}%`} note="Census 2021" />
        <Stat icon={<HeartPulse size={15} />} label="Life expectancy" value={lifeExp ? `${lifeExp.value.toFixed(1)} years` : 'N/A'} note={lifeExp ? `WHO ${lifeExp.year}` : 'WHO'} />
        <Stat icon={<Mountain size={15} />} label="Area" value={totalArea > 0 ? `${nf.format(Math.round(totalArea))} km²` : 'N/A'} note="77 districts summed" />
        <Stat icon={<MapPin size={15} />} label="Density" value={`${CENSUS_DENSITY}/km²`} note="Census 2021" />
        <Stat icon={<Building2 size={15} />} label="Local units" value={nf.format(LOCAL_UNITS.length)} note={`${kindCounts.find(k => k.kind === 'metropolitan')?.count ?? 0} metropolitan`} />
      </section>

      <div className="place-two">
        <PlaceAboutPanel title="About Nepal" wiki={wiki} emptyText="No Wikipedia summary available right now." />
        <PlaceWeatherPanel
          title="Capital weather"
          subtitle="Kathmandu"
          weather={weather}
          condition={condition}
          pm25={pm25}
          pmBand={pmBand}
          daily={daily}
          emptyText="Weather unavailable right now."
        />
      </div>

      <section aria-label="Nepal at a glance and national symbols" className="mb-3 rounded-xl border border-border-light bg-bg-elevated p-4 shadow-sm sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr] lg:gap-0">
          <div className="lg:pr-6">
            <h2 id="nepal-basics-title" className="mb-2 flex items-center gap-2 text-sm font-semibold tracking-tight text-text">
              <Compass size={15} className="text-accent" /> Nepal at a glance
            </h2>
            <dl className="divide-y divide-border-light">
              {COUNTRY_BASICS.map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-baseline justify-between gap-3 py-1.5">
                  <dt className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-text-secondary">
                    <Icon size={13} className="shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </dt>
                  <dd className="shrink-0 text-right text-xs font-semibold text-text">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="border-t border-border-light pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <h2 id="nepal-symbols-title" className="mb-2 flex items-center gap-2 text-sm font-semibold tracking-tight text-text">
              <Flag size={15} className="text-accent" /> National symbols
            </h2>
            <dl className="grid grid-cols-2 gap-x-4">
              {NATIONAL_SYMBOLS.map(({ label, value, icon: Icon }) => (
                <div key={label} className="min-w-0 py-1.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-text-tertiary">
                    {Icon ? <Icon size={12} className="shrink-0 text-accent" aria-hidden="true" /> : <NepalFlag size={16} />}
                    <span className="truncate">{label}</span>
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium leading-snug text-text">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Head of State + Head of Government, side by side, with a simple organogram */}
      <section className="panel nepal-government" aria-labelledby="nepal-government-title">
        <div className="panel-head">
          <h3 id="nepal-government-title"><Landmark size={16} /> Government of Nepal</h3>
          <span className="place-tag">Council of Ministers · {cabinet.asOf}</span>
        </div>

        <div className="nepal-gov-top grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          {/* President */}
          <article className="nepal-pm-card nepal-gov-card">
            <div className="nepal-pm-photo">
              {ORG_PHOTOS.President ? (
                <a href="https://en.wikipedia.org/wiki/Ram_Chandra_Paudel" target="_blank" rel="noreferrer" aria-label="Ram Chandra Paudel on Wikipedia">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ORG_PHOTOS.President} alt="President Ram Chandra Paudel" width={140} height={170} />
                </a>
              ) : (
                <div className="nepal-gov-placeholder"><Shield size={24} /></div>
              )}
            </div>
            <div className="nepal-pm-body">
              <p className="nepal-pm-role">President · Head of State</p>
              <a href="https://en.wikipedia.org/wiki/Ram_Chandra_Paudel" target="_blank" rel="noreferrer" className="rep-name-link">
                <strong className="nepal-gov-name">
                  {ORG_KEY_HOLDERS.find(h => h.office === 'President')?.name || 'N/A'}
                </strong>
              </a>
              <div className="nepal-pm-meta">
                <span>Since {ORG_KEY_HOLDERS.find(h => h.office === 'President')?.since || 'N/A'}</span>
                <span>Supreme Commander · Nepal Army</span>
              </div>
            </div>
          </article>

          {/* Prime Minister */}
          <article className="nepal-pm-card nepal-gov-card">
            <div className="nepal-pm-photo">
              {pm.photo && (
                <Link href={`/leadership/${pm.leaderId}`} aria-label={`${pm.name} profile`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pm.photo} alt="" width={140} height={170} />
                </Link>
              )}
            </div>
            <div className="nepal-pm-body">
              <p className="nepal-pm-role">Prime Minister{pm.alsoHolds ? ` · also ${pm.alsoHolds}` : ''}</p>
              <Link href={`/leadership/${pm.leaderId}`} className="rep-name-link">
                <strong className="nepal-gov-name">{pm.name}</strong>
              </Link>
              <div className="nepal-pm-meta">
                <span className="nepal-pm-days">
                  <b>{daysInOffice(pm.tookOffice, cabinetAsOf)}</b> days in office
                </span>
                <span>Since {pm.tookOffice}</span>
                {pm.party && <span className="place-tag">{pm.party}</span>}
              </div>
            </div>
          </article>

          {/* Vice President */}
          <article className="nepal-pm-card nepal-gov-card">
            <div className="nepal-pm-photo">
              <a href="https://en.wikipedia.org/wiki/Ram_Sahaya_Yadav" target="_blank" rel="noreferrer" aria-label="Ram Sahaya Yadav on Wikipedia" className="nepal-gov-placeholder" style={{ textDecoration: 'none' }}>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 500, color: 'var(--accent)' }}>RY</span>
              </a>
            </div>
            <div className="nepal-pm-body">
              <p className="nepal-pm-role">Vice President</p>
              <a href="https://en.wikipedia.org/wiki/Ram_Sahaya_Yadav" target="_blank" rel="noreferrer" className="rep-name-link">
                <strong className="nepal-gov-name">
                  {ORG_KEY_HOLDERS.find(h => h.office === 'Vice President')?.name || 'N/A'}
                </strong>
              </a>
              <div className="nepal-pm-meta">
                <span>Since {ORG_KEY_HOLDERS.find(h => h.office === 'Vice President')?.since || 'N/A'}</span>
              </div>
            </div>
          </article>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '.5rem' }}>
          <Link href="/leadership/organogram" className="text-button">
            Full organogram <ArrowRight size={12} />
          </Link>
        </div>

        {/* Ministers, collapsed behind a proper toggle with a preview strip */}
        <NepalMinisters
          people={cabinet.ministers.length + 1}
          portfolios={cabinet.ministers.length + 2}
          ministers={cabinet.ministers.map(minister => ({
            name: minister.name,
            portfolio: minister.portfolio.replace(/^Minister of /, ''),
            photo: minister.photo,
            leaderId: minister.leaderId,
            meta: `${minister.seatType && minister.area ? `${minister.seatType} · ${minister.area} · ` : ''}Since ${minister.tookOffice} · ${officeSpan(daysInOffice(minister.tookOffice, cabinetAsOf))}`,
          }))}
        />

        <p className="rep-note">
          The Prime Minister also holds the Defence portfolio, so the council is {cabinet.ministers.length + 1} people over{' '}
          {cabinet.ministers.length + 2} portfolios. Portfolios and start dates as published by the Office of the Prime
          Minister and Council of Ministers, checked {cabinet.asOf}. Photos, seats and party lines come from each
          minister&apos;s House of Representatives record in the leadership directory, linked from their name and
          photo, and are frozen into the country page snapshot.{' '}
          <a href={cabinet.source} target="_blank" rel="noreferrer" className="text-button">
            OPMCM ministers list <ExternalLink size={12} />
          </a>
        </p>
      </section>

      <section className="panel nepal-leadership" aria-labelledby="nepal-leadership-title">
        <div className="panel-head">
          <h3 id="nepal-leadership-title"><Landmark size={16} /> Leadership of Nepal</h3>
          <Link href="/leadership" className="text-button">All elected leaders <ArrowRight size={13} /></Link>
        </div>

        <div className="nepal-leadership-grid grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          <article className="nepal-lead-card">
            <div className="nepal-lead-card-head">
              <span className="nepal-lead-icon"><Landmark size={17} /></span>
              <div>
                <h4>House of Representatives</h4>
                <p>Federal parliament · 2082 BS</p>
              </div>
              <span className="nepal-lead-total"><strong>{counts.federal}</strong><small>seats</small></span>
            </div>
            <TallyChips tally={federalTally} />
            <p className="nepal-lead-note">
              {counts.federalFptp} constituency winners from the Election Commission · {counts.federalPr}{' '}
              proportional members from the Federal Parliament registry, which the commission does not publish
              names for.
            </p>
            <Link href="/leadership?tier=federal" className="text-button nepal-lead-more">Federal members <ArrowRight size={12} /></Link>
          </article>

          <article className="nepal-lead-card">
            <div className="nepal-lead-card-head">
              <span className="nepal-lead-icon"><Building2 size={17} /></span>
              <div>
                <h4>National Assembly</h4>
                <p>Upper house · staggered terms</p>
              </div>
              <span className="nepal-lead-total">
                <strong>{counts.nationalAssembly}</strong>
                <small>of {counts.nationalAssemblySeats} seats</small>
              </span>
            </div>
            <TallyChips tally={nationalTally} />
            <p className="nepal-lead-note">
              {counts.nationalAssembly - nationalNominated} elected on six-year terms · {nationalNominated}{' '}
              nominated. Source: National Assembly secretariat registry, which publishes no election symbols or
              vote counts.
            </p>
            <Link href="/leadership?tier=federal&chamber=na" className="text-button nepal-lead-more">National Assembly members <ArrowRight size={12} /></Link>
          </article>

          <article className="nepal-lead-card">
            <div className="nepal-lead-card-head">
              <span className="nepal-lead-icon"><Users size={17} /></span>
              <div>
                <h4>Provincial assemblies</h4>
                <p>Seven assemblies · 2079 BS, still current</p>
              </div>
              <span className="nepal-lead-total"><strong>{counts.provincial}</strong><small>members</small></span>
            </div>
            <TallyChips tally={provincialTally} />
            <p className="nepal-lead-note">
              {counts.provincialFptp} constituency winners from the Election Commission · {counts.provincialPr}{' '}
              proportional members from the published assembly lists.
            </p>
            <Link href="/leadership?tier=provincial" className="text-button nepal-lead-more">Provincial members <ArrowRight size={12} /></Link>
          </article>

          <article className="nepal-lead-card">
            <div className="nepal-lead-card-head">
              <span className="nepal-lead-icon"><Home size={17} /></span>
              <div>
                <h4>Local government</h4>
                <p>2079 BS · all {LOCAL_UNITS.length} local units</p>
              </div>
              <span className="nepal-lead-total"><strong>{nf.format(counts.local)}</strong><small>office-holders</small></span>
            </div>
            <TallyChips tally={localTally} />
            <p className="nepal-lead-note">
              Mayors and chairpersons, deputies, ward chairpersons and ward members (open, female and dalit
              female) across all {LOCAL_UNITS.length} units.
              {counts.vacant > 0 && <> {counts.vacant} seats are marked vacant because the holder moved to parliament.</>}
            </p>
            <Link href="/leadership?tier=local" className="text-button nepal-lead-more">Local leaders <ArrowRight size={12} /></Link>
          </article>
        </div>
      </section>

      <div className="nepal-admin-map">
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
        <p className="province-admin-label">Metropolitan &amp; sub-metropolitan · {metroUnits.length}</p>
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
      </div>

      {popularPlaces.length > 0 && (
        <section className="place-nearby nepal-popular" aria-labelledby="nepal-popular-title">
          <div className="section-heading province-section-head">
            <h2 id="nepal-popular-title">Popular places in Nepal</h2>
          </div>
          <div className="nearby-grid">
            {popularPlaces.slice(0, 12).map(place => (
              <a key={place.title} href={place.url} target="_blank" rel="noreferrer" className="nearby-card">
                {place.image && <img src={place.image} alt={place.title} loading="lazy" />}
                <div>
                  <strong>{place.title}</strong>
                  {place.extract && <p>{place.extract.length > 180 ? `${place.extract.slice(0, 177)}…` : place.extract}</p>}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="province-districts-section" aria-labelledby="nepal-hierarchy-title">
        <div className="section-heading province-section-head">
          <h2 id="nepal-hierarchy-title">Provinces, districts and palikas</h2>
        </div>
      </section>

      <NationalPopulationDetails hdi={nationalHdi} />

      {/* Group provinces into rows of 2 for a nicer grid layout */}
      {(() => {
        const rows = []
        const provinces = PROVINCES
        for (let i = 0; i < provinces.length; i += 2) {
          const rowProvinces = provinces.slice(i, i + 2)
          rows.push(rowProvinces)
        }
        return rows.map((rowProvs, rowIndex) => (
          <div key={rowIndex} className="nepal-provinces-row grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {rowProvs.map(province => {
              const districts = districtsOfProvince(province.name)
              const info = PROVINCE_INFO[province.name]
              const unitCount = districts.reduce((sum, d) => sum + palikasOfDistrict(d.name).length, 0)
              return (
                <section key={province.slug} className="panel nepal-province" aria-labelledby={`nepal-${province.slug}`}>
                  <div className="panel-head flex-wrap">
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
                    <summary className="py-2">
                      <span className="place-fold-title place-fold-title-sm">{districts.length} districts</span>
                      <ChevronDown size={14} className="place-fold-chevron" />
                    </summary>
                    <div className="nepal-districts">
                    {districts.map(district => {
                      const palikas = palikasOfDistrict(district.name)
                      return (
                        <article key={district.slug} className="nepal-district">
                          <div className="nepal-district-head flex-wrap">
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
          </div>
        ))
      })()}

      <PlaceActiveProjects />

      <section className="nepal-explore mt-6 mb-5" aria-labelledby="nepal-explore-title">
        <div className="section-heading">
          <h2 id="nepal-explore-title" className="inline-flex items-center gap-2"><Compass size={16} /> Explore Nepal in depth</h2>
        </div>
        <div className="nepal-explore-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 mt-3">
          {EXPLORE_LINKS.map(link => {
            const Icon = link.icon
            return (
              <Link key={link.href} href={link.href} className="nepal-explore-card">
                <span className="nepal-explore-icon"><Icon size={16} /></span>
                <strong>{link.title}</strong>
                <span className="nepal-explore-note">{link.note}</span>
                <ArrowRight size={14} className="nepal-explore-arrow" />
              </Link>
            )
          })}
        </div>
      </section>

      <p className="place-sources">
        Sources: population, literacy rate and density via National Statistics Office Census 2021
        key findings · life expectancy via the WHO Global Health Observatory · area summed from DataNepal district areas ·
        capital weather via Open-Meteo · text and image via Wikipedia / Wikimedia Commons · Council of Ministers via
        the Office of the Prime Minister and Council of Ministers ({cabinet.asOf}) · elected leaders via the Election
        Commission of Nepal result feed (federal 2082 BS; provincial and local 2079 BS), with proportional members
        from the Federal Parliament member registry (House) and the published assembly member lists (provinces) ·
        hierarchy (7 / 77 / 753) via DataNepal places snapshot in lib/geo-constants · map province and district
        outlines dissolved from the same municipality boundaries in public/geo (so province, district and palika lines
        share vertices), district centres via DataNepal and popular places via Wikidata and Wikipedia.
        National symbols follow the <a className="text-accent underline underline-offset-2" href="https://old.oag.gov.np/uploads/files/f54-Constitution-of-Nepal-Revised-and-re-edited-English-version-as-amended.pdf#page=11" target="_blank" rel="noreferrer">Constitution of Nepal, Articles 8–9</a> and its first three schedules ·
        the national sport follows the government&apos;s <a className="text-accent underline underline-offset-2" href="https://giwmscdnone.gov.np/media/pdf_upload/Statistical%20Pocket%20book%20-%20Nepal%202024-compressed_cdxhdwp_9ucxoce.pdf#page=25" target="_blank" rel="noreferrer">Statistical Pocket Book 2024</a>.
      </p>
    </main>
  )
}
