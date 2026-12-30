'use client'

import { useLanguage } from '@/components/language-provider'
import { calendarMessages, calendarMessage } from '@/lib/calendar-messages'
import { localizeDigits, translate, type Locale } from '@/lib/i18n'
import { holidays as gazetteHolidays } from '@lacspace/nepal-holidays'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import NepaliDate from 'nepali-date-converter'
import {
  bsToday, bsMonthGrid, bsMonthAdRange, nextFiscalMilestones,
  BS_MONTHS_EN, BS_MONTHS_NE, BS_WEEKDAYS_SHORT,
} from '@/lib/calendar'
import { yearHolidays } from '@/lib/holidays'
import { fetchUpcomingIpos } from '@/lib/nepse'
import { parseIpoEvents, bsToAd, daysUntil } from '@/lib/ipo-events'

type CalKind = 'festival' | 'holiday' | 'fiscal' | 'ipo_open' | 'ipo_close'

type CalEvent = {
  key: string
  date: Date
  kind: CalKind
  title: string
  titleNe?: string
  sub: string
  subNe?: string
  tranche?: string
}

const KIND = {
  festival: { dot: '#f59e0b', label: 'Festival' },
  holiday: { dot: '#dc2626', label: 'Public holiday' },
  fiscal: { dot: '#8b5cf6', label: 'Fiscal' },
  ipo_open: { dot: '#0ea5e9', label: 'IPO opens' },
  ipo_close: { dot: '#f43f5e', label: 'IPO closes' },
} as const

const adKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

function bsToAdDate(y: number, m: number, d: number): Date | null {
  try {
    return new NepaliDate(y, m, d).toJsDate()
  } catch {
    return null
  }
}

function adToBsParts(ad: Date): { y: number; m: number } | null {
  try {
    const n = new NepaliDate(ad)
    return { y: n.getYear(), m: n.getMonth() }
  } catch {
    return null
  }
}

// Calendar cells use local civil dates. Format only these existing dates; do not
// reinterpret them in another timezone or convert a Gregorian date to BS by text.
const AD_MONTHS_NE = ['जनवरी','फेब्रुअरी','मार्च','अप्रिल','मे','जुन','जुलाई','अगस्ट','सेप्टेम्बर','अक्टोबर','नोभेम्बर','डिसेम्बर']
const AD_MONTHS_SHORT_NE = ['जन','फेब','मार्च','अप्रि','मे','जुन','जुला','अग','सेप्ट','अक्टो','नोभे','डिसे']
const WEEKDAYS_NE = ['आइतबार','सोमबार','मङ्गलबार','बुधबार','बिहीबार','शुक्रबार','शनिबार']
function civilDate(d:Date, locale:Locale, options:Intl.DateTimeFormatOptions, enLocale='en-GB'):string {
  if (locale === 'en') return d.toLocaleDateString(enLocale,options)
  const parts:string[]=[]
  if(options.weekday)parts.push(WEEKDAYS_NE[d.getDay()])
  if(options.day)parts.push(localizeDigits(d.getDate(),locale))
  if(options.month)parts.push((options.month==='short'?AD_MONTHS_SHORT_NE:AD_MONTHS_NE)[d.getMonth()])
  if(options.year)parts.push(localizeDigits(d.getFullYear(),locale))
  return parts.join(' ')
}
function bsDisplay(y:number,m:number,d:number|undefined,locale:Locale,includeYear=true):string {
  if (locale==='ne') return [BS_MONTHS_NE[m],d==null?'':localizeDigits(d,locale),includeYear?localizeDigits(y,locale):''].filter(Boolean).join(' ')
  return BS_MONTHS_EN[m]+(d==null?'':' '+d)+(includeYear?(d==null?' ':', ')+y:'')
}
function localBsRange(y:number,m:number,locale:Locale):string {
  if(locale==='en')return bsMonthAdRange(y,m)
  try {
    const start=new NepaliDate(y,m,1).toJsDate()
    let end=start
    for(let d=2;d<=33;d++) {
      try { const n=new NepaliDate(y,m,d); if(n.getMonth()!==m)break; end=n.toJsDate() } catch { break }
    }
    return civilDate(start,locale,{day:'numeric',month:'short'})+' – '+civilDate(end,locale,{day:'numeric',month:'short',year:'numeric'})
  } catch {return ''}
}

