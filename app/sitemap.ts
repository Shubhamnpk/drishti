import type { MetadataRoute } from 'next'
import { companies, projects, slugify } from '@/lib/data'
import { DISTRICTS, PROVINCES } from '@/lib/geo-constants'
import { fetchNepseSectorMap, fetchNepseStocks, fetchNepseTopBrokers } from '@/lib/nepse'
import { fetchFundManagers } from '@/lib/mutual-funds'
import { fetchBills } from '@/lib/parliament'
import { resolveCompanyFinancials } from '@/lib/financials'
import { SITE_URL } from '@/lib/site'
import { PARTY_GROUPS } from '@/lib/leadership'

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
  // No lastModified on evergreen hub pages: a build timestamp is not a change.
  const core = [
    '/', '/companies', '/projects', '/economy', '/market', '/market/brokers', '/market/open-end-funds', '/places',
    '/nepal', '/leadership', '/parties', '/map',
    '/procurement', '/bills', '/datasets', '/sources', '/environment', '/disasters', '/calendar', '/releases', '/about', '/news',
  ].map((path) => entry(path, path === '/' ? 1 : 0.8, 'daily'))

  // The floor sheet is a live contract feed that changes every session, so it
  // gets a modest crawl hint instead of competing with the stable hubs.
  core.push(entry('/market/floor-sheet', 0.5, 'weekly'))

  // Provinces and districts only. The 753 palika pages are thin directory
  // stubs and stay reachable from /places and their district page.
  const places = [
    ...PROVINCES.map(({ slug }) => entry(`/provinces/${slug}`, 0.7, 'weekly')),
    ...DISTRICTS.map(({ slug }) => entry(`/districts/${slug}`, 0.6, 'weekly')),
  ]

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
      market.push(entry(`/market/sector/${encodeURIComponent(sector)}`, 0.5, 'daily'))
    }
  }

  const brokers: Entry[] =
    brokerFeed.status === 'fulfilled'
      ? brokerFeed.value
          .filter(broker => Number.isFinite(broker.memberCode) && broker.memberCode > 0)
          .map(broker => entry(`/market/brokers/${broker.memberCode}`, 0.5, 'daily'))
      : []

  const funds: Entry[] =
    fundManagers.status === 'fulfilled'
      ? [
          entry('/market/open-end-funds/managers', 0.6, 'daily'),
          ...fundManagers.value.map(manager => entry(`/market/open-end-funds/managers/${manager.slug}`, 0.5, 'weekly')),
          ...fundManagers.value.flatMap(manager => manager.openEnd.map(fund => entry(`/market/open-end-funds/${fund.symbol}`, 0.5, 'daily'))),
        ]
      : []

  // Parliament bills: one stable record page per bill (uuid keys, registered
  // date as lastModified). The upstream portal's own sitemap omits bills, so
  // these URLs only exist because we publish them.
  const bills: Entry[] =
    billsFeed.status === 'fulfilled'
      ? billsFeed.value.map(bill => entry(`/bills/${bill.id}`, 0.6, 'weekly', parseRecordDate(bill.registeredDate)))
      : []

  return [...core, ...places, ...entities, ...market, ...brokers, ...funds, ...bills]
}
