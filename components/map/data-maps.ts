import { formatNpr, formatNum } from '@/lib/currency'
import { districtVital, provinceHdi, provinceIncome, provinceLifeExpectancy } from '@/lib/district-vital'
import { policeFacts, type PoliceYearFacts } from '@/lib/police-facts'
import { policeCrimeCases, POLICE_CRIME_YEARS } from '@/lib/police-crime-facts'
import { womenFeelSafeWalkingAfterDark } from '@/lib/women-safety-facts'
import { nsoDetail } from '@/lib/nso-detail'
import { canonDistrictKey } from '@/lib/district-geo'

export type DataMetricVariant = {
  id: string
  label: string
  unit?: string
  /** Years this variant covers, when narrower than its metric. */
  years?: string[]
  load?: () => Promise<void>
  valueFor: (name: string, year: string) => number | null
  format?: (v: number) => string
}

export type DataMetric = {
  id: string
  label: string
  unit: string
  level: 'district' | 'province'
  /** Color meaning: good metrics run sage to Drishti emerald/pine (higher is nicer),
   *  bad metrics warm ivory to crimson (higher is worse), neutral counts slate-teal. */
  polarity: 'good' | 'bad' | 'neutral'
  /** Skewed counts (Kathmandu dwarfs the rest) compress on a log scale. */
  log: boolean
  /** Extra search words so the catalog finds datasets by plain language. */
  keywords?: string
  /** Years this metric actually covers, when narrower than its folder. */
  years?: string[]
  /** Optional sub-datasets (for example literacy: total, female, male). */
  variants?: DataMetricVariant[]
  defaultVariant?: string
  /** Load the snapshot file on first pick. Called before shading starts. */
  load?: () => Promise<void>
  valueFor: (name: string, year: string) => number | null
  format: (v: number) => string
}

export type DataFolder = {
  id: string
  title: string
  sub: string
  years: string[]
  /** Years are fiscal years (BS), so render chips as "FY 2081/82". */
  fy?: boolean
  metrics: DataMetric[]
  sourceHref?: string
  sourceLabel?: string
  sources?: { href: string; label: string }[]
}

type NsoValuesFile = {
  values?: Record<string, number | null>
  years?: Record<string, Record<string, number | null>>
}

function nsoStore(loadFile: () => Promise<{ default: NsoValuesFile }>) {
  let values: Map<string, number | null> | null = null
  let byYear: Map<string, Map<string, number | null>> | null = null
  return {
    async load() {
      if (values || byYear) return
      const mod = await loadFile()
      if (mod.default.years) {
        byYear = new Map(Object.entries(mod.default.years).map(([year, rows]) => [
          year,
          new Map(Object.entries(rows).map(([name, value]) => [canonDistrictKey(name), value])),
        ]))
      } else {
        values = new Map(Object.entries(mod.default.values ?? {}).map(([name, value]) => [canonDistrictKey(name), value]))
      }
    },
    valueFor(name: string, year?: string) {
      const key = canonDistrictKey(name)
      if (byYear) {
        if (year && byYear.has(year)) return byYear.get(year)?.get(key) ?? null
        const latest = [...byYear.keys()].sort().at(-1)
        return latest ? byYear.get(latest)?.get(key) ?? null : null
      }
      return values?.get(key) ?? null
    },
  }
}

function nsoMetric(
  meta: Omit<DataMetric, 'valueFor' | 'level' | 'load'> & { file: string; loadFile: () => Promise<{ default: NsoValuesFile }> },
): DataMetric {
  const { file: _file, loadFile, ...rest } = meta
  const store = nsoStore(loadFile)
  return {
    ...rest,
    level: 'district',
    load: store.load,
    valueFor: (name, year) => store.valueFor(name, year),
  }
}

function nsoVariant(
  id: string,
  label: string,
  loadFile: () => Promise<{ default: NsoValuesFile }>,
  years?: string[],
): DataMetricVariant {
  const store = nsoStore(loadFile)
  return {
    id, label,
    ...(years ? { years } : {}),
    load: store.load,
    valueFor: (name, year) => store.valueFor(name, year),
  }
}

export function withDataVariant(metric: DataMetric, variantId?: string | null): DataMetric {
  if (!metric.variants?.length) return metric
  const variant = metric.variants.find(v => v.id === variantId)
    ?? metric.variants.find(v => v.id === metric.defaultVariant)
    ?? metric.variants[0]
  return {
    ...metric,
    label: `${metric.label} · ${variant.label}`,
    unit: variant.unit ?? metric.unit,
    ...(variant.years ? { years: variant.years } : {}),
    valueFor: variant.valueFor,
    format: variant.format ?? metric.format,
    load: variant.load,
  }
}