export default function CalendarPage() {
  const {t,locale}=useLanguage()
  const eventTitle=(event:{title:string;titleNe?:string})=>locale==='ne'?(event.titleNe||event.title):event.title
  const eventSub=(event:{sub:string;subNe?:string})=>locale==='ne'?(event.subNe||event.sub):event.sub
  const calLabel=(label:string)=>t(calendarMessage(label))
  const now = useMemo(() => new Date(), [])
  const bsNow = useMemo(() => bsToday(), [])
  const [view, setView] = useState<'ad' | 'bs'>('bs')
  const [adCursor, setAdCursor] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [bsCursor, setBsCursor] = useState({ y: bsNow.y, m: bsNow.m })
  const [selected, setSelected] = useState<Date>(now)
  const [panel, setPanel] = useState<'day' | 'upcoming'>('day')
  const [likes, setLikes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('drishti-likes')
      const arr = raw ? JSON.parse(raw) : []
      return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : []
    } catch {
      return []
    }
  })

  const toggleLike = (id: string) => {
    setLikes(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      try {
        localStorage.setItem('drishti-likes', JSON.stringify(next))
      } catch {
        // private mode - likes last for the session
      }
      return next
    })
  }
  const [ipoRaw, setIpoRaw] = useState<Awaited<ReturnType<typeof fetchUpcomingIpos>>>([])

  // Gazette years are synchronous package data (currently only 2083 exists -
  // other years resolve to [] instead of guessing).
  const festivals = useMemo(() => {
    const years = new Set<number>([bsNow.y, bsCursor.y])
    if (view === 'ad') {
      const p0 = adToBsParts(new Date(adCursor.y, adCursor.m, 1))
      const p1 = adToBsParts(new Date(adCursor.y, adCursor.m + 1, 0))
      if (p0) years.add(p0.y)
      if (p1) years.add(p1.y)
    }
    return [...years].flatMap(y => yearHolidays(y))
  }, [view, adCursor, bsCursor, bsNow])

  useEffect(() => {
    let cancelled = false
    fetchUpcomingIpos().then(list => { if (!cancelled) setIpoRaw(list) }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  const milestones = useMemo(() => nextFiscalMilestones(6), [])

  const events = useMemo(() => {
    const map = new Map<string, CalEvent[]>()
    const push = (date: Date | null, kind: CalKind, title: string, sub: string, tranche = '', titleNe?: string, subNe?: string) => {
      if (!date) return
      const key = adKey(date)
      const list = map.get(key) ?? []
      list.push({ key: `${kind}-${title}-${tranche}-${key}`, date, kind, title, sub, tranche, titleNe, subNe })
      map.set(key, list)
    }
    const order: Record<CalKind, number> = { holiday: 0, festival: 1, fiscal: 2, ipo_close: 3, ipo_open: 4 }
    const gazetteNames=new Map<string,string>()
    for(const year of new Set(festivals.map(f=>f.bsY))){
      try { for(const holiday of gazetteHolidays(year)) gazetteNames.set(year+'|'+holiday.name.en, holiday.name.ne) } catch {}
    }
    const ne=(key:string,values?:Record<string,string|number>)=>translate(calendarMessage(key),'ne',values)
    for (const f of festivals) {
      const kind: CalKind = f.kind === 'public-holiday' ? 'holiday' : 'festival'
      const sub = f.kind === 'public-holiday'
        ? `Public holiday · ${f.scope}`
        : `Observance · ${f.scope}`
      push(f.ad, kind, f.nameEn, `${sub} · ${BS_MONTHS_EN[f.bsM]} ${f.bsD}, ${f.bsY} BS`, '', gazetteNames.get(f.bsY+'|'+f.nameEn), `${ne(f.kind==='public-holiday'?'Public holiday':'Observance')} · ${ne(f.scope)} · ${bsDisplay(f.bsY,f.bsM,f.bsD,'ne')} वि.सं.`)
    }
    for (const ms of milestones) {
      const ad = bsToAd(ms.bsY, ms.bsM, ms.bsD)
      push(ad, 'fiscal', ms.label, ms.detail, '', ne(ms.label), ne(ms.detail))
    }
    for (const e of parseIpoEvents(ipoRaw)) {
      push(bsToAd(e.open.y, e.open.m, e.open.d), 'ipo_open', `${e.company} opens`, `${e.units} units`, e.tranche, ne('{company} opens',{company:e.company}), ne('{count} units',{count:localizeDigits(e.units,'ne')}))
      push(bsToAd(e.close.y, e.close.m, e.close.d), 'ipo_close', `${e.company} closes`, `${e.units} units`, e.tranche, ne('{company} closes',{company:e.company}), ne('{count} units',{count:localizeDigits(e.units,'ne')}))
    }
    for (const list of map.values()) list.sort((a, b) => (order[a.kind] ?? 99) - (order[b.kind] ?? 99))
    return map
  }, [festivals, milestones, ipoRaw])

  const eventsOf = (key: string) => events.get(key) ?? []
  const todayKey = adKey(now)
  const selectedKey = adKey(selected)
  const selectedEvents = eventsOf(selectedKey)

  type Ranged = { key: string; title: string; titleNe?: string; kind: CalKind; tranche: string; sub: string; start: Date; end: Date; days: number }

  const upcoming = useMemo(() => {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    // Group by identity first, so an interleaved different event mid-range
    // can never split one holiday into two cards.
    const groups = new Map<string, { title: string; titleNe?: string; kind: CalKind; tranche: string; dates: Date[] }>()
    for (const list of events.values()) for (const e of list) {
      if (e.date.getTime() < start) continue
      const gk = `${e.kind}|${e.title}|${e.tranche ?? ''}`
      if (!groups.has(gk)) groups.set(gk, { title: e.title, titleNe:e.titleNe, kind: e.kind, tranche: e.tranche ?? '', dates: [] })
      const g = groups.get(gk)!
      if (!g.dates.some(d => adKey(d) === adKey(e.date))) g.dates.push(e.date)
    }
    const out: Ranged[] = []
    for (const g of groups.values()) {
      g.dates.sort((a, b) => a.getTime() - b.getTime())
      let run: Date[] = []
      const flush = () => {
        if (!run.length) return
        const s = run[0]
        const e = run[run.length - 1]
        const bs = (d: Date) => {
          try {
            const n = new NepaliDate(d)
            return bsDisplay(n.getYear(),n.getMonth(),n.getDate(),locale,false)
          } catch {
            return civilDate(d,locale,{day:'numeric',month:'short'})
          }
        }
        out.push({
          key: `${g.kind}-${g.title}-${g.tranche}-${adKey(s)}`,
          title: g.title, titleNe:g.titleNe,
          kind: g.kind,
          tranche: g.tranche,
          sub: run.length > 1 ? `${bs(s)} – ${bs(e)}` : bs(s),
          start: s,
          end: e,
          days: run.length,
        })
        run = []
      }
      for (const d of g.dates) {
        const prev = run[run.length - 1]
        const next = prev ? new Date(prev) : null
        if (next) next.setDate(next.getDate() + 1)
        if (prev && next && adKey(next) === adKey(d)) run.push(d)
        else {
          flush()
          run = [d]
        }
      }
      flush()
    }
    return out.sort((a, b) => a.start.getTime() - b.start.getTime()).slice(0, 6)
  }, [events, now, locale])

  // BS cells (primary BS + secondary AD).
  const bsCells = useMemo(() => {
    const weeks = bsMonthGrid(bsCursor.y, bsCursor.m)
    return weeks.flat().map(d => {
      const inMonth = d.inMonth
      return {
        key: inMonth ? adKey(d.ad) : `x-${d.ad.getTime()}`,
        primary: d.bsD || d.ad.getDate(),
        secondary: inMonth ? civilDate(d.ad,locale,{month:'short',day:'numeric'},'en-US') : null,
        inMonth,
        date: d.ad,
        weekend: d.weekend,
        nepseOpen: d.nepseOpen,
        isToday: d.isToday,
      }
    })
  }, [bsCursor,locale])

  // AD cells (primary AD + secondary BS).
  const adCells = useMemo(() => {
    const first = new Date(adCursor.y, adCursor.m, 1)
    const startOffset = first.getDay()
    const daysInMonth = new Date(adCursor.y, adCursor.m + 1, 0).getDate()
    const total = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const cells = []
    for (let i = 0; i < total; i++) {
      const date = new Date(adCursor.y, adCursor.m, 1 - startOffset + i)
      let secondary: string | null = null
      try {
        const n = new NepaliDate(date)
        secondary = locale==='ne'?`${localizeDigits(n.getDate(),locale)} ${BS_MONTHS_NE[n.getMonth()]}`:`${n.getDate()} ${BS_MONTHS_EN[n.getMonth()].slice(0, 3)}`
      } catch {
        secondary = null
      }
      cells.push({
        key: adKey(date),
        primary: date.getDate(),
        secondary,
        inMonth: date.getMonth() === adCursor.m,
        date,
        weekend: date.getDay() === 6 || date.getDay() === 0,
        nepseOpen: date.getDay() >= 1 && date.getDay() <= 5,
        isToday: adKey(date) === todayKey,
      })
    }
    return cells
  }, [adCursor, todayKey,locale])

  const cells = view === 'ad' ? adCells : bsCells
  const title = view === 'ad'
    ? civilDate(new Date(adCursor.y,adCursor.m,1),locale,{month:'long',year:'numeric'})
    : bsDisplay(bsCursor.y,bsCursor.m,undefined,locale)
  const titleNe = view === 'bs' ? bsDisplay(bsCursor.y,bsCursor.m,undefined,'ne') : null
  const sub = view === 'bs' ? localBsRange(bsCursor.y,bsCursor.m,locale) : ''

  const step = (dir: 1 | -1) => {
    if (view === 'ad') {
      const d = new Date(adCursor.y, adCursor.m + dir, 1)
      setAdCursor({ y: d.getFullYear(), m: d.getMonth() })
    } else {
      const m = bsCursor.m + dir
      if (m < 0) setBsCursor({ y: bsCursor.y - 1, m: 11 })
      else if (m > 11) setBsCursor({ y: bsCursor.y + 1, m: 0 })
      else setBsCursor({ y: bsCursor.y, m })
    }
  }

  const goToday = () => {
    setPanel('day')
    setAdCursor({ y: now.getFullYear(), m: now.getMonth() })
    setBsCursor({ y: bsNow.y, m: bsNow.m })
    setSelected(new Date())
  }

  const jumpToDate = (date: Date) => {
    setSelected(date)
    setPanel('day')
    setAdCursor({ y: date.getFullYear(), m: date.getMonth() })
    const p = adToBsParts(date)
    if (p) setBsCursor({ y: p.y, m: p.m })
  }

  return (
    <div className="content-wrap min-w-0 max-sm:!px-[clamp(4px,calc(5vw_-_12px),10px)]" data-calendar-locale={locale}>
      <p style={{ margin: '0 0 .5rem' }}>
        <Link href="/" className="text-button"><ArrowLeft size={14} /> {t(calendarMessages["Back home"])}</Link>
      </p>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 500, letterSpacing: '-.04em', margin: '0 0 .75rem', lineHeight: 1.05 }}>
        {t(calendarMessages["Nepal public calendar"])}
      </h1>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label={t(calendarMessages["Calendar system"])} className="flex items-center gap-1 rounded-[20px] border border-line-light bg-card p-1 max-[400px]:w-full max-[400px]:justify-center">
          {(['ad', 'bs'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className="min-h-11 flex-1 whitespace-nowrap sm:min-h-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              style={{
                padding: '.35rem .85rem', borderRadius: 16, fontSize: 'var(--type-label)', fontWeight: 700, cursor: 'pointer',
                background: view === v ? 'var(--primary)' : 'transparent',
                color: view === v ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {v === 'ad' ? t(calendarMessages['AD']) : t(calendarMessages['BS (Nepali)'])}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center justify-center gap-1.5 max-[400px]:ml-0 max-[400px]:w-full">
          <button onClick={() => step(-1)} aria-label={t(calendarMessages["Previous month"])} className="outline-button !flex min-h-11 min-w-11 items-center justify-center sm:min-h-9 sm:min-w-9" style={{ padding: '.45rem .6rem' }}>
            <ArrowLeft size={15} />
          </button>
          <button onClick={goToday} aria-label={t(calendarMessages["Jump to today"])} className="min-h-11 flex-1 justify-center sm:min-h-9 max-[400px]:max-w-40" style={{ padding: '.45rem .9rem', fontSize: 'var(--type-label)', fontWeight: 800, borderRadius: 20, background: 'var(--primary)', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '.3rem' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', display: 'inline-block' }} /> {t(calendarMessages["Today"])}
          </button>
          <button onClick={() => step(1)} aria-label={t(calendarMessages["Next month"])} className="outline-button !flex min-h-11 min-w-11 items-center justify-center sm:min-h-9 sm:min-w-9" style={{ padding: '.45rem .6rem' }}>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      <div>
        <h2 aria-live="polite" className="flex flex-wrap items-baseline gap-x-2 gap-y-1" style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--type-title-sm)', fontWeight: 500, margin: 0 }}>
          {title}
          {titleNe && <span style={{ fontSize: 'var(--type-support)', fontWeight: 400 }} className="text-tertiary">{titleNe}</span>}
        </h2>
        {sub && <p className="muted" style={{ margin: '.15rem 0 0', fontSize: 'var(--type-label)' }}>{sub}</p>}
      </div>

      <div className="mt-3 grid min-w-0 grid-cols-1 items-start gap-3 min-[901px]:grid-cols-[minmax(0,1.55fr)_minmax(290px,.9fr)]">
        <div className="contents min-[901px]:block min-[901px]:min-w-0">
          <div data-calendar-grid className="order-1 min-w-0 overflow-hidden rounded-lg border border-line-light bg-card">
            <div className="grid grid-cols-7 border-b border-line-light bg-sunken">
              {BS_WEEKDAYS_SHORT.map((d,index) => (
                <p key={d} title={locale==='ne'?WEEKDAYS_NE[index]:undefined} aria-label={locale==='ne'?WEEKDAYS_NE[index]:undefined} className={`m-0 py-2 text-center text-type-precise-0p6rem font-bold uppercase sm:tracking-wider ${d === 'Sat' || d === 'Sun' ? 'text-danger' : 'text-tertiary'}`}>
                  {calLabel(d)}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {cells.map(c => {
                const evs = eventsOf(c.key)
                const shown = evs.slice(0, 3)
                const extra = evs.length - shown.length
                const isSel = c.key === selectedKey
                const isToday = c.key === todayKey
                const isHoliday = c.weekend || evs.some(e => e.kind === 'holiday')
                return (
                  <button
                    key={c.key}
                    onClick={() => jumpToDate(c.date)}
                    aria-label={civilDate(c.date,locale,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(view==='bs'&&c.inMonth?' · '+bsDisplay(bsCursor.y,bsCursor.m,c.primary,locale)+' '+calLabel('BS'):'')+(isHoliday?' · '+calLabel('Holiday'):'')+(evs.length?' · '+t(calendarMessages[evs.length===1?'{count} event':'{count} events'],{count:localizeDigits(evs.length,locale)}):'')}
                    aria-current={isToday ? 'date' : undefined}
                    aria-pressed={isSel}
                    title={isHoliday ? t(calendarMessages["Public holiday - offices closed"]) : undefined}
                    className="min-w-0 min-h-[72px] cursor-pointer flex flex-col items-center gap-0.5 px-0.5 py-1 text-center sm:min-h-[76px] min-[901px]:min-h-[62px] min-[901px]:items-stretch min-[901px]:p-1 min-[901px]:text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                    style={{
                      borderBottom: '1px solid var(--border-light)', borderRight: '1px solid var(--border-light)',
                      background: isToday
                        ? 'var(--primary)'
                        : isSel
                          ? 'var(--primary-50)'
                          : isHoliday && c.inMonth
                            ? 'var(--danger-light)'
                            : c.inMonth ? 'transparent' : 'var(--bg-sunken)',
                      opacity: c.inMonth ? 1 : 0.5,
                    }}
                  >
                    <span className="flex w-full min-w-0 flex-col items-center justify-between gap-px min-[901px]:flex-row">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full text-type-precise-0p82rem font-bold min-[901px]:text-type-precise-0p72rem" style={{
                        background: isToday ? 'rgba(255,255,255,.25)' : 'transparent',
                        color: isToday ? '#fff' : isSel ? 'var(--primary)' : isHoliday && c.inMonth ? 'var(--danger)' : 'var(--text)',
                      }}>
                        {c.primary ? localizeDigits(c.primary,locale) : ''}
                      </span>
                      {c.secondary && (
                        <span className="max-w-full truncate text-type-precise-0p59rem leading-none min-[901px]:text-type-precise-0p6rem" style={{ color: isToday ? "rgba(255,255,255,.88)" : "var(--text-tertiary)" }}>{c.secondary}</span>
                      )}
                    </span>
                    {shown.length > 0 && (
                      <span className="flex min-w-0 items-center justify-center gap-0.5 pt-1 min-[901px]:flex-wrap min-[901px]:justify-start min-[901px]:gap-[3px] min-[901px]:px-0.5 min-[901px]:pt-0">
                        {shown.map(e => (
                          <span key={e.key} title={`${eventTitle(e)} · ${eventSub(e)}`} className="size-[6px] shrink-0 rounded-full min-[901px]:size-2" style={{ background: KIND[e.kind].dot }} />
                        ))}
                        {extra > 0 && <span className="text-type-precise-0p5rem font-bold leading-none min-[901px]:text-type-precise-0p6rem" style={{ color: isToday ? "#fff" : "var(--text-tertiary)" }}>+{localizeDigits(extra,locale)}</span>}
                      </span>
                    )}
                    {isHoliday && c.inMonth && !isToday && (
                      <span className="hidden truncate px-0.5 text-type-precise-0p56rem font-extrabold uppercase tracking-wider text-danger min-[901px]:block">
                        {t(calendarMessages["Holiday"])}{' '}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="order-3 rounded-lg border border-line-light bg-card p-3 min-[901px]:mt-3 min-[901px]:px-4">
            <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-2">
              <div>
                <p style={{ margin: 0, fontSize: 'var(--type-caption)', fontWeight: 700 }}>{t(calendarMessages["Festivals & holidays"])}</p>
                <p style={{ margin: '.3rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }} className="text-secondary">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#dc2626', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["Public holiday"])}</strong> {t(calendarMessages["- offices closed, official notice"])}{' '}</p>
                <p style={{ margin: '.25rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }} className="text-secondary">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["Festival"])}</strong> {t(calendarMessages["- Dashain, Tihar, Teej and daily observances"])}{' '}</p>
                <p style={{ margin: '.25rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }} className="text-secondary">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--danger)', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["Sat–Sun weekend"])}</strong> {t(calendarMessages["- weekly public holiday, market closed"])}{' '}</p>
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 'var(--type-caption)', fontWeight: 700 }}>{t(calendarMessages["Money dates"])}</p>
                <p style={{ margin: '.3rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }} className="text-secondary">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["Fiscal"])}</strong> {t(calendarMessages["- quarter ends, new year budgets"])}{' '}</p>
                <p style={{ margin: '.25rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.6 }} className="text-secondary">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#0ea5e9', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["IPO opens"])}</strong> · <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#f43f5e', marginRight: '.3rem' }} />
                  <strong>{t(calendarMessages["closes"])}</strong> {t(calendarMessages["- subscription windows"])}{' '}</p>
              </div>
            </div>
            <p style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">
                {t(calendarMessages["Tap any day for details ·"])}{' '}{view === 'ad' ? t(calendarMessages["BS date under each AD day"]) : t(calendarMessages["AD date under each BS day"])} {t(calendarMessages["· Mon–Fri are NEPSE trading days"])}{' '}</p>
          </div>
        </div>

        <div className="order-2 min-w-0">
          <div role="group" aria-label={t(calendarMessages["Calendar details"])} className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-line-light bg-sunken p-1 min-[901px]:hidden">
            <button type="button" aria-pressed={panel === 'day'} aria-controls="calendar-day-panel" onClick={() => setPanel('day')} className={`min-h-11 rounded-lg px-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-primary ${panel === 'day' ? 'bg-card text-primary shadow-sm' : 'text-secondary'}`}>{t(calendarMessages["Selected day"])}</button>
            <button type="button" aria-pressed={panel === 'upcoming'} aria-controls="calendar-upcoming-panel" onClick={() => setPanel('upcoming')} className={`min-h-11 rounded-lg px-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-primary ${panel === 'upcoming' ? 'bg-card text-primary shadow-sm' : 'text-secondary'}`}>{t(calendarMessages["Upcoming"])}</button>
          </div>
          <div className="grid min-w-0 gap-[.8rem]">
            <section id="calendar-day-panel" aria-label={t(calendarMessages["Selected day details"])} className={`min-w-0 ${panel === 'day' ? 'block' : 'hidden'} min-[901px]:block`}>
              <div style={{ padding: '.9rem 1rem', marginBottom: '.55rem', background: 'var(--primary)', color: '#fff' }} className="rounded-lg">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.5rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 'var(--type-caption)', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', opacity: .75 }}>
                      {civilDate(selected,locale,{weekday:'long'})}
                    </p>
                    <strong style={{ display: 'block', fontSize: 'var(--type-title-sm)', letterSpacing: '-.02em', marginTop: '.1rem' }}>
                      {(() => {
                        try {
                          const n = new NepaliDate(selected)
                          return bsDisplay(n.getYear(),n.getMonth(),n.getDate(),locale)
                        } catch {
                          return ''
                        }
                      })()}
                    </strong>
                    <span style={{ display: 'block', fontSize: 'var(--type-caption)', marginTop: '.15rem', opacity: .8 }}>
                      {civilDate(selected,locale,{day:'numeric',month:'short',year:'numeric'})} {t(calendarMessages['AD'])}
                    </span>
                  </div>
                  <button
                    onClick={() => toggleLike(`day:${adKey(selected)}`)}
                    aria-label={likes.includes(`day:${adKey(selected)}`) ? t(calendarMessages["Unmark day"]) : t(calendarMessages["Mark day"])}
                    title={likes.includes(`day:${adKey(selected)}`) ? t(calendarMessages["Day marked"]) : t(calendarMessages["Mark this day"])}
                    aria-pressed={likes.includes(`day:${adKey(selected)}`)}
                    className="grid size-11 shrink-0 place-items-center rounded-full sm:size-9"
                    style={{ background: likes.includes(`day:${adKey(selected)}`) ? '#fff' : 'rgba(255,255,255,.22)' }}
                  >
                    <Heart size={15} fill={likes.includes(`day:${adKey(selected)}`) ? 'var(--danger)' : 'none'} style={{ color: likes.includes(`day:${adKey(selected)}`) ? 'var(--danger)' : '#fff' }} />
                  </button>
                </div>
                <span style={{ display: 'inline-block', marginTop: '.5rem', fontSize: 'var(--type-caption)', fontWeight: 700, padding: '.15rem .55rem', borderRadius: 12, background: 'rgba(255,255,255,.22)' }}>
                  {selected.getDay() === 6 || selected.getDay() === 0 ? t(calendarMessages["Weekend · closed"]) : selectedEvents.some(e => e.kind === 'holiday') ? t(calendarMessages["Public holiday"]) : t(calendarMessages["Trading day · NEPSE open 11–3"])}
                </span>
              </div>
              {selectedEvents.length === 0 ? (
                <p style={{ padding: '.9rem 1rem', fontSize: 'var(--type-label)' }} className="bg-card border border-line-light rounded-lg text-tertiary">
                  {t(calendarMessages["No events - a quiet day."])}{' '}</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                  {selectedEvents.map(e => {
                    const liked = likes.includes(e.key)
                    return (
                      <li
                        key={e.key}
                        style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.6rem .7rem .6rem .55rem', borderLeft: `3px solid ${KIND[e.kind].dot}` }}
                        className="bg-card border border-line-light rounded-lg"
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }}>
                          <strong className="break-words text-type-support leading-snug min-[901px]:text-type-label">{eventTitle(e)}</strong>
                          <span style={{ fontSize: 'var(--type-caption)', fontWeight: 700, padding: '.1rem .45rem', borderRadius: 10, background: `${KIND[e.kind].dot}22`, color: KIND[e.kind].dot }}>
                            {calLabel(KIND[e.kind].label)}
                          </span>
                          {e.tranche && (
                            <span style={{ fontSize: 'var(--type-caption)', fontWeight: 700, padding: '.1rem .45rem', borderRadius: 10 }} className="bg-sunken text-secondary">
                              {calLabel(e.tranche)}
                            </span>
                          )}
                          </span>
                          <span style={{ display: 'block', fontSize: 'var(--type-caption)', marginTop: '.1rem' }} className="text-tertiary">{eventSub(e)}</span>
                        </span>
                        <button
                          onClick={() => toggleLike(e.key)}
                          aria-label={liked ? t(calendarMessages["Unsave"]) : t(calendarMessages["Save"])}
                          title={liked ? t(calendarMessages["Saved"]) : t(calendarMessages["Save for later"])}
                          aria-pressed={liked}
                          className="grid size-11 shrink-0 place-items-center rounded-full sm:size-9"
                          style={{ background: liked ? 'var(--danger-light)' : 'var(--bg-sunken)' }}
                        >
                          <Heart size={14} fill={liked ? 'var(--danger)' : 'none'} style={{ color: liked ? 'var(--danger)' : 'var(--text-tertiary)' }} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section id="calendar-upcoming-panel" aria-label={t(calendarMessages["Upcoming events"])} className={`min-w-0 ${panel === 'upcoming' ? 'block' : 'hidden'} min-[901px]:block`}>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--type-body)', fontWeight: 500, margin: '0 0 .5rem' }}>{t(calendarMessages["Upcoming"])}</h3>
              {upcoming.length === 0 ? (
                <p style={{ padding: '.9rem 1rem', fontSize: 'var(--type-label)' }} className="bg-card border border-line-light rounded-lg text-tertiary">
                  {t(calendarMessages["Nothing on the books ahead."])}{' '}</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                  {upcoming.map(e => {
                    const liked = likes.includes(e.key)
                    const sameDay = adKey(e.start) === adKey(e.end)
                    const n = Math.round((new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000)
                    return (
                      <li key={e.key} style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .65rem' }} className="bg-card border border-line-light rounded-lg">
                        <button
                          onClick={() => jumpToDate(e.start)}
                          className="flex min-h-11 w-14 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg bg-sunken p-1 text-center"
                          aria-label={t(calendarMessages['Jump to {title}'],{title:eventTitle(e)})}
                        >
                          <strong style={{ fontSize: 'var(--type-copy)', lineHeight: 1 }}>{localizeDigits(e.start.getDate(),locale)}</strong>
                          <span style={{ fontSize: 'var(--type-micro)', fontWeight: 700, textTransform: 'uppercase' }} className="text-tertiary max-w-full break-words leading-tight">
                            {sameDay
                              ? civilDate(e.start,locale,{month:'short'})
                              : `${civilDate(e.start,locale,{day:'numeric',month:'short'})}–${civilDate(e.end,locale,{day:'numeric',month:'short'})}`}
                          </span>
                          {e.days > 1 && (
                            <span style={{ fontSize: 'var(--type-micro)', fontWeight: 700, marginTop: '.1rem' }} className="text-primary">{t(calendarMessages['{count} days'],{count:localizeDigits(e.days,locale)})}</span>
                          )}
                        </button>
                        <button onClick={() => jumpToDate(e.start)} className="min-h-11 min-w-0 flex-1 cursor-pointer text-left">
                          <strong className="block break-words text-type-support leading-snug min-[901px]:text-type-label">
                            {eventTitle(e)}{e.tranche ? ` · ${calLabel(e.tranche)}` : ''}
                          </strong>
                          <span style={{ display: 'block', fontSize: 'var(--type-caption)', marginTop: '.1rem' }} className="text-tertiary">
                            {e.sub}
                          </span>
                          <span style={{ display: 'inline-block', marginTop: '.25rem', fontSize: 'var(--type-caption)', fontWeight: 700, padding: '.15rem .5rem', borderRadius: 10, background: `${KIND[e.kind].dot}22`, color: KIND[e.kind].dot }}>
                            {calLabel(KIND[e.kind].label)} · {n <= 0 ? (n === 0 ? t(calendarMessages["today"]) : t(calendarMessages["ongoing"])) : t(calendarMessages['in {count}d'],{count:localizeDigits(n,locale)})}
                          </span>
                        </button>
                        <button
                          onClick={() => toggleLike(e.key)}
                          aria-label={liked ? t(calendarMessages["Unsave"]) : t(calendarMessages["Save"])}
                          title={liked ? t(calendarMessages["Saved"]) : t(calendarMessages["Save for later"])}
                          aria-pressed={liked}
                          className="grid size-11 shrink-0 place-items-center rounded-full sm:size-9"
                          style={{ background: liked ? 'var(--danger-light)' : 'var(--bg-sunken)' }}
                        >
                          <Heart size={14} fill={liked ? 'var(--danger)' : 'none'} style={{ color: liked ? 'var(--danger)' : 'var(--text-tertiary)' }} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>

    </div>
  )
}
