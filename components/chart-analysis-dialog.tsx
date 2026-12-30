'use client'

import { useEffect, useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Download, Image, Share2, Table2 } from 'lucide-react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import { useLanguage } from '@/components/language-provider'

/** The common analysis dialog frame originally used by Economy. Domain-specific
 * charts, filters and tables are passed as children; the modal behavior stays shared. */
export function ChartAnalysisDialog({titleId,onClose,onEscape,hasSidebar=false,children}:{titleId:string;onClose:()=>void;onEscape?:()=>void;hasSidebar?:boolean;children:ReactNode}){
  const dialogRef=useRef<HTMLDivElement>(null)
  useEscapeScrollLock(true,onEscape??onClose)
  useEffect(()=>{
    const trigger=document.activeElement instanceof HTMLElement || document.activeElement instanceof SVGElement ? document.activeElement:null
    dialogRef.current?.querySelector<HTMLButtonElement>('button[data-chart-close],button[aria-label="Close modal"],button[aria-label="Close chart analysis"]')?.focus()
    return()=>trigger?.focus()
  },[])
  const trap=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.key!=='Tab')return
    const items=Array.from(dialogRef.current?.querySelectorAll<HTMLElement|SVGElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex="0"]')??[]).filter(el=>el.getClientRects().length>0&&!el.closest('[inert]'))
    if(!items.length)return
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}
    else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
  }
  const dialog=<div role="presentation" onClick={onClose} style={{position:'fixed',inset:0,background:'rgba(15, 23, 42, .48)',backdropFilter:'blur(6px)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'clamp(.75rem, 3vw, 1.5rem)'}}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e=>e.stopPropagation()} onKeyDown={trap} className={`grid max-h-[92dvh] w-full overflow-hidden rounded-[20px] border border-[var(--border-light)] bg-[var(--bg)] shadow-2xl ${hasSidebar?'max-w-6xl grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_250px] sm:grid-rows-[auto_minmax(0,1fr)]':'max-w-[1000px] grid-cols-1 grid-rows-[auto_minmax(0,1fr)]'}`}>{children}</div>
  </div>
  return typeof document==='undefined'?dialog:createPortal(dialog,document.body)
}

type DataView='chart'|'table'
const defaultPill=(active:boolean):CSSProperties=>({padding:'.36rem .55rem',borderRadius:6,border:0,cursor:'pointer',fontSize: 'var(--type-caption)',fontWeight:650,background:active?'var(--bg-elevated)':'transparent',color:active?'var(--text)':'var(--text-secondary)',boxShadow:active?'var(--shadow-sm)':'none'})
export function ChartAnalysisViewTabs({view,onChange,pillStyle=defaultPill}:{view:DataView;onChange:(value:DataView)=>void;pillStyle?:(active:boolean)=>CSSProperties}){
  const { t } = useLanguage()
  return <div aria-label={t({en:'Data view',ne:'तथ्याङ्क हेर्नुहोस्'})} style={{display:'inline-flex',alignItems:'center',gap:2,padding:3,border:'1px solid var(--border-light)',borderRadius:9,background:'var(--bg-sunken)'}}>
    <button type="button" aria-pressed={view==='chart'} onClick={()=>onChange('chart')} style={{...pillStyle(view==='chart'),display:'inline-flex',alignItems:'center',gap:'.3rem'}}><Image size={12}/> {t({en:'Chart',ne:'चार्ट'})}</button>
    <button type="button" aria-pressed={view==='table'} onClick={()=>onChange('table')} style={{...pillStyle(view==='table'),display:'inline-flex',alignItems:'center',gap:'.3rem'}}><Table2 size={12}/> {t({en:'Table',ne:'तालिका'})}</button>
  </div>
}

