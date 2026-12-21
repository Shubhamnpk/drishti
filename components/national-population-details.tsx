'use client'

import { useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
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
  return Array.isArray(block?.[field]) ? block[field] as Record<string, unknown>[] : []
}

function chartRows(block: CensusChartBlock | null, mode: 'count' | 'sex') {
  const categories = block?.categories ?? []
  const primary = mode === 'count'
    ? blockSeries(block, 'countSeries').find(item => /total|both sexes/i.test(String(item.name ?? '')))
      ?? blockSeries(block, 'series').find(item => /total|both sexes/i.test(String(item.name ?? '')))
    : null
  const values = Array.isArray(primary?.data) ? primary.data : []
  const shareSeries = blockSeries(block, 'series').find(item => /total|both sexes/i.test(String(item.name ?? '')))
  const shares = Array.isArray(shareSeries?.data) ? shareSeries.data : []
  const male = mode === 'sex' ? blockSeries(block, 'series').find(item => /^male$|^m$/i.test(String(item.name ?? item.sex ?? ''))) : undefined
  const female = mode === 'sex' ? blockSeries(block, 'series').find(item => /^female$|^f$/i.test(String(item.name ?? item.sex ?? ''))) : undefined
  const maleValues = Array.isArray(male?.data) ? male.data : []
  const femaleValues = Array.isArray(female?.data) ? female.data : []
  return categories.map((category, index) => ({
    label: readableKey(String(category)),
    value: Number(values[index]) || 0,
    share: Number(shares[index]) || 0,
    male: Number(maleValues[index]) || 0,
    female: Number(femaleValues[index]) || 0,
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

function FertilityByChildrenChart({ block }: { block: CensusChartBlock | null }) {
  const series = blockSeries(block, 'countSeries')
  const totals = series.map(item => ({
    label: readableKey(String(item.name ?? '')),
    value: Array.isArray(item.data) ? item.data.reduce((sum: number, count) => sum + (Number(count) || 0), 0) : 0,
  })).filter(item => item.value > 0)
  if (!totals.length) return null
  const max = Math.max(...totals.map(item => item.value))
  return <section className="rounded-lg border border-border p-3">
    <h4 className="text-xs font-semibold">Ever-married women by number of children</h4>
    <div className="mt-3 grid grid-cols-5 items-end gap-2">
      {totals.map(item => <div key={item.label} className="flex min-w-0 flex-col items-center gap-1.5" title={`${item.label}: ${nf.format(item.value)}`}>
        <strong className="text-[10px] tabular-nums">{nf.format(item.value)}</strong>
        <div className="flex h-20 w-full items-end rounded-t bg-muted"><span className="mx-auto w-3/4 rounded-t bg-pink-600/80" style={{ height: `${Math.max(3, item.value / max * 100)}%` }} /></div>
        <span className="w-full truncate text-center text-[9px] text-muted-foreground">{item.label.replace(' Children', '')}</span>
      </div>)}
    </div>
  </section>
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
  const max = Math.max(...flows.map(flow => flow.amount), 1)
  return <div className="mt-3 grid gap-2">
    {flows.map((flow, index) => <div key={`${flow.source}-${flow.target}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-md bg-sunken px-2.5 py-2">
      <span className="truncate text-right text-xs" title={flow.source}>{flow.source}</span>
      <div className="flex w-20 flex-col items-center gap-1" aria-hidden="true">
        <svg viewBox="0 0 80 18" className="h-4 w-full overflow-visible">
          <path d="M2 3 C30 3, 50 15, 78 15" fill="none" stroke="var(--accent)" strokeOpacity=".75" strokeWidth={Math.max(1.5, flow.amount / max * 8)} strokeLinecap="round" />
          <path d="M71 9 L79 15 L70 17" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
        </svg>
        <strong className="text-[10px] tabular-nums">{nf.format(flow.amount)}</strong>
      </div>
      <span className="truncate text-xs" title={flow.target}>{flow.target}</span>
    </div>)}
    <p className="text-[11px] text-muted-foreground">Largest published flows. Direction and values follow NSO&apos;s migration table.</p>
  </div>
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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Population</span><strong className="mt-1 block text-lg">29,164,578</strong></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Literacy age 5+</span><strong className="mt-1 block text-lg">76.2%</strong></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">HDI</span><strong className="mt-1 block text-lg">{hdi == null ? 'N/A' : hdi.toFixed(3)}</strong><small className="text-xs text-muted-foreground">Population-weighted district estimate</small></div>
          <div className="bg-sunken rounded-[8px] p-3"><span className="text-[10px] uppercase tracking-wide text-tertiary">Density</span><strong className="mt-1 block text-lg">198/km²</strong></div>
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
                    <span className="absolute inset-0 flex items-center justify-center font-medium">{row.band} · {nf.format(total)}</span>
                  </div>
                  <span className="tabular-nums">{nf.format(row.female)}</span>
                </div>
              })}
              <p className="text-[11px] text-muted-foreground">Male · age band and total · female. Official NSO Census 2021.</p>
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
                  <CensusBarChart title="Former place of residence" block={findBlock(data, 'migrantPopulationByFormerPlaceOfResidence')} limit={6} />
                  <CensusBarChart title="Reason for migration · share by sex" block={findBlock(data, 'migrantPopulationByReason')} mode="sex" limit={6} />
                  <CensusBarChart title="Time in current location" block={findBlock(data, 'migrantPopulationByDurationResidingInCurrentLocation')} limit={6} sortByValue={false} />
                </>}
                {title === 'Work and employment' && <>
                  <CensusBarChart title="Employment status · share by sex" block={findBlock(data, 'economicActiveType')} mode="sex" />
                  <CensusBarChart title="Months worked · share by sex" block={findBlock(data, 'workMonth')} mode="sex" />
                  <CensusBarChart title="Occupation groups" block={findBlock(data, 'majorOccupation')} limit={7} />
                  <CensusBarChart title="Employment arrangement" block={findBlock(data, 'employmentStats')} limit={6} />
                </>}
                {title === 'Fertility' && <>
                  <CensusBarChart title="Children ever born, alive and deceased" block={findBlock(data, 'reportedChildrenStatusBySex')} limit={3} sortByValue={false} />
                  <FertilityByChildrenChart block={findBlock(data, 'everMarriedFemalePopulationByNumberOfChildrenEverBorn')} />
                </>}
                {title === 'People living abroad' && <>
                  <CensusBarChart title="Destination region" block={findBlock(data, 'absentPopulationByCountry')} limit={7} />
                  <CensusBarChart title="Reason for absence · share by sex" block={findBlock(data, 'absentPopulationByReason')} mode="sex" limit={7} />
                  <CensusBarChart title="Age at departure" block={findBlock(data, 'absentPopulationByAgeAtDeparture')} limit={7} sortByValue={false} />
                  <CensusBarChart title="Education level" block={findBlock(data, 'absentPopulationByLevelOfEducation')} limit={7} />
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
