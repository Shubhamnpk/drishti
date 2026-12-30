'use client'

import { contentLabel, useContentLanguage } from '@/components/content-language'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Link2, List, Search, X, ZoomIn, ZoomOut } from 'lucide-react'
import { localizeDigits, type Locale } from '@/lib/i18n'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFWorker, RenderTask, TextLayer } from 'pdfjs-dist'
import { CONSTITUTION_PDF } from '@/lib/constitution'
import styles from './constitution-reader.module.css'

type Provision = {
  id: string
  title: string
  page: number
  top: number
  endPage: number
  bottom: number
  part?: number
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
const control = `inline-grid size-9 shrink-0 place-items-center rounded-md text-text-secondary enabled:hover:bg-bg-sunken enabled:hover:text-text disabled:opacity-35 ${focus}`

function provisionLabel(id: string, locale: Locale = 'en') {
  const english = id[0].toUpperCase() + id.slice(1).replace('-', ' ')
  if (locale === 'en') return english
  const [kind, number] = english.split(' ')
  return contentLabel(kind, locale) + (number ? ' ' + localizeDigits(number, locale) : '')
}

function searchTerms(query: string) {
  return query.toLowerCase().replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x0966))
    .replace(/धारा/g, 'article').replace(/भाग/g, 'part').replace(/अनुसूची/g, 'schedule')
    .match(/[\p{L}\p{N}]+/gu) ?? []
}

