'use client'

import { useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { NsoTopChart } from '@/components/nso-top-chart'
import { fetchNsoAreaExtra, fetchNsoNationalMore, fetchNsoNationalPopulation, type NsoAreaExtra, type NsoNationalMore, type NsoNationalPopulation } from '@/lib/nso-census'

const nf = new Intl.NumberFormat('en-IN')

function readableKey(key: string) {
  return key.replace(/[_-]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

type CensusChartBlock = { categories?: unknown[]; series?: unknown[]; countSeries?: unknown[]; totalSeries?: unknown[] }

function findBlock(value: unknown, key: string, depth = 0): CensusChartBlock | null {
  if (!value || typeof value !== 'object' || depth > 5) return null
  if (Array.isArray(value)) {
    for (const child of value) {
      const found = findBlock(child, key, depth + 1)
      if (found) return found
    }
    return null
  }
  const root = value as Record<string, unknown>
  const candidate = root[key]
  if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) return candidate as CensusChartBlock
  for (const child of Object.values(root)) {
    const found = findBlock(child, key, depth + 1)
    if (found) return found
  }
  return null
}

function blockSeries(block: CensusChartBlock | null, field: 'series' | 'countSeries') {
  return Array.isArray(block?.[field]) ? block[field] as unknown[] : []
}

function chartRows(block: CensusChartBlock | null, mode: 'count' | 'sex') {
  const categories = block?.categories ?? []
  const valuesFor = (field: 'series' | 'countSeries', pattern: RegExp) => {
    const entries = blockSeries(block, field)
    const named = entries.find(item => item && typeof item === 'object' && pattern.test(String((item as Record<string, unknown>).name ?? '')))
    if (named && typeof named === 'object' && Array.isArray((named as Record<string, unknown>).data)) return (named as Record<string, unknown>).data as unknown[]
    const singlePayload = entries.length === 1 && entries[0] && typeof entries[0] === 'object' ? (entries[0] as Record<string, unknown>).data : null
    if (Array.isArray(singlePayload)) return singlePayload
    return entries.every(item => item == null || typeof item !== 'object') ? entries : []
  }
  const countEntries = blockSeries(block, 'countSeries')
  const flatCounts = countEntries.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'category' in item && 'value' in item))
  const flatSeries = blockSeries(block, 'series').filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'category' in item && 'value' in item))
  const summedFlat = (entries: Record<string, unknown>[], sex?: 'M' | 'F') => categories.map(category => entries.reduce((sum, item) => {
    if (String(item.category) !== String(category) || (sex && String(item.sex).toUpperCase() !== sex)) return sum
    return sum + (Number(item.value) || 0)
  }, 0))
  const values = flatCounts.length ? summedFlat(flatCounts) : valuesFor('countSeries', /total|both sexes/i).length
    ? valuesFor('countSeries', /total|both sexes/i)
    : flatSeries.length ? summedFlat(flatSeries) : valuesFor('series', /total|both sexes/i)
  const shareFlat = (sex?: 'M' | 'F') => categories.map(category => flatSeries.filter(item => String(item.category) === String(category) && (!sex || String(item.sex).toUpperCase() === sex)).reduce((sum, item) => sum + (Number(item.value) || 0), 0))
  const shares = flatSeries.length ? shareFlat() : countEntries.length ? valuesFor('series', /total|both sexes/i) : []
  const maleValues = flatSeries.length ? shareFlat('M') : valuesFor('series', /^male$|^m$/i)
  const femaleValues = flatSeries.length ? shareFlat('F') : valuesFor('series', /^female$|^f$/i)
  return categories.map((category, index) => ({
    label: readableKey(String(category)),
    value: Number((values as unknown[])[index]) || 0,
    share: Number((shares as unknown[])[index]) > 0 && Number((shares as unknown[])[index]) <= 100 ? Number((shares as unknown[])[index]) : 0,
    male: Number((maleValues as unknown[])[index]) || 0,
    female: Number((femaleValues as unknown[])[index]) || 0,
  })).filter(row => mode === 'count' ? row.value > 0 : row.male > 0 || row.female > 0)
}

