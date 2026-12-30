'use client'
import { type Locale, formatLocaleNumber, formatLocaleDate, localizeDigits, translate } from '@/lib/i18n'
import { judiciaryMessages, judiciaryMessage } from '@/lib/judiciary-messages'
import { useLanguage } from '@/components/language-provider'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown, CircleAlert, Info, RefreshCw, Search } from 'lucide-react'
import { DataTable, useTableSort, type DataTableColumn } from '@/components/data-table'
import { sortRows } from '@/lib/table-sort'
import { JUDICIARY_SOURCES, summarizeDailyCourtRows, type DailyCourtResult, type DailyCourtRow } from '@/lib/judiciary'

const PAGE_SIZE = 10
const dailyNumber = (value: number | null, locale: Locale) => value === null ? '—' : locale === 'ne' ? formatLocaleNumber(value, locale) : value.toLocaleString('en-US')
const captureTime = (iso: string, locale: Locale) => locale === 'ne' ? formatLocaleDate(new Date(iso), locale, {dateStyle:'medium', timeStyle:'short'}) : new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kathmandu' })

function statusText(row: DailyCourtRow, locale: Locale) {
  const t=(key:string, values?:Record<string,string|number>)=>translate(judiciaryMessage(key),locale,values)
  const number=(value:number|null)=>dailyNumber(value,locale)
  if (row.difference === null) return t('Missing values')
  if (row.difference === 0) return t('Counts match')
  return row.difference > 0 ? t('{count} not classified',{count:number(row.difference)}) : t('{count} extra counts',{count:number(-row.difference)})
}