const vitalValue = (pick: (v: NonNullable<ReturnType<typeof districtVital>>) => number | null) =>
  (name: string) => { const v = districtVital(name); return v ? pick(v) : null }
const nsoValue = (pick: (v: NonNullable<ReturnType<typeof nsoDetail>>) => number | null) =>
  (name: string) => { const v = nsoDetail(name); return v ? pick(v) : null }
const policeValue = (pick: (y: PoliceYearFacts) => number | null) =>
  (name: string, year: string) => {
    const p = policeFacts(name)
    if (!p) return null
    const y = p.byYear[year] ?? p.byYear[p.latest]
    return y ? pick(y) : null
  }

const pct1 = () => (v: number) => `${v.toFixed(1)}%`

// Agriculture year coverage. Old crop tables run AD 2003/04-2014/15
// (BS 2060/61-2071/72); livestock/products FY 2076/77-2080/81 misses 2078/79
// in the source; MoALD 2073/74 and fruit tables fill some earlier years.
const CROP_YEARS = ['2060/61', '2061/62', '2062/63', '2063/64', '2064/65', '2065/66', '2066/67', '2067/68', '2068/69', '2069/70', '2070/71', '2071/72', '2081/82']
const CROP_YEARS_NO_2065 = CROP_YEARS.filter(y => y !== '2065/66')
const LIVESTOCK_YEARS = ['2076/77', '2077/78', '2079/80', '2080/81', '2081/82']
const OFFTAKE_YEARS = ['2073/74', ...LIVESTOCK_YEARS]
const SHORT_LIVESTOCK_YEARS = ['2076/77', '2077/78', '2079/80', '2080/81']
const HORSE_YEARS = ['2076/77', '2077/78', '2079/80']
const FRUIT_YEARS = ['2075/76', '2076/77']
const AGRI_YEARS = [...new Set([...CROP_YEARS, '2073/74', ...FRUIT_YEARS, ...LIVESTOCK_YEARS])].sort()