function CensusBarChart({ title, block, mode = 'count', limit = 7, sortByValue = true }: { title: string; block: CensusChartBlock | null; mode?: 'count' | 'sex'; limit?: number; sortByValue?: boolean }) {
  const allRows = chartRows(block, mode)
  const rows = (sortByValue
    ? [...allRows].sort((a, b) => mode === 'count' ? b.value - a.value : (b.male + b.female) - (a.male + a.female))
    : allRows).slice(0, limit)
  if (!rows.length) return null
  const max = mode === 'count' ? Math.max(...rows.map(row => row.value), 1) : 100
  return <section className="rounded-lg border border-border p-3">
    <h4 className="text-xs font-semibold">{title}</h4>
    <div className="mt-3 grid gap-2.5">
      {rows.map(row => <div key={row.label} className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-[11px]">
          <span className="min-w-0 truncate">{row.label}</span>
          {mode === 'count' ? <strong className="shrink-0 tabular-nums">{nf.format(row.value)}{row.share > 0 && <span className="ml-1 font-normal text-muted-foreground">· {row.share.toFixed(1)}%</span>}</strong> : <span className="shrink-0 tabular-nums"><b className="text-blue-600">M {row.male.toFixed(1)}%</b> · <b className="text-pink-600">F {row.female.toFixed(1)}%</b></span>}
        </div>
        {mode === 'count' ? <div className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-accent" style={{ width: `${row.value / max * 100}%` }} /></div> : <div className="grid gap-1"><div className="h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, row.male)}%` }} /></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-pink-600" style={{ width: `${Math.min(100, row.female)}%` }} /></div></div>}
      </div>)}
    </div>
  </section>
}

function CensusDonutChart({ title, block, household = false }: { title: string; block: CensusChartBlock | null; household?: boolean }) {
  const items = chartRows(block, 'count').filter(row => row.share > 0).map(row => ({ label: row.label, pct: row.share, count: row.value }))
  if (!items.length) return null
  return <NsoTopChart title={title} items={items} placeLabel="Nepal" countUnit={household ? 'households' : 'people'} size={household ? 112 : 132} showSummary={!household} />
}

function findPath(value: unknown, keys: string[]): CensusChartBlock | null {
  let current = value
  for (const key of keys) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return null
    current = (current as Record<string, unknown>)[key]
  }
  return current && typeof current === 'object' && !Array.isArray(current) ? current as CensusChartBlock : null
}

function FertilityByChildrenChart({ block }: { block: CensusChartBlock | null }) {
  const series = blockSeries(block, 'countSeries')
  const totals = series.map(raw => {
    const item = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
    const values = Array.isArray(item.data) ? item.data : []
    return {
      label: readableKey(String(item.name ?? '')),
      value: values.reduce<number>((sum, count) => sum + (Number(count) || 0), 0),
    }
  }).filter(item => item.value > 0)
  if (!totals.length) return null
  const max = Math.max(...totals.map(item => item.value), 1)
  return <section className="rounded-lg border border-border p-3">
    <div className="flex items-start justify-between gap-3">
      <div><h4 className="text-xs font-semibold">Children ever born</h4><p className="mt-0.5 text-[10px] text-muted-foreground">Ever-married women, by number of children</p></div>
      <span className="shrink-0 rounded-full bg-pink-500/10 px-2 py-1 text-[10px] font-medium text-pink-700 dark:text-pink-300">Census 2021</span>
    </div>
    <div className="mt-3 grid gap-2">
      {totals.map((item, index) => <div key={item.label} className="grid grid-cols-[minmax(4.75rem,0.8fr)_minmax(0,2fr)_auto] items-center gap-2" title={`${item.label}: ${nf.format(item.value)} women`}>
        <span className="truncate text-[11px] text-muted-foreground">{item.label.replace(/ And More Children?/i, '+').replace(/ Children?/i, '')}</span>
        <div className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-pink-600/80" style={{ width: `${Math.max(2, item.value / max * 100)}%`, opacity: 1 - Math.min(index, 5) * 0.07 }} /></div>
        <strong className="text-[11px] tabular-nums">{nf.format(item.value)}</strong>
      </div>)}
    </div>
  </section>
}

function HouseholdSummary({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object') return null
  const row = data as Record<string, unknown>
  const tiles = [
    ['Households', row.totalHouseholds == null ? null : nf.format(Number(row.totalHouseholds))],
    ['Average size', row.averageHouseholdSize == null ? null : `${Number(row.averageHouseholdSize).toFixed(2)} people`],
    ['Owned homes', row.owned == null ? null : `${Number(row.owned).toFixed(1)}%`],
    ['With toilet', row.housingWithToilet == null ? null : `${Number(row.housingWithToilet).toFixed(1)}%`],
    ['Rented homes', row.rented == null ? null : `${Number(row.rented).toFixed(1)}%`],
    ['Without toilet', row.housingWithoutToilet == null ? null : `${Number(row.housingWithoutToilet).toFixed(1)}%`],
  ].filter((tile): tile is [string, string] => tile[1] != null)
  if (!tiles.length) return null
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {tiles.map(([label, value]) => <div key={label} className="rounded-md bg-sunken p-2.5"><p className="text-[10px] uppercase tracking-wide text-tertiary">{label}</p><strong className="mt-1 block text-sm tabular-nums">{value}</strong></div>)}
  </div>
}

type Flow = { source: string; target: string; amount: number }

function migrationFlows(value: unknown, depth = 0): Flow[] {
  if (!value || typeof value !== 'object' || depth > 4) return []
  if (Array.isArray(value)) return value.map(item => migrationFlows(item, depth + 1)).find(rows => rows.length) ?? []
  const root = value as Record<string, unknown>
  if (Array.isArray(root.links)) {
    const flowLabels: Record<string, string> = {
      all_native_born: 'Born in Nepal', nb_same_palika: 'Same local level', nb_other_palika: 'Another local level',
      other_district: 'Another district', foreign_born: 'Born abroad', not_std: 'Not stated', total: 'Total',
    }
    const nodeRows = Array.isArray(root.nodes) ? root.nodes : []
    const nodeNames = new Map<string, string>()
    for (const item of nodeRows) {
      if (!item || typeof item !== 'object') continue
      const node = item as Record<string, unknown>
      const id = String(node.id ?? node.name ?? '')
      const label = String(node.name ?? node.label ?? node.title ?? flowLabels[id] ?? readableKey(id))
      if (id) nodeNames.set(id, label)
    }
    const refName = (ref: unknown) => {
      if (ref && typeof ref === 'object') {
        const obj = ref as Record<string, unknown>
        return String(obj.name ?? obj.label ?? obj.title ?? obj.id ?? 'Place')
      }
      const key = String(ref ?? '')
      return nodeNames.get(key) ?? flowLabels[key] ?? readableKey(key)
    }
    const flows = root.links.flatMap(item => {
      if (!item || typeof item !== 'object') return []
      const edge = item as Record<string, unknown>
      const amount = Number(edge.value ?? edge.count ?? edge.population ?? edge.total)
      const source = refName(edge.source ?? edge.from)
      const target = refName(edge.target ?? edge.to)
      return Number.isFinite(amount) && source && target ? [{ source, target, amount }] : []
    })
    if (flows.length) return flows.sort((a, b) => b.amount - a.amount).slice(0, 7)
  }
  return Object.values(root).map(child => migrationFlows(child, depth + 1)).find(rows => rows.length) ?? []
}

function MigrationFlowDiagram({ flows }: { flows: Flow[] }) {
  const featured = flows.slice(0, 4)
  const remaining = flows.slice(4)
  return <section className="rounded-lg border border-border p-3 sm:col-span-2">
    <div className="flex items-center justify-between gap-3"><div><h4 className="text-xs font-semibold">Largest migration flows</h4><p className="mt-0.5 text-[10px] text-muted-foreground">Direction and counts from the NSO Census 2021 table</p></div><span className="shrink-0 rounded-full bg-accent/10 px-2 py-1 text-[10px] font-medium text-accent">People</span></div>
    <div className="mt-2 grid gap-1">
      {featured.map((flow, index) => <div key={`${flow.source}-${flow.target}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md bg-sunken px-2 py-1.5">
        <span className="truncate text-[11px]" title={flow.source}>{flow.source}</span>
        <ArrowRight size={13} className="text-accent" aria-hidden="true" />
        <span className="truncate text-[11px]" title={flow.target}>{flow.target}</span>
        <strong className="text-[11px] tabular-nums">{nf.format(flow.amount)}</strong>
      </div>)}
    </div>
    {remaining.length > 0 && <details className="mt-2"><summary className="w-fit cursor-pointer text-[10px] font-medium text-accent">Show {remaining.length} more flows</summary><div className="mt-1 grid gap-1">{remaining.map((flow, index) => <div key={`${flow.source}-${flow.target}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md bg-sunken px-2 py-1.5"><span className="truncate text-[11px]">{flow.source}</span><ArrowRight size={13} className="text-accent" aria-hidden="true" /><span className="truncate text-[11px]">{flow.target}</span><strong className="text-[11px] tabular-nums">{nf.format(flow.amount)}</strong></div>)}</div></details>}
  </section>
}

export function NationalPopulationDetails({ hdi }: { hdi: number | null }) {
  const [population, setPopulation] = useState<NsoNationalPopulation | null | undefined>(undefined)
  const [nso, setNso] = useState<NsoAreaExtra | null | undefined>(undefined)
  const [more, setMore] = useState<NsoNationalMore | null | undefined>(undefined)
  const requested = useRef(false)

  const load = () => {
    if (requested.current) return
    requested.current = true
    void fetchNsoNationalPopulation().then(setPopulation).catch(() => setPopulation(null))
    void fetchNsoAreaExtra().then(setNso).catch(() => setNso(null))
    void fetchNsoNationalMore().then(setMore).catch(() => setMore(null))
  }

  return (
    <details className="panel place-age place-age-collapsible mt-4" onToggle={event => { if (event.currentTarget.open) load() }}>
      <summary className="place-age-summary">
        <div className="panel-head">
          <div>
            <h2>National population and wellbeing</h2>
            <p className="mt-1 text-xs text-muted-foreground">Census 2021 · age, sex, communities, literacy and living conditions</p>
          </div>
          <ChevronDown size={15} className="place-age-chevron" aria-hidden="true" />
        </div>
      </summary>
      <div className="place-age-body">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Population</span><strong className="mt-1 block text-lg">29,164,578</strong></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Literacy age 5+</span><strong className="mt-1 block text-lg">76.2%</strong></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">HDI</span><strong className="mt-1 block text-lg">{hdi == null ? 'N/A' : hdi.toFixed(3)}</strong><small className="text-xs text-muted-foreground">Population-weighted district estimate</small></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Density</span><strong className="mt-1 block text-lg">{population?.density ?? 198}/km²</strong></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Sex ratio</span><strong className="mt-1 block text-lg">{population?.sexRatio?.toFixed(1) ?? '95.6'}</strong><small className="text-xs text-muted-foreground">Men per 100 women</small></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Annual growth</span><strong className="mt-1 block text-lg">{population?.growthRate?.toFixed(2) ?? '0.92'}%</strong></div>
        </div>

        {population === undefined && <p className="mt-3 text-sm text-muted-foreground">Loading official NSO population breakdown…</p>}
        {population?.ageBands.length ? (
          <section className="mt-4" aria-label="National age and sex structure">
            <h3 className="mb-2 text-sm font-semibold">Age and sex structure</h3>
            <div className="grid gap-1">
              {population.ageBands.map(row => {
                const total = row.male + row.female
                const max = Math.max(...population.ageBands.map(item => item.male + item.female))
                return <div key={row.band} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-2 text-xs">
                  <span className="text-right tabular-nums">{nf.format(row.male)}</span>
                  <div className="relative h-5 overflow-hidden rounded bg-muted" title={`${row.band}: ${nf.format(total)} people`}>
                    <span className="absolute inset-y-0 right-1/2 bg-blue-600/75" style={{ width: `${max ? row.male / max * 50 : 0}%` }} />
                    <span className="absolute inset-y-0 left-1/2 bg-pink-600/75" style={{ width: `${max ? row.female / max * 50 : 0}%` }} />
                    <span className="absolute inset-y-0 left-1/2 z-10 flex -translate-x-1/2 items-center whitespace-nowrap rounded bg-background/90 px-1 text-[10px] font-semibold sm:text-xs">{row.band}</span>
                  </div>
                  <span className="tabular-nums">{nf.format(row.female)}</span>
                </div>
              })}
              <p className="text-[11px] text-muted-foreground">Male and female population by five-year age band. Hover a row for the combined total. Official NSO Census 2021.</p>
            </div>
          </section>
        ) : population === null ? <p className="mt-3 text-sm text-muted-foreground">The NSO population breakdown is currently unavailable.</p> : null}

        {nso && <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {nso.religion.length > 0 && <NsoTopChart title="Religion" items={nso.religion} placeLabel="Nepal" />}
            {nso.caste.length > 0 && <NsoTopChart title="Caste / ethnicity" items={nso.caste} placeLabel="Nepal" />}
            {nso.motherTongue.length > 0 && <NsoTopChart title="Mother tongue" items={nso.motherTongue} placeLabel="Nepal" />}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {nso.literacy && <p className="rounded-lg border border-border p-3 text-sm"><strong>Literacy</strong><br />Total {nso.literacy.total?.toFixed(1) ?? 'N/A'}% · men {nso.literacy.male?.toFixed(1) ?? 'N/A'}% · women {nso.literacy.female?.toFixed(1) ?? 'N/A'}%</p>}
            {nso.disabilityPct != null && <p className="rounded-lg border border-border p-3 text-sm"><strong>Population with disability</strong><br />{nso.disabilityPct.toFixed(1)}%</p>}
            <p className="rounded-lg border border-border p-3 text-sm"><strong>Marital status</strong><br />Married {nso.marital.married?.toFixed(1) ?? 'N/A'}% · never married {nso.marital.neverMarried?.toFixed(1) ?? 'N/A'}%</p>
          </div>
        </>}
        {nso === null && <p className="mt-3 text-sm text-muted-foreground">Some detailed NSO community indicators are currently unavailable.</p>}
        {more === undefined && <p className="mt-3 text-sm text-muted-foreground">Loading migration, household and work indicators…</p>}
        {more && <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {([
            ['Migration', more.migration, 'Internal migration flows and place of birth'],
            ['Household conditions', more.household, 'Household size, ownership and basic facilities'],
            ['Work and employment', more.economic, 'Occupation, industry, sector and work duration'],
            ['Fertility', more.fertility, 'Children ever born, living and deceased'],
            ['People living abroad', more.absent, 'Absence by reason, destination and profile'],
          ] as const).map(([title, data, note]) => {
            const flows = title === 'Migration' ? migrationFlows(data) : []
            return <section key={title} className="rounded-lg border border-border p-3">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {title === 'Migration' && <>
                  {flows.length > 0 && <MigrationFlowDiagram flows={flows} />}
                  <CensusDonutChart title="Former place of residence" block={findBlock(data, 'migrantPopulationByFormerPlaceOfResidence')} />
                  <CensusBarChart title="Reason for migration · share by sex" block={findBlock(data, 'migrantPopulationByReason')} mode="sex" limit={6} />
                  <CensusBarChart title="Time in current location" block={findBlock(data, 'migrantPopulationByDurationResidingInCurrentLocation')} limit={6} sortByValue={false} />
                  <CensusDonutChart title="Foreign-born residents by origin" block={findBlock(data, 'foreignBornPopulationByCountryOfBirth')} />
                  <CensusDonutChart title="International migration by former region" block={findBlock(data, 'internationalMigrantPopulationByFormerRegionOfResidence')} />
                </>}
                {title === 'Household conditions' && <>
                  <div className="sm:col-span-2"><HouseholdSummary data={more.household.highlight} /></div>
                  <CensusDonutChart household title="Housing ownership" block={findBlock(data, 'ownership')} />
                  <CensusDonutChart household title="Toilet facilities" block={findBlock(data, 'toiletUsedTypes')} />
                  <CensusDonutChart household title="Cooking fuel" block={findBlock(data, 'cookingFuelTypes')} />
                  <CensusDonutChart household title="Drinking water source" block={findBlock(data, 'mainSourceOfDrinkingWater')} />
                  <details className="rounded-md border border-border p-2 sm:col-span-2">
                    <summary className="cursor-pointer text-xs font-semibold">More housing, utilities and household indicators</summary>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <CensusDonutChart household title="Lighting source" block={findBlock(data, 'sourceOfLighting')} />
                      <CensusDonutChart household title="Household amenities" block={findBlock(data, 'householdAmenities')} />
                      <CensusBarChart title="Foundation material" block={findBlock(data, 'foundationOfHouses')} limit={5} />
                      <CensusBarChart title="Outer wall material" block={findBlock(data, 'outerwallOfHouse')} limit={6} />
                      <CensusBarChart title="Roof material" block={findBlock(data, 'roofOfHouse')} limit={6} />
                      <CensusBarChart title="Floor material" block={findBlock(data, 'floorOfHouse')} limit={6} />
                      <CensusBarChart title="Women&apos;s ownership of fixed assets" block={findBlock(data, 'femaleOwnershipOfFixedAsset')} limit={5} />
                      <CensusBarChart title="Residential and other buildings" block={findBlock(data, 'numberOfBuilding')} limit={7} />
                      <CensusBarChart title="Household deaths by cause" block={findBlock(data, 'householdDeathByCauseOfDeath')} limit={7} />
                      <CensusBarChart title="Absent household members by sex" block={findPath(findBlock(data, 'abroadAbsenteePopulation'), ['bySex'])} limit={4} />
                      <CensusBarChart title="Members absent elsewhere in Nepal by sex" block={findPath(findBlock(data, 'countryAbsenteePopulation'), ['bySex'])} limit={4} />
                      <CensusDonutChart title="Deaths in the last 12 months, by sex" block={findPath(findBlock(data, 'numberOfDeathsInLast12Months'), ['distributionOfDeathBySex'])} />
                      <CensusBarChart title="Households reporting a death" block={findPath(findBlock(data, 'numberOfDeathsInLast12Months'), ['percentHouseholdDeathAgainstTotalHouseholdDeath'])} limit={2} />
                    </div>
                  </details>
                </>}
                {title === 'Work and employment' && <>
                  <CensusBarChart title="Employment status · share by sex" block={findBlock(data, 'economicActiveType')} mode="sex" />
                  <CensusBarChart title="Months worked · share by sex" block={findBlock(data, 'workMonth')} mode="sex" />
                  <CensusBarChart title="Occupation groups" block={findBlock(data, 'majorOccupation')} limit={7} />
                  <CensusBarChart title="Employment arrangement" block={findBlock(data, 'employmentStats')} limit={6} />
                  <CensusDonutChart title="Economic sector" block={findBlock(data, 'sector')} />
                  <details className="rounded-md border border-border p-2 sm:col-span-2">
                    <summary className="cursor-pointer text-xs font-semibold">More employment breakdowns</summary>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <CensusBarChart title="Industry" block={findBlock(data, 'industry')} limit={8} />
                      <CensusBarChart title="Economic sector" block={findBlock(data, 'sector')} limit={6} />
                      <CensusBarChart title="Reasons for not working" block={findBlock(data, 'reason')} limit={8} />
                      <CensusBarChart title="Economic activity" block={findBlock(data, 'economicType')} limit={5} />
                      <CensusBarChart title="Usually active population" block={findBlock(data, 'activeInactivePopulation')} mode="sex" />
                    </div>
                  </details>
                </>}
                {title === 'Fertility' && <>
                  <CensusBarChart title="Children ever born, alive and deceased" block={findBlock(data, 'reportedChildrenStatusBySex')} limit={3} sortByValue={false} />
                  <FertilityByChildrenChart block={findBlock(data, 'everMarriedFemalePopulationByNumberOfChildrenEverBorn')} />
                  <details className="rounded-md border border-border p-2 sm:col-span-2">
                    <summary className="cursor-pointer text-xs font-semibold">More fertility breakdowns</summary>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <CensusBarChart title="Children ever born by literacy" block={findBlock(data, 'numberOfChildrenBornByLiteracyStatus')} limit={7} />
                      <CensusBarChart title="Children born alive by age group" block={findBlock(data, 'childrenBornAlive')} limit={7} sortByValue={false} />
                      <CensusBarChart title="Children ever born, alive and deceased by age and sex" block={findBlock(data, 'childrenEverBornAliveDied')} limit={7} sortByValue={false} />
                      <CensusBarChart title="Women with children born alive by age" block={findBlock(data, 'everMarriedFemaleWithChildrenBornAlive')} limit={7} sortByValue={false} />
                      <CensusBarChart title="Children ever born by occupation" block={findBlock(data, 'numberOfCebByOccupation')} limit={7} />
                      <CensusBarChart title="Children deceased by occupation" block={findBlock(data, 'numberOfDeadChildrenByOccupation')} limit={7} />
                      <CensusBarChart title="Children alive by occupation" block={findBlock(data, 'numberOfAliveChildrenBornByOccupation')} limit={7} />
                      <CensusBarChart title="Children ever born by industry" block={findBlock(data, 'numberOfCebByIndustry')} limit={7} />
                      <CensusBarChart title="Children deceased by industry" block={findBlock(data, 'numberOfDeadChildrenByIndustry')} limit={7} />
                      <CensusBarChart title="Children alive by industry" block={findBlock(data, 'numberOfChildrenBornAliveByIndustry')} limit={7} />
                      <CensusBarChart title="Children ever born by reason inactive" block={findBlock(data, 'numberOfChildrenEverBornByInactiveReason')} limit={7} />
                      <CensusBarChart title="Children deceased by reason inactive" block={findBlock(data, 'numberOfDeadChildrenByInactiveReason')} limit={7} />
                      <CensusBarChart title="Children alive by reason inactive" block={findBlock(data, 'numberOfBornAliveChildrenByInactiveReason')} limit={7} />
                    </div>
                  </details>
                </>}
                {title === 'People living abroad' && <>
                  <CensusDonutChart title="Destination region" block={findBlock(data, 'absentPopulationByCountry')} />
                  <CensusBarChart title="Reason for absence · share by sex" block={findBlock(data, 'absentPopulationByReason')} mode="sex" limit={7} />
                  <CensusBarChart title="Age at departure" block={findBlock(data, 'absentPopulationByAgeAtDeparture')} limit={7} sortByValue={false} />
                  <CensusBarChart title="Education level" block={findBlock(data, 'absentPopulationByLevelOfEducation')} limit={7} />
                  <CensusBarChart title="Age groups of absent people" block={findBlock(data, 'absentAgeGroupPopulationBySex')} mode="sex" limit={7} sortByValue={false} />
                </>}
              </div>
            </section>
          })}
        </div>}
        {more === null && <p className="mt-3 text-sm text-muted-foreground">Migration, household and work details are currently unavailable from NSO.</p>}
        <p className="mt-3 text-[11px] text-muted-foreground">Census indicators: National Statistics Office (NSO), 2021. HDI is a population-weighted estimate from district vulnerability records and is shown separately from the Census.</p>
      </div>
    </details>
  )
}
