# Drishti · दृष्टि

[![Live site](https://img.shields.io/badge/Live%20site-drishti.bitnepal.net-0e8a5f)](https://drishti.bitnepal.net)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![Release](https://img.shields.io/github/v/release/Shubhamnpk/drishti?label=release)](https://github.com/Shubhamnpk/drishti/releases)

> Open public data and civic intelligence platform for Nepal.

**Live at [drishti.bitnepal.net](https://drishti.bitnepal.net)**

Drishti pulls Nepal's public money, markets, projects, places, leaders and hazards into one browsable site. Macroeconomic indicators, NEPSE trading, state-owned enterprise financials, infrastructure progress, procurement tenders, weather and disaster telemetry, census profiles of all 753 local units, and the people elected to run the country sit side by side, with every figure traced back to an official source.

No API keys are needed anywhere. Every feed is a free public API, an official portal, or a static JSON mirror, cached server side with graceful fallbacks when a source is down.

[![Drishti homepage with the Nepal province map, public-record search and live market, weather and price indicators](docs/readme/home.webp)](https://drishti.bitnepal.net)

| 7 provinces | 77 districts | 753 local units | 39 public enterprises | 40 tracked projects | 35,979 elected leaders | 38 registered sources |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |

## Screenshots

Earlier homepage captures are preserved in the [screenshot catalog](docs/readme/catalog/README.md).

<table>
  <tr>
    <td width="50%">
      <a href="https://drishti.bitnepal.net/market"><img src="docs/readme/market.webp" alt="Market pulse page with the NEPSE index, one-year chart, turnover, shares traded and market capitalisation"></a><br>
      <b>Market pulse.</b> NEPSE index history, the session board, and a sector heatmap sized by turnover across 583 symbols in 16 sectors.
    </td>
    <td width="50%">
      <a href="https://drishti.bitnepal.net/leadership"><img src="docs/readme/leadership.webp" alt="Leadership directory with a parliament dot wall coloured by party and counts for each tier of government"></a><br>
      <b>Leadership.</b> 275 House members, 57 National Assembly members, 550 provincial members and 35,097 local office-holders, with a party dot wall that follows the filters.
    </td>
  </tr>
</table>

[![National map of Nepal in satellite view with province outlines, project pins, and the map legend](docs/readme/map.webp)](https://drishti.bitnepal.net/map)

**National atlas.** Flat 2D and 3D MapLibre views with satellite, terrain and street basemaps, plus projects, hydropower, rivers, rainfall, earthquakes, incidents, air quality, weather stations, roads, protected areas and census data as map layers. Searching a place flies the camera there, and the measure tool reads distance and area. The satellite history slider scrubs Esri imagery from 2014 to the present.

## Inside Drishti

### Economy

- **[Economy overview](https://drishti.bitnepal.net/economy)** (`/economy`): 36 World Bank indicators for Nepal (GDP, growth, inflation, trade, remittances, debt, poverty, society, energy), IMF World Economic Outlook history and projections, and the live NRB dollar fixing.
- **[NEPSE market](https://drishti.bitnepal.net/market)** (`/market`): index hero with 1Y history, turnover and breadth, a squarified sector heatmap, gainers and losers, the sortable market board, sector pages, the daily floor sheet, and stock detail pages with price history and quarterly filings. Brokers get a [directory](https://drishti.bitnepal.net/market/brokers) rebuilt from the floor sheet, and [open-end mutual funds](https://drishti.bitnepal.net/market/open-end-funds) get their own NAV board because they are not exchange traded.
- **[Companies](https://drishti.bitnepal.net/companies)** (`/companies`): financial records for 39 state-owned enterprises. Every figure on the page resolves from one record per company, so the hero, the year table and the filings list always agree. Quarter rows carry quarter-on-quarter change, a year built from partial quarters is labelled as such, and a filing with several PDFs opens a document picker before the NEPSE viewer.

### Government

- **[Leadership](https://drishti.bitnepal.net/leadership)** (`/leadership`): everyone elected to office in Nepal, searchable by name, party, election symbol and place. Federal (165 first-past-the-post plus 110 proportional House members, 57 of 59 National Assembly seats), provincial (550), and local (35,097 heads, deputies, ward chairs and ward members). Profiles show votes, runner-up, party, symbol used, and a source link. Six local seats vacated by members who moved to Parliament are flagged.
- **[Political parties](https://drishti.bitnepal.net/parties)** (`/parties`): 29 party groupings with logos and colours, tier-by-tier seat tallies, and filterable leader lists per party.
- **[Bills](https://drishti.bitnepal.net/bills)** (`/bills`): a live tracker of bills in both houses, with their journey through committees and readings and official PDFs for each stage. Completed bills carry a certified stamp.
- **[Government agencies](https://drishti.bitnepal.net/agencies)** (`/agencies`): the directory of federal, provincial, district and municipal offices.
- **[News](https://drishti.bitnepal.net/news)** (`/news`): Government of Nepal portal updates, readable in Nepali or translated to English on demand, with the key figures highlighted.

### Places

- **[Nepal](https://drishti.bitnepal.net/nepal)** (`/nepal`): verified Census 2021 headline stats, the Prime Minister and Council of Ministers, party tallies for every tier, a national map, and popular places from Wikidata.
- **[Provinces, districts and palikas](https://drishti.bitnepal.net/places)** (`/places`): a profile for every province, all 77 districts and all 753 local units (`/provinces/[province]`, `/districts/[district]`, `/districts/[district]/[palika]`). Census 2021 detail comes from the official NSO API on demand (literacy by sex, disability, marital status, age pyramids, and religion, caste and mother-tongue breakdowns with CSV, PNG and SVG downloads), beside BIPAD vulnerability data (HDI, life expectancy and income are province-level NHDR 2020 values; water and sanitation shares are district aggregates). Each place page also carries its elected leaders, active projects, weather, and attractions from Wikipedia and Wikidata.
- **[National map](https://drishti.bitnepal.net/map)** (`/map`): the atlas described above, with flat 2D and 3D MapLibre views, terrain, buildings, globe projection, province, district, palika and ward boundaries, and protected areas.

### Projects and procurement

- **[Projects](https://drishti.bitnepal.net/projects)** (`/projects`): 40 national infrastructure projects (highways, hydropower, airports, rail, irrigation, water, heritage and more) with physical and financial progress, budget, contractors, documents and self-hosted site photography, plotted on the map.
- **[Procurement](https://drishti.bitnepal.net/procurement)** (`/procurement`): the government tender archive from e-GP (bolpatra.gov.np), with a directory page for every procuring agency.

### Environment

- **[Environment](https://drishti.bitnepal.net/environment)** (`/environment`): live DHM weather stations, river gauges and rainfall, Open-Meteo forecasts and PM2.5 air quality, and USGS earthquakes inside the Nepal bounding box.
- **[Disasters](https://drishti.bitnepal.net/disasters)** (`/disasters`): the BIPAD incident ledger with losses, casualties and relief, newest first.
- **[Calendar](https://drishti.bitnepal.net/calendar)** (`/calendar`): Bikram Sambat and Gregorian months together, with gazetted public holidays, festivals, fiscal milestones, IPO open and close dates, and trading days marked.

### Transparency about the data itself

- **[Sources](https://drishti.bitnepal.net/sources)** (`/sources`): a searchable registry of the 38 sources behind the site, grouped by kind. A source only gets a verified badge when it has actually been checked.
- **[Datasets](https://drishti.bitnepal.net/datasets)** (`/datasets`): a searchable Open Data Nepal CKAN catalogue and an inventory of the datasets and feeds Drishti maintains itself, with their sources and refresh cadence.

Global search (`Ctrl K`, `/search`) indexes provinces, districts, palikas, companies, projects, stocks, datasets, sources and agencies in one box.

## Live data feeds

Zero keys, server side caching, and fail-soft clients: a dead upstream renders "not available", never a fake zero. The full catalogue with endpoints, quirks and dead ends lives in [`docs/apis.md`](docs/apis.md).

| Domain | Source | Endpoint | Refresh |
| :--- | :--- | :--- | :--- |
| Macro indicators | World Bank Open Data | `api.worldbank.org/v2/country/NPL/indicator/*` (36 indicators) | Daily cache |
| Forecasts | IMF WEO (SDMX) | `api.imf.org/external/sdmx/2.1/data/IMF.RES,WEO,9.0.0/NPL.*` | Daily cache |
| Forex | Nepal Rastra Bank | `nrb.org.np/api/forex/v1/rates` | Hourly cache |
| Capital markets | NEPSE via the yonepse mirror | `raw.githubusercontent.com/Shubhamnpk/yonepse/main/data` | 5 min (market), hourly (reference) |
| Open-end funds | Capitals mirror | `capitals.nepsetrading.com/api` | Hourly cache |
| Disasters | BIPAD (NDRRMA) | `bipadportal.gov.np/api/v1/*` | Hourly cache |
| Weather and rivers | DHM Nepal (MFD) | `dhm.gov.np/mfd/api/*` | Published twice daily |
| Forecast and air | Open-Meteo | `api.open-meteo.com`, `air-quality-api.open-meteo.com` | Hourly cache |
| Earthquakes | USGS | `earthquake.usgs.gov/fdsnws/event/1/*` (Nepal bbox) | Hourly cache |
| Procurement | e-GP / bolpatra, OCDS | `bolpatra.gov.np/api/v1`, `data.open-contracting.org` | Daily cache |
| Bills | Federal Parliament portal | `digital.parliament.gov.np/bills` | Hourly cache |
| Places and census | NSO Census 2021, BIPAD, bundled administrative boundaries | `censusapi.cbs.gov.np/api/v1`, `bipadportal.gov.np/api/v1/*`, bundled snapshots | On-demand records and curated snapshots |
| Datasets | Open Data Nepal (CKAN) | `api.opendatanepal.com/api/3` | Daily cache |
| Elections | Election Commission of Nepal | `result.election.gov.np` (snapshot scripts) | Bundled JSON, refreshed by script |

## Tech stack

- **Framework:** [Next.js 16](https://nextjs.org/) App Router with Turbopack, [React 19](https://react.dev/), TypeScript 5.7 in strict mode
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) with civic design tokens, dark mode via `data-theme`, and [shadcn](https://ui.shadcn.com/) (`base-nova`) components
- **Maps:** [MapLibre GL](https://maplibre.org/) for both the flat 2D and 3D atlas (terrain, buildings, satellite history), over Esri, OpenStreetMap, OpenTopoMap and OpenFreeMap tiles
- **Charts:** [Recharts](https://recharts.org/) with theme-aware colours resolved after hydration
- **Icons:** [Lucide](https://lucide.dev/)
- **Nepali dates:** `nepali-date-converter` and `@lacspace/nepal-holidays` for BS/AD conversion and gazetted holidays
- **Installable app:** a web app manifest with a maskable icon and screenshots, an offline page, and a versioned service worker (`public/sw.js`) with tiered runtime caches. Boundaries, static assets, map tiles and datasets are served stale-while-revalidate or cache-first, while live feeds (weather, disasters, forex, prices) stay network-first with a cache fallback. There is no automatic install popup: the footer Download button triggers the browser install prompt on click, or shows manual steps where the browser cannot offer one.
- **Package manager:** [Bun](https://bun.sh/) (`bun.lock` is the only lockfile)

## Run it locally

### Prerequisites

- [Bun](https://bun.sh/) (the project builds and runs with it; Node 22 is used in the deploy workflow)

### Install and dev

```bash
git clone https://github.com/Shubhamnpk/drishti.git
cd drishti
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are required for any data feed.

### Optional environment variables

| Variable | Purpose | Default |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for SEO, sitemap and share cards | `https://drishti.bitnepal.net` |
| `NEXT_PUBLIC_GITHUB_REPOSITORY` | Repository whose releases the `/releases` page reads (`owner/repo`) | this repository |
| `GITHUB_TOKEN` | Raises the GitHub API rate limit for the `/releases` page | unset |

## Build and quality checks

```bash
bun run typecheck   # tsc --noEmit, the real type gate
bun run build       # production build (type errors are ignored by next.config.mjs, so run typecheck too)
bun run start       # production server on :3000
```

On Windows, piping `bun run build` through PowerShell can report exit code 1 because Next writes progress to stderr. Run `cmd /c "bun run build > build.log 2>&1"` and check the exit code there.

## Project layout

- `app/`: routes. Server components by default; client pages use a sibling `layout.tsx` when they need metadata.
- `lib/`: the data layer, one client per source (`api.ts` for World Bank, `imf.ts` for IMF, `nepse.ts`, `nrb.ts`, `bipad.ts`, `dhm.ts`, `meteo.ts`, `egp.ts`, `parliament.ts`, `nso-census.ts`, `places.ts`, `leadership.ts`), plus `currency.ts`, the only place currency symbols and number scales live.
- `components/`: UI: header with grouped menus, charts, the national map renderers, market board, leadership and party views.
- `scripts/`: snapshot builders and refresh scripts for the bundled datasets (leadership, census geo codes, district and palika facts, company logos and project photos).
- `public/geo/`: bundled boundaries and protected areas; `public/images/`: self-hosted leader portraits, party logos, company logos and project photos, each with a JSON provenance manifest in `lib/`.
- `docs/apis.md`: the feed catalogue. Read it before adding a source.

## Nepali conventions

- **Currency** is formatted only through `lib/currency.ts`: the रु symbol with the South Asian ladder (Lakh 10^5, Crore 10^7, Arba 10^9, Kharab 10^11), and dollars as `$` with T/B/M scaling.
- **Dual calendar:** Bikram Sambat (BS) beside Gregorian (AD), with gazetted holidays.
- **Administrative shape:** 7 provinces, 77 districts and 753 local units everywhere, from stats rows to map boundaries to page URLs.

## Deployment

Pushing to `main` deploys. `.github/workflows/deploy.yml` builds on the runner with Bun, ships `.next` to the production VM, swaps it in, restarts the service and health-checks the site, rolling back to the previous build if the check fails. Production runs behind Cloudflare at [drishti.bitnepal.net](https://drishti.bitnepal.net).

## Report a wrong figure

Spotted an error in a number on the site? Use the structured forms under the GitHub [issue chooser](https://github.com/Shubhamnpk/drishti/issues/new/choose). Data corrections ask for the page URL, the figure shown, the correct figure, and a source link, so the fix can be verified against the original document. The footer of every page carries the same link.

## License

Distributed under the [MIT License](LICENSE).