const DATA_FOLDER_LIST: DataFolder[] = [
  {
    id: 'women-safety',
    title: 'Women’s safety',
    sub: 'NSO + UNICEF survey estimate, women aged 15–49, province level. Perceived safety, not a composite index.',
    sourceHref: 'https://www.unicef.org/nepal/media/28566/file/Final_Nepal%20Multiple%20Indicator%20Cluster%20Survey%202024-25.pdf.pdf#page=303',
    sourceLabel: 'Nepal MICS 2024–25, Table PR.6.1W.S ↗',
    years: ['2024–25'],
    metrics: [
      {
        id: 'women-feel-safe-after-dark',
        label: 'Feel safe walking alone after dark',
        unit: '% of women aged 15–49',
        level: 'province',
        log: false,
        polarity: 'good',
        keywords: 'women female girls safety security index feeling perception neighbourhood night dark MICS survey',
        valueFor: (name) => womenFeelSafeWalkingAfterDark(name),
        format: v => `${v.toFixed(1)}%`,
      },
    ],
  },
  {
    id: 'census',
    title: 'Census',
    sub: 'Census 2021 and 2011 history across all 77 districts: population, households, literacy, living conditions and age.',
    sources: [
      { href: 'https://censusresults.nsonepal.gov.np/', label: 'NSO Census 2021 ↗' },
      { href: 'https://opendatanepal.com/dataset/population-by-sex-households-average-household-size-and-area-in-sq-km-by-districts', label: 'Census 2011 via OpenDataNepal ↗' },
      { href: 'https://opendatanepal.com/dataset/literacy-rates', label: 'Literacy 2011 report via OpenDataNepal ↗' },
    ],
    years: ['2011', '2021'],
    metrics: [
      nsoMetric({
        id: 'population', label: 'Population', unit: 'people', log: true, polarity: 'neutral',
        keywords: 'people headcount total residents nso census 2011 2021 history', file: 'history-population.json',
        loadFile: () => import('@/lib/map-data/nso/history-population.json'),
        format: v => `${formatNum(v)}`,
      }),
      nsoMetric({
        id: 'population-density', label: 'Population density', unit: 'people/km²', log: true, polarity: 'neutral',
        keywords: 'crowded people living area nso census 2011 2021 history', file: 'history-population-density.json',
        loadFile: () => import('@/lib/map-data/nso/history-population-density.json'),
        format: v => `${Math.round(v).toLocaleString('en-IN')}/km²`,
      }),
      {
        id: 'literacy', label: 'Literacy rate', unit: '% aged 5+ literate', level: 'district', log: false, polarity: 'good',
        keywords: 'education read write school literate male female women men total census 2011 2021 history',
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'Total', () => import('@/lib/map-data/nso/history-literacy-total.json')),
          nsoVariant('female', 'Female', () => import('@/lib/map-data/nso/history-literacy-female.json')),
          nsoVariant('male', 'Male', () => import('@/lib/map-data/nso/history-literacy-male.json')),
        ],
        valueFor: () => null,
        format: v => `${v.toFixed(1)}%`,
      },
      nsoMetric({
        id: 'households', label: 'Households', unit: 'households', log: true, polarity: 'neutral',
        keywords: 'homes families houses household total nso census 2011 2021 history', file: 'history-households.json',
        loadFile: () => import('@/lib/map-data/nso/history-households.json'),
        format: v => `${formatNum(v)}`,
      }),
      nsoMetric({
        id: 'pop-share', label: 'Share of national population', unit: '% of Nepal population', log: true, polarity: 'neutral',
        keywords: 'share national total population percent country nso census 2011 2021 history', file: 'history-pop-share.json',
        loadFile: () => import('@/lib/map-data/nso/history-pop-share.json'),
        format: v => `${v.toFixed(2)}%`,
      }),
      nsoMetric({
        id: 'population-growth', label: 'Population growth rate', unit: '% per year', log: false, polarity: 'neutral',
        keywords: 'growth change yearly nso population', file: 'history-population-growth.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/history-population-growth.json'),
        format: v => `${v > 0 ? '+' : ''}${v.toFixed(2)}%/yr`,
      }),
      nsoMetric({
        id: 'sex-ratio', label: 'Sex ratio', unit: 'males per 100 females', log: false, polarity: 'neutral',
        keywords: 'gender men women male female sex ratio nso census 2011 2021 history', file: 'history-sex-ratio.json',
        loadFile: () => import('@/lib/map-data/nso/history-sex-ratio.json'),
        format: v => `${v.toFixed(1)}`,
      }),
      nsoMetric({
        id: 'children-under-15', label: 'Children under 15', unit: '% of population', log: false, polarity: 'neutral',
        keywords: 'age children kids young population share nso', file: 'history-children-under-15.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/history-children-under-15.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'birth-registration', label: 'Birth registration, under 5', unit: '% of children under 5', log: false, polarity: 'good',
        keywords: 'birth registered registration certificate children under five civil vital nso', file: 'birth-registration.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/birth-registration.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'seniors-65-plus', label: 'Age 65 and older', unit: '% of population', log: false, polarity: 'neutral',
        keywords: 'age old seniors elderly population share nso', file: 'history-seniors-65-plus.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/history-seniors-65-plus.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'average-household-size', label: 'Average household size', unit: 'people per household', log: false, polarity: 'neutral',
        keywords: 'family size members household nso census 2011 2021 history', file: 'history-average-household-size.json',
        loadFile: () => import('@/lib/map-data/nso/history-average-household-size.json'),
        format: v => `${v.toFixed(2)}`,
      }),
      nsoMetric({
        id: 'women-headed-households', label: 'Women-headed households', unit: '% of households', log: false, polarity: 'neutral',
        keywords: 'female headed household women nso', file: 'history-women-headed-households.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/history-women-headed-households.json'),
        format: pct1(),
      }),
      {
        id: 'home-tenure', label: 'Home tenure', unit: '% of households', level: 'district', log: false, polarity: 'neutral',
        keywords: 'own owned rent rented tenant house home property household tenure institutional nso', years: ['2021'],
        defaultVariant: 'owned',
        variants: [
          nsoVariant('owned', 'Owned', () => import('@/lib/map-data/nso/owned-homes.json')),
          nsoVariant('rented', 'Rented', () => import('@/lib/map-data/nso/rented-homes.json')),
          nsoVariant('institutional', 'Institutional', () => import('@/lib/map-data/nso/institutional-homes.json')),
        ],
        valueFor: () => null,
        format: pct1(),
      },
      nsoMetric({
        id: 'no-toilet', label: 'Households without a toilet', unit: '% of households', log: false, polarity: 'bad',
        keywords: 'sanitation toilet latrine open defecation household nso', file: 'no-toilet.json', years: ['2021'],
        loadFile: () => import('@/lib/map-data/nso/no-toilet.json'),
        format: pct1(),
      }),
      {
        id: 'connectivity', label: 'Household connectivity', unit: '% of households', level: 'district', log: false, polarity: 'good',
        keywords: 'online digital connectivity broadband internet smartphone mobile phone household nso', years: ['2021'],
        defaultVariant: 'internet',
        variants: [
          nsoVariant('internet', 'Internet', () => import('@/lib/map-data/nso/internet-access.json')),
          nsoVariant('smartphone', 'Smartphone', () => import('@/lib/map-data/nso/smartphone-access.json')),
        ],
        valueFor: () => null,
        format: pct1(),
      },
      {
        id: 'women-ownership', label: 'Women’s property ownership', unit: '% of households', level: 'district', log: false, polarity: 'good',
        keywords: 'women female ownership property house land asset household nso', years: ['2021'],
        defaultVariant: 'house-and-land',
        variants: [
          nsoVariant('house-and-land', 'House and land', () => import('@/lib/map-data/nso/house-and-land.json')),
          nsoVariant('house-only', 'House only', () => import('@/lib/map-data/nso/house-only.json')),
          nsoVariant('land-only', 'Land only', () => import('@/lib/map-data/nso/land-only.json')),
        ],
        valueFor: () => null,
        format: pct1(),
      },
      {
        id: 'absent-members', label: 'Absent household members', unit: '% of households', level: 'district', log: false, polarity: 'neutral',
        keywords: 'absent abroad foreign employment migration worker remittance household male female nso', years: ['2021'],
        defaultVariant: 'abroad',
        variants: [
          nsoVariant('abroad', 'Member abroad', () => import('@/lib/map-data/nso/absent-abroad.json')),
          nsoVariant('inside', 'Member absent in Nepal', () => import('@/lib/map-data/nso/absent-country.json')),
          { ...nsoVariant('abroad-male', 'Abroad: male share', () => import('@/lib/map-data/nso/absent-abroad-male.json')), unit: '% of absent population', format: pct1() },
          { ...nsoVariant('abroad-female', 'Abroad: female share', () => import('@/lib/map-data/nso/absent-abroad-female.json')), unit: '% of absent population', format: pct1() },
        ],
        valueFor: () => null,
        format: pct1(),
      },
      {
        id: 'neverMarried', label: 'Never married', unit: '% of population', level: 'district', log: false, polarity: 'neutral', keywords: 'marriage marital unmarried single', years: ['2021'],
        valueFor: nsoValue(v => v.neverMarried),
        format: v => `${v.toFixed(1)}%`,
      },
      {
        id: 'disability', label: 'Disability prevalence', unit: '% of population', level: 'district', log: false, polarity: 'bad', keywords: 'disabled differently abled disability differently-abled', years: ['2021'],
        valueFor: nsoValue(v => v.disabilityPct),
        format: v => `${v.toFixed(1)}%`,
      },
    ],
  },
  {
    id: 'wellbeing',
    title: 'Wellbeing',
    sub: 'HDI, life expectancy and income are province-level values (NHDR 2020, 2019 figures) repeated on BIPAD palika rows. Tap water and flush toilet are Census 2021 district aggregates.',
    sourceHref: 'https://bipadportal.gov.np/',
    sourceLabel: 'BIPAD vulnerability records (NHDR 2020 province values) ↗',
    years: ['2019', '2021'],
    metrics: [
      {
        id: 'hdi', label: 'Human Development Index', unit: 'HDI, 0 to 1 (province, 2019)', level: 'province', log: false, polarity: 'good', keywords: 'development human index progress province', years: ['2019'],
        valueFor: (name) => provinceHdi(name),
        format: v => `${v.toFixed(3)}`,
      },
      {
        id: 'lifeExpectancy', label: 'Life expectancy', unit: 'years (province, 2019)', level: 'province', log: false, polarity: 'good', keywords: 'longevity years lived health province', years: ['2019'],
        valueFor: (name) => provinceLifeExpectancy(name),
        format: v => `${v.toFixed(1)} yrs`,
      },
      {
        id: 'tapWater', label: 'Tap water inside or outside', unit: '% of households', level: 'district', log: false, polarity: 'good', keywords: 'drinking water tap household', years: ['2021'],
        valueFor: vitalValue(v => v.tapWaterPct),
        format: v => `${v.toFixed(1)}%`,
      },
      {
        id: 'flushToilet', label: 'Flush toilet (pit, sewerage, public)', unit: '% of households', level: 'district', log: false, polarity: 'good', keywords: 'toilet sanitation flush sewerage latrine', years: ['2021'],
        valueFor: vitalValue(v => v.flushToiletPct),
        format: v => `${v.toFixed(1)}%`,
      },
    ],
  },
  {
    id: 'economy',
    title: 'Economy',
    sub: 'Census 2021 economic activity by district (preceding 12 months), plus province-level per-capita income (NHDR 2020, 2019).',
    sources: [
      { href: 'https://censusresults.nsonepal.gov.np/', label: 'NSO Census 2021 ↗' },
      { href: 'https://bipadportal.gov.np/', label: 'BIPAD Census 2021 vulnerability ↗' },
    ],
    years: ['2021'],
    metrics: [
      {
        id: 'income', label: 'Per-capita income', unit: 'rupees per person per year (province, 2019)', level: 'province', log: true, polarity: 'good', keywords: 'money earn salary per capita income province', years: ['2019'],
        valueFor: (name) => provinceIncome(name),
        format: v => `${formatNpr(v)}`,
      },
      nsoMetric({
        id: 'econ-employment-rate', label: 'Employment rate (usual activity, 12 months)', unit: '% of labour force', log: false, polarity: 'good',
        keywords: 'employed unemployment labour force jobs work nso', file: 'econ-employment-rate.json',
        loadFile: () => import('@/lib/map-data/nso/econ-employment-rate.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'econ-wage-employees', label: 'Wage employees', unit: '% of people aged 10+ who performed economic activity in the preceding 12 months', log: false, polarity: 'good',
        keywords: 'salary wage employee formal job employer nso', file: 'econ-wage-employees.json',
        loadFile: () => import('@/lib/map-data/nso/econ-wage-employees.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'econ-whitecollar', label: 'Manager, professional, technician, clerical', unit: '% of people aged 10+ who performed economic activity in the preceding 12 months', log: false, polarity: 'good',
        keywords: 'office white collar manager professional technician clerical skilled occupation nso', file: 'econ-whitecollar.json',
        loadFile: () => import('@/lib/map-data/nso/econ-whitecollar.json'),
        format: pct1(),
      }),
      nsoMetric({
        id: 'econ-steady-work', label: 'Working 6 months or more a year', unit: '% of people aged 10+ with stated work duration', log: false, polarity: 'good',
        keywords: 'steady work months seasonal employment year round nso', file: 'econ-steady-work.json',
        loadFile: () => import('@/lib/map-data/nso/econ-steady-work.json'),
        format: pct1(),
      }),
      {
        id: 'agri-employment', label: 'Employment in agriculture', unit: '% of people aged 10+ who performed economic activity in the preceding 12 months', level: 'district', log: false, polarity: 'neutral',
        keywords: 'farm farming agriculture farmer crop livestock employed work nso',
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'Total', () => import('@/lib/map-data/nso/agri-employment-total.json')),
          { ...nsoVariant('female', 'Female', () => import('@/lib/map-data/nso/agri-employment-female.json')), unit: '% of females aged 10+ who performed economic activity in the preceding 12 months' },
          { ...nsoVariant('male', 'Male', () => import('@/lib/map-data/nso/agri-employment-male.json')), unit: '% of males aged 10+ who performed economic activity in the preceding 12 months' },
        ],
        valueFor: () => null,
        format: pct1(),
      },
    ],
  },
  {
    id: 'agriculture',
    title: 'Agriculture',
    sub: 'MoALD district tables: crops from FY 2060/61, livestock and products from FY 2073/74, fruit and fish, through FY 2081/82',
    sources: [
      { href: 'https://opendatanepal.com/dataset/statistical-information-on-nepalese-agriculture-data-package-fy-2064-65-2081-82-bs-2007-08', label: 'MoALD statistical information ↗' },
      { href: 'https://opendatanepal.com/dataset/production-of-crops-and-produce-2003-03-to-2014-15', label: 'MoALD crop series 2003/04–2014/15 ↗' },
      { href: 'https://opendatanepal.com/dataset/statistical-information-on-nepalese-agriculture-2073-74', label: 'MoALD statistical information 2073/74 ↗' },
      { href: 'https://opendatanepal.com/dataset/livestock-and-fisheries-statistics-of-nepal-data-package-fy-2076-77-2080-81-bs-2019-20-202', label: 'MoALD livestock and fisheries ↗' },
      { href: 'https://opendatanepal.com/dataset/statistics-of-fisheries-and-aquaculture-in-nepal-data-package-fy-2075-76-2079-80-bs-2018-1', label: 'Fisheries FY 2079/80 ↗' },
      { href: 'https://opendatanepal.com/dataset/national-centre-for-fruit-development-fruits-coffee-tea-and-flowers-statistics-data-packag', label: 'Fruit statistics ↗' },
    ],
    years: AGRI_YEARS,
    fy: true,
    metrics: [
      {
        id: 'cereal-production', label: 'Cereal production', unit: 'MT harvested', level: 'district', log: true, polarity: 'neutral',
        keywords: 'cereal paddy rice maize wheat millet production harvest ton agriculture moald history',
        years: CROP_YEARS,
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'All cereals', () => import('@/lib/map-data/agriculture/cereal-production.json')),
          nsoVariant('paddy', 'Paddy', () => import('@/lib/map-data/agriculture/prod-paddy.json')),
          nsoVariant('maize', 'Maize', () => import('@/lib/map-data/agriculture/prod-maize.json'), CROP_YEARS_NO_2065),
          nsoVariant('wheat', 'Wheat', () => import('@/lib/map-data/agriculture/prod-wheat.json')),
          nsoVariant('millet', 'Millet', () => import('@/lib/map-data/agriculture/prod-millet.json')),
        ],
        valueFor: () => null,
        format: v => `${formatNum(v)} MT`,
      },
      {
        id: 'cereal-yield', label: 'Cereal yield', unit: 'MT per hectare', level: 'district', log: false, polarity: 'good',
        keywords: 'yield productivity per hectare paddy rice maize wheat millet agriculture moald history',
        years: CROP_YEARS,
        defaultVariant: 'paddy',
        variants: [
          nsoVariant('paddy', 'Paddy', () => import('@/lib/map-data/agriculture/paddy-yield.json')),
          nsoVariant('maize', 'Maize', () => import('@/lib/map-data/agriculture/yield-maize.json'), CROP_YEARS_NO_2065),
          nsoVariant('wheat', 'Wheat', () => import('@/lib/map-data/agriculture/yield-wheat.json')),
          nsoVariant('millet', 'Millet', () => import('@/lib/map-data/agriculture/yield-millet.json')),
        ],
        valueFor: () => null,
        format: v => `${v.toFixed(2)} MT/ha`,
      },
      {
        id: 'livestock', label: 'Livestock by species', unit: 'head', level: 'district', log: true, polarity: 'neutral',
        keywords: 'livestock cattle buffalo goat sheep pigs animals heads fowl duck yak rabbit horse agriculture moald history',
        years: LIVESTOCK_YEARS,
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'All livestock', () => import('@/lib/map-data/agriculture/livestock-total.json')),
          nsoVariant('goat', 'Goats', () => import('@/lib/map-data/agriculture/livestock-goat.json')),
          nsoVariant('cattle', 'Cattle', () => import('@/lib/map-data/agriculture/livestock-cattle.json')),
          nsoVariant('buffalo', 'Buffaloes', () => import('@/lib/map-data/agriculture/livestock-buffalo.json')),
          nsoVariant('sheep', 'Sheep', () => import('@/lib/map-data/agriculture/livestock-sheep.json')),
          nsoVariant('pigs', 'Pigs', () => import('@/lib/map-data/agriculture/livestock-pigs.json')),
          nsoVariant('fowl', 'Fowl (poultry)', () => import('@/lib/map-data/agriculture/livestock-fowl.json')),
          nsoVariant('duck', 'Ducks', () => import('@/lib/map-data/agriculture/livestock-duck.json')),
          nsoVariant('yak', 'Yaks, nak and chauri', () => import('@/lib/map-data/agriculture/livestock-yak.json'), SHORT_LIVESTOCK_YEARS),
          nsoVariant('rabbit', 'Rabbits', () => import('@/lib/map-data/agriculture/livestock-rabbit.json'), SHORT_LIVESTOCK_YEARS),
          nsoVariant('horse', 'Horses and asses', () => import('@/lib/map-data/agriculture/livestock-horse.json'), HORSE_YEARS),
        ],
        valueFor: () => null,
        format: v => `${formatNum(v)}`,
      },
      {
        id: 'milk-production', label: 'Milk production', unit: 'MT', level: 'district', log: true, polarity: 'neutral',
        keywords: 'milk dairy cow buffalo production agriculture moald history',
        years: OFFTAKE_YEARS,
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'All milk', () => import('@/lib/map-data/agriculture/milk-total.json')),
          nsoVariant('cow', 'Cow milk', () => import('@/lib/map-data/agriculture/milk-cow.json')),
          nsoVariant('buffalo', 'Buffalo milk', () => import('@/lib/map-data/agriculture/milk-buffalo.json')),
        ],
        valueFor: () => null,
        format: v => `${formatNum(v)} MT`,
      },
      {
        id: 'meat-production', label: 'Meat production', unit: 'MT', level: 'district', log: true, polarity: 'neutral',
        keywords: 'meat buffalo chicken pork mutton chevon goat production agriculture moald history',
        years: OFFTAKE_YEARS,
        defaultVariant: 'total',
        variants: [
          nsoVariant('total', 'All meat', () => import('@/lib/map-data/agriculture/meat-total.json')),
          nsoVariant('buffalo', 'Buffalo meat', () => import('@/lib/map-data/agriculture/meat-buffalo.json')),
          nsoVariant('chicken', 'Chicken meat', () => import('@/lib/map-data/agriculture/meat-chicken.json')),
          nsoVariant('chevon', 'Chevon', () => import('@/lib/map-data/agriculture/meat-chevon.json')),
          nsoVariant('pork', 'Pork', () => import('@/lib/map-data/agriculture/meat-pork.json')),
          nsoVariant('mutton', 'Mutton', () => import('@/lib/map-data/agriculture/meat-mutton.json')),
        ],
        valueFor: () => null,
        format: v => `${formatNum(v)} MT`,
      },
      nsoMetric({
        id: 'potato-production', label: 'Potato production', unit: 'MT harvested', log: true, polarity: 'neutral',
        keywords: 'potato production harvest agriculture moald history', file: 'potato-production.json',
        years: CROP_YEARS,
        loadFile: () => import('@/lib/map-data/agriculture/potato-production.json'),
        format: v => `${formatNum(v)} MT`,
      }),
      nsoMetric({
        id: 'oilseed-production', label: 'Oilseed production', unit: 'MT harvested', log: true, polarity: 'neutral',
        keywords: 'oilseed mustard rapeseed production agriculture moald history', file: 'oilseed-production.json',
        years: CROP_YEARS,
        loadFile: () => import('@/lib/map-data/agriculture/oilseed-production.json'),
        format: v => `${formatNum(v)} MT`,
      }),
      nsoMetric({
        id: 'egg-production', label: 'Egg production', unit: 'thousand eggs', log: true, polarity: 'neutral',
        keywords: 'egg eggs laying hens ducks poultry production agriculture moald history', file: 'egg-production.json',
        years: OFFTAKE_YEARS,
        loadFile: () => import('@/lib/map-data/agriculture/egg-production.json'),
        format: v => `${formatNum(v)}K eggs`,
      }),
      nsoMetric({
        id: 'wool-production', label: 'Wool production', unit: 'kg', log: true, polarity: 'neutral',
        keywords: 'wool sheep hair production livestock agriculture moald history', file: 'wool-production.json',
        years: SHORT_LIVESTOCK_YEARS,
        loadFile: () => import('@/lib/map-data/agriculture/wool-production.json'),
        format: v => `${formatNum(v)} kg`,
      }),
      {
        id: 'fruit-production', label: 'Fruit production', unit: 'MT', level: 'district', log: true, polarity: 'neutral',
        keywords: 'fruit orchard apple banana mango citrus orange mandarin suntala production agriculture ncfd',
        years: FRUIT_YEARS,
        defaultVariant: 'citrus',
        variants: [
          nsoVariant('citrus', 'All citrus fruits', () => import('@/lib/map-data/agriculture/fruit-citrus.json')),
          nsoVariant('temperate', 'All temperate fruits', () => import('@/lib/map-data/agriculture/fruit-temperate.json')),
          nsoVariant('monsoon', 'All monsoon fruits', () => import('@/lib/map-data/agriculture/fruit-monsoon.json')),
          nsoVariant('apple', 'Apple', () => import('@/lib/map-data/agriculture/fruit-apple.json')),
          nsoVariant('mandarin', 'Mandarin orange', () => import('@/lib/map-data/agriculture/fruit-mandarin.json')),
          nsoVariant('banana', 'Banana', () => import('@/lib/map-data/agriculture/fruit-banana.json')),
          nsoVariant('mango', 'Mango', () => import('@/lib/map-data/agriculture/fruit-mango.json')),
        ],
        valueFor: () => null,
        format: v => `${formatNum(v)} MT`,
      },
      nsoMetric({
        id: 'fish-production', label: 'Fish production', unit: 'MT', log: true, polarity: 'neutral',
        keywords: 'fish fishery aquaculture pond production fisheries moald', file: 'fish-production.json',
        years: ['2079/80'],
        loadFile: () => import('@/lib/map-data/agriculture/fish-production.json'),
        format: v => `${formatNum(v)} MT`,
      }),
    ],
  },
  {
    id: 'police',
    title: 'Police and safety',
    sub: 'Nepal Police via OpenDataNepal and CID Magazine, province level. Crime rows cover FY 2079/80 and 2080/81.',
    sources: [
      { href: 'https://cid.nepalpolice.gov.np/media/filer_public/79/d1/79d1a25d-4a13-4444-9c22-98f079bfc9b2/cid_magazine_2082.pdf#page=33', label: 'Nepal Police CID Magazine 2082, p. 19 ↗' },
      { href: 'https://opendatanepal.com/dataset/suicide-and-cyber-crime-data-package-fy-2070-71-2081-82-bs-2013-14-2024-25-ad', label: 'Nepal Police via OpenDataNepal ↗' },
    ],
    years: ['2079/80', '2080/81', '2081/82'],
    fy: true,
    metrics: [
      {
        id: 'suicideCases', label: 'Suicide cases registered', unit: 'cases', level: 'province', log: true, polarity: 'bad', keywords: 'death suicide died cases registered',
        valueFor: policeValue(p => p.suicideCases),
        format: v => `${formatNum(v)}`,
      },
      {
        id: 'cyberCases', label: 'Cyber-crime applications', unit: 'applications', level: 'province', log: true, polarity: 'bad', keywords: 'online fraud cyber internet crime applications complaints',
        valueFor: policeValue(p => p.cyberApplications),
        format: v => `${formatNum(v)}`,
      },
      {
        id: 'cyberCourt', label: 'Cyber-crime court cases', unit: 'court cases', level: 'province', log: true, polarity: 'bad', keywords: 'court cyber cases registered prosecution',
        valueFor: policeValue(p => p.cyberCourtCases),
        format: v => `${formatNum(v)}`,
      },
      {
        id: 'registeredCrimeCases', label: 'Crime cases registered', unit: 'cases', level: 'province', log: true, polarity: 'bad', keywords: 'police crime cases registered cid offenses', years: [...POLICE_CRIME_YEARS],
        valueFor: (name, year) => policeCrimeCases(name, year),
        format: v => `${formatNum(v)}`,
      },
    ],
  },
]