export function ConstitutionReader({ entries, pageCount }: { entries: Provision[]; pageCount: number }) {
  const { contentT, locale, t } = useContentLanguage()
  const [selection, setSelection] = useState({ provision: entries[0], page: entries[0].page })
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [copyFeedback, setCopyFeedback] = useState<{ id: string; success: boolean } | null>(null)
  const panel = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const { provision, page } = selection
  const part = provision.part ? entries.find(entry => entry.id === `part-${provision.part}`) : null
  const copyStatus = copyFeedback?.id === provision.id ? copyFeedback : null

  function selectProvision(entry: Provision) {
    setSelection({ provision: entry, page: entry.page })
    setCopyFeedback(null)
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => {
        panel.current?.scrollIntoView({ block: 'start' })
        title.current?.focus({ preventScroll: true })
      })
    }
  }

  async function copyLink() {
    const url = new URL(window.location.href)
    url.hash = provision.id
    try {
      await navigator.clipboard.writeText(url.toString())
      setCopyFeedback({ id: provision.id, success: true })
    } catch {
      setCopyFeedback({ id: provision.id, success: false })
    }
  }

  useEffect(() => {
    function selectFromHash() {
      const target = entries.find(entry => `#${entry.id}` === window.location.hash) ?? entries[0]
      setSelection({ provision: target, page: target.page })
    }
    selectFromHash()
    window.addEventListener('hashchange', selectFromHash)
    return () => window.removeEventListener('hashchange', selectFromHash)
  }, [entries])

  useEffect(() => {
    let disposed = false
    let worker: Worker | undefined
    let pdfWorker: PDFWorker | undefined
    let task: PDFDocumentLoadingTask | undefined

    async function load() {
      try {
        const { getDocument, PDFWorker } = await import('pdfjs-dist')
        if (disposed) return
        worker = new Worker(new URL('./constitution-pdf-worker.mjs', import.meta.url), { type: 'module' })
        worker.addEventListener('error', () => { if (!disposed) setError(true) })
        pdfWorker = PDFWorker.create({ port: worker })
        task = getDocument({ url: CONSTITUTION_PDF, worker: pdfWorker })
        const document = await task.promise
        if (!disposed) setPdf(document)
      } catch {
        if (!disposed) setError(true)
      }
    }
    void load()

    return () => {
      disposed = true
      const releaseWorker = () => { pdfWorker?.destroy(); worker?.terminate() }
      if (task) void task.destroy().then(releaseWorker, releaseWorker)
      else releaseWorker()
    }
  }, [])

  function movePage(offset: number) {
    setSelection(current => ({
      ...current,
      page: Math.min(pageCount, Math.max(1, current.page + offset)),
    }))
  }

  return (
    <div className="grid overflow-hidden rounded-xl border border-border bg-bg-elevated lg:grid-cols-[minmax(16rem,21rem)_minmax(0,1fr)]">
      <ConstitutionIndex entries={entries} provision={provision} onSelect={selectProvision} />

      <section ref={panel} className="min-w-0 scroll-mt-20" aria-labelledby="constitution-provision">
        <header className="flex items-start justify-between gap-3 px-4 pb-3 pt-4 sm:px-6">
          <div className="min-w-0">
            {provision.id !== 'preamble' && (
              <p className="text-xs font-semibold leading-relaxed text-text-secondary">
                {part ? `${provisionLabel(part.id, locale)} · ` : ''}{provisionLabel(provision.id, locale)}
              </p>
            )}
            <h2 lang="en" ref={title} tabIndex={-1} id="constitution-provision" className="mt-1 break-words font-[Georgia,serif] text-2xl leading-tight text-text focus:outline-none sm:text-3xl" aria-live="polite">{provision.title}</h2>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            <button type="button" onClick={() => void copyLink()} title={contentT("Copy provision link")} aria-label={contentT("Copy provision link")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-semibold text-text-secondary hover:border-accent hover:text-accent ${focus}`}>
              {copyStatus?.success ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
              <span className="hidden sm:inline">{copyStatus?.success ? contentT("Copied") : contentT("Copy link")}</span>
            </button>
            <span className={copyStatus && !copyStatus.success ? 'mt-1 text-xs text-text-secondary' : 'sr-only'} role="status">
              {copyStatus ? (copyStatus.success ? contentT("Provision link copied") : contentT("Could not copy the link")) : ''}
            </span>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y border-border bg-bg-sunken/45 px-2.5 py-1.5 sm:px-5">
          <div className="flex items-center" role="group" aria-label={contentT("PDF pagination")}>
            <button type="button" className={control} aria-label={contentT("Previous page")} onClick={() => movePage(-1)} disabled={page <= 1 || !pdf || error}><ChevronLeft size={17} aria-hidden /></button>
            <span className="min-w-[4rem] whitespace-nowrap text-center text-xs tabular-nums text-text-secondary" aria-live="polite">
              <span className="sr-only">{contentT("Page")} </span><strong className="font-semibold text-text">{localizeDigits(page, locale)}</strong> / {localizeDigits(pageCount, locale)}
            </span>
            <button type="button" className={control} aria-label={contentT("Next page")} onClick={() => movePage(1)} disabled={page >= pageCount || !pdf || error}><ChevronRight size={17} aria-hidden /></button>
          </div>
          <div className="flex items-center" role="group" aria-label={contentT("PDF zoom")}>
            <button type="button" className={control} aria-label={contentT("Zoom out")} onClick={() => setZoom(value => Math.max(1, value - 0.5))} disabled={zoom <= 1 || !pdf || error}><ZoomOut size={16} aria-hidden /></button>
            <button type="button" title={contentT("Fit page width")} aria-label={contentT("Reset zoom to fit page width")} className={`min-h-9 rounded-md px-1 text-xs tabular-nums text-text-secondary hover:bg-bg-sunken ${focus}`} onClick={() => setZoom(1)}>{zoom === 1 ? contentT("Fit") : `${localizeDigits(zoom * 100, locale)}%`}</button>
            <button type="button" className={control} aria-label={contentT("Zoom in")} onClick={() => setZoom(value => Math.min(3, value + 0.5))} disabled={zoom >= 3 || !pdf || error}><ZoomIn size={16} aria-hidden /></button>
          </div>
        </div>
        {error ? (
          <div className="p-6 text-sm" role="status">
            {contentT("The PDF preview could not load.")} <a href={`${CONSTITUTION_PDF}#page=${page}`} className="font-semibold text-accent underline">{contentT("Open PDF page")} {localizeDigits(page, locale)}</a>.
          </div>
        ) : pdf ? (
          <ConstitutionPdfPage pdf={pdf} pageNumber={page} provision={provision} zoom={zoom} />
        ) : (
          <p className="grid min-h-64 place-items-center bg-bg-sunken p-4 text-sm text-text-secondary" role="status">{contentT("Loading the Constitution PDF…")}</p>
        )}
      </section>
    </div>
  )
}