const itemStyle:CSSProperties={display:'flex',width:'100%',alignItems:'center',gap:'.55rem',padding:'.52rem',border:0,borderRadius:7,color:'var(--text)',textAlign:'left',fontSize: 'var(--type-caption)',cursor:'pointer'}
export function ChartAnalysisExport({open,onOpenChange,summary,view,onCsv,onImage,sourceName,sourceUrl,onCopyCitation,citationCopied=false}:{open:boolean;onOpenChange:(open:boolean)=>void;summary:string;view:DataView;onCsv:()=>void;onImage:(format:'png'|'svg')=>void;sourceName:string;sourceUrl:string;onCopyCitation?:()=>void;citationCopied?:boolean}){
  const { t } = useLanguage()
  const ref=useRef<HTMLDivElement>(null)
  const id=useId()
  const latest=useRef(onOpenChange);latest.current=onOpenChange
  useEffect(()=>{
    if(!open)return
    const outside=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))latest.current(false)}
    document.addEventListener('pointerdown',outside,true)
    return()=>document.removeEventListener('pointerdown',outside,true)
  },[open])
  return <div ref={ref} style={{position:'relative'}}>
    <button type="button" aria-label={t({en:'Share and export',ne:'साझा तथा निर्यात गर्नुहोस्'})} aria-controls={id} aria-expanded={open} title={t({en:'Share and export',ne:'साझा तथा निर्यात गर्नुहोस्'})} onClick={e=>{e.stopPropagation();onOpenChange(!open)}} style={{display:'inline-flex',alignItems:'center',gap:'.35rem',padding:'.44rem .68rem',border:'1px solid var(--border-light)',borderRadius:9,background:'var(--bg-elevated)',color:'var(--text-secondary)',fontSize: 'var(--type-caption)',fontWeight:650,cursor:'pointer'}}><Share2 size={14}/><span>{t({en:'Share',ne:'साझा गर्नुहोस्'})}</span></button>
    {open&&<div id={id} role="group" aria-label={t({en:'Share and export options',ne:'साझा र निर्यात विकल्प'})} style={{position:'absolute',top:'calc(100% + .45rem)',right:0,zIndex:10,width:248,padding:'.45rem',border:'1px solid var(--border)',borderRadius:12,background:'var(--bg-elevated)',boxShadow:'var(--shadow-lg)'}}>
      <div style={{padding:'.45rem .55rem .55rem',borderBottom:'1px solid var(--border-light)',marginBottom:'.25rem'}}><strong style={{display:'block',fontSize: 'var(--type-label)',color:'var(--text)'}}>{t({en:'Share & export',ne:'साझा तथा निर्यात'})}</strong><span style={{display:'block',marginTop:'.12rem',fontSize: 'var(--type-caption)',color:'var(--text-tertiary)'}}>{summary}</span></div>
      <button className="eco-export-item" type="button" onClick={()=>{onCsv();onOpenChange(false)}} style={itemStyle}><Download size={14} style={{color:'var(--primary)'}}/>{view==='table'?t({en:'Download table (CSV)',ne:'तालिका डाउनलोड (CSV)'}):t({en:'Download data (CSV)',ne:'तथ्याङ्क डाउनलोड (CSV)'})}</button>
      {view==='chart'&&(['png','svg'] as const).map(format=><button key={format} className="eco-export-item" type="button" onClick={()=>{onImage(format);onOpenChange(false)}} style={itemStyle}><Image size={14} style={{color:'var(--primary)'}}/>{t({en:'Export chart as {format}',ne:'चार्ट {format} मा निर्यात गर्नुहोस्'},{format:format.toUpperCase()})}</button>)}
      {onCopyCitation&&<button className="eco-export-item" type="button" onClick={onCopyCitation} style={itemStyle}>{citationCopied?<Check size={14} style={{color:'var(--primary)'}}/>:<Copy size={14} style={{color:'var(--primary)'}}/>}{citationCopied?t({en:'Citation copied',ne:'उद्धरण प्रतिलिपि गरियो'}):t({en:'Copy citation',ne:'उद्धरण प्रतिलिपि गर्नुहोस्'})}</button>}
      <div style={{margin:'.25rem .55rem .3rem',paddingTop:'.42rem',borderTop:'1px solid var(--border-light)',fontSize: 'var(--type-caption)',color:'var(--text-tertiary)',lineHeight:1.45}}>{t({en:'Source:',ne:'स्रोत:'})} <a href={sourceUrl} target="_blank" rel="noreferrer" style={{color:'var(--primary)',fontWeight:600}}>{sourceName}</a></div>
    </div>}
  </div>
}

/** Population analysis uses chart and table side by side; stack when the panel cannot fit two columns. */
export function ChartAnalysisSplit({children}:{children:ReactNode}){
  return <div data-chart-analysis-split className="grid min-w-0 items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">{children}</div>
}
