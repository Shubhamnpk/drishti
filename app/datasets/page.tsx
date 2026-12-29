import Link from 'next/link'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { fetchDataNepalDatasets, fetchDataNepalIndicators, fetchDataNepalPlaces } from '@/lib/datanepal'
import { DatasetCatalog } from '@/components/dataset-catalog'
import { DatasetJsonLd } from '@/components/dataset-json-ld'

/** Snapshots and live feeds this site itself maintains, behind its pages. */
const SITE_DATASETS: { name: string; source: string; refresh: string; href: string; usedOn: string }[] = [
  { name: 'Elected representatives: House, provincial assemblies, local units and ward committees', source: 'Election Commission of Nepal result feed', refresh: 'Snapshot per election', href: '/leadership', usedOn: 'Leadership, Nepal, district, province and palika pages' },
  { name: 'House proportional members 2082', source: 'Federal Parliament member registry', refresh: 'Snapshot', href: '/leadership?tier=federal', usedOn: 'Leadership directory and Nepal page tallies' },
  { name: 'National Assembly members (current staggered terms)', source: 'National Assembly member registry', refresh: 'Snapshot', href: '/leadership?tier=federal&chamber=na', usedOn: 'Leadership directory and Nepal page tallies' },
  { name: 'Provincial proportional members 2079', source: 'Published assembly lists, checked against ECN party votes', refresh: 'Snapshot', href: '/leadership?tier=provincial', usedOn: 'Leadership directory and province pages' },
  { name: 'Council of Ministers roster', source: 'Office of the Prime Minister and Council of Ministers', refresh: 'Checked 9 Dec 2026', href: '/nepal', usedOn: 'Nepal page' },
  { name: 'Economy indicators and forecasts', source: 'World Bank and IMF', refresh: 'Live, daily cache', href: '/economy', usedOn: 'Economy and Nepal pages' },
  { name: 'Exchange rates (USD/NPR)', source: 'Nepal Rastra Bank', refresh: 'Live, hourly cache', href: '/economy', usedOn: 'Currency figures across the site' },
  { name: 'NEPSE prices, indices, sector map and history', source: 'yonepse mirror of NEPSE data', refresh: 'Live, 5 min to hourly cache', href: '/market', usedOn: 'Market and company pages' },
  { name: 'Development projects', source: 'World Bank Projects API and Project Nepal dataset', refresh: 'Live, daily cache', href: '/projects', usedOn: 'Projects and Nepal pages' },
  { name: 'Disasters, incidents, weather, rivers and earthquakes', source: 'BIPAD, DHM, Open-Meteo and USGS', refresh: 'Live, hourly to twice daily', href: '/environment', usedOn: 'Environment, disasters and place pages' },
  { name: 'Province, district and palika boundaries (GeoJSON)', source: 'okfnepal municipality boundaries, dissolved to districts and provinces', refresh: 'Static snapshot in public/geo (bun run build:districts, build:provinces)', href: '/nepal', usedOn: 'Maps on the Nepal, province and national map pages' },
  { name: 'Bills before the federal parliament', source: 'Federal Parliament digital portal', refresh: 'Live, hourly cache', href: '/bills', usedOn: 'Bills tracker' },
]

function maintenanceKind(refresh: string) {
  return refresh.startsWith('Live') ? 'Live feeds' : 'Snapshots and static files'
}

