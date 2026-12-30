'use client'
import { useLanguage } from '@/components/language-provider'
import { environmentMessages, environmentMessage } from '@/lib/environment-messages'
import { localizeDigits, formatLocaleDate, normalizeNepaliDigits } from '@/lib/i18n'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Banknote,
  BellRing,
  CheckCircle2,
  Flame,
  HandCoins,
  LayoutDashboard,
  MapPin,
  PhoneCall,
  Route,
  Search,
  ShieldAlert,
  ShieldCheck,
  Waves,
  Wind,
  X,
} from 'lucide-react'
import { BarChart, LineChart, ProgressRing } from '@/components/charts'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import { formatNpr as originalFormatNpr, formatNum as originalFormatNum } from '@/lib/currency'
import { fmtIsoDate } from '@/lib/date-series'
import {
  fetchBipadAlerts,
  fetchBipadBudgetActivities,
  fetchBipadFiscalYears,
  fetchBipadGeo,
  fetchBipadHazards,
  fetchBipadIncidentDetail,
  fetchBipadIncidentPlace,
  fetchBipadIncidentProfile,
  fetchBipadIncidentRelief,
  fetchBipadIncidents,
  fetchBipadLossesByIds,
  fetchBipadRoadBlocks,
  type BipadAlert,
  type BipadBudgetActivity,
  type BipadFiscalYear,
  type BipadGeo,
  type BipadHazard,
  type BipadIncident,
  type BipadIncidentDetail,
  type BipadIncidentPlace,
  type BipadIncidentProfile,
  type BipadLoss,
  type BipadRelief,
  type BipadRoadBlock,
} from '@/lib/bipad'
import { fetchNepalQuakes, type NepalQuake } from '@/lib/meteo'
import { timeAgoLong } from '@/lib/time'

type TabId = 'overview' | 'incidents' | 'alerts' | 'earthquakes' | 'relief' | 'budget'
type SortDir = 'asc' | 'desc'
type SortState = { key: string; dir: SortDir }
type IncidentRow = BipadIncident & { lost?: BipadLoss }
type ColumnDef = { key: string; label: string; align?: 'left' | 'right'; sortable?: boolean }

const INCIDENT_WINDOW = 60
const PAGE_STEP = 20
const originalFmtDate = (iso?: string | null): string => fmtIsoDate(iso, '-')
const n = (v: number | null | undefined): string => (v == null ? '-' : originalFormatNum(v))

function toggleSort(prev: SortState, key: string, defaultDir: SortDir = 'desc'): SortState {
  if (prev.key === key) {
    return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
  }
  return { key, dir: defaultDir }
}

function cmp(a: string | number | null | undefined, b: string | number | null | undefined, dir: SortDir): number {
  const emptyA = a == null || a === ''
  const emptyB = b == null || b === ''
  if (emptyA && emptyB) return 0
  if (emptyA) return 1
  if (emptyB) return -1
  const res = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
  return dir === 'asc' ? res : -res
}

function HazardTag({ hazard }: { hazard?: BipadHazard }) {
  const {t,locale}=useLanguage()
  const color = hazard?.color ?? '#64748b'
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-type-caption font-semibold"
      style={{ color, backgroundColor: `${color}1a`, border: `1px solid ${color}3d` }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      {locale==='ne'?(hazard?.titleNe || hazard?.titleEn || hazard?.title || t(environmentMessages['Unclassified'])):(hazard?.titleEn || hazard?.title || t(environmentMessages['Unclassified']))}
    </span>
  )
}

function RoadStatusBadge({ status }: { status?: string | null }) {
  const {t,locale}=useLanguage()
  const s = (status ?? '').toUpperCase()
  if (s === 'CLOSED') {
    return <span className="inline-flex rounded-full bg-danger-light px-2.5 py-0.5 text-type-caption font-bold uppercase text-danger">{t(environmentMessages["Closed"])}</span>
  }
  if (s.includes('PARTIAL')) {
    return <span className="inline-flex rounded-full bg-warning-light px-2.5 py-0.5 text-type-caption font-bold uppercase text-warning">{t(environmentMessages["Partial"])}</span>
  }
  if (s === 'OPEN') {
    return <span className="inline-flex rounded-full bg-accent-light px-2.5 py-0.5 text-type-caption font-bold uppercase text-accent">{t(environmentMessages["Open"])}</span>
  }
  return <span className="inline-flex rounded-full bg-bg-sunken px-2.5 py-0.5 text-type-caption font-semibold text-text-secondary">{t(environmentMessage(status || 'Unknown'))}</span>
}

