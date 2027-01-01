'use client'
import { type Locale, formatLocaleNumber, localizeDigits, translate } from '@/lib/i18n'
import { judiciaryMessages, judiciaryMessage } from '@/lib/judiciary-messages'
import { useLanguage } from '@/components/language-provider'

import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Maximize2 } from 'lucide-react'
import { ChartTooltip, chartPointerAnchor, chartElementAnchor, type ChartTooltipAnchor } from '@/components/chart-tooltip'
import { ChartAnalysisSplit } from '@/components/chart-analysis-dialog'
import { ChartModal } from '@/components/census/top-chart'
import { csvCell, downloadBlob } from '@/lib/client-file-export'
import { exportChartCard } from '@/lib/chart-export'
import { JUDICIARY_SOURCES, type JudiciaryAnnualPeriod, summarizeCourtRows } from '@/lib/judiciary'

export type JudiciaryHistory = { period: JudiciaryAnnualPeriod; totals: ReturnType<typeof summarizeCourtRows> }[]
type ChartKind = 'backlog' | 'filings'
type Counts = JudiciaryHistory[number]['totals']
const chartNumber = (n: number, locale: Locale) => locale === 'ne' ? formatLocaleNumber(n,locale) : n.toLocaleString('en-US')
const chartPercent = (n: number | null, locale: Locale) => n === null ? translate(judiciaryMessages['Not available'],locale) : localizeDigits(n.toFixed(2) + '%', locale)
const labels = {
  backlog: { title: 'Cases still pending at year-end', description: 'Pending at start (bars) and at year-end (line)', first: 'Pending at start', second: 'Pending at year-end', keys: ['opening','pending'] as const },
  filings: { title: 'New cases filed vs finalized', description: 'Two independent counts, with the same scale', first: 'Newly filed', second: 'Finalized', keys: ['filed','disposed'] as const },
}
const colors = { first: '#547da9', second: '#0d7c5f' }
const sourceName = 'Supreme Court of Nepal annual reports'
export const judiciaryChartCsv = (history: JudiciaryHistory, tierLabel: string) => {
  const columns = ['fiscal_year_bs','fiscal_year_ad','court_scope','pending_start','new_cases_filed','finalized','pending_end','workload','finalized_share_percent','clearance_rate_percent','source','source_url','source_pdf_pages']
  const rows = history.map(({period,totals}) => [period.bs,period.ad,tierLabel,totals.opening,totals.filed,totals.disposed,totals.pending,totals.workload,totals.disposalShare?.toFixed(2) ?? '',totals.clearanceRate?.toFixed(2) ?? '',sourceName,period.sourceUrl,period.reportEndPage && period.reportEndPage !== period.reportPage ? period.reportPage+'-'+period.reportEndPage : period.reportPage])
  return '\uFEFF'+[columns,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')
}

function DetailedTip({ item, kind }: { item: JudiciaryHistory[number]; kind: ChartKind }) {
  const { t, locale } = useLanguage()
  const number=(n:number)=>chartNumber(n,locale)
  const percent=(n:number|null)=>chartPercent(n,locale)
  const {period,totals} = item
  const raw=labels[kind]
  const c={...raw,title:t(judiciaryMessage(raw.title)),description:t(judiciaryMessage(raw.description)),first:t(judiciaryMessage(raw.first)),second:t(judiciaryMessage(raw.second))}
  return <><strong className="block text-xs">{t(judiciaryMessages["FY"])}{' '}{localizeDigits(period.bs,locale)} ({localizeDigits(period.ad,locale)})</strong><dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-type-label tabular-nums">
    <dt>{c.first}</dt><dd className="text-right font-semibold">{number(totals[c.keys[0]])}</dd>
    <dt>{c.second}</dt><dd className="text-right font-semibold">{number(totals[c.keys[1]])}</dd>
    <dt>{kind==='backlog'?t(judiciaryMessages["Backlog change"]):t(judiciaryMessages["Clearance rate"])}</dt><dd className="text-right font-semibold">{kind==='backlog'?(totals.backlogChange>0?'+':'')+number(totals.backlogChange):percent(totals.clearanceRate)}</dd>
  </dl></>
}

function HistoryChart({ history, kind, expanded, active, onInspect, onSelect }: { history: JudiciaryHistory; kind: ChartKind; expanded?: boolean; active: number | null; onInspect: (index: number | null)=>void; onSelect: (index:number)=>void }) {
  const { t, locale } = useLanguage()
  const number=(n:number)=>chartNumber(n,locale)
  const percent=(n:number|null)=>chartPercent(n,locale)
  const raw=labels[kind]
  const c={...raw,title:t(judiciaryMessage(raw.title)),description:t(judiciaryMessage(raw.description)),first:t(judiciaryMessage(raw.first)),second:t(judiciaryMessage(raw.second))}
  const tipId=useId()
  const [anchor,setAnchor]=useState<ChartTooltipAnchor|null>(null)
  const max = Math.max(1,...history.flatMap(item=>c.keys.map(key=>item.totals[key])))
  const magnitude=10**Math.floor(Math.log10(max))
  const step=([1,2,5,10].find(n=>n*magnitude/2>=max/4)??10)*magnitude/2
  const ceiling=Math.ceil(max/step)*step
  const ticks=Array.from({length:Math.round(ceiling/step)+1},(_,i)=>i*step)
  const width=expanded?720:440, height=expanded?320:228
  const left=52,right=14,top=28,bottom=42
  const slot=(width-left-right)/Math.max(1,history.length)
  const x=(i:number)=>left+slot*(i+0.5)
  const y=(n:number)=>top+(height-top-bottom)*(1-n/ceiling)
  const baseline=y(0)
  const barW=Math.min(slot*0.27,42)
  const short=(n:number)=>n>=1000?Number((n/1000).toFixed(1))+'k':String(n)
  const line=history.map((item,i)=>(i===0?'M ':'L ')+x(i)+' '+y(item.totals.pending)).join(' ')
  const keyDown=(e:KeyboardEvent<SVGGElement>,i:number)=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(i)} }
  return <div className="relative min-w-0">
    <svg className="block h-auto w-full" viewBox={`0 0 ${width} ${height}`} role="group" aria-label={c.title}>
      <g fontSize="11" fill="var(--text-secondary)">
        <rect x={left} y="5" width="10" height="10" rx="2" fill={colors.first}/><text x={left+15} y="14">{c.first}</text>
        {kind==='backlog'?<line x1={width/2+20} x2={width/2+34} y1="10" y2="10" stroke={colors.second} strokeWidth="3"/>:<rect x={width/2+20} y="5" width="10" height="10" rx="2" fill={colors.second}/>}
        <text x={width/2+39} y="14">{c.second}</text>
      </g>
      {ticks.map(n=><g key={n} aria-hidden="true"><line x1={left} x2={width-right} y1={y(n)} y2={y(n)} stroke="var(--border)" strokeDasharray={n?'3 3':undefined}/><text x={left-8} y={y(n)+4} textAnchor="end" fontSize="11" fill="var(--text-secondary)">{localizeDigits(short(n),locale)}</text></g>)}
      {history.map((item,i)=><g key={item.period.bs} aria-hidden="true">
        <rect x={kind==='backlog'?x(i)-barW/2:x(i)-barW-2} y={y(item.totals[c.keys[0]])} width={barW} height={baseline-y(item.totals[c.keys[0]])} rx="2" fill={colors.first} opacity={kind==='backlog'?0.72:1}/>
        {kind==='filings'&&<rect x={x(i)+2} y={y(item.totals.disposed)} width={barW} height={baseline-y(item.totals.disposed)} rx="2" fill={colors.second}/>}
        <text x={x(i)} y={height-15} textAnchor="middle" fontSize="11" fill="var(--text-secondary)">{localizeDigits(item.period.bs,locale)}</text>
      </g>)}
      {kind==='backlog'&&<g aria-hidden="true"><path d={line} fill="none" stroke={colors.second} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>{history.map((item,i)=><circle key={item.period.bs} cx={x(i)} cy={y(item.totals.pending)} r="4" fill={colors.second} stroke="var(--bg-elevated)" strokeWidth="1.5"/>)}</g>}
      {history.map((item,i)=><g key={'focus-'+item.period.bs} role="button" tabIndex={0} focusable="true" aria-label={`FY ${item.period.bs}: ${c.first} ${number(item.totals[c.keys[0]])}, ${c.second} ${number(item.totals[c.keys[1]])}`} aria-describedby={active===i?tipId:undefined} className="cursor-pointer outline-none focus-visible:[&>rect]:stroke-accent" onFocus={e=>{setAnchor(chartElementAnchor(e.currentTarget));onInspect(i)}} onBlur={()=>onInspect(null)} onPointerEnter={e=>{setAnchor(chartPointerAnchor(e));onInspect(i)}} onPointerMove={e=>setAnchor(chartPointerAnchor(e))} onPointerLeave={()=>onInspect(null)} onClick={e=>{setAnchor(chartPointerAnchor(e));onSelect(i)}} onKeyDown={e=>keyDown(e,i)}>
        <rect x={left+i*slot+2} y={top} width={Math.max(1,slot-4)} height={baseline-top+24} rx="4" fill={active===i?'#547da914':'transparent'} stroke={active===i?'#547da9':'transparent'} strokeWidth="1"/>
      </g>)}
    </svg>
    {active!==null&&anchor&&history[active]&&<ChartTooltip id={tipId} anchor={anchor}><DetailedTip item={history[active]} kind={kind}/></ChartTooltip>}
  </div>
}