/** Default folder order: Women’s safety opens the list, then Census, economy and services.
 *  An active data metric is lifted to the top by the catalog itself. */
const FOLDER_ORDER = ['women-safety', 'census', 'economy', 'agriculture', 'wellbeing', 'police']
export const DATA_FOLDERS: DataFolder[] = [...DATA_FOLDER_LIST].sort(
  (a, b) => FOLDER_ORDER.indexOf(a.id) - FOLDER_ORDER.indexOf(b.id),
)

// Refined sequential ramps anchored to Drishti's green accent and metric
// polarity (good / bad / neutral). Wide lightness and hue steps keep close
// values (for example 70% vs 73%) clearly distinguishable across the map.
const DATA_RAMPS: Record<DataMetric['polarity'], [number, number, number][]> = {
  // Neutral counts / structure: ice -> soft sky -> clear blue -> royal blue -> cobalt -> deep navy
  neutral: [
    [247, 251, 255], [198, 219, 239], [107, 174, 214], [33, 113, 181], [8, 81, 156], [8, 48, 107],
  ],
  // Higher is worse: pale cream -> amber -> coral -> red-orange -> crimson -> deep garnet
  bad: [
    [255, 247, 188], [254, 196, 79], [251, 128, 66], [227, 74, 51], [179, 0, 0], [103, 0, 13],
  ],
  // Higher is better: pale yellow-sage -> soft lime -> fresh green -> Drishti emerald -> deep teal -> rich pine
  good: [
    [247, 252, 185], [184, 225, 134], [65, 171, 93], [21, 155, 120], [12, 110, 104], [6, 64, 62],
  ],
}