export default async function DatasetsPage() {
  const [dnDatasets, dnIndicators, dnPlaces] = await Promise.all([
    fetchDataNepalDatasets(),
    fetchDataNepalIndicators(),
    fetchDataNepalPlaces(),
  ])

  const maintained = (['Live feeds', 'Snapshots and static files'] as const).map((kind) => ({
    kind,
    rows: SITE_DATASETS.filter((d) => maintenanceKind(d.refresh) === kind),
  }))

  return (
    <div className="content-wrap">
      <DatasetJsonLd
        name="Drishti Nepal Open Data Catalog"
        description="Unified catalog of Nepal open datasets spanning government, economy, health, education, agriculture, environment, infrastructure and Census 2021."
        path="/datasets"
        keywords={['Nepal open data', 'Nepal datasets', 'CSV Nepal', 'Census 2021', 'Open Data Nepal', 'नेपाल खुला तथ्याङ्क']}
      />
      <header className="led-hero">
        <div className="led-head">
        <h1>Nepal open data catalog</h1>
        <p className="led-lede">
          Search Nepal's open data portal for government, economy, health, education,
          agriculture, environment and infrastructure datasets. Records are published by public
          agencies and partner organizations; availability and formats vary by dataset. Many files
          are downloadable as CSV, and some datasets support the DataStore API.
        </p>
        <p className="led-meta">
          <strong>{SITE_DATASETS.length} datasets</strong> maintained by this site itself are listed
          below the catalog, with the source and refresh cadence of each.
        </p>
        <p className="led-crosslink">
          <Link href="/sources" className="text-button">
            Open the source registry <ArrowRight size={13} aria-hidden />
          </Link>
          <Link href="/blog/how-to-cite-nepal-public-data" className="text-button ml-4">
            How to cite Nepal public data <ArrowRight size={13} aria-hidden />
          </Link>
        </p>
        </div>
        <aside className="led-side" aria-label="Catalog index">
          <h2>Catalog index</h2>
          <div className="led-side-list">
            <a className="led-side-row" href="#catalog">
              <span>Open Data Nepal catalog</span>
              <strong>Live search</strong>
            </a>
            <a className="led-side-row" href="#behind-site">
              <span>Maintained by this site</span>
              <strong>{SITE_DATASETS.length}</strong>
            </a>
            <div className="led-side-row">
              <span>Of those, live feeds</span>
              <strong>{maintained[0].rows.length}</strong>
            </div>
            <div className="led-side-row">
              <span>Of those, snapshots</span>
              <strong>{maintained[1].rows.length}</strong>
            </div>
            {dnDatasets.length > 0 ? (
              <a className="led-side-row" href="#datanepal">
                <span>DataNepal registry</span>
                <strong>{dnDatasets.length} datasets</strong>
              </a>
            ) : null}
          </div>
        </aside>
      </header>

      <div id="catalog">
        <DatasetCatalog />
      </div>

      <section className="led-section" id="behind-site" aria-label="Datasets behind this site">
        <h2>Datasets behind this site</h2>
        <p className="led-section-intro">
          Snapshots and live feeds maintained by the fetcher scripts in <code>scripts/</code> and
          the server clients in <code>lib/</code>. Election snapshots are verified before writing:
          counts must match declared seats, and proportional allocations are recomputed from ECN
          party votes. Unverified values are never shown.
        </p>
        {maintained.map(({ kind, rows }) => (
          <div key={kind} className="led-group">
            <div className="led-group-head">
              <h3>{kind}</h3>
              <span>{rows.length}</span>
            </div>
            <div>
              {rows.map((d, i) => (
                <Link className="ledger-row site-row" key={d.name} href={d.href}>
                  <span className="led-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="led-main">
                    <strong>{d.name}</strong>
                    <span>
                      {d.source} · {d.refresh}
                    </span>
                  </span>
                  <span className="led-usedon">
                    {d.usedOn} <ArrowRight size={13} aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      {dnDatasets.length > 0 && (
        <section className="led-section" id="datanepal" aria-label="DataNepal open registry">
          <h2>DataNepal open registry</h2>
          <p className="led-section-intro">
            Census 2021, ECN mirrors and WDI series repackaged as static JSON, no key, refreshed
            from primary sources. This registry tracks {dnDatasets.length} source datasets,{' '}
            {dnIndicators.length} indicators and {dnPlaces.length} places, and powers the province,
            district and palika hierarchy, census figures and place joins across the site.
          </p>
          <div>
            {dnDatasets.map((d, i) => {
              const title = String(d.title ?? d.dataset_id ?? 'Untitled dataset')
              const href = typeof d.url === 'string' && d.url ? d.url : 'https://datanepal.org/datasets/'
              return (
                <a className="ledger-row dn-row" key={String(d.dataset_id ?? i)} href={href} target="_blank" rel="noreferrer">
                  <span className="led-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="led-main">
                    <strong>{title}</strong>
                    <span>
                      {[d.publisher_name_en, d.dataset_id].filter(Boolean).join(' · ') || 'DataNepal'}
                    </span>
                  </span>
                  <span className="led-cell">
                    <small>Licence</small>
                    <strong>{String(d.licence_id ?? 'Not stated')}</strong>
                  </span>
                  <span className="led-cell">
                    <small>Vintage</small>
                    <strong>
                      {[d.vintage, d.retrieved ? `retrieved ${d.retrieved}` : null].filter(Boolean).join(', ') ||
                        'Not dated'}
                    </strong>
                  </span>
                  {d.source_tier ? <span className="led-tag">Tier {String(d.source_tier)}</span> : <span />}
                  <ExternalLink size={15} className="led-ext" aria-hidden />
                </a>
              )
            })}
          </div>
          <p className="led-footnote">
            <a href="https://datanepal.org/datasets/" target="_blank" rel="noreferrer" className="text-button">
              Open the DataNepal registry <ExternalLink size={13} aria-hidden />
            </a>
          </p>
        </section>
      )}

      <section className="led-section led-about" aria-label="About Open Data Nepal">
        <h2>About the catalog</h2>
        <p className="led-section-intro">
          Open Data Nepal hosts datasets from many publishing organizations. Most are available in
          CSV format, some queryable via the DataStore API. Data covers industry registrations,
          foreign direct investment, hydropower projects, government budgets, and more. Every
          publisher behind Drishti itself is listed in the{' '}
          <Link href="/sources" className="text-accent font-[650] underline underline-offset-[3px]">
            source registry
          </Link>
          .
        </p>
        <p className="led-footnote">
          <a href="https://opendatanepal.com" target="_blank" rel="noreferrer" className="text-button">
            Visit Open Data Nepal <ExternalLink size={13} aria-hidden />
          </a>
        </p>
      </section>
    </div>
  )
}