function JudiciaryAnalysis({ history,kind,tierLabel,initialIndex,onClose }: { history: JudiciaryHistory; kind:ChartKind; tierLabel:string; initialIndex:number|null; onClose:()=>void }) {
  const { t, locale } = useLanguage()
  const number=(n:number)=>chartNumber(n,locale)
  const percent=(n:number|null)=>chartPercent(n,locale)
  const raw=labels[kind]
  const c={...raw,title:t(judiciaryMessage(raw.title)),description:t(judiciaryMessage(raw.description)),first:t(judiciaryMessage(raw.first)),second:t(judiciaryMessage(raw.second))}
  const [active,setActive]=useState<number|null>(null)
  const [selected,setSelected]=useState(initialIndex??history.length-1)
  const [error,setError]=useState('')
  const chartRef=useRef<HTMLDivElement>(null)
  const latest=history.at(-1)!
  const filename='drishti-judiciary-'+kind+'-'+tierLabel.toLowerCase().replace(/[^a-z0-9]+/g,'-')
  const exportFile=async(format:'csv'|'svg'|'png')=>{
    setError('')
    if(format==='csv'){downloadBlob(new Blob([judiciaryChartCsv(history,tierLabel)],{type:'text/csv;charset=utf-8'}),filename+'.csv');return}
    const svg=chartRef.current?.querySelector('svg') as SVGSVGElement|null
    if(!svg){setError(t(judiciaryMessages['Chart image is not ready. Please try again.']));return}
    const clone=svg.cloneNode(true) as SVGSVGElement
    // Chart export clones a stand-alone SVG: resolve theme colours and remove hover hit boxes.
    clone.querySelectorAll('[role="button"]').forEach(node=>node.remove())
    for(const node of clone.querySelectorAll('[fill],[stroke]'))for(const attr of ['fill','stroke']){
      const value=node.getAttribute(attr)
      if(value?.startsWith('var('))node.setAttribute(attr,getComputedStyle(document.documentElement).getPropertyValue(value.slice(4,-1)).trim()||'#64748b')
    }
    try{await exportChartCard({sourceSvg:clone,format,filenameBase:filename,title:c.title,subtitle:t(judiciaryMessage(tierLabel))+' | FY '+history[0].period.bs+' to '+latest.period.bs,headlineValue:number(latest.totals[c.keys[1]]),accentColor:colors.second,observationsLabel:'Cases and writs | Same count scale | '+history.length+' fiscal years',stats:[{label:c.first,value:number(latest.totals[c.keys[0]]),sublabel:'FY '+latest.period.bs},{label:c.second,value:number(latest.totals[c.keys[1]]),sublabel:'FY '+latest.period.bs}],sourceName,footerRight:'drishti.bitnepal.net/judiciary',sectionLabel:'DRISHTI | NEPAL JUDICIARY'})}catch{setError(t(judiciaryMessages['Could not export the chart. Try CSV or SVG instead.']))}
  }
  const [citationCopied,setCitationCopied]=useState(false)
  const copyCitation=async()=>{try{await navigator.clipboard.writeText(`${c.title}, ${tierLabel}, FY ${history[0].period.bs}–${latest.period.bs}. Supreme Court of Nepal annual reports, ${JUDICIARY_SOURCES.annualIndex}. Drishti, https://drishti.bitnepal.net/judiciary`);setCitationCopied(true)}catch{setError(t(judiciaryMessages["Could not copy citation."]))}}
  return <ChartModal analysis={{title:c.title,subtitle:t(judiciaryMessage(tierLabel))+' | '+t(judiciaryMessages['Cases and writs']),summary:t(judiciaryMessages['{count} fiscal years'],{count:number(history.length)})+' · '+localizeDigits(history[0].period.bs+'-'+latest.period.bs,locale),sourceName,sourceUrl:JUDICIARY_SOURCES.annualIndex,onCsv:()=>void exportFile("csv"),onImage:format=>void exportFile(format),onCopyCitation:()=>void copyCitation(),citationCopied,onClose,children:<>
        {error&&<p role="alert" className="mb-3 text-xs text-warning">{error}</p>}
        <ChartAnalysisSplit>
          <div aria-label={t(judiciaryMessages["Chart analysis visual"])} className="min-w-0 rounded-xl border border-line-light bg-elevated p-3">
            <div ref={chartRef}><HistoryChart history={history} kind={kind} active={active} onInspect={setActive} onSelect={i=>{setSelected(i);setActive(i)}}/></div>
            <div className="mt-2 rounded-md bg-sunken p-3" aria-live="polite"><DetailedTip item={history[selected]} kind={kind}/></div>
          </div>
          <div aria-label={t(judiciaryMessages["Chart analysis data"])} className="min-w-0 overflow-x-auto rounded-xl border border-line-light bg-elevated">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="p-3 text-left text-xs text-text-secondary">{t(judiciaryMessages["Official annual cases and writs ·"])}{' '}{t(judiciaryMessage(tierLabel))}</caption>
              <thead className="bg-sunken"><tr><th scope="col" className="p-2">{t(judiciaryMessages["Fiscal year"])}</th><th scope="col" className="p-2 text-right">{c.first}</th><th scope="col" className="p-2 text-right">{c.second}</th></tr></thead>
              <tbody>{history.map(({period,totals},i)=><tr key={period.bs} className={'border-t border-line-light '+(selected===i?'bg-accent-light/50':'')} onMouseEnter={()=>setSelected(i)}>
                <th scope="row" className="p-2"><button type="button" className="font-semibold" onClick={()=>setSelected(i)} aria-pressed={selected===i}>{localizeDigits(period.bs,locale)}</button><br/><a href={period.sourceUrl} target="_blank" rel="noreferrer" className="text-type-caption font-normal text-accent underline">{t(judiciaryMessages["Report p."])}{' '}{period.reportPage}{period.reportEndPage&&period.reportEndPage!==period.reportPage?'-'+period.reportEndPage:''}</a></th>
                <td className="p-2 text-right">{number(totals[c.keys[0]])}</td><td className="p-2 text-right font-semibold">{number(totals[c.keys[1]])}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </ChartAnalysisSplit>
        <p className="mt-4 text-xs text-text-secondary">{t(judiciaryMessages["Cases and writs as published. Counts across court levels represent proceedings, not unique disputes. Clearance rate is finalized / new filings."])}</p><a href={JUDICIARY_SOURCES.annualIndex} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent">{t(judiciaryMessages["Official annual reports"])}<ArrowUpRight size={13}/></a>
    </>}}/>
}

function HistoryFigure({history,kind,tierLabel}:{history:JudiciaryHistory;kind:ChartKind;tierLabel:string}){
  const { t, locale } = useLanguage()
  const number=(n:number)=>chartNumber(n,locale)
  const percent=(n:number|null)=>chartPercent(n,locale)
  const raw=labels[kind]
  const c={...raw,title:t(judiciaryMessage(raw.title)),description:t(judiciaryMessage(raw.description)),first:t(judiciaryMessage(raw.first)),second:t(judiciaryMessage(raw.second))}
  const [active,setActive]=useState<number|null>(null)
  const [opened,setOpened]=useState(false)
  const [initial,setInitial]=useState<number|null>(null)
  const open=(i:number|null)=>{setActive(null);setInitial(i);setOpened(true)}
  return <figure className="min-w-0 rounded-lg border border-line-light p-3 sm:p-4">
    <div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-semibold">{c.title}</h3><p className="mt-1 text-xs text-text-secondary">{c.description}</p></div><button type="button" onClick={()=>open(null)} aria-label={t(judiciaryMessages['Analyze {chart}'],{chart:c.title})} className="grid size-8 shrink-0 place-items-center rounded-md border border-line-light text-text-secondary hover:text-accent"><Maximize2 size={15}/></button></div>
    <div className="mt-3"><HistoryChart history={history} kind={kind} active={active} onInspect={setActive} onSelect={open}/></div>
    {opened&&<JudiciaryAnalysis history={history} kind={kind} tierLabel={tierLabel} initialIndex={initial} onClose={()=>{setOpened(false);setActive(null)}}/>}
  </figure>
}
export function JudiciaryHistoryCharts({history,tierLabel}:{history:JudiciaryHistory;tierLabel:string}){
  return <div className="grid gap-4 lg:grid-cols-2"><HistoryFigure history={history} kind="backlog" tierLabel={tierLabel}/><HistoryFigure history={history} kind="filings" tierLabel={tierLabel}/></div>
}

export function JudiciaryDispositionBar({counts,period}:{counts:Counts;period:string}){
  const { t, locale } = useLanguage()
  const number=(n:number)=>chartNumber(n,locale)
  const percent=(n:number|null)=>chartPercent(n,locale)
  const [active,setActive]=useState<number|null>(null)
  const id=useId()
  const [anchor,setAnchor]=useState<ChartTooltipAnchor|null>(null)
  const segments=[{label:t(judiciaryMessages["Finalized"]),count:counts.disposed,share:counts.disposalShare??0,color:'bg-accent'},{label:t(judiciaryMessages["Left pending"]),count:counts.pending,share:counts.workload>0?counts.pending/counts.workload*100:0,color:'bg-[#9ca7b3] dark:bg-[#677582]'}]
  return <div className="relative mt-4">
    <div role="group" aria-label={t(judiciaryMessages["Finalized and pending share of workload"])} className="flex h-6 rounded-md">
      {segments.map((segment,i)=><button type="button" key={segment.label} aria-label={segment.label+': '+number(segment.count)+' cases ('+percent(segment.share)+')'} aria-describedby={active===i?id:undefined} className={segment.color+' min-w-0 '+(i===0?'rounded-l-md':'rounded-r-md')+' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'} style={{width:segment.share+'%'}} onFocus={e=>{setAnchor(chartElementAnchor(e.currentTarget));setActive(i)}} onBlur={()=>setActive(null)} onPointerEnter={e=>{setAnchor(chartPointerAnchor(e));setActive(i)}} onPointerMove={e=>setAnchor(chartPointerAnchor(e))} onPointerLeave={()=>setActive(null)} onClick={e=>{setAnchor(e.detail?chartPointerAnchor(e):chartElementAnchor(e.currentTarget));setActive(i)}}/>)}
    </div>
    {active!==null&&anchor&&<ChartTooltip id={id} anchor={anchor}><strong className="block text-xs">{t(judiciaryMessages["FY"])}{' '}{localizeDigits(period,locale)}: {segments[active].label}</strong><p className="mt-0.5 text-type-label">{number(segments[active].count)} {t(judiciaryMessages["cases and writs ·"])}{' '}{t(judiciaryMessages['{percent} of workload'],{percent:percent(segments[active].share)})}</p></ChartTooltip>}
  </div>
}