function ConstitutionIndex({ entries, provision, onSelect }: {
  entries: Provision[]
  provision: Provision
  onSelect: (entry: Provision) => void
}) {
  const { contentT, locale, t } = useContentLanguage()
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [tab, setTab] = useState<'articles' | 'schedules'>('articles')
  const [openPart, setOpenPart] = useState<number | null>(1)
  const list = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const terms = searchTerms(query)
  const numeric = terms.at(-1)
  const searching = terms.length > 0
  const matches = searching ? entries.filter(entry => {
    const label = provisionLabel(entry.id).toLowerCase()
    if (numeric && /^\d+$/.test(numeric) && label.split(' ').at(-1) !== numeric) return false
    return terms.every(term => `${label} ${entry.title.toLowerCase()}`.includes(term))
  }) : []
  const parts = entries.filter(entry => entry.id.startsWith('part-'))
  const schedules = entries.filter(entry => entry.id.startsWith('schedule-'))

  useEffect(() => {
    if (provision.id.startsWith('schedule-')) {
      setTab('schedules')
      return
    }
    setTab('articles')
    const partNumber = provision.part ?? (provision.id.startsWith('part-') ? Number(provision.id.slice(5)) : null)
    if (partNumber) setOpenPart(partNumber)
  }, [provision.id, provision.part])

  useEffect(() => {
    const nav = list.current
    const active = nav?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!nav || !active || nav.clientHeight === 0) return
    const top = active.offsetTop
    if (top < nav.scrollTop || top + active.offsetHeight > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = Math.max(0, top - nav.clientHeight / 3)
    }
  }, [provision.id, openPart, tab, mobileOpen, query])

  function pick(entry: Provision) {
    setMobileOpen(false)
    onSelect(entry)
  }

  function visit(event: MouseEvent<HTMLAnchorElement>, entry: Provision) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    pick(entry)
  }

  function row(entry: Provision, nested = false) {
    const active = entry.id === provision.id
    return (
      <a key={entry.id} href={`#${entry.id}`} onClick={event => visit(event, entry)}
        aria-current={active ? 'location' : undefined}
        className={`grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 rounded-md border-l-2 py-2 pr-2 text-sm leading-snug ${nested ? 'ml-3 pl-2' : 'pl-2.5'} ${active ? 'border-accent bg-accent-light font-semibold text-accent' : 'border-transparent text-text hover:bg-bg-sunken'} ${focus}`}>
        {entry.id !== 'preamble' && (
          <span className={`${nested ? 'min-w-7' : 'min-w-16'} text-type-label font-semibold tabular-nums ${active ? 'text-accent' : 'text-text-secondary'}`}>
            {nested ? <><span className="sr-only">{contentT("Article")} </span>{localizeDigits(entry.id.slice(8), locale)}</> : provisionLabel(entry.id, locale)}
          </span>
        )}
        <span lang="en" className={entry.id === 'preamble' ? 'col-span-2' : undefined}>{entry.title}</span>
      </a>
    )
  }

  return (
    <aside className="min-w-0 border-b border-border lg:border-b-0 lg:border-r" aria-label={contentT("Constitution index")}>
      <button type="button" aria-expanded={mobileOpen} aria-controls="constitution-index"
        onClick={() => setMobileOpen(value => !value)}
        className={`flex min-h-12 w-full items-center gap-2 px-4 text-left text-sm font-semibold text-text lg:hidden ${focus}`}>
        <List size={17} aria-hidden /> {contentT("Browse or search")}
        <ChevronDown size={16} aria-hidden className={`ml-auto ${mobileOpen ? 'rotate-180' : ''}`} />
      </button>
      <div id="constitution-index" className={mobileOpen ? 'block' : 'hidden lg:block'}>
        <div className="border-b border-border p-3 sm:p-4">
          <h2 className="mb-3 hidden text-sm font-bold text-text lg:block">{contentT("Contents")}</h2>
          <form onSubmit={event => {
            event.preventDefault()
            if (!matches[0]) return
            window.location.hash = matches[0].id
            pick(matches[0])
          }} className="flex items-center gap-2 rounded-lg border border-border bg-bg px-2.5 focus-within:border-accent">
            <Search size={16} className="shrink-0 text-text-secondary" aria-hidden />
            <input ref={search} type="search" value={query} onChange={event => setQuery(event.target.value)}
              aria-label={contentT("Search provisions by title or number")} className="min-h-10 w-full min-w-0 bg-transparent text-sm text-text outline-none [&::-webkit-search-cancel-button]:hidden"
              placeholder={contentT("Article 27 or citizenship")} />
            {query && <button type="button" className={control} aria-label={contentT("Clear search")} onClick={() => { setQuery(''); search.current?.focus() }}><X size={15} aria-hidden /></button>}
          </form>
          {locale === 'ne' && <p className="mt-2 text-xs text-text-secondary">{contentT('English titles and keywords; you can also search by Nepali article, part and schedule numbers.')}</p>}
          {searching ? (
            <p className="mt-3 px-1 text-xs text-text-secondary" role="status">{localizeDigits(matches.length, locale)} {matches.length === 1 ? contentT("provision") : contentT("provisions")} {contentT("found")}</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-bg-sunken p-1" role="group" aria-label={contentT("Browse provisions")}>
              {(['articles', 'schedules'] as const).map(value => (
                <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}
                  className={`min-h-8 rounded-md px-2 text-xs font-semibold ${tab === value ? 'bg-bg-elevated text-text shadow-sm' : 'text-text-secondary hover:text-text'} ${focus}`}>
                  {value === 'articles' ? t({ en: 'Articles', ne: 'धाराहरू' }) : contentT("Schedules")}
                </button>
              ))}
            </div>
          )}
        </div>

        <nav ref={list} className="relative max-h-[44dvh] min-h-16 space-y-0.5 overflow-auto overscroll-contain px-2.5 py-2 lg:max-h-[69dvh]" aria-label={contentT("Provisions")}>
          {searching ? matches.length ? matches.map(entry => row(entry)) : (
            <p className="px-2 py-4 text-sm text-text-secondary">{contentT("Try a number such as 27 or a broader term such as rights.")}</p>
          ) : tab === 'schedules' ? schedules.map(entry => row(entry)) : (
            <>
              {row(entries[0])}
              {parts.map(part => {
                const number = Number(part.id.slice(5))
                const expanded = openPart === number
                const groupId = `constitution-articles-${number}`
                return (
                  <div key={part.id} className="border-t border-border-light pt-0.5">
                    <div className="flex items-start gap-0.5 [&>a]:min-w-0 [&>a]:flex-1">
                      {row(part)}
                      <button type="button" className={control} aria-label={`${expanded ? contentT("Collapse") : contentT("Expand")} articles in Part ${number}`}
                        aria-expanded={expanded} aria-controls={groupId} onClick={() => setOpenPart(expanded ? null : number)}>
                        <ChevronDown size={15} aria-hidden className={expanded ? 'rotate-180' : ''} />
                      </button>
                    </div>
                    <div id={groupId} hidden={!expanded} className="space-y-0.5 pb-1">
                      {expanded && entries.filter(entry => entry.part === number).map(entry => row(entry, true))}
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </nav>
      </div>
    </aside>
  )
}

function ConstitutionPdfPage({ pdf, pageNumber, provision, zoom }: {
  pdf: PDFDocumentProxy
  pageNumber: number
  provision: Provision
  zoom: number
}) {
  const { contentT, locale, t } = useContentLanguage()
  const scroller = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const selectionLayer = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [failed, setFailed] = useState(false)
  const highlight = pageNumber >= provision.page && pageNumber <= provision.endPage
  const top = pageNumber === provision.page ? provision.top : 0.08
  const bottom = pageNumber === provision.endPage ? provision.bottom : 0.91

  useEffect(() => {
    const node = scroller.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.min(820, entry.contentRect.width)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const node = scroller.current
    const paper = sheet.current
    if (!node || !paper || !width) return
    node.scrollTo({ top: highlight ? paper.offsetTop + paper.offsetHeight * top - 20 : 0, left: 0 })
  }, [pageNumber, provision.id, highlight, top, width, zoom])

  useEffect(() => {
    const target = canvas.current
    const text = selectionLayer.current
    if (!target || !text || !width) return
    let disposed = false
    let render: RenderTask | undefined
    let textLayer: TextLayer | undefined
    setFailed(false)
    text.replaceChildren()
    target.getContext('2d')?.clearRect(0, 0, target.width, target.height)
    void pdf.getPage(pageNumber).then(page => {
      if (disposed) return
      const unscaled = page.getViewport({ scale: 1 })
      const scale = width * zoom / unscaled.width
      const viewport = page.getViewport({ scale })
      const pixelRatio = Math.min(2, window.devicePixelRatio || 1)
      target.width = Math.ceil(viewport.width * pixelRatio)
      target.height = Math.ceil(viewport.height * pixelRatio)
      render = page.render({ canvas: target, viewport, transform: [pixelRatio, 0, 0, pixelRatio, 0, 0] })
      void import('pdfjs-dist').then(({ TextLayer }) => {
        if (disposed) return
        text.style.setProperty('--total-scale-factor', String(viewport.scale * viewport.userUnit))
        textLayer = new TextLayer({ container: text, textContentSource: page.streamTextContent(), viewport })
        return textLayer.render()
      }).catch(() => { if (!disposed) text.replaceChildren() })
      return render.promise
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => {
      disposed = true
      render?.cancel()
      textLayer?.cancel()
    }
  }, [pdf, pageNumber, width, zoom])

  return (
      <div ref={scroller} className={`relative h-[64dvh] overflow-auto overscroll-contain bg-bg-sunken p-2 sm:p-5 lg:h-[70dvh] ${focus}`} aria-label={`PDF page ${pageNumber}`} tabIndex={0}>
        <div ref={sheet} className="relative mx-auto bg-white shadow-md ring-1 ring-black/10" style={{ width: width ? width * zoom : '100%', aspectRatio: '595.44 / 841.92' }}>
          <canvas ref={canvas} aria-hidden="true" className="block h-full w-full" />
          {highlight && !failed && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-[11%] border-l-4 border-amber-500 bg-amber-300/25 mix-blend-multiply"
              style={{ top: `${top * 100}%`, height: `${(bottom - top) * 100}%` }} />
          )}
          <div ref={selectionLayer} className={styles.textLayer} hidden={failed} />
          {failed && (
            <p className="absolute inset-x-0 top-10 mx-3 bg-white p-3 text-sm text-black" role="status">
              {contentT("This page could not render.")} <a href={`${CONSTITUTION_PDF}#page=${pageNumber}`} className="underline">{contentT("Open PDF page")} {localizeDigits(pageNumber, locale)}</a>.
            </p>
          )}
        </div>
      </div>
  )
}