function SortableTable({
  columns,
  sort,
  onSort,
  minWidthClass = 'min-w-[760px]',
  children,
}: {
  columns: ColumnDef[]
  sort: SortState
  onSort: (key: string) => void
  minWidthClass?: string
  children: ReactNode
}) {
  const {t,locale}=useLanguage()
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-bg-elevated shadow-sm">
      <table className={`w-full border-collapse text-xs ${minWidthClass}`}>
        <thead className="bg-bg-sunken/80">
          <tr>
            {columns.map(col => {
              const active = sort.key === col.key
              const sortable = col.sortable !== false
              return (
                <th
                  key={col.key}
                  className={`whitespace-nowrap border-b border-border px-3.5 py-3 text-type-caption font-bold uppercase tracking-[0.08em] ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 uppercase tracking-[0.08em] transition-colors ${
                        active ? 'text-accent' : 'text-text-tertiary hover:text-text'
                      }`}
                    >
                      <span>{col.label}</span>
                      {active ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp className="size-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-3" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 opacity-45" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <span className="text-text-tertiary">{col.label}</span>
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light">{children}</tbody>
      </table>
    </div>
  )
}

function LoadMoreBar({
  shown,
  total,
  onMore,
  onLess,
}: {
  shown: number
  total: number
  onMore: () => void
  onLess?: () => void
}) {
  const {t,locale}=useLanguage()
  if (total === 0) return null
  const remaining = total - shown
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      <p className="text-xs text-text-tertiary">
        {t(environmentMessages['{shown} of {total} records'],{shown:localizeDigits(shown,locale),total:localizeDigits(total,locale)})}{' '}</p>
      <div className="flex items-center gap-2">
        {onLess && shown > PAGE_STEP && (
          <button
            type="button"
            onClick={onLess}
            className="rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-accent hover:text-text"
          >
            {t(environmentMessages["Show less"])}{' '}</button>
        )}
        {remaining > 0 && (
          <button
            type="button"
            onClick={onMore}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            {t(environmentMessages['Load {count} more'],{count:localizeDigits(Math.min(PAGE_STEP,remaining),locale)})}{' '}</button>
        )}
      </div>
    </div>
  )
}

export default function DisastersPage() {
  const {t,locale}=useLanguage()
  const formatNpr=(...args:Parameters<typeof originalFormatNpr>)=>localizeDigits(originalFormatNpr(...args),locale)
  const formatNum=(...args:Parameters<typeof originalFormatNum>)=>localizeDigits(originalFormatNum(...args),locale)
  const fmtDate=(iso?:string|null)=>localizeDigits(originalFmtDate(iso),locale)
  const displayN=(v:number|null|undefined)=>localizeDigits(n(v),locale)
  const hazardName=(hazard:BipadHazard|undefined)=>locale==='ne'?(hazard?.titleNe||hazard?.titleEn||hazard?.title||t(environmentMessages['Unclassified'])):(hazard?.titleEn||hazard?.title||t(environmentMessages['Unclassified']))
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [trendMode, setTrendMode] = useState<'deaths' | 'loss'>('deaths')
  const [selectedIncident, setSelectedIncident] = useState<IncidentRow | null>(null)
  const [incidentDetail, setIncidentDetail] = useState<BipadIncidentDetail | null>(null)
  const [incidentPlace, setIncidentPlace] = useState<BipadIncidentPlace | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [profile, setProfile] = useState<BipadIncidentProfile[]>([])
  const [hazards, setHazards] = useState<BipadHazard[]>([])
  const [incidents, setIncidents] = useState<BipadIncident[]>([])
  const [losses, setLosses] = useState<BipadLoss[]>([])
  const [lossesPending, setLossesPending] = useState(true)
  const [alerts, setAlerts] = useState<BipadAlert[]>([])
  const [roadblocks, setRoadblocks] = useState<BipadRoadBlock[]>([])
  const [relief, setRelief] = useState<BipadRelief[]>([])
  const [reliefCount, setReliefCount] = useState(0)
  const [districts, setDistricts] = useState<BipadGeo[]>([])
  const [municipalities, setMunicipalities] = useState<BipadGeo[]>([])
  const [fiscalYears, setFiscalYears] = useState<BipadFiscalYear[]>([])
  const [budget, setBudget] = useState<BipadBudgetActivity[]>([])
  const [budgetCount, setBudgetCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [quakes, setQuakes] = useState<NepalQuake[]>([])
  const [quakesLoading, setQuakesLoading] = useState(true)

  // Incident filters, sort & pagination
  const [hazardFilter, setHazardFilter] = useState('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [incidentSort, setIncidentSort] = useState<SortState>({ key: 'date', dir: 'desc' })
  const [incidentLimit, setIncidentLimit] = useState(PAGE_STEP)

  // Alerts & Roads filters, sort & pagination
  const [roadStatusFilter, setRoadStatusFilter] = useState('all')
  const [roadQuery, setRoadQuery] = useState('')
  const [roadSort, setRoadSort] = useState<SortState>({ key: 'date', dir: 'desc' })
  const [roadLimit, setRoadLimit] = useState(PAGE_STEP)

  // Earthquake filters
  const [minMag, setMinMag] = useState<number>(0)

  // Relief filters, sort & pagination
  const [reliefQuery, setReliefQuery] = useState('')
  const [reliefFy, setReliefFy] = useState('all')
  const [reliefSort, setReliefSort] = useState<SortState>({ key: 'date', dir: 'desc' })
  const [reliefLimit, setReliefLimit] = useState(PAGE_STEP)

  // Budget filters, sort & pagination
  const [budgetQuery, setBudgetQuery] = useState('')
  const [fundTypeFilter, setFundTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [budgetSort, setBudgetSort] = useState<SortState>({ key: 'amount', dir: 'desc' })
  const [budgetLimit, setBudgetLimit] = useState(PAGE_STEP)

  useEscapeScrollLock(Boolean(selectedIncident), () => setSelectedIncident(null))

  useEffect(() => {
    let cancelled = false
    void fetchNepalQuakes(24)
      .then(rows => {
        if (!cancelled) setQuakes(rows)
      })
      .finally(() => {
        if (!cancelled) setQuakesLoading(false)
      })

    async function load() {
      const [p, hz, inc, al, rb, rel, dist, muni, fy, bud] = await Promise.all([
        fetchBipadIncidentProfile(),
        fetchBipadHazards(),
        fetchBipadIncidents(INCIDENT_WINDOW, 'id,title,incident_on,hazard,loss,verified,data_source,point'),
        fetchBipadAlerts(20),
        fetchBipadRoadBlocks(120),
        fetchBipadIncidentRelief(100),
        fetchBipadGeo('district', 100),
        fetchBipadGeo('municipality', 1000, 'id,title,district'),
        fetchBipadFiscalYears(60),
        fetchBipadBudgetActivities(200),
      ])
      if (cancelled) return
      setProfile(p)
      setHazards(hz.results)
      setIncidents(inc.results)
      setAlerts(al.results)
      setRoadblocks(rb.results)
      setRelief(rel.results)
      setReliefCount(rel.count)
      setDistricts(dist.results)
      setMunicipalities(muni.results)
      setFiscalYears(fy.results)
      setBudget(bud.results)
      setBudgetCount(bud.count)
      setLoading(false)

      const lossRows = await fetchBipadLossesByIds(inc.results.map(i => Number(i.loss)).filter(Boolean))
      if (cancelled) return
      setLosses(lossRows)
      setLossesPending(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  // Enrich clicked incident on demand from BIPAD detail + ward place APIs
  useEffect(() => {
    if (!selectedIncident) {
      setIncidentDetail(null)
      setIncidentPlace(null)
      setDetailLoading(false)
      return
    }
    let cancelled = false
    setDetailLoading(true)
    setIncidentDetail(null)
    setIncidentPlace(null)

    void fetchBipadIncidentDetail(selectedIncident.id)
      .then(async detail => {
        if (cancelled) return
        setIncidentDetail(detail)
        const wardId = detail?.wards?.[0]
        if (wardId) {
          const place = await fetchBipadIncidentPlace(wardId)
          if (!cancelled) setIncidentPlace(place)
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedIncident])

  const hazardById = useMemo(() => new Map(hazards.map(h => [h.id, h])), [hazards])
  const lossById = useMemo(() => new Map(losses.map(l => [l.id, l])), [losses])
  const districtById = useMemo(() => new Map(districts.map(d => [d.id, d])), [districts])
  const muniById = useMemo(() => new Map(municipalities.map(m => [m.id, m])), [municipalities])
  const fyById = useMemo(() => new Map(fiscalYears.map(f => [f.id, f])), [fiscalYears])

  const rows: IncidentRow[] = useMemo(
    () => incidents.map(i => ({ ...i, lost: lossById.get(Number(i.loss)) })),
    [incidents, lossById],
  )

  const hazardCounts = useMemo(() => {
    const m = new Map<number, number>()
    for (const r of rows) {
      const id = Number(r.hazard)
      m.set(id, (m.get(id) ?? 0) + 1)
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [rows])

  const orderedRows = useMemo(
    () => [...rows].sort((a, b) => (b.incidentOn ?? '').localeCompare(a.incidentOn ?? '')),
    [rows],
  )

  const filteredIncidents = useMemo(() => {
    const q = normalizeNepaliDigits(query.trim()).normalize('NFC').toLowerCase()
    const filtered = orderedRows.filter(r =>
      (hazardFilter === 'all' || Number(r.hazard) === Number(hazardFilter)) &&
      (!verifiedOnly || r.verified) &&
      (!q || normalizeNepaliDigits(String(r.title ?? '')+' '+String(r.titleNe??'')).normalize('NFC').toLowerCase().includes(q)),
    )
    return [...filtered].sort((a, b) => {
      switch (incidentSort.key) {
        case 'hazard':
          return cmp(hazardById.get(Number(a.hazard))?.titleEn, hazardById.get(Number(b.hazard))?.titleEn, incidentSort.dir)
        case 'title':
          return cmp(a.title, b.title, incidentSort.dir)
        case 'deaths':
          return cmp(a.lost?.peopleDeathCount, b.lost?.peopleDeathCount, incidentSort.dir)
        case 'missing':
          return cmp(a.lost?.peopleMissingCount, b.lost?.peopleMissingCount, incidentSort.dir)
        case 'injured':
          return cmp(a.lost?.peopleInjuredCount, b.lost?.peopleInjuredCount, incidentSort.dir)
        case 'families':
          return cmp(a.lost?.familyAffectedCount, b.lost?.familyAffectedCount, incidentSort.dir)
        case 'houses':
          return cmp(a.lost?.infrastructureDestroyedHouseCount, b.lost?.infrastructureDestroyedHouseCount, incidentSort.dir)
        case 'loss':
          return cmp(a.lost?.estimatedLoss, b.lost?.estimatedLoss, incidentSort.dir)
        default:
          return cmp(a.incidentOn, b.incidentOn, incidentSort.dir)
      }
    })
  }, [orderedRows, hazardFilter, verifiedOnly, query, incidentSort, hazardById])

  const profileOrdered = useMemo(() => [...profile].sort((a, b) => a.year - b.year), [profile])
  const series = useMemo(
    () => ({
      incidents: profileOrdered.map(p => ({ year: String(p.year), value: p.values.incidentCount })),
      deaths: profileOrdered.map(p => ({ year: String(p.year), value: p.values.peopleDeathCount })),
      loss: profileOrdered.map(p => ({ year: String(p.year), value: p.values.estimatedTotalLoss || null })),
    }),
    [profileOrdered],
  )

  const ytd = profileOrdered[profileOrdered.length - 1] ?? null
  const lastFull = useMemo(
    () => [...profileOrdered].reverse().find(p => p.year < new Date().getFullYear()) ?? null,
    [profileOrdered],
  )

  const filteredQuakes = useMemo(() => quakes.filter(q => q.mag >= minMag), [quakes, minMag])
  const quakeStats = useMemo(() => {
    if (!quakes.length) return { max: null as number | null, avgDepth: null as number | null }
    const max = Math.max(...quakes.map(q => q.mag))
    const depths = quakes.map(q => q.depthKm).filter((d): d is number => d != null)
    const avgDepth = depths.length ? depths.reduce((s, d) => s + d, 0) / depths.length : null
    return { max, avgDepth }
  }, [quakes])

  const closedRoadCount = useMemo(
    () => roadblocks.filter(r => (r.status ?? '').toUpperCase() === 'CLOSED').length,
    [roadblocks],
  )

  const filteredRoads = useMemo(() => {
    const q = normalizeNepaliDigits(roadQuery.trim()).normalize('NFC').toLowerCase()
    const list = roadblocks.filter(r => {
      const status = (r.status ?? '').toUpperCase()
      if (roadStatusFilter !== 'all' && !status.includes(roadStatusFilter)) return false
      if (!q) return true
      return `${r.title ?? ''} ${r.location ?? ''} ${r.closureReason ?? ''} ${r.roadRefno ?? ''}`.toLowerCase().includes(q)
    })
    return [...list].sort((a, b) => {
      switch (roadSort.key) {
        case 'status':
          return cmp(a.status, b.status, roadSort.dir)
        case 'title':
          return cmp(a.title, b.title, roadSort.dir)
        case 'reason':
          return cmp(a.closureReason, b.closureReason, roadSort.dir)
        case 'district':
          return cmp(
            a.district != null ? districtById.get(a.district)?.title : '',
            b.district != null ? districtById.get(b.district)?.title : '',
            roadSort.dir,
          )
        default:
          return cmp(a.dateRoadblockStart, b.dateRoadblockStart, roadSort.dir)
      }
    })
  }, [roadblocks, roadStatusFilter, roadQuery, roadSort, districtById])

  const reliefRows = useMemo(
    () =>
      relief.map(r => ({
        ...r,
        districtName: r.district != null ? districtById.get(r.district)?.title : undefined,
        muniName: r.municipality != null ? muniById.get(r.municipality)?.title : undefined,
        fyLabel: r.fiscalYear != null ? fyById.get(r.fiscalYear)?.titleEn : undefined,
      })),
    [relief, districtById, muniById, fyById],
  )

  const reliefFyOptions = useMemo(() => {
    const seen = new Set<string>()
    for (const r of reliefRows) if (r.fyLabel) seen.add(r.fyLabel)
    return [...seen].sort().reverse()
  }, [reliefRows])

  const filteredRelief = useMemo(() => {
    const q = normalizeNepaliDigits(reliefQuery.trim()).normalize('NFC').toLowerCase()
    const list = reliefRows.filter(r => {
      if (reliefFy !== 'all' && r.fyLabel !== reliefFy) return false
      if (!q) return true
      return `${r.districtName ?? ''} ${r.muniName ?? ''} ${r.nameOfBeneficiary ?? ''}`.toLowerCase().includes(q)
    })
    return [...list].sort((a, b) => {
      switch (reliefSort.key) {
        case 'fy':
          return cmp(a.fyLabel ?? a.fiscalYear, b.fyLabel ?? b.fiscalYear, reliefSort.dir)
        case 'district':
          return cmp(a.districtName, b.districtName, reliefSort.dir)
        case 'muni':
          return cmp(a.muniName, b.muniName, reliefSort.dir)
        case 'beneficiary':
          return cmp(a.nameOfBeneficiary, b.nameOfBeneficiary, reliefSort.dir)
        case 'families':
          return cmp(a.numberOfBeneficiaryFamily, b.numberOfBeneficiaryFamily, reliefSort.dir)
        case 'amount':
          return cmp(a.reliefAmountNpr, b.reliefAmountNpr, reliefSort.dir)
        default:
          return cmp(a.dateOfReliefDistribution, b.dateOfReliefDistribution, reliefSort.dir)
      }
    })
  }, [reliefRows, reliefQuery, reliefFy, reliefSort])

  const reliefTotal = useMemo(() => {
    const dates = reliefRows.map(r => r.dateOfReliefDistribution).filter((d): d is string => Boolean(d)).sort()
    const male = reliefRows.reduce((s, r) => s + (Number(r.totalMaleBenefited) || 0), 0)
    const female = reliefRows.reduce((s, r) => s + (Number(r.totalFemaleBenefited) || 0), 0)
    return {
      amount: reliefRows.reduce((s, r) => s + (Number(r.reliefAmountNpr) || 0), 0),
      families: reliefRows.reduce((s, r) => s + (Number(r.numberOfBeneficiaryFamily) || 0), 0),
      male,
      female,
      malePct: male + female > 0 ? (male / (male + female)) * 100 : 0,
      femalePct: male + female > 0 ? (female / (male + female)) * 100 : 0,
      from: dates[0] ?? null,
      to: dates[dates.length - 1] ?? null,
    }
  }, [reliefRows])

  const budgetStats = useMemo(() => {
    const total = budget.reduce((s, b) => s + (Number(b.amount) || 0), 0)
    const spent = budget.reduce((s, b) => s + (Number(b.expenditure) || 0), 0)
    const fundTypes = new Map<string, { amount: number; count: number }>()
    const statuses = new Map<string, number>()
    for (const b of budget) {
      const key = b.fundType?.trim() || b.otherFundType?.trim() || 'Unspecified'
      const f = fundTypes.get(key) ?? { amount: 0, count: 0 }
      f.amount += Number(b.amount) || 0
      f.count += 1
      fundTypes.set(key, f)
      const st = b.status?.trim() || 'No status recorded'
      statuses.set(st, (statuses.get(st) ?? 0) + 1)
    }
    return {
      total,
      spent,
      pct: total > 0 ? (spent / total) * 100 : 0,
      unpriced: budget.filter(b => b.amount == null).length,
      noSpend: budget.filter(b => b.expenditure == null).length,
      fundTypes: [...fundTypes.entries()].sort((a, b) => b[1].amount - a[1].amount),
      statuses: [...statuses.entries()].sort((a, b) => b[1] - a[1]),
    }
  }, [budget])

  const filteredBudget = useMemo(() => {
    const q = normalizeNepaliDigits(budgetQuery.trim()).normalize('NFC').toLowerCase()
    const list = budget.filter(b => {
      const ft = b.fundType?.trim() || b.otherFundType?.trim() || 'Unspecified'
      const st = b.status?.trim() || 'No status recorded'
      if (fundTypeFilter !== 'all' && ft !== fundTypeFilter) return false
      if (statusFilter !== 'all' && st !== statusFilter) return false
      if (!q) return true
      return `${b.activityName ?? ''} ${b.donerOrganization ?? ''} ${ft}`.toLowerCase().includes(q)
    })
    return [...list].sort((a, b) => {
      const usedA = (Number(a.amount) || 0) > 0 ? (Number(a.expenditure) || 0) / Number(a.amount) : -1
      const usedB = (Number(b.amount) || 0) > 0 ? (Number(b.expenditure) || 0) / Number(b.amount) : -1
      switch (budgetSort.key) {
        case 'activity':
          return cmp(a.activityName, b.activityName, budgetSort.dir)
        case 'funder':
          return cmp(a.donerOrganization, b.donerOrganization, budgetSort.dir)
        case 'fundType':
          return cmp(a.fundType || a.otherFundType, b.fundType || b.otherFundType, budgetSort.dir)
        case 'spend':
          return cmp(Number(a.expenditure), Number(b.expenditure), budgetSort.dir)
        case 'used':
          return cmp(usedA, usedB, budgetSort.dir)
        case 'status':
          return cmp(a.status, b.status, budgetSort.dir)
        case 'period':
          return cmp(a.projectStartDate, b.projectStartDate, budgetSort.dir)
        default:
          return cmp(Number(a.amount) || null, Number(b.amount) || null, budgetSort.dir)
      }
    })
  }, [budget, budgetQuery, fundTypeFilter, statusFilter, budgetSort])

  const visibleIncidents = filteredIncidents.slice(0, incidentLimit)
  const visibleRoads = filteredRoads.slice(0, roadLimit)
  const visibleRelief = filteredRelief.slice(0, reliefLimit)
  const visibleBudget = filteredBudget.slice(0, budgetLimit)

  const tabs: { id: TabId; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t(environmentMessages["Overview"]), icon: LayoutDashboard },
    { id: 'incidents', label: t(environmentMessages["Incidents"]), count: rows.length, icon: Flame },
    { id: 'alerts', label: t(environmentMessages["Roads & Alerts"]), count: roadblocks.length + alerts.length, icon: Route },
    { id: 'earthquakes', label: t(environmentMessages["Earthquakes"]), count: quakes.length, icon: Activity },
    { id: 'relief', label: t(environmentMessages["Relief"]), count: relief.length, icon: HandCoins },
    { id: 'budget', label: t(environmentMessages["DRR Budget"]), count: budget.length, icon: Banknote },
  ]

  const jumpToTab = (id: TabId) => {
    setActiveTab(id)
    if (typeof window !== 'undefined' && window.scrollY > 260) {
      window.scrollTo({ top: 180, behavior: 'smooth' })
    }
  }

  return (
    <main id="main-content" className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Compact Command Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-light px-2.5 py-0.5 text-type-caption font-bold uppercase tracking-[0.08em] text-accent">
              <span className="size-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
              {t(environmentMessages["Live · BIPAD &amp; USGS"])}{' '}</span>
            <a
              href="https://bipadportal.gov.np"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-type-caption font-medium text-text-tertiary transition-colors hover:text-accent"
            >
              bipadportal.gov.np <ArrowUpRight className="size-3" aria-hidden="true" />
            </a>
          </div>
          <h1 className="font-[family-name:var(--font-serif)] text-3xl font-medium leading-tight tracking-[-0.03em] text-text sm:text-4xl">
            {t(environmentMessages["Disaster Monitor"])}{' '}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-text-secondary">
            {t(environmentMessages["Official incident records, live alerts, highway closures, seismic activity, relief payouts, and DRR budgets in focused on-demand views."])}{' '}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <a
            href="tel:1234"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-accent-hover"
          >
            <PhoneCall className="size-3.5" aria-hidden="true" />
            {t(environmentMessages["Emergency · Call 1234"])}{' '}</a>
          <Link
            href="/map?layer=earthquakes&view=2d"
            className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent-light/50 px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent-light"
          >
            <MapPin className="size-3.5" aria-hidden="true" />
            {t(environmentMessages["Hazard Map"])}{' '}</Link>
        </div>
      </header>

      {/* Always-visible 4 KPI Snapshot */}
      <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={t(environmentMessages["Headline figures"])}>
        <div className="rounded-2xl border border-accent/25 bg-accent p-4 text-white shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="text-type-label font-medium text-white/80">{t(environmentMessages["Incidents ·"])}{' '}{localizeDigits(ytd?.year ?? '-',locale)}</p>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/15 text-white">
              <Flame className="size-3.5" aria-hidden="true" />
            </span>
          </div>
          <strong className="mt-2 block text-2xl font-bold tracking-[-0.03em] tabular-nums">
            {ytd ? formatNum(ytd.values.incidentCount) : '-'}
          </strong>
          <span className="mt-1 block text-type-caption text-white/75">
            {ytd?.year === new Date().getFullYear() ? t(environmentMessages["Year to date, still accruing"]) : t(environmentMessages["Latest source year"])}
          </span>
        </div>

        {[
          {
            label: `${t(environmentMessages['Deaths'])} · ${localizeDigits(ytd?.year ?? '-',locale)}`,
            val: ytd ? formatNum(ytd.values.peopleDeathCount) : '-',
            sub: t(environmentMessages['{count} injured · {missing} missing'],{count:ytd?formatNum(ytd.values.peopleInjuredCount):'-',missing:ytd?formatNum(ytd.values.peopleMissingCount):'-'}),
            icon: ShieldAlert,
            tone: 'text-danger bg-danger-light',
          },
          {
            label: `${t(environmentMessages['Estimated loss'])} · ${localizeDigits(lastFull?.year ?? '-',locale)}`,
            val: lastFull ? formatNpr(lastFull.values.estimatedTotalLoss) : '-',
            sub: t(environmentMessages["Summed NDRRMA loss records"]),
            icon: Banknote,
            tone: 'text-accent bg-accent-light',
          },
          {
            label: `${t(environmentMessages['Houses destroyed'])} · ${localizeDigits(lastFull?.year ?? '-',locale)}`,
            val: lastFull ? formatNum(lastFull.values.totalInfrastructureDestroyedCount) : '-',
            sub: t(environmentMessages["Infrastructure detail reported"]),
            icon: ShieldCheck,
            tone: 'text-accent bg-accent-light',
          },
        ].map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="rounded-2xl border border-border bg-bg-elevated p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="text-type-label font-medium text-text-secondary">{card.label}</p>
                <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${card.tone}`}>
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
              </div>
              <strong className="mt-2 block text-2xl font-bold tracking-[-0.03em] text-text tabular-nums">
                {card.val}
              </strong>
              <span className="mt-1 block text-type-caption text-text-tertiary">{card.sub}</span>
            </div>
          )
        })}
      </section>

      {/* Sticky On-Demand Tab Bar */}
      <nav
        aria-label={t(environmentMessages["Disaster views"])}
        className="sticky top-16 z-30 -mx-4 mt-5 flex items-center gap-1.5 overflow-x-auto border-b border-border bg-bg/92 px-4 py-2.5 backdrop-blur-md sm:mx-0 sm:px-0"
      >
        {tabs.map(tab => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => jumpToTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={
                active
                  ? 'inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors'
                  : 'inline-flex shrink-0 items-center gap-2 rounded-full border border-transparent px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-light/50 hover:text-accent'
              }
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={
                    active
                      ? 'rounded-full bg-white/20 px-1.5 py-0.5 text-type-caption font-bold tabular-nums'
                      : 'rounded-full bg-bg-sunken px-1.5 py-0.5 text-type-caption font-semibold text-text-tertiary tabular-nums'
                  }
                >
                  {localizeDigits(tab.count,locale)}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* ────────── OVERVIEW TAB ────────── */}
      {activeTab === 'overview' && (
        <div className="mt-5 space-y-5">
          {/* Active alerts strip if present */}
          {(alerts.length > 0 || closedRoadCount > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/35 bg-warning-light/60 px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs">
                <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden="true" />
                <span className="text-text">
                  <strong>{alerts.length} {t(environmentMessages["active alert"])}{alerts.length === 1 ? '' : 's'}</strong> {t(environmentMessages["and"])}{' '}
                  <strong>{closedRoadCount} {t(environmentMessages["closed highway event"])}{closedRoadCount === 1 ? '' : 's'}</strong> {t(environmentMessages["reported on BIPAD."])}{' '}</span>
              </div>
              <button
                type="button"
                onClick={() => jumpToTab('alerts')}
                className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-3 py-1 text-xs font-semibold text-accent shadow-xs transition-colors hover:bg-accent hover:text-white"
              >
                {t(environmentMessages["Inspect alerts &amp; roads"])}{' '}<ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Charts + Live Quakes Bento */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-4">
              <article className="rounded-2xl border border-border bg-bg-elevated p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-type-caption font-bold uppercase tracking-[0.12em] text-accent">
                      {profile.length || 16} {t(environmentMessages["years ·"])}{' '}{series.incidents[0]?.year ?? '2011'} {t(environmentMessages["to"])}{' '}{ytd?.year ?? '2026'}
                    </p>
                    <h2 className="mt-0.5 font-[family-name:var(--font-serif)] text-xl font-medium tracking-[-0.02em] text-text">
                      {t(environmentMessages["Incidents recorded per year"])}{' '}</h2>
                  </div>
                  <Flame className="size-4 text-accent" aria-hidden="true" />
                </div>

                {loading && !profile.length ? (
                  <p className="mt-6 text-xs text-text-tertiary">{t(environmentMessages["Loading series..."])}</p>
                ) : series.incidents.length ? (
                  <div className="mt-4">
                    <BarChart data={series.incidents} color="var(--accent)" height={190} yAxis formatValue={formatNum} />
                    {series.incidents.some(d => d.year === '2015') && (
                      <p className="mt-2.5 text-type-label text-text-tertiary">
                        {t(environmentMessages["2015 includes"])}{' '}{series.incidents.find(d => d.year === '2015')?.value.toLocaleString()} {t(environmentMessages["incidents and"])}{' '}
                        {series.deaths.find(d => d.year === '2015')?.value.toLocaleString()} {t(environmentMessages["deaths. Latest year may be partial."])}{' '}</p>
                    )}
                  </div>
                ) : (
                  <p className="mt-6 text-xs text-text-tertiary">{t(environmentMessages["Series unavailable."])}</p>
                )}
              </article>

              <article className="rounded-2xl border border-border bg-bg-elevated p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-type-caption font-bold uppercase tracking-[0.12em] text-text-tertiary">
                      {t(environmentMessages["Same years · Same source"])}{' '}</p>
                    <h3 className="mt-0.5 font-[family-name:var(--font-serif)] text-lg font-medium text-text">
                      {trendMode === 'deaths' ? t(environmentMessages["Deaths per year"]) : t(environmentMessages["Estimated loss per year"])}
                    </h3>
                  </div>
                  <div className="inline-flex rounded-full border border-border bg-bg-sunken p-0.5 text-type-caption font-semibold">
                    <button
                      type="button"
                      onClick={() => setTrendMode('deaths')}
                      className={trendMode === 'deaths' ? 'rounded-full bg-accent px-3 py-1 text-white shadow-xs' : 'rounded-full px-3 py-1 text-text-secondary hover:text-text'}
                    >
                      {t(environmentMessages["Deaths"])}{' '}</button>
                    <button
                      type="button"
                      onClick={() => setTrendMode('loss')}
                      className={trendMode === 'loss' ? 'rounded-full bg-accent px-3 py-1 text-white shadow-xs' : 'rounded-full px-3 py-1 text-text-secondary hover:text-text'}
                    >
                      {t(environmentMessages["Est. loss"])}{' '}</button>
                  </div>
                </div>
                <div className="mt-4">
                  {trendMode === 'deaths' ? (
                    <LineChart data={series.deaths} color="var(--danger)" height={135} title={t(environmentMessages["Deaths per year"])} formatValue={formatNum} />
                  ) : (
                    <LineChart data={series.loss} color="var(--accent)" height={135} title={t(environmentMessages["Estimated loss per year"])} formatValue={formatNpr} />
                  )}
                </div>
              </article>
            </div>

            {/* Compact Live Earthquakes Panel */}
            <aside className="flex flex-col rounded-2xl border border-border bg-bg-elevated p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-type-caption font-bold uppercase tracking-[0.12em] text-accent">{t(environmentMessages["USGS · Nepal"])}</p>
                  <h2 className="mt-0.5 font-[family-name:var(--font-serif)] text-xl font-medium text-text">
                    {t(environmentMessages["Recent earthquakes"])}{' '}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToTab('earthquakes')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                >
                  {t(environmentMessages["All ("])}{localizeDigits(quakes.length,locale)}) <ArrowRight className="size-3" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex-1 space-y-2.5">
                {quakes.slice(0, 6).map(q => {
                  const dateLabel = new Date(q.time).toLocaleString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                    timeZone: 'Asia/Kathmandu',
                  })
                  const params = new URLSearchParams({
                    lat: String(q.coordinates[1]),
                    lon: String(q.coordinates[0]),
                    zoom: '8',
                    layer: 'earthquakes',
                    view: '2d',
                    from: '/disasters',
                  })
                  return (
                    <div
                      key={q.id}
                      className="flex items-center gap-3 rounded-xl border border-border-light bg-bg px-3 py-2.5 transition-colors hover:border-accent/35"
                    >
                      <span
                        className={`grid w-12 shrink-0 place-items-center rounded-lg py-1.5 text-xs font-bold tabular-nums ${
                          q.mag >= 4.5 ? 'bg-danger-light text-danger' : 'bg-warning-light text-warning'
                        }`}
                      >
                        M{localizeDigits(q.mag.toFixed(1),locale)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate text-xs font-semibold text-text">
                          {q.place.replace(/, Nepal$/, '')}
                        </strong>
                        <span className="mt-0.5 block text-type-caption text-text-tertiary">
                          {timeAgoLong(q.time)} · {dateLabel} {t(environmentMessages["NPT"])}{' '}</span>
                      </div>
                      <Link
                        href={`/map?${params.toString()}`}
                        aria-label={`Open M${localizeDigits(q.mag.toFixed(1),locale)} earthquake on map`}
                        className="grid size-8 shrink-0 place-items-center rounded-lg border border-border text-accent transition-colors hover:border-accent hover:bg-accent-light"
                      >
                        <MapPin className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )
                })}
                {!quakes.length && (
                  <p className="py-8 text-center text-xs text-text-tertiary">
                    {quakesLoading ? t(environmentMessages["Loading recent earthquakes..."]) : t(environmentMessages["No recent earthquakes returned."])}
                  </p>
                )}
              </div>
            </aside>
          </div>

          {/* Recovery in Focus Highlight */}
          <section className="grid gap-5 rounded-2xl border border-accent/25 bg-gradient-to-br from-accent-light/70 via-bg-elevated to-bg-elevated p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:p-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-type-caption font-bold uppercase tracking-[0.12em] text-accent">
                <Waves className="size-3.5" aria-hidden="true" />
                {t(environmentMessages["Recovery in focus · Rasuwa-Bhotekoshi flood"])}{' '}</p>
              <h2 className="mt-1 font-[family-name:var(--font-serif)] text-2xl font-medium tracking-[-0.02em] text-text">
                {t(environmentMessages["Rebuilding needs extend well beyond emergency relief"])}{' '}</h2>
              <p className="mt-2 max-w-3xl text-xs leading-relaxed text-text-secondary">
                {t(environmentMessages["NDRRMA&apos;s rapid damage and needs assessment (11 Sep 2026) estimated damage and losses above"])}{' '}{formatNpr(408_280_000_000)}{t(environmentMessages[", with"])}{' '}{formatNpr(723_315_200_000)} {t(environmentMessages["needed for reconstruction, including"])}{' '}{formatNpr(8_735_000_000)} {t(environmentMessages["for immediate relief. These are planning estimates, not allocated or spent budgets."])}{' '}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold">
                <a href="https://ndrrma.gov.np/en/news/239" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  {t(environmentMessages["Assessment summary"])}{' '}<ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
                <a href="https://ndrrma.gov.np/en/situation-report" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  {t(environmentMessages["Situation reports"])}{' '}<ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="rounded-xl border border-accent/25 bg-bg-elevated px-5 py-4 lg:text-right">
              <span className="text-type-caption font-bold uppercase tracking-[0.1em] text-accent">{t(environmentMessages["Est. recovery need"])}</span>
              <strong className="mt-1 block text-2xl font-bold tracking-[-0.03em] text-text tabular-nums">
                {formatNpr(723_315_200_000)}
              </strong>
              <small className="mt-0.5 block text-type-caption text-text-tertiary">{t(environmentMessages["2026 assessment"])}</small>
            </div>
          </section>

          {/* Latest Incidents Preview + Quick Jump Cards */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <section className="rounded-2xl border border-border bg-bg-elevated p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-type-caption font-bold uppercase tracking-[0.12em] text-text-tertiary">{t(environmentMessages["Latest entries"])}</p>
                  <h2 className="font-[family-name:var(--font-serif)] text-xl font-medium text-text">{t(environmentMessages["Recent incidents"])}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToTab('incidents')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                >
                  {t(environmentMessages["Open full ledger"])}{' '}<ArrowRight className="size-3" aria-hidden="true" />
                </button>
              </div>
              <div className="divide-y divide-border-light">
                {orderedRows.slice(0, 6).map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedIncident(r)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-accent-light/30 sm:rounded-lg sm:px-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <HazardTag hazard={hazardById.get(Number(r.hazard))} />
                        <span className="text-type-caption text-text-tertiary">{fmtDate(r.incidentOn)}</span>
                      </div>
                      <strong className="block truncate text-xs font-semibold text-text">
                        {String(r.title ?? '-')}
                      </strong>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      {(r.lost?.peopleDeathCount ?? 0) > 0 ? (
                        <span className="block text-xs font-bold text-danger">{r.lost?.peopleDeathCount} {t(environmentMessages["dead"])}</span>
                      ) : (
                        <span className="block text-xs text-text-tertiary">{t(environmentMessages["0 dead"])}</span>
                      )}
                      <span className="block text-type-caption text-text-tertiary">
                        {r.lost?.estimatedLoss ? formatNpr(r.lost.estimatedLoss) : t(environmentMessages["No loss fig."])}
                      </span>
                    </div>
                  </button>
                ))}
                {loading && !orderedRows.length && (
                  <p className="py-8 text-center text-xs text-text-tertiary">{t(environmentMessages["Loading incidents..."])}</p>
                )}
              </div>
            </section>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => jumpToTab('relief')}
                className="group flex flex-1 flex-col justify-between rounded-2xl border border-border bg-bg-elevated p-5 text-left shadow-sm transition-all hover:border-accent/50 hover:shadow-md"
              >
                <div className="flex w-full items-start justify-between">
                  <span className="grid size-9 place-items-center rounded-xl bg-accent-light text-accent">
                    <HandCoins className="size-4" aria-hidden="true" />
                  </span>
                  <ArrowRight className="size-4 text-text-tertiary transition-transform group-hover:translate-x-1 group-hover:text-accent" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <p className="text-type-caption font-bold uppercase tracking-[0.1em] text-text-tertiary">{t(environmentMessages["Relief distributed"])}</p>
                  <strong className="mt-1 block text-2xl font-bold tracking-[-0.03em] text-text tabular-nums">
                    {relief.length ? formatNpr(reliefTotal.amount) : '-'}
                  </strong>
                  <span className="mt-1 block text-xs text-text-secondary">
                    {formatNum(reliefTotal.families)} {t(environmentMessages["families across"])}{' '}{localizeDigits(relief.length,locale)} {t(environmentMessages["loaded records"])}{' '}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => jumpToTab('budget')}
                className="group flex flex-1 items-center justify-between gap-4 rounded-2xl border border-border bg-bg-elevated p-5 text-left shadow-sm transition-all hover:border-accent/50 hover:shadow-md"
              >
                <div>
                  <p className="text-type-caption font-bold uppercase tracking-[0.1em] text-text-tertiary">{t(environmentMessages["DRR Budget vs Spend"])}</p>
                  <strong className="mt-1 block text-2xl font-bold tracking-[-0.03em] text-text tabular-nums">
                    {budget.length ? formatNpr(budgetStats.spent) : '-'}
                  </strong>
                  <span className="mt-1 block text-xs text-text-secondary">
                    {t(environmentMessages["of"])}{' '}{budget.length ? formatNpr(budgetStats.total) : '-'} {t(environmentMessages["budgeted ("])}{localizeDigits(budget.length,locale)} {t(environmentMessages["lines)"])}{' '}</span>
                </div>
                <ProgressRing value={budgetStats.pct} size={74} color="var(--accent)" label={`${localizeDigits(budgetStats.pct.toFixed(0),locale)}%`} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────── INCIDENTS TAB ────────── */}
      {activeTab === 'incidents' && (
        <section className="mt-5 space-y-4" aria-label={t(environmentMessages["Incident ledger"])}>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-bg-elevated p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-serif)] text-xl font-medium text-text">
                {t(environmentMessages["Incident-by-incident ledger"])}{' '}</h2>
              <p className="text-xs text-text-secondary">
                {t(environmentMessages["Click column headers to sort, or click any row for full BIPAD detail."])}{' '}{lossesPending ? t(environmentMessages["Still loading loss records..."]) : `${filteredIncidents.length} matching records.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-full border border-border bg-bg px-3 py-1.5 text-text-tertiary focus-within:border-accent">
                <Search className="size-3.5" aria-hidden="true" />
                <input
                  value={query}
                  onChange={e => { setQuery(e.target.value); setIncidentLimit(PAGE_STEP) }}
                  placeholder={t(environmentMessages["Search title..."])}
                  className="w-40 bg-transparent text-xs text-text outline-none placeholder:text-text-tertiary"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-medium text-text-secondary">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={e => { setVerifiedOnly(e.target.checked); setIncidentLimit(PAGE_STEP) }}
                  className="accent-accent"
                />
                {t(environmentMessages["Verified only"])}{' '}</label>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => { setHazardFilter('all'); setIncidentLimit(PAGE_STEP) }}
              className={
                hazardFilter === 'all'
                  ? 'rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white'
                  : 'rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-accent'
              }
            >
              {t(environmentMessages["All ("])}{localizeDigits(rows.length,locale)})
            </button>
            {hazardCounts.map(([id, count]) => {
              const active = String(hazardFilter) === String(id)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setHazardFilter(active ? 'all' : String(id)); setIncidentLimit(PAGE_STEP) }}
                  className={
                    active
                      ? 'rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white'
                      : 'rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-accent'
                  }
                >
                  {hazardName(hazardById.get(id))} ({localizeDigits(count,locale)})
                </button>
              )
            })}
          </div>

          {loading && !rows.length ? (
            <p className="py-12 text-center text-xs text-text-tertiary">{t(environmentMessages["Loading incidents..."])}</p>
          ) : (
            <>
              <SortableTable
                minWidthClass="min-w-[880px]"
                sort={incidentSort}
                onSort={key => setIncidentSort(prev => toggleSort(prev, key, key === 'title' || key === 'hazard' ? 'asc' : 'desc'))}
                columns={[
                  { key: 'date', label: t(environmentMessages["Date"]) },
                  { key: 'hazard', label: t(environmentMessages["Hazard"]) },
                  { key: 'title', label: t(environmentMessages["Incident"]) },
                  { key: 'deaths', label: t(environmentMessages["Deaths"]), align: 'right' },
                  { key: 'missing', label: t(environmentMessages["Missing"]), align: 'right' },
                  { key: 'injured', label: t(environmentMessages["Injured"]), align: 'right' },
                  { key: 'families', label: t(environmentMessages["Families"]), align: 'right' },
                  { key: 'houses', label: t(environmentMessages["Houses"]), align: 'right' },
                  { key: 'loss', label: t(environmentMessages["Est. Loss"]), align: 'right' },
                ]}
              >
                {visibleIncidents.map(r => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedIncident(r)}
                    className="cursor-pointer transition-colors hover:bg-accent-light/30"
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-text-secondary">{fmtDate(r.incidentOn)}</td>
                    <td className="px-3.5 py-2.5"><HazardTag hazard={hazardById.get(Number(r.hazard))} /></td>
                    <td className="max-w-[300px] px-3.5 py-2.5">
                      <strong className="block truncate font-semibold text-text">{String(r.title ?? '-')}</strong>
                      <small className="inline-flex items-center gap-1 text-type-caption text-text-tertiary">
                        {r.verified && <CheckCircle2 className="size-3 text-accent" aria-hidden="true" />}
                        {r.verified ? t(environmentMessages["Verified"]) : t(environmentMessages["Unverified"])}
                        {r.dataSource ? ` · ${r.dataSource}` : ''}
                      </small>
                    </td>
                    <td className={`px-3.5 py-2.5 text-right tabular-nums ${(r.lost?.peopleDeathCount ?? 0) > 0 ? 'font-bold text-danger' : 'text-text-tertiary'}`}>
                      {displayN(r.lost?.peopleDeathCount)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-text-secondary">{displayN(r.lost?.peopleMissingCount)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-text-secondary">{displayN(r.lost?.peopleInjuredCount)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-text-secondary">{displayN(r.lost?.familyAffectedCount)}</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums text-text-secondary">{displayN(r.lost?.infrastructureDestroyedHouseCount)}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-medium tabular-nums text-text">
                      {r.lost?.estimatedLoss ? formatNpr(r.lost.estimatedLoss) : '-'}
                    </td>
                  </tr>
                ))}
                {!visibleIncidents.length && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-xs text-text-tertiary">
                      {t(environmentMessages["No incidents match your filters."])}{' '}</td>
                  </tr>
                )}
              </SortableTable>

              <LoadMoreBar
                shown={visibleIncidents.length}
                total={filteredIncidents.length}
                onMore={() => setIncidentLimit(v => v + PAGE_STEP)}
                onLess={() => setIncidentLimit(PAGE_STEP)}
              />
            </>
          )}
        </section>
      )}

      {/* ────────── ROADS & ALERTS TAB ────────── */}
      {activeTab === 'alerts' && (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
          {/* Main column: Highways & Roadblocks first */}
          <section aria-label={t(environmentMessages["Highway roadblocks"])} className="min-w-0 space-y-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-bg-elevated p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-light text-accent">
                  <Route className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-[family-name:var(--font-serif)] text-xl font-medium text-text">{t(environmentMessages["Highways &amp; roadblocks"])}</h2>
                  <p className="text-xs text-text-secondary">
                    {t(environmentMessages["Department of Roads blockage log via BIPAD ("])}{closedRoadCount} {t(environmentMessages["closed). Click any header to sort."])}{' '}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-full border border-border bg-bg px-3 py-1.5 text-text-tertiary focus-within:border-accent">
                  <Search className="size-3.5" aria-hidden="true" />
                  <input
                    value={roadQuery}
                    onChange={e => { setRoadQuery(e.target.value); setRoadLimit(PAGE_STEP) }}
                    placeholder={t(environmentMessages["Search highway, location..."])}
                    className="w-44 bg-transparent text-xs text-text outline-none placeholder:text-text-tertiary"
                  />
                </div>
                {['all', 'CLOSED', 'PARTIAL', 'OPEN'].map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => { setRoadStatusFilter(st); setRoadLimit(PAGE_STEP) }}
                    className={
                      roadStatusFilter === st
                        ? 'rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white'
                        : 'rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-accent'
                    }
                  >
                    {st === 'all' ? t(environmentMessages["All"]) : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <SortableTable
              minWidthClass="min-w-[700px]"
              sort={roadSort}
              onSort={key => setRoadSort(prev => toggleSort(prev, key, key === 'date' ? 'desc' : 'asc'))}
              columns={[
                { key: 'date', label: t(environmentMessages["Started"]) },
                { key: 'status', label: t(environmentMessages["Status"]) },
                { key: 'title', label: t(environmentMessages["Highway / Section"]) },
                { key: 'district', label: t(environmentMessages["District"]) },
                { key: 'reason', label: t(environmentMessages["Reason"]) },
                { key: 'map', label: t(environmentMessages["Map"]), sortable: false },
              ]}
            >
              {visibleRoads.map(r => {
                const coords = r.point?.coordinates
                const mapHref = coords
                  ? `/map?${new URLSearchParams({ lat: String(coords[1]), lon: String(coords[0]), zoom: '10', layer: 'roads', view: '2d', from: '/disasters' }).toString()}`
                  : null
                return (
                  <tr key={r.id} className="hover:bg-accent-light/25">
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-text-secondary">{fmtDate(r.dateRoadblockStart)}</td>
                    <td className="px-3.5 py-2.5"><RoadStatusBadge status={r.status} /></td>
                    <td className="max-w-[260px] px-3.5 py-2.5">
                      <strong className="block truncate font-semibold text-text">{locale==='ne' && typeof r.titleNe==='string' && r.titleNe.trim() ? r.titleNe : r.title}</strong>
                      <small className="block truncate text-type-caption text-text-tertiary">{r.location || r.roadRefno || '-'}</small>
                    </td>
                    <td className="px-3.5 py-2.5 text-text-secondary">{r.district != null ? districtById.get(r.district)?.title ?? '-' : '-'}</td>
                    <td className="max-w-[210px] px-3.5 py-2.5 text-text-secondary">{r.closureReason || '-'}</td>
                    <td className="px-3.5 py-2.5">
                      {mapHref ? (
                        <Link href={mapHref} className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                          <MapPin className="size-3" aria-hidden="true" /> {t(environmentMessages["Pin"])}{' '}</Link>
                      ) : (
                        <span className="text-text-tertiary">-</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {!visibleRoads.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-text-tertiary">
                    {loading ? t(environmentMessages["Loading highway roadblocks..."]) : t(environmentMessages["No roadblock events match this filter."])}
                  </td>
                </tr>
              )}
            </SortableTable>

            <LoadMoreBar
              shown={visibleRoads.length}
              total={filteredRoads.length}
              onMore={() => setRoadLimit(v => v + PAGE_STEP)}
              onLess={() => setRoadLimit(PAGE_STEP)}
            />
          </section>

          {/* Right sticky sidebar: compact Active Alerts feed */}
          <aside
            aria-label={t(environmentMessages["Active BIPAD alerts"])}
            className="rounded-2xl border border-border bg-bg-elevated p-4 shadow-sm lg:sticky lg:top-[132px]"
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-light pb-3">
              <div className="flex items-center gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-warning-light text-warning">
                  <BellRing className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-[family-name:var(--font-serif)] text-base font-medium leading-tight text-text">
                    {t(environmentMessages["Active alerts"])}{' '}</h3>
                  <p className="text-type-caption font-semibold uppercase tracking-[0.08em] text-text-tertiary">
                    {t(environmentMessages["Live · BIPAD"])}{' '}</p>
                </div>
              </div>
              <span className="rounded-full bg-warning-light px-2 py-0.5 text-type-caption font-bold text-warning tabular-nums">
                {alerts.length}
              </span>
            </div>

            {alerts.length ? (
              <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                {alerts.map(a => {
                  const coords = a.point?.coordinates
                  const mapHref = coords
                    ? `/map?${new URLSearchParams({ lat: String(coords[1]), lon: String(coords[0]), zoom: '9', layer: 'incidents', view: '2d', from: '/disasters' }).toString()}`
                    : null
                  const hasDemo = a.affectedDemography && (a.affectedDemography.householdCount > 0 || a.affectedDemography.maleCount > 0 || a.affectedDemography.femaleCount > 0)
                  return (
                    <article key={a.id} className="rounded-xl border border-border-light bg-bg p-3 transition-colors hover:border-warning/45">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="text-xs font-semibold leading-snug text-text">
                          {locale==='ne'&&typeof a.titleNe==='string'?a.titleNe:a.title}
                        </strong>
                        {mapHref && (
                          <Link
                            href={mapHref}
                            aria-label={`Open alert ${locale==='ne'&&typeof a.titleNe==='string'?a.titleNe:a.title} on map`}
                            className="grid size-6 shrink-0 place-items-center rounded-md border border-border text-accent transition-colors hover:border-accent hover:bg-accent-light"
                          >
                            <MapPin className="size-3" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                      <p className="mt-1 text-type-caption text-text-tertiary">
                        {a.createdOn ? `${timeAgoLong(a.createdOn)} · ${fmtDate(a.createdOn)}` : t(environmentMessages["Date not listed"])}
                      </p>
                      {hasDemo && a.affectedDemography && (
                        <p className="mt-1.5 text-type-caption font-medium text-text-secondary">
                          {formatNum(a.affectedDemography.householdCount)} {t(environmentMessages["households ·"])}{' '}{formatNum(a.affectedDemography.maleCount)} {t(environmentMessages["M /"])}{' '}{formatNum(a.affectedDemography.femaleCount)} {t(environmentMessages["F"])}{' '}</p>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-text-tertiary">
                {loading ? t(environmentMessages["Loading alerts..."]) : t(environmentMessages["No active alerts right now."])}
              </p>
            )}
          </aside>
        </div>
      )}

      {/* ────────── EARTHQUAKES TAB ────────── */}
      {activeTab === 'earthquakes' && (
        <section className="mt-5 space-y-4" aria-label={t(environmentMessages["Recent earthquakes"])}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption font-medium text-text-tertiary">{t(environmentMessages["Events returned"])}</p>
              <strong className="mt-1 block text-2xl font-bold tabular-nums text-text">{localizeDigits(quakes.length,locale)}</strong>
            </div>
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption font-medium text-text-tertiary">{t(environmentMessages["Strongest magnitude"])}</p>
              <strong className={`mt-1 block text-2xl font-bold tabular-nums ${(quakeStats.max ?? 0) >= 4.5 ? 'text-danger' : 'text-warning'}`}>
                {quakeStats.max != null ? `M${quakeStats.max.toFixed(1)}` : '-'}
              </strong>
            </div>
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption font-medium text-text-tertiary">{t(environmentMessages["Average depth"])}</p>
              <strong className="mt-1 block text-2xl font-bold tabular-nums text-text">
                {quakeStats.avgDepth != null ? `${Math.round(quakeStats.avgDepth)} km` : '-'}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[0, 4, 4.5, 5].map(mag => (
                <button
                  key={mag}
                  type="button"
                  onClick={() => setMinMag(mag)}
                  className={
                    minMag === mag
                      ? 'rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white'
                      : 'rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-text-secondary hover:border-accent hover:text-accent'
                  }
                >
                  {mag === 0 ? t(environmentMessages["All events"]) : `M${mag.toFixed(1)}+`}
                </button>
              ))}
            </div>
            <p className="text-xs text-text-tertiary">{t(environmentMessages["Source: USGS catalogue · times in Nepal Time (NPT)"])}</p>
          </div>

          {filteredQuakes.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredQuakes.map(q => {
                const dateLabel = new Date(q.time).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                  timeZone: 'Asia/Kathmandu',
                })
                const params = new URLSearchParams({
                  lat: String(q.coordinates[1]),
                  lon: String(q.coordinates[0]),
                  zoom: '8',
                  layer: 'earthquakes',
                  view: '2d',
                  from: '/disasters',
                })
                return (
                  <article key={q.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-bg-elevated p-4 shadow-sm transition-colors hover:border-accent/40">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ${
                          q.mag >= 4.5 ? 'bg-danger-light text-danger' : 'bg-warning-light text-warning'
                        }`}
                      >
                        M{localizeDigits(q.mag.toFixed(1),locale)}
                      </span>
                      <Link
                        href={`/map?${params.toString()}`}
                        className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent-light/50 px-2.5 py-1 text-type-caption font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
                      >
                        <MapPin className="size-3" aria-hidden="true" /> {t(environmentMessages["Map"])}{' '}</Link>
                    </div>
                    <div>
                      <strong className="block text-sm font-semibold text-text">{q.place.replace(/, Nepal$/, '')}</strong>
                      <p className="mt-1 text-type-label text-text-secondary">{timeAgoLong(q.time)} · {dateLabel} {t(environmentMessages["NPT"])}</p>
                      <p className="mt-0.5 text-type-caption text-text-tertiary">
                        {q.depthKm != null ? `${Math.round(q.depthKm)} km deep` : t(environmentMessages["Depth unavailable"])}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-xs text-text-tertiary">
              {quakesLoading ? t(environmentMessages["Loading earthquakes..."]) : t(environmentMessages["No earthquakes match this magnitude filter."])}
            </div>
          )}
        </section>
      )}

      {/* ────────── RELIEF TAB ────────── */}
      {activeTab === 'relief' && (
        <section className="mt-5 space-y-4" aria-label={t(environmentMessages["Relief distributions"])}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-accent/25 bg-accent p-4 text-white">
              <p className="text-type-caption text-white/80">{t(environmentMessages["Relief in loaded records"])}</p>
              <strong className="mt-1 block text-2xl font-bold tabular-nums">{formatNpr(reliefTotal.amount)}</strong>
              <span className="mt-0.5 block text-type-caption text-white/75">{localizeDigits(relief.length,locale)} {t(environmentMessages["of"])}{' '}{reliefCount} {t(environmentMessages["BIPAD records"])}</span>
            </div>
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption text-text-tertiary">{t(environmentMessages["Beneficiary families"])}</p>
              <strong className="mt-1 block text-2xl font-bold tabular-nums text-text">{formatNum(reliefTotal.families)}</strong>
              <span className="mt-0.5 block text-type-caption text-text-tertiary">{formatNum(reliefTotal.male + reliefTotal.female)} {t(environmentMessages["people recorded"])}</span>
            </div>
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption text-text-tertiary">{t(environmentMessages["Gender split recorded"])}</p>
              <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-bg-sunken">
                <div className="bg-accent" style={{ width: `${reliefTotal.malePct}%` }} />
                <div className="bg-warning" style={{ width: `${reliefTotal.femalePct}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-type-caption text-text-secondary">
                <span>{t(environmentMessages["Male"])}{' '}{formatNum(reliefTotal.male)}</span>
                <span>{t(environmentMessages["Female"])}{' '}{formatNum(reliefTotal.female)}</span>
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-bg-elevated p-4">
              <p className="text-type-caption text-text-tertiary">{t(environmentMessages["Window covered"])}</p>
              <strong className="mt-1 block text-lg font-bold text-text">{fmtDate(reliefTotal.from)}</strong>
              <span className="mt-0.5 block text-type-caption text-text-tertiary">{t(environmentMessages["to"])}{' '}{fmtDate(reliefTotal.to)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-text-tertiary focus-within:border-accent">
              <Search className="size-3.5" aria-hidden="true" />
              <input
                value={reliefQuery}
                onChange={e => { setReliefQuery(e.target.value); setReliefLimit(PAGE_STEP) }}
                placeholder={t(environmentMessages["Search district, municipality, beneficiary..."])}
                className="w-60 bg-transparent text-xs text-text outline-none placeholder:text-text-tertiary"
              />
            </div>
            <select
              value={reliefFy}
              onChange={e => { setReliefFy(e.target.value); setReliefLimit(PAGE_STEP) }}
              className="rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-text outline-none"
              aria-label={t(environmentMessages["Filter by fiscal year"])}
            >
              <option value="all">{t(environmentMessages["All fiscal years"])}</option>
              {reliefFyOptions.map(fy => (
                <option key={fy} value={fy}>{t(environmentMessages["FY"])}{' '}{fy}</option>
              ))}
            </select>
          </div>

          <SortableTable
            minWidthClass="min-w-[820px]"
            sort={reliefSort}
            onSort={key => setReliefSort(prev => toggleSort(prev, key, key === 'amount' || key === 'families' || key === 'date' ? 'desc' : 'asc'))}
            columns={[
              { key: 'date', label: t(environmentMessages["Distributed"]) },
              { key: 'fy', label: t(environmentMessages["Fiscal year (BS)"]) },
              { key: 'district', label: t(environmentMessages["District"]) },
              { key: 'muni', label: t(environmentMessages["Municipality"]) },
              { key: 'beneficiary', label: t(environmentMessages["Beneficiary"]) },
              { key: 'families', label: t(environmentMessages["Families"]), align: 'right' },
              { key: 'amount', label: t(environmentMessages["Amount"]), align: 'right' },
              { key: 'mf', label: t(environmentMessages["M / F"]), align: 'right', sortable: false },
            ]}
          >
            {visibleRelief.map(r => (
              <tr key={r.id} className="hover:bg-accent-light/25">
                <td className="whitespace-nowrap px-3.5 py-2.5 text-text-secondary">{fmtDate(r.dateOfReliefDistribution)}</td>
                <td className="px-3.5 py-2.5 text-text-secondary">{r.fyLabel ?? r.fiscalYear ?? '-'}</td>
                <td className="px-3.5 py-2.5 font-medium text-text">{r.districtName ?? (r.district ?? '-')}</td>
                <td className="px-3.5 py-2.5 text-text-secondary">{r.muniName ?? (r.municipality ?? '-')}</td>
                <td className="max-w-[220px] truncate px-3.5 py-2.5 text-text-secondary">{r.nameOfBeneficiary?.trim() || '-'}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums text-text-secondary">{displayN(r.numberOfBeneficiaryFamily)}</td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold tabular-nums text-accent">
                  {r.reliefAmountNpr ? formatNpr(r.reliefAmountNpr) : '-'}
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right tabular-nums text-text-tertiary">
                  {displayN(r.totalMaleBenefited)} / {displayN(r.totalFemaleBenefited)}
                </td>
              </tr>
            ))}
            {!visibleRelief.length && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-xs text-text-tertiary">
                  {loading ? t(environmentMessages["Loading relief records..."]) : t(environmentMessages["No relief records match this filter."])}
                </td>
              </tr>
            )}
          </SortableTable>

          <LoadMoreBar
            shown={visibleRelief.length}
            total={filteredRelief.length}
            onMore={() => setReliefLimit(v => v + PAGE_STEP)}
            onLess={() => setReliefLimit(PAGE_STEP)}
          />

          <p className="text-type-label leading-relaxed text-text-tertiary">
            {t(environmentMessages["These"])}{' '}{reliefRows.length} {t(environmentMessages["relief entries total"])}{' '}{formatNpr(reliefTotal.amount)}{t(environmentMessages[", while NDRRMA&apos;s published incident losses for"])}{' '}{localizeDigits(lastFull?.year ?? '-',locale)} {t(environmentMessages["total"])}{' '}
            {lastFull ? formatNpr(lastFull.values.estimatedTotalLoss) : '-'}{t(environmentMessages[". Relief is logged per distribution event rather than per incident."])}{' '}</p>
        </section>
      )}

      {/* ────────── DRR BUDGET TAB ────────── */}
      {activeTab === 'budget' && (
        <section className="mt-5 space-y-4" aria-label={t(environmentMessages["DRR budget activities"])}>
          <div className="grid gap-5 rounded-2xl border border-border bg-bg-elevated p-5 shadow-sm lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
            <div className="flex items-center gap-5">
              <ProgressRing value={budgetStats.pct} size={96} color="var(--accent)" label={`${localizeDigits(budgetStats.pct.toFixed(0),locale)}% spent`} />
              <div className="space-y-2">
                <div>
                  <span className="text-type-caption font-bold uppercase tracking-[0.08em] text-text-tertiary">{t(environmentMessages["Budgeted"])}</span>
                  <strong className="block text-xl font-bold tabular-nums text-text">{formatNpr(budgetStats.total)}</strong>
                </div>
                <div>
                  <span className="text-type-caption font-bold uppercase tracking-[0.08em] text-text-tertiary">{t(environmentMessages["Recorded spend"])}</span>
                  <strong className="block text-xl font-bold tabular-nums text-accent">{formatNpr(budgetStats.spent)}</strong>
                </div>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {budgetStats.fundTypes.slice(0, 6).map(([name, f]) => {
                const active = fundTypeFilter === name
                const pct = budgetStats.total > 0 ? (f.amount / budgetStats.total) * 100 : 0
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => { setFundTypeFilter(active ? 'all' : name); setBudgetLimit(PAGE_STEP) }}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active ? 'border-accent bg-accent-light/55' : 'border-border-light bg-bg hover:border-accent/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-text">{name} <span className="text-text-tertiary">· {f.count}</span></span>
                      <strong className="shrink-0 tabular-nums text-text">{formatNpr(f.amount)}</strong>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg-sunken">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-text-tertiary focus-within:border-accent">
              <Search className="size-3.5" aria-hidden="true" />
              <input
                value={budgetQuery}
                onChange={e => { setBudgetQuery(e.target.value); setBudgetLimit(PAGE_STEP) }}
                placeholder={t(environmentMessages["Search activity or funder..."])}
                className="w-56 bg-transparent text-xs text-text outline-none placeholder:text-text-tertiary"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setBudgetLimit(PAGE_STEP) }}
              className="rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-text outline-none"
              aria-label={t(environmentMessages["Filter by status"])}
            >
              <option value="all">{t(environmentMessages["All statuses"])}</option>
              {budgetStats.statuses.map(([st, count]) => (
                <option key={st} value={st}>{st} ({localizeDigits(count,locale)})</option>
              ))}
            </select>
            {(fundTypeFilter !== 'all' || statusFilter !== 'all' || budgetQuery) && (
              <button
                type="button"
                onClick={() => { setFundTypeFilter('all'); setStatusFilter('all'); setBudgetQuery(''); setBudgetLimit(PAGE_STEP) }}
                className="rounded-full bg-accent-light px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
              >
                {t(environmentMessages["Reset"])}{' '}</button>
            )}
          </div>

          <SortableTable
            minWidthClass="min-w-[880px]"
            sort={budgetSort}
            onSort={key => setBudgetSort(prev => toggleSort(prev, key, key === 'amount' || key === 'spend' || key === 'used' ? 'desc' : 'asc'))}
            columns={[
              { key: 'activity', label: t(environmentMessages["Activity"]) },
              { key: 'funder', label: t(environmentMessages["Funder"]) },
              { key: 'fundType', label: t(environmentMessages["Fund type"]) },
              { key: 'amount', label: t(environmentMessages["Budgeted"]), align: 'right' },
              { key: 'spend', label: t(environmentMessages["Spend"]), align: 'right' },
              { key: 'used', label: t(environmentMessages["Used"]), align: 'right' },
              { key: 'status', label: t(environmentMessages["Status"]) },
              { key: 'period', label: t(environmentMessages["Period"]) },
            ]}
          >
            {visibleBudget.map(b => {
              const amount = Number(b.amount) || 0
              const spent = Number(b.expenditure) || 0
              const pct = amount > 0 ? Math.min(100, (spent / amount) * 100) : null
              return (
                <tr key={b.id} className="hover:bg-accent-light/25">
                  <td className="max-w-[320px] px-3.5 py-2.5 font-medium text-text">{b.activityName?.trim() || '-'}</td>
                  <td className="max-w-[160px] truncate px-3.5 py-2.5 text-text-secondary">{b.donerOrganization ?? '-'}</td>
                  <td className="px-3.5 py-2.5 text-text-secondary">{b.fundType?.trim() || b.otherFundType?.trim() || '-'}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right tabular-nums text-text">
                    {b.amount != null ? formatNpr(b.amount) : '-'}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right tabular-nums text-accent font-medium">
                    {b.expenditure != null ? formatNpr(b.expenditure) : '-'}
                  </td>
                  <td className="w-24 px-3.5 py-2.5 text-right">
                    {pct != null ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-type-caption font-semibold tabular-nums text-text">{localizeDigits(pct.toFixed(0),locale)}%</span>
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-bg-sunken">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    ) : (
                      <span className="text-text-tertiary">-</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-text-secondary">{b.status?.trim() || '-'}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-type-caption text-text-tertiary">
                    {fmtDate(b.projectStartDate)} {t(environmentMessages["to"])}{' '}{fmtDate(b.projectEndDate)}
                  </td>
                </tr>
              )
            })}
            {!visibleBudget.length && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-xs text-text-tertiary">
                  {loading ? t(environmentMessages["Loading budget lines..."]) : t(environmentMessages["No budget lines match this filter."])}
                </td>
              </tr>
            )}
          </SortableTable>

          <LoadMoreBar
            shown={visibleBudget.length}
            total={filteredBudget.length}
            onMore={() => setBudgetLimit(v => v + PAGE_STEP)}
            onLess={() => setBudgetLimit(PAGE_STEP)}
          />

          <p className="text-type-label leading-relaxed text-text-tertiary">
            {localizeDigits(budget.length,locale)} {t(environmentMessages["of"])}{' '}{budgetCount} {t(environmentMessages["pilot DRR budget activities loaded."])}{' '}{budgetStats.unpriced} {t(environmentMessages["line"])}{budgetStats.unpriced === 1 ? '' : 's'} {t(environmentMessages["carry no amount and"])}{' '}{budgetStats.noSpend} {t(environmentMessages["have no expenditure recorded. Spend reflects what the reporting body entered, not an audited figure."])}{' '}</p>
        </section>
      )}

      {/* Footer source note */}
      <footer className="mt-8 flex flex-col gap-2 rounded-2xl border border-border bg-bg-elevated px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs text-text-secondary">
          <Wind className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
          <p>
            <strong className="text-text">{t(environmentMessages["Source: BIPAD / NDRRMA"])}</strong> {t(environmentMessages["(bipadportal.gov.np) &amp;"])}{' '}<strong className="text-text">USGS</strong>{t(environmentMessages[". Figures are reproduced unaltered, gaps and blanks included."])}{' '}</p>
        </div>
        <Link href="/environment" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline">
          {t(environmentMessages["Climate projections"])}{' '}<ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </footer>

      {/* Incident Detail Slide-over Drawer (enriched on demand via BIPAD detail & ward APIs) */}
      {selectedIncident && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t(environmentMessages["Incident details"])}
          onMouseDown={e => {
            if (e.target === e.currentTarget) setSelectedIncident(null)
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-bg-elevated p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <HazardTag hazard={hazardById.get(Number(selectedIncident.hazard))} />
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                aria-label={t(environmentMessages["Close incident details"])}
                className="grid size-8 place-items-center rounded-full bg-bg-sunken text-text-secondary transition-colors hover:bg-border hover:text-text"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <h2 className="mt-3 font-[family-name:var(--font-serif)] text-2xl font-medium leading-snug text-text">
              {locale==='ne'?(incidentDetail?.titleNe || selectedIncident.titleNe || String(selectedIncident.title ?? t(environmentMessages['Incident record']))):String(selectedIncident.title ?? 'Incident record')}
            </h2>
            {locale==='en'&&incidentDetail?.titleNe && (
              <p className="mt-1 text-sm text-text-secondary">{incidentDetail.titleNe}</p>
            )}
            <p className="mt-1.5 text-xs text-text-tertiary">
              {fmtDate(selectedIncident.incidentOn)} · {selectedIncident.verified ? t(environmentMessages["Verified record"]) : t(environmentMessages["Unverified record"])}
              {selectedIncident.dataSource ? ` · ${selectedIncident.dataSource}` : ''}
            </p>

            {/* Enriched location & cause from BIPAD detail endpoint */}
            {(detailLoading || incidentPlace || incidentDetail?.cause || incidentDetail?.description) && (
              <div className="mt-4 space-y-2 rounded-xl border border-accent/25 bg-accent-light/35 p-3.5 text-xs">
                {detailLoading && <p className="text-text-tertiary">{t(environmentMessages["Loading full BIPAD record..."])}</p>}
                {incidentPlace && (
                  <p className="text-text">
                    <strong className="font-semibold">{t(environmentMessages["Location:"])}</strong>{' '}
                    {[incidentPlace.municipality, incidentPlace.ward ? `Ward ${incidentPlace.ward}` : null, incidentPlace.district].filter(Boolean).join(', ')}
                  </p>
                )}
                {incidentDetail?.cause && (
                  <p className="text-text-secondary">
                    <strong className="font-semibold text-text">{t(environmentMessages["Cause:"])}</strong> {incidentDetail.cause}
                  </p>
                )}
                {incidentDetail?.description && (
                  <p className="leading-relaxed text-text-secondary">{incidentDetail.description}</p>
                )}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { label: t(environmentMessages["Deaths"]), val: displayN(selectedIncident.lost?.peopleDeathCount), danger: (selectedIncident.lost?.peopleDeathCount ?? 0) > 0 },
                { label: t(environmentMessages["Missing"]), val: displayN(selectedIncident.lost?.peopleMissingCount) },
                { label: t(environmentMessages["Injured"]), val: displayN(selectedIncident.lost?.peopleInjuredCount) },
                { label: t(environmentMessages["Families affected"]), val: displayN(selectedIncident.lost?.familyAffectedCount) },
                { label: t(environmentMessages["Houses destroyed"]), val: displayN(selectedIncident.lost?.infrastructureDestroyedHouseCount) },
                { label: t(environmentMessages["Estimated loss"]), val: selectedIncident.lost?.estimatedLoss ? formatNpr(selectedIncident.lost.estimatedLoss) : '-' },
              ].map(item => (
                <div key={item.label} className="rounded-xl border border-border-light bg-bg p-3">
                  <span className="block text-type-caption font-medium uppercase tracking-[0.06em] text-text-tertiary">
                    {item.label}
                  </span>
                  <strong className={`mt-1 block text-lg font-bold tabular-nums ${item.danger ? 'text-danger' : 'text-text'}`}>
                    {item.val}
                  </strong>
                </div>
              ))}
            </div>

            {selectedIncident.point?.coordinates && (
              <Link
                href={`/map?${new URLSearchParams({
                  lat: String(selectedIncident.point.coordinates[1]),
                  lon: String(selectedIncident.point.coordinates[0]),
                  zoom: '10',
                  layer: 'incidents',
                  view: '2d',
                  from: '/disasters',
                }).toString()}`}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full border border-accent/35 bg-accent-light/50 px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
              >
                <MapPin className="size-3.5" aria-hidden="true" />
                {t(environmentMessages["Open location on National Map"])}{' '}</Link>
            )}

            <a
              href="https://bipadportal.gov.np"
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              {t(environmentMessages["Verify on BIPAD portal"])}{' '}<ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </main>
  )
}
