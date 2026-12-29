'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown, CircleAlert, Info, RefreshCw, Search } from 'lucide-react'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { sortRows } from '@/lib/table-sort'
import { JUDICIARY_SOURCES, summarizeDailyCourtRows, type DailyCourtResult, type DailyCourtRow } from '@/lib/judiciary'

const PAGE_SIZE = 10
const number = (value: number | null) => value === null ? '—' : value.toLocaleString('en-US')
const captureTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kathmandu' })

function statusText(row: DailyCourtRow) {
  if (row.difference === null) return 'Missing values'
  if (row.difference === 0) return 'Counts match'
  return row.difference > 0 ? `${number(row.difference)} not classified` : `${number(-row.difference)} extra counts`
}

type DailyFilter = 'all' | 'scheduled' | 'judgments' | 'orders' | 'postponed'
type DailyColumn = 'court' | 'scheduled' | 'judgments' | 'orders' | 'postponed' | 'unreported' | 'difference'
const dailyKinds = {court:'text',scheduled:'number',judgments:'number',orders:'number',postponed:'number',unreported:'number',difference:'number'} as const
const dailyAccessors = {court:(r:DailyCourtRow)=>r.court,scheduled:(r:DailyCourtRow)=>r.scheduled,judgments:(r:DailyCourtRow)=>r.judgments,orders:(r:DailyCourtRow)=>r.orders,postponed:(r:DailyCourtRow)=>r.postponed,unreported:(r:DailyCourtRow)=>r.unreported,difference:(r:DailyCourtRow)=>r.difference}
const dailyColumns: DataTableColumn<DailyCourtRow,DailyColumn>[] = [
  {key:'court',label:'District court',align:'left',render:row=><strong lang="ne">{row.court}</strong>},
  {key:'scheduled',label:'Hearings scheduled',render:row=>number(row.scheduled)},
  {key:'judgments',label:'Judgments',render:row=>number(row.judgments)},
  {key:'orders',label:'Orders',render:row=>number(row.orders)},
  {key:'postponed',label:'Adjourned',render:row=>number(row.postponed)},
  {key:'unreported',label:'No status recorded',render:row=>number(row.unreported)},
  {key:'difference',label:'Count difference',render:row=><span className={row.difference!==0?'text-warning':'text-text-secondary'}>{statusText(row)}</span>},
]
export function JudiciaryDaily() {
  const [result, setResult] = useState<DailyCourtResult | null>(null)
  const [query, setQuery] = useState('')
  const [showTechnical, setShowTechnical] = useState(false)
  const [filter, setFilter] = useState<DailyFilter>('all')
  const [page, setPage] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshFailed, setRefreshFailed] = useState(false)
  const {sort,setSort,toggleSort}=useTableSort<DailyColumn>({key:'court',dir:0},dailyKinds)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/judiciary/daily', { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Unavailable'); return response.json() as Promise<DailyCourtResult> })
      .then(value => { if (!controller.signal.aborted) setResult(value) })
      .catch(() => { if (!controller.signal.aborted) setResult({ status: 'unavailable', checkedAt: new Date().toISOString() }) })
    return () => controller.abort()
  }, [])

  async function refreshReport() {
    if (refreshing || !result) return
    setRefreshing(true)
    setRefreshFailed(false)
    try {
      const response = await fetch('/api/judiciary/daily?refresh=1', { cache: 'no-store' })
      if (!response.ok) throw new Error('Unavailable')
      const next = await response.json() as DailyCourtResult
      setResult(next)
      setPage(0)
    } catch {
      setRefreshFailed(true)
    } finally {
      setRefreshing(false)
    }
  }

  const report = result && result.status !== 'unavailable' ? result.report : null
  const rows = report?.rows
  const filtered = useMemo(() => sortRows((rows ?? []).filter(row =>
    (!query.trim() || row.court.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) &&
    (filter === 'all' || (row[filter] !== null && row[filter] > 0))),sort,dailyAccessors), [rows, query, filter, sort])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const visibleRows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)
  const summary = useMemo(() => summarizeDailyCourtRows(rows ?? []), [rows])

  return (
    <section id="daily-activity" className="scroll-mt-20 overflow-clip rounded-xl border border-line bg-elevated shadow-sm" aria-labelledby="daily-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-light px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <h2 id="daily-heading" className="text-xl font-semibold tracking-tight">Daily District Court Activity</h2>
          <p className="mt-1 text-xs text-text-secondary">Reported hearings, not unique cases.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3"><button type="button" disabled={!result || refreshing} onClick={refreshReport} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold text-text disabled:opacity-50"><RefreshCw size={13} className={refreshing ? 'animate-spin' : undefined} aria-hidden="true"/>{refreshing ? 'Refreshing…' : 'Refresh'}</button><a href={JUDICIARY_SOURCES.daily} target="_blank" rel="noreferrer" className="inline-flex w-fit shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline">Official report <ArrowUpRight size={14} aria-hidden="true"/></a></div>
      </div>
      {refreshFailed && <p className="px-4 pt-3 text-xs text-warning sm:px-6" role="status">Refresh failed. Previously displayed figures are unchanged.</p>}
      {!result ? <div className="px-5 py-12 text-center text-sm text-text-secondary" role="status">Checking the official court report…</div> : !report ? (
        <div className="flex items-start gap-3 p-5 text-sm text-text-secondary" role="status"><CircleAlert size={20} className="shrink-0 text-warning" aria-hidden="true"/><div><p className="font-semibold text-text">Daily report unavailable</p><p className="mt-1">The official source could not be verified on this request. No figures are assumed. Try the source link above; the annual statistics remain available.</p></div></div>
      ) : <>
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span className="font-semibold text-text">{summary.listed} of 77 district courts reported</span>
            {result.status === 'stale' && <span className="text-warning">Last available report</span>}
            <span>Totals from reported courts only.</span>
          </div>
          <div className="mt-3 grid grid-cols-2 divide-x divide-line-light overflow-hidden rounded-lg border border-line-light bg-sunken/40 sm:grid-cols-4">
            {([['scheduled','Hearings scheduled'],['judgments','Judgments'],['orders','Orders'],['postponed','Adjourned']] as const).map(([key,label],index) => {
              const field = summary.fields[key]
              return <div key={key} className={`px-3 py-3 sm:px-4 ${index > 1 ? 'border-t border-line-light sm:border-t-0' : ''}`}><p className="text-xs font-medium text-text-secondary">{label}</p><strong className="mt-1 block text-xl font-semibold tabular-nums sm:text-2xl">{number(field.total)}</strong>{field.reported < summary.listed && <p className="mt-1 text-[10px] text-text-secondary">{field.reported} courts supplied this count</p>}</div>
            })}
          </div>
          <details className="group mt-3 text-xs text-text-secondary">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-semibold text-accent"><Info size={14} aria-hidden="true"/> Report info <ChevronDown size={13} className="transition-transform group-open:rotate-180" aria-hidden="true"/></summary>
            <div className="mt-2 space-y-2 rounded-lg border border-line-light bg-elevated p-3 leading-relaxed">
              <p><strong>Report date:</strong> {report.reportDateBs} BS. <strong>Captured:</strong> {result.status !== 'unavailable' ? captureTime(result.capturedAt) : '-'} Nepal time. Figures may change during the day. Refresh checks for a newer report, at most once every five minutes across users.</p>
              <p>{summary.missingCourts} district courts not listed; {summary.zeroHearings} explicitly reported zero scheduled hearings. Missing values or courts are not zero. {report.skippedRows > 0 ? `Excluded ${report.skippedRows} unreadable report rows. ` : ''}{summary.missingFields} listed courts have missing fields; {summary.discrepancies} have counts that do not match the displayed categories.</p>
              <p>No status recorded: {number(summary.fields.unreported.total)} across {summary.fields.unreported.reported} reported courts. We retain all published counts without filling gaps. Hearings can include repeated listings of the same case; judgments and orders here are not annual finalized-case counts. Only district courts are included.</p>
              <label className="flex w-fit cursor-pointer items-center gap-2 font-medium"><input type="checkbox" checked={showTechnical} onChange={event => {setShowTechnical(event.target.checked); if(!event.target.checked && (sort.key === 'unreported' || sort.key === 'difference')) {setSort({key:'court',dir:0});setPage(0)}}} className="size-4 accent-primary"/> Show technical columns</label>
            </div>
          </details>
        </div>
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-elevated px-3 py-2 sm:max-w-xs"><Search size={16} className="shrink-0 text-text-secondary" aria-hidden="true"/><span className="sr-only">Search official Nepali court name</span><input className="min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-text-tertiary" placeholder="Search district court" value={query} onChange={event => {setQuery(event.target.value);setPage(0)}}/></label>
          <label className="flex min-w-0 items-center gap-2 text-xs text-text-secondary"><span className="sr-only">Filter court outcomes</span><select aria-label="Filter court outcomes" value={filter} onChange={event => {setFilter(event.target.value as DailyFilter);setPage(0)}} className="min-w-0 rounded-lg border border-line bg-elevated px-3 py-2.5 text-xs text-text"><option value="all">All reported courts</option><option value="scheduled">Hearings scheduled</option><option value="judgments">Judgments issued</option><option value="orders">Orders issued</option><option value="postponed">Adjourned hearings</option></select></label>
          {(filter !== 'all' || query || sort.dir !== 0) && <button type="button" className="px-1 py-2 text-xs font-semibold text-accent" onClick={()=>{setFilter('all');setQuery('');setSort({key:'court',dir:0});setPage(0)}}>Clear</button>}</div>
          <DataTable rows={visibleRows} columns={showTechnical ? dailyColumns : dailyColumns.slice(0,5)} sort={sort} onSort={key=>{toggleSort(key);setPage(0)}} rowKey={row=>row.court} minWidth={showTechnical ? 880 : 610} empty={report.rows.length===0?'No court rows were published for this report. Not evidence of zero activity.':'No reported courts match your search.'}/>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pb-4 text-[11px] text-text-secondary"><span>{filtered.length ? `${currentPage*PAGE_SIZE+1}-${currentPage*PAGE_SIZE+visibleRows.length} of ${filtered.length} matching courts` : 'No matching courts'} · - = missing</span>{totalPages > 1 && <div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">Previous</button><span aria-live="polite">{currentPage+1} / {totalPages}</span><button type="button" aria-label="Next page" disabled={currentPage===totalPages-1} onClick={()=>setPage(currentPage+1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">Next</button></div>}</div>
        </div>
      </>}
    </section>
  )
}