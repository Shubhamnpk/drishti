import Link from 'next/link'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { fetchDataNepalDatasets, fetchDataNepalIndicators, fetchDataNepalPlaces } from '@/lib/datanepal'
import { DatasetCatalog } from '@/components/dataset-catalog'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'
import { LocalizedText } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { referenceMessage } from '@/lib/reference-i18n'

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
        <h1><LocalizedText message={referenceMessage("Nepal open data catalog")} /></h1>
        <p className="led-lede">
          <LocalizedText message={referenceMessage("Search Nepal's open data portal for government, economy, health, education, agriculture, environment and infrastructure datasets. Records are published by public agencies and partner organizations; availability and formats vary by dataset. Many files are downloadable as CSV, and some datasets support the DataStore API.")} />
        </p>
        <p className="led-meta">
          <strong><LocalizedText message={{ en: `${SITE_DATASETS.length} datasets`, ne: `${localizeDigits(SITE_DATASETS.length, 'ne')} तथ्याङ्क सङ्ग्रह` }} /></strong>{' '}
          <LocalizedText message={referenceMessage("maintained by this site itself are listed below the catalog, with the source and refresh cadence of each.")} />
        </p>
        <p className="led-crosslink">
          <Link href="/sources" className="text-button">
            <LocalizedText message={referenceMessage("Open the source registry")} /> <ArrowRight size={13} aria-hidden />
          </Link>
          <Link href="/blog/how-to-cite-nepal-public-data" className="text-button ml-4">
            <LocalizedText message={referenceMessage("How to cite Nepal public data")} /> <ArrowRight size={13} aria-hidden />
          </Link>
        </p>
        </div>
        <aside className="led-side" aria-label="Catalog index">
          <h2><LocalizedText message={referenceMessage("Catalog index")} /></h2>
          <div className="led-side-list">
            <a className="led-side-row" href="#catalog">
              <span><LocalizedText message={referenceMessage("Open Data Nepal catalog")} /></span>
              <strong><LocalizedText message={referenceMessage("Live search")} /></strong>
            </a>
            <a className="led-side-row" href="#behind-site">
              <span><LocalizedText message={referenceMessage("Maintained by this site")} /></span>
              <strong><LocalizedText message={{ en: String(SITE_DATASETS.length), ne: localizeDigits(SITE_DATASETS.length, 'ne') }} /></strong>
            </a>
            <div className="led-side-row">
              <span><LocalizedText message={referenceMessage("Of those, live feeds")} /></span>
              <strong><LocalizedText message={{ en: String(maintained[0].rows.length), ne: localizeDigits(maintained[0].rows.length, 'ne') }} /></strong>
            </div>
            <div className="led-side-row">
              <span><LocalizedText message={referenceMessage("Of those, snapshots")} /></span>
              <strong><LocalizedText message={{ en: String(maintained[1].rows.length), ne: localizeDigits(maintained[1].rows.length, 'ne') }} /></strong>
            </div>
            {dnDatasets.length > 0 ? (
              <a className="led-side-row" href="#datanepal">
                <span><LocalizedText message={referenceMessage("DataNepal registry")} /></span>
                <strong><LocalizedText message={{ en: `${dnDatasets.length} datasets`, ne: `${localizeDigits(dnDatasets.length, 'ne')} सङ्ग्रह` }} /></strong>
              </a>
            ) : null}
          </div>
        </aside>
      </header>

      <div id="catalog">
        <DatasetCatalog />
      </div>

      <section className="led-section" id="behind-site" aria-label="Datasets behind this site">
        <h2><LocalizedText message={referenceMessage("Datasets behind this site")} /></h2>
        <p className="led-section-intro">
          <LocalizedText message={referenceMessage("Snapshots and live feeds maintained by the fetcher scripts in")} />{' '}<code>scripts/</code>{' '}
          <LocalizedText message={referenceMessage("and the server clients in")} />{' '}<code>lib/</code><LocalizedText message={{ en: '. Election snapshots are verified before writing: counts must match declared seats, and proportional allocations are recomputed from ECN party votes. Unverified values are never shown.', ne: ' ' + referenceMessage('Election snapshots are verified before writing: counts must match declared seats, and proportional allocations are recomputed from ECN party votes. Unverified values are never shown.').ne }} />
        </p>
        {maintained.map(({ kind, rows }) => (
          <div key={kind} className="led-group">
            <div className="led-group-head">
              <h3><LocalizedText message={referenceMessage(kind)} /></h3>
              <span><LocalizedText message={{ en: String(rows.length), ne: localizeDigits(rows.length, 'ne') }} /></span>
            </div>
            <div>
              {rows.map((d, i) => (
                <Link className="ledger-row site-row" key={d.name} href={d.href}>
                  <span className="led-idx"><LocalizedText message={{ en: String(String(i + 1).padStart(2, '0')), ne: localizeDigits(String(i + 1).padStart(2, '0'), 'ne') }} /></span>
                  <span className="led-main">
                    <strong><LocalizedText message={referenceMessage(d.name)} /></strong>
                    <span>
                      {d.source} · <LocalizedText message={referenceMessage(d.refresh)} />
                    </span>
                  </span>
                  <span className="led-usedon">
                    <LocalizedText message={referenceMessage(d.usedOn)} /> <ArrowRight size={13} aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      {dnDatasets.length > 0 && (
        <section className="led-section" id="datanepal" aria-label="DataNepal open registry">
          <h2><LocalizedText message={referenceMessage("DataNepal open registry")} /></h2>
          <p className="led-section-intro">
            <LocalizedText message={{
              en: `Census 2021, ECN mirrors and WDI series repackaged as static JSON, no key, refreshed from primary sources. This registry tracks ${dnDatasets.length} source datasets, ${dnIndicators.length} indicators and ${dnPlaces.length} places, and powers the province, district and palika hierarchy, census figures and place joins across the site.`,
              ne: referenceMessage("Census 2021, ECN mirrors and WDI series repackaged as static JSON, no key, refreshed from primary sources. This registry tracks {datasets} source datasets, {indicators} indicators and {places} places, and powers the province, district and palika hierarchy, census figures and place joins across the site.").ne.replace('{datasets}', localizeDigits(dnDatasets.length, 'ne')).replace('{indicators}', localizeDigits(dnIndicators.length, 'ne')).replace('{places}', localizeDigits(dnPlaces.length, 'ne')),
            }} />
          </p>
          <div>
            {dnDatasets.map((d, i) => {
              const title = d.title ?? d.dataset_id
              const href = typeof d.url === 'string' && d.url ? d.url : 'https://datanepal.org/datasets/'
              return (
                <a className="ledger-row dn-row" key={String(d.dataset_id ?? i)} href={href} target="_blank" rel="noreferrer">
                  <span className="led-idx"><LocalizedText message={{ en: String(String(i + 1).padStart(2, '0')), ne: localizeDigits(String(i + 1).padStart(2, '0'), 'ne') }} /></span>
                  <span className="led-main">
                    <strong>{title == null ? <LocalizedText message={referenceMessage("Untitled dataset")} /> : String(title)}</strong>
                    <span>
                      {[d.publisher_name_en, d.dataset_id].filter(Boolean).join(' · ') || 'DataNepal'}
                    </span>
                  </span>
                  <span className="led-cell">
                    <small><LocalizedText message={referenceMessage("Licence")} /></small>
                    <strong>{d.licence_id == null ? <LocalizedText message={referenceMessage("Not stated")} /> : String(d.licence_id)}</strong>
                  </span>
                  <span className="led-cell">
                    <small><LocalizedText message={referenceMessage("Vintage")} /></small>
                    <strong>
                      {d.vintage == null && !d.retrieved ? <LocalizedText message={referenceMessage("Not dated")} /> : (
                        <>{d.vintage}{d.vintage && d.retrieved ? ', ' : ''}{d.retrieved && <><LocalizedText message={referenceMessage("retrieved")} />{' '}{d.retrieved}</>}</>
                      )}
                    </strong>
                  </span>
                  {d.source_tier ? <span className="led-tag"><LocalizedText message={referenceMessage("Tier")} />{' '}{String(d.source_tier)}</span> : <span />}
                  <ExternalLink size={15} className="led-ext" aria-hidden />
                </a>
              )
            })}
          </div>
          <p className="led-footnote">
            <a href="https://datanepal.org/datasets/" target="_blank" rel="noreferrer" className="text-button">
              <LocalizedText message={referenceMessage("Open the DataNepal registry")} /> <ExternalLink size={13} aria-hidden />
            </a>
          </p>
        </section>
      )}

      <section className="led-section led-about" aria-label="About Open Data Nepal">
        <h2><LocalizedText message={referenceMessage("About the catalog")} /></h2>
        <p className="led-section-intro">
          <LocalizedText message={referenceMessage("Open Data Nepal hosts datasets from many publishing organizations. Most are available in CSV format, some queryable via the DataStore API. Data covers industry registrations, foreign direct investment, hydropower projects, government budgets, and more. Every publisher behind Drishti itself is listed in the")} />{' '}
          <Link href="/sources" className="text-accent font-[650] underline underline-offset-[3px]">
            <LocalizedText message={referenceMessage("source registry")} />
          </Link>
          .
        </p>
        <p className="led-footnote">
          <a href="https://opendatanepal.com" target="_blank" rel="noreferrer" className="text-button">
            <LocalizedText message={referenceMessage("Visit Open Data Nepal")} /> <ExternalLink size={13} aria-hidden />
          </a>
        </p>
      </section>
    </div>
  )
}