const rampGradient = (stops: [number, number, number][]) =>
  `linear-gradient(90deg, ${stops.map(([r, g, b]) => `rgb(${r}, ${g}, ${b})`).join(', ')})`

export const DATA_GRADIENTS: Record<DataMetric['polarity'], string> = {
  neutral: rampGradient(DATA_RAMPS.neutral),
  bad: rampGradient(DATA_RAMPS.bad),
  good: rampGradient(DATA_RAMPS.good),
}

export function dataGradient(metric: DataMetric): string {
  return DATA_GRADIENTS[metric.polarity]
}

export function dataSwatchColor(metric: DataMetric): string {
  const [r, g, b] = DATA_RAMPS[metric.polarity][3]
  return `rgb(${r}, ${g}, ${b})`
}

export function dataColor(metric: DataMetric, v: number, lo: number, hi: number): string {
  const t = metric.log
    ? (Math.log(Math.max(1, v)) - Math.log(Math.max(1, lo))) / Math.max(0.0001, Math.log(Math.max(1, hi)) - Math.log(Math.max(1, lo)))
    : (v - lo) / Math.max(0.0001, hi - lo)
  const ramp = DATA_RAMPS[metric.polarity]
  const x = Math.min(1, Math.max(0, t)) * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(x))
  const f = x - i
  const a = ramp[i]
  const b = ramp[i + 1]
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)})`
}
