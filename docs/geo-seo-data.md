# Geographic profile data and crawlability

The province, district and local-level profile routes retain their canonical IDs. Known profiles now expose factual summaries and type-specific headings in the initial HTML, independent of Wikipedia or live weather requests. Metadata uses the same published facts and a generated Drishti share card, while Wikimedia photos remain optional client enrichment.

## Official Census 2021

`lib/palika-census-2021.json` contains 753 local-level records, keyed by the district and palika slugs. The join uses the existing numeric codes in `lib/nso-geo.json`, not fuzzy name matching. Population, male/female counts and households come from the [NSO longform population table](https://censusresults.nsonepal.gov.np/files/longform-dataset/Indv01_PopulationBySex.csv); the published literacy rate for residents aged 5+ uses the first of the three total/male/female rows in the [official NSO literacy map data](https://censusapi.cbs.gov.np/api/v1/map?level=municipality&category=population&type=pop_literacy_rate). These are census-year observations, not estimates of current population.

To reproduce the snapshot: `bun scripts/build-palika-census.mjs`. When working offline, pass the original downloaded population CSV and literacy JSON as the first and second arguments. The builder requires 753 unique numeric codes, checks male + female = population and reconciles each of the 77 official district totals with its local levels and the separately published institutional row (code 99). Institutional counts are never allocated to a municipality. The existing province/district snapshots remain authoritative for those levels. More detailed NSO tables are fetched only on demand; land areas and centroids use the existing OCHA/COD-derived snapshot.

The local and district client views receive scoped census rows from their server page; the entire census snapshot is not shipped as part of those client bundles. Run `bun test tests/geographic-seo.test.mjs` and `bun scripts/validate-census-data.mjs` with the repository's production-build checks.