type DailyFilter = 'all' | 'scheduled' | 'judgments' | 'orders' | 'postponed'
type DailyColumn = 'court' | 'scheduled' | 'judgments' | 'orders' | 'postponed' | 'unreported' | 'difference'
const dailyKinds = {court:'text',scheduled:'number',judgments:'number',orders:'number',postponed:'number',unreported:'number',difference:'number'} as const
const dailyAccessors = {court:(r:DailyCourtRow)=>r.court,scheduled:(r:DailyCourtRow)=>r.scheduled,judgments:(r:DailyCourtRow)=>r.judgments,orders:(r:DailyCourtRow)=>r.orders,postponed:(r:DailyCourtRow)=>r.postponed,unreported:(r:DailyCourtRow)=>r.unreported,difference:(r:DailyCourtRow)=>r.difference}
function dailyTableColumns(locale: Locale): DataTableColumn<DailyCourtRow,DailyColumn>[] {
 const label=(value:string)=>translate(judiciaryMessage(value),locale)
 const number=(n:number|null)=>dailyNumber(n,locale)
 return [
  {key:'court',label:label('District court'),align:'left',render:row=><strong lang="ne">{row.court}</strong>},
  {key:'scheduled',label:label('Hearings scheduled'),render:row=>number(row.scheduled)},
  {key:'judgments',label:label('Judgments'),render:row=>number(row.judgments)},
  {key:'orders',label:label('Orders'),render:row=>number(row.orders)},
  {key:'postponed',label:label('Adjourned'),render:row=>number(row.postponed)},
  {key:'unreported',label:label('No status recorded'),render:row=>number(row.unreported)},
  {key:'difference',label:label('Count difference'),render:row=><span className={row.difference!==0?'text-warning':'text-text-secondary'}>{statusText(row, locale)}</span>},
]
}
export function JudiciaryDaily() {
  const { t, locale } = useLanguage()
  const number=(n:number|null)=>dailyNumber(n,locale)
  const dailyColumns=dailyTableColumns(locale)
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
          <h2 id="daily-heading" className="text-xl font-semibold tracking-tight">{t(judiciaryMessages["Daily District Court Activity"])}</h2>
          <p className="mt-1 text-xs text-text-secondary">{t(judiciaryMessages["Reported hearings, not unique cases."])}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3"><button type="button" disabled={!result || refreshing} onClick={refreshReport} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold text-text disabled:opacity-50"><RefreshCw size={13} className={refreshing ? 'animate-spin' : undefined} aria-hidden="true"/>{refreshing ? t(judiciaryMessages["Refreshing…"]) : t(judiciaryMessages["Refresh"])}</button><a href={JUDICIARY_SOURCES.daily} target="_blank" rel="noreferrer" className="inline-flex w-fit shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline">{t(judiciaryMessages["Official report"])}{' '}<ArrowUpRight size={14} aria-hidden="true"/></a></div>
      </div>
      {refreshFailed && <p className="px-4 pt-3 text-xs text-warning sm:px-6" role="status">{t(judiciaryMessages["Refresh failed. Previously displayed figures are unchanged."])}</p>}
      {!result ? <div className="px-5 py-12 text-center text-sm text-text-secondary" role="status">{t(judiciaryMessages["Checking the official court report…"])}</div> : !report ? (
        <div className="flex items-start gap-3 p-5 text-sm text-text-secondary" role="status"><CircleAlert size={20} className="shrink-0 text-warning" aria-hidden="true"/><div><p className="font-semibold text-text">{t(judiciaryMessages["Daily report unavailable"])}</p><p className="mt-1">{t(judiciaryMessages["The official source could not be verified on this request. No figures are assumed. Try the source link above; the annual statistics remain available."])}</p></div></div>
      ) : <>
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span className="font-semibold text-text">{t(judiciaryMessages['{count} of 77 district courts reported'],{count:number(summary.listed)})}</span>
            {result.status === 'stale' && <span className="text-warning">{t(judiciaryMessages["Last available report"])}</span>}
            <span>{t(judiciaryMessages["Totals from reported courts only."])}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 divide-x divide-line-light overflow-hidden rounded-lg border border-line-light bg-sunken/40 sm:grid-cols-4">
            {([['scheduled',t(judiciaryMessages["Hearings scheduled"])],['judgments',t(judiciaryMessages["Judgments"])],['orders',t(judiciaryMessages["Orders"])],['postponed',t(judiciaryMessages["Adjourned"])]] as const).map(([key,label],index) => {
              const field = summary.fields[key]
              return <div key={key} className={`px-3 py-3 sm:px-4 ${index > 1 ? 'border-t border-line-light sm:border-t-0' : ''}`}><p className="text-xs font-medium text-text-secondary">{t(judiciaryMessage(label))}</p><strong className="mt-1 block text-xl font-semibold tabular-nums sm:text-2xl">{number(field.total)}</strong>{field.reported < summary.listed && <p className="mt-1 text-type-caption text-text-secondary">{t(judiciaryMessages['{count} courts supplied this count'],{count:number(field.reported)})}</p>}</div>
            })}
          </div>
          <details className="group mt-3 text-xs text-text-secondary">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-semibold text-accent"><Info size={14} aria-hidden="true"/> {t(judiciaryMessages["Report info"])}{' '}<ChevronDown size={13} className="transition-transform group-open:rotate-180" aria-hidden="true"/></summary>
            <div className="mt-2 space-y-2 rounded-lg border border-line-light bg-elevated p-3 leading-relaxed">
              <p><strong>{t(judiciaryMessages["Report date:"])}</strong> {localizeDigits(report.reportDateBs,locale)} {t(judiciaryMessages["BS."])}{' '}<strong>{t(judiciaryMessages["Captured:"])}</strong> {result.status !== 'unavailable' ? captureTime(result.capturedAt,locale) : '-'} {t(judiciaryMessages["Nepal time. Figures may change during the day. Refresh checks for a newer report, at most once every five minutes across users."])}</p>
              <p>{number(summary.missingCourts)} {t(judiciaryMessages["district courts not listed;"])}{' '}{number(summary.zeroHearings)} {t(judiciaryMessages["explicitly reported zero scheduled hearings. Missing values or courts are not zero."])}{' '}{report.skippedRows > 0 ? t(judiciaryMessages['Excluded {count} unreadable report rows.'],{count:number(report.skippedRows)})+' ' : ''}{number(summary.missingFields)} {t(judiciaryMessages["listed courts have missing fields;"])}{' '}{number(summary.discrepancies)} {t(judiciaryMessages["have counts that do not match the displayed categories."])}</p>
              <p>{t(judiciaryMessages["No status recorded:"])}{' '}{number(summary.fields.unreported.total)} {t(judiciaryMessages["across"])}{' '}{number(summary.fields.unreported.reported)} {t(judiciaryMessages["reported courts. We retain all published counts without filling gaps. Hearings can include repeated listings of the same case; judgments and orders here are not annual finalized-case counts. Only district courts are included."])}</p>
              <label className="flex w-fit cursor-pointer items-center gap-2 font-medium"><input type="checkbox" checked={showTechnical} onChange={event => {setShowTechnical(event.target.checked); if(!event.target.checked && (sort.key === 'unreported' || sort.key === 'difference')) {setSort({key:'court',dir:0});setPage(0)}}} className="size-4 accent-primary"/> {t(judiciaryMessages["Show technical columns"])}</label>
            </div>
          </details>
        </div>
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-elevated px-3 py-2 sm:max-w-xs"><Search size={16} className="shrink-0 text-text-secondary" aria-hidden="true"/><span className="sr-only">{t(judiciaryMessages["Search official Nepali court name"])}</span><input className="min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-text-tertiary" placeholder={t(judiciaryMessages["Search district court"])} value={query} onChange={event => {setQuery(event.target.value);setPage(0)}}/></label>
          <label className="flex min-w-0 items-center gap-2 text-xs text-text-secondary"><span className="sr-only">{t(judiciaryMessages["Filter court outcomes"])}</span><select aria-label={t(judiciaryMessages["Filter court outcomes"])} value={filter} onChange={event => {setFilter(event.target.value as DailyFilter);setPage(0)}} className="min-w-0 rounded-lg border border-line bg-elevated px-3 py-2.5 text-xs text-text"><option value="all">{t(judiciaryMessages["All reported courts"])}</option><option value="scheduled">{t(judiciaryMessages["Hearings scheduled"])}</option><option value="judgments">{t(judiciaryMessages["Judgments issued"])}</option><option value="orders">{t(judiciaryMessages["Orders issued"])}</option><option value="postponed">{t(judiciaryMessages["Adjourned hearings"])}</option></select></label>
          {(filter !== 'all' || query || sort.dir !== 0) && <button type="button" className="px-1 py-2 text-xs font-semibold text-accent" onClick={()=>{setFilter('all');setQuery('');setSort({key:'court',dir:0});setPage(0)}}>{t(judiciaryMessages["Clear"])}</button>}</div>
          <DataTable rows={visibleRows} columns={showTechnical ? dailyColumns : dailyColumns.slice(0,5)} sort={sort} onSort={key=>{toggleSort(key);setPage(0)}} rowKey={row=>row.court} minWidth={showTechnical ? 880 : 610} empty={report.rows.length===0?t(judiciaryMessages["No court rows were published for this report. Not evidence of zero activity."]):t(judiciaryMessages["No reported courts match your search."])}/>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pb-4 text-type-label text-text-secondary"><span>{filtered.length ? t(judiciaryMessages['{start}-{end} of {total} matching courts'],{start:number(currentPage*PAGE_SIZE+1),end:number(currentPage*PAGE_SIZE+visibleRows.length),total:number(filtered.length)}) : t(judiciaryMessages["No matching courts"])} {t(judiciaryMessages["· - = missing"])}</span>{totalPages > 1 && <div className="flex items-center gap-2"><button type="button" aria-label={t(judiciaryMessages["Previous page"])} disabled={currentPage===0} onClick={()=>setPage(currentPage-1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">{t(judiciaryMessages["Previous"])}</button><span aria-live="polite">{number(currentPage+1)} / {number(totalPages)}</span><button type="button" aria-label={t(judiciaryMessages["Next page"])} disabled={currentPage===totalPages-1} onClick={()=>setPage(currentPage+1)} className="rounded-md border border-line px-2.5 py-1.5 font-semibold disabled:opacity-40">{t(judiciaryMessages["Next"])}</button></div>}</div>
        </div>
      </>}
    </section>
  )
}