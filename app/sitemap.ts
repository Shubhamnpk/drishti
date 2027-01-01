import { NPR_BANKNOTES } from '@/lib/currency'
import type { MetadataRoute } from 'next'
import { companies, projects, slugify } from '@/lib/data'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'
import { fetchNepseSectorMap, fetchNepseStocks, fetchNepseTopBrokers } from '@/lib/nepse'
import { fetchFundManagers } from '@/lib/mutual-funds'
import { fetchBills } from '@/lib/parliament'
import { resolveCompanyFinancials } from '@/lib/financials'
import { SITE_URL } from '@/lib/site'
import { PARTY_GROUPS } from '@/lib/leadership'
import { sitemapLeaders } from '@/lib/leadership-sitemap'
import { getAllPosts } from '@/lib/blog'
import { CURRENT_NEPAL_MAP, HISTORICAL_NEPAL_MAPS, HISTORICAL_NEPAL_FLAGS } from '@/lib/nepal-map-images'

/** Live feeds move, so the sitemap is refreshed a few times a day. */
export const revalidate = 21600

type Entry = MetadataRoute.Sitemap[number]

function entry(path: string, priority: number, changeFrequency: Entry['changeFrequency'], lastModified?: Date): Entry {
  return {
    url: `${SITE_URL}${path}`,
    priority,
    changeFrequency,
    ...(lastModified ? { lastModified } : {}),
  }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** `18 Nov 2026` or `2026-11-18`, or nothing if the text is not a date. */
function parseRecordDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined
  const iso = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) {
    const date = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])))
    return Number.isNaN(date.getTime()) ? undefined : date
  }
  const match = value.trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/)
  if (!match) return undefined
  const month = MONTHS.indexOf(match[2].toLowerCase())
  if (month < 0) return undefined
  const date = new Date(Date.UTC(Number(match[3]), month, Number(match[1])))
  return Number.isNaN(date.getTime()) ? undefined : date
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Crawl cadence is set from what actually moves each page, not a blanket
  // "daily". Google ignores changefreq outright (lastmod is the only hint it
  // trusts) and Bing treats it as weak, but a sitemap that calls a 2021 census
  // page "daily" trains every other engine to recrawl what cannot have changed.
  // Daily: live feeds and today's numbers. Weekly: rebuilt on deploy or a slow
  // feed. Monthly: bundled election and directory records that only move when
  // we ship a new dataset — these are the pages a crawler can safely skip.
  const corePages: Array<[path: string, priority: number, freq: Entry['changeFrequency']]> = [
    ['/', 1, 'daily'],
    ['/market', 0.8, 'daily'],
    ['/news', 0.8, 'daily'],
    ['/blog', 0.7, 'weekly'],
    ['/nepal', 0.8, 'daily'],
    ['/constitution', 0.7, 'monthly'],
    ['/bills', 0.8, 'daily'],
    ['/judiciary', 0.7, 'daily'],
    ['/environment', 0.8, 'daily'],
    ['/disasters', 0.8, 'daily'],
    ['/economy', 0.7, 'daily'],
    ['/companies', 0.8, 'weekly'],
    ['/projects', 0.8, 'weekly'],
    ['/places', 0.8, 'weekly'],
    ['/map', 0.7, 'weekly'],
    ['/procurement', 0.7, 'weekly'],
    ['/calendar', 0.6, 'weekly'],
    ['/releases', 0.6, 'weekly'],
    ['/market/brokers', 0.6, 'weekly'],
    ['/market/open-end-funds', 0.6, 'weekly'],
    ['/leadership', 0.7, 'monthly'],
    ['/leadership/organogram', 0.6, 'monthly'],
    ['/leadership/organogram/nepal-police', 0.6, 'monthly'],
    ['/leadership/organogram/nepal-army', 0.6, 'monthly'],
    ['/parties', 0.7, 'monthly'],
    ['/agencies', 0.6, 'monthly'],
    ['/datasets', 0.6, 'monthly'],
    ['/sources', 0.5, 'monthly'],
    ['/about', 0.5, 'monthly'],
  ]
  const nepalImages = [
    CURRENT_NEPAL_MAP.src,
    ...HISTORICAL_NEPAL_MAPS.map(image => image.src),
    ...HISTORICAL_NEPAL_FLAGS.map(image => image.src),
    '/images/flag-nepal.svg',
    '/images/national-symbols/emblem.svg',
    '/images/national-symbols/cow.jpg',
    '/images/national-symbols/himalayan-monal.jpg',
    '/images/national-symbols/laligurans.jpg',
    '/images/national-symbols/volleyball.webp',
    ...NPR_BANKNOTES.map(value => '/images/national-symbols/npr-' + value + '.webp'),
  ].map(path => SITE_URL + path)
  const core = corePages.map(([path, priority, freq]) => ({
    ...entry(path, priority, freq),
    ...(path === '/nepal' ? { images: nepalImages } : {}),
  }))

  // The floor sheet is a live contract feed that changes every session, so it
  // gets a modest crawl hint instead of competing with the stable hubs.
  core.push(entry('/market/floor-sheet', 0.4, 'weekly'))

  // Provinces, districts and their local units. Palika profiles carry census,
  // map, weather and the elected local roster, so they are worth listing now
  // that they are no longer bare stubs. They get a monthly hint and no
  // lastModified: a 2021 census vintage is not a date the page changed.
  // The /districts and /provinces hubs are redirects to /places, so they are
  // deliberately absent — a sitemap should only carry final URLs.
  const places = [
    // Province and district profiles are census and boundary records: the
    // elected roster changes once every five years, the census once a decade.
    // Monthly is already generous.
    ...PROVINCES.map(({ slug }) => entry(`/provinces/${slug}`, 0.6, 'monthly')),
    ...DISTRICTS.map(({ slug }) => entry(`/districts/${slug}`, 0.5, 'monthly')),
    ...LOCAL_UNITS.flatMap(unit => {
      const district = DISTRICTS.find((item) => item.name === unit.district)
      return district ? [entry(`/districts/${district.slug}/${unit.slug}`, 0.4, 'monthly')] : []
    }),
  ]

  const leaders = sitemapLeaders().map(leader => entry(`/leadership/${leader.id}`, 0.5, 'monthly'))

  const entities = [
    ...companies.map(company => {
      const lastUpdated = resolveCompanyFinancials(company).lastUpdated
      return entry(`/companies/${slugify(company.name)}`, 0.6, 'monthly', parseRecordDate(lastUpdated))
    }),
    ...projects.map(project => entry(`/projects/${slugify(project.name)}`, 0.6, 'monthly', parseRecordDate(project.updated))),
    ...PARTY_GROUPS.map(group => entry(`/parties/${group.slug}`, 0.6, 'monthly')),
  ]

  // Live families are fetched defensively: one dead upstream must never break
  // the whole sitemap, it just drops that family for this build.
  //
  // Deliberately NOT listed: individual NEPSE symbols, procurement agencies and
  // DHM weather stations. That is ~500 extra URLs whose pages churn daily and
  // carry noindex; they stay reachable from /market, /procurement and
  // /environment for people, but crawlers leave them alone. Broker pages are
  // listed: each is a distinct member profile with its own turnover, branches
  // and contact record, not a duplicate of a shared template.
  const [stocks, sectors, brokerFeed, fundManagers, billsFeed] = await Promise.allSettled([
    fetchNepseStocks(),
    fetchNepseSectorMap(),
    fetchNepseTopBrokers(),
    fetchFundManagers(),
    fetchBills(),
  ])

  const market: Entry[] = []
  if (stocks.status === 'fulfilled' && sectors.status === 'fulfilled') {
    // A sector link only belongs here if the sector page has constituents;
    // the page 404s on an empty sector, and "Government Bond" is one.
    const populated = new Set(
      stocks.value.map(stock => (sectors.value[stock.symbol.toUpperCase()] ?? stock.sector ?? 'Others').trim()),
    )
    for (const sector of populated) {
      // The open-end funds are not a traded sector: that URL redirects to
      // /market/open-end-funds, so it must not be advertised here.
      if (/open[-_ ]?end/i.test(sector)) continue
      // Prices move every session, but a sector page is a stable set of
      // constituents: weekly is the honest hint, not daily.
      market.push(entry(`/market/sector/${encodeURIComponent(sector)}`, 0.4, 'weekly'))
    }
  }

  const brokers: Entry[] =
    brokerFeed.status === 'fulfilled'
      ? brokerFeed.value
          .filter(broker => Number.isFinite(broker.memberCode) && broker.memberCode > 0)
          .map(broker => entry(`/market/brokers/${broker.memberCode}`, 0.4, 'weekly'))
      : []

  const funds: Entry[] =
    fundManagers.status === 'fulfilled'
      ? [
          entry('/market/open-end-funds/managers', 0.6, 'weekly'),
          ...fundManagers.value.map(manager => entry(`/market/open-end-funds/managers/${manager.slug}`, 0.5, 'monthly')),
          ...fundManagers.value.flatMap(manager => manager.openEnd.map(fund => entry(`/market/open-end-funds/${fund.symbol}`, 0.4, 'weekly'))),
        ]
      : []

  // Parliament bills: one stable record page per bill (uuid keys, registered
  // date as lastModified). The upstream portal's own sitemap omits bills, so
  // these URLs only exist because we publish them.
  const bills: Entry[] =
    billsFeed.status === 'fulfilled'
      ? billsFeed.value.map(bill => entry(`/bills/${bill.id}`, 0.6, 'daily', parseRecordDate(bill.registeredDate)))
      : []

  const blogPosts = getAllPosts().map(post =>
    entry(`/blog/${post.slug}`, 0.6, 'monthly', parseRecordDate(post.updated ?? post.date)),
  )

  return [...core, ...blogPosts, ...places, ...leaders, ...entities, ...market, ...brokers, ...funds, ...bills]
}
