'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, ZoomIn, ZoomOut } from 'lucide-react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFWorker, RenderTask } from 'pdfjs-dist'
import { CONSTITUTION_PDF } from '@/lib/constitution'

type Provision = {
  id: string
  title: string
  page: number
  top: number
  endPage: number
  bottom: number
}

const control = 'inline-grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-bg-elevated text-text hover:border-accent disabled:opacity-40'

function provisionLabel(id: string) {
  return id[0].toUpperCase() + id.slice(1).replace('-', ' ')
}

function searchTerms(query: string) {
  return query.toLowerCase().replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x0966))
    .replace(/धारा/g, 'article').replace(/भाग/g, 'part').replace(/अनुसूची/g, 'schedule')
    .match(/[\p{L}\p{N}]+/gu) ?? []
}

export function ConstitutionReader({ entries, pageCount }: { entries: Provision[]; pageCount: number }) {
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState({ provision: entries[0], page: entries[0].page })
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(1)
  const panel = useRef<HTMLElement>(null)
  const { provision, page } = selection
  const terms = searchTerms(query)
  const numeric = terms.at(-1)
  const matches = entries.filter(entry => {
    const label = provisionLabel(entry.id).toLowerCase()
    const haystack = `${label} ${entry.title.toLowerCase()}`
    if (numeric && /^\d+$/.test(numeric) && label.split(' ').at(-1) !== numeric) return false
    return terms.every(term => haystack.includes(term))
  })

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
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,2.6fr)]">
      <aside className="min-w-0 rounded-xl border border-border bg-bg-elevated p-3" aria-label="Constitution index">
        <label className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 focus-within:border-accent">
          <Search size={16} className="shrink-0 text-text-secondary" aria-hidden />
          <span className="sr-only">Find a provision</span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            className="min-h-10 w-full min-w-0 bg-transparent text-sm outline-none" placeholder="Article 27, citizenship, Schedule 1" />
        </label>
        <nav className="mt-2 max-h-52 overflow-auto overscroll-contain lg:max-h-[70vh]" aria-label="Provisions">
          {matches.map(entry => (
            <a key={entry.id} href={`#${entry.id}`}
              aria-current={entry.id === provision.id ? 'location' : undefined}
              className={`block rounded-lg px-3 py-2 text-sm leading-snug hover:bg-bg-sunken ${entry.id === provision.id ? 'bg-accent-light text-accent' : 'text-text'}`}
              onClick={() => {
                setSelection({ provision: entry, page: entry.page })
                if (window.matchMedia('(max-width: 1023px)').matches) panel.current?.scrollIntoView({ block: 'start' })
              }}>
              {entry.id !== 'preamble' && <span className="mr-1.5 font-semibold">{provisionLabel(entry.id)}</span>}
              {entry.title}
            </a>
          ))}
          {matches.length === 0 && <p className="p-3 text-sm text-text-secondary" role="status">No provisions match that search.</p>}
        </nav>
      </aside>

      <section ref={panel} className="min-w-0 scroll-mt-20 rounded-xl border border-border bg-bg-elevated" aria-labelledby="constitution-provision">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3">
          <div>
            <p className="text-xs font-semibold text-accent">{provisionLabel(provision.id)}</p>
            <h2 id="constitution-provision" className="text-sm font-bold text-text" aria-live="polite">{provision.id === 'preamble' ? 'Constitution of Nepal' : provision.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" className={control} aria-label="Previous PDF page" onClick={() => movePage(-1)} disabled={page <= 1 || !pdf || error}><ChevronLeft size={17} /></button>
            <span className="px-1 text-xs tabular-nums text-text-secondary" aria-live="polite">PDF page {page} of {pageCount}</span>
            <button type="button" className={control} aria-label="Next PDF page" onClick={() => movePage(1)} disabled={page >= pageCount || !pdf || error}><ChevronRight size={17} /></button>
            <button type="button" className={control} aria-label="Zoom out" onClick={() => setZoom(value => Math.max(1, value - 0.5))} disabled={zoom <= 1 || !pdf || error}><ZoomOut size={17} /></button>
            <button type="button" className={control} aria-label="Zoom in" onClick={() => setZoom(value => Math.min(3, value + 0.5))} disabled={zoom >= 3 || !pdf || error}><ZoomIn size={17} /></button>
          </div>
        </div>
        {error ? (
          <div className="p-6 text-sm" role="status">
            The PDF preview could not load. <a href={`${CONSTITUTION_PDF}#page=${page}`} className="font-semibold text-accent underline">Open PDF page {page}</a>.
          </div>
        ) : pdf ? (
          <ConstitutionPdfPage pdf={pdf} pageNumber={page} provision={provision} zoom={zoom} />
        ) : (
          <p className="grid min-h-64 place-items-center p-4 text-sm text-text-secondary" role="status">Loading the Constitution PDF…</p>
        )}
      </section>
    </div>
  )
}

function ConstitutionPdfPage({ pdf, pageNumber, provision, zoom }: {
  pdf: PDFDocumentProxy
  pageNumber: number
  provision: Provision
  zoom: number
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [pageText, setPageText] = useState('')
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
    let disposed = false
    setPageText('')
    void pdf.getPage(pageNumber).then(page => page.getTextContent()).then(({ items }) => {
      if (!disposed) setPageText(items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join(''))
    }).catch(() => {})
    return () => { disposed = true }
  }, [pdf, pageNumber])

  useEffect(() => {
    const target = canvas.current
    if (!target || !width) return
    let disposed = false
    let render: RenderTask | undefined
    setFailed(false)
    target.getContext('2d')?.clearRect(0, 0, target.width, target.height)
    void pdf.getPage(pageNumber).then(page => {
      if (disposed) return
      const unscaled = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: width * zoom * Math.min(2, window.devicePixelRatio || 1) / unscaled.width })
      target.width = Math.ceil(viewport.width)
      target.height = Math.ceil(viewport.height)
      render = page.render({ canvas: target, viewport })
      return render.promise
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => {
      disposed = true
      render?.cancel()
    }
  }, [pdf, pageNumber, width, zoom])

  return (
    <>
      <div ref={scroller} className="relative h-[66vh] overflow-auto overscroll-contain bg-bg-sunken" aria-label={`PDF page ${pageNumber}`} tabIndex={0}>
        <div ref={sheet} className="relative mx-auto bg-white" style={{ width: width ? width * zoom : '100%', aspectRatio: '595.44 / 841.92' }}>
          <canvas ref={canvas} aria-hidden="true" className="block h-full w-full" />
          {highlight && !failed && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-[11%] border-l-4 border-amber-500 bg-amber-300/25 mix-blend-multiply"
              style={{ top: `${top * 100}%`, height: `${(bottom - top) * 100}%` }} />
          )}
          {failed && (
            <p className="absolute inset-x-0 top-10 mx-3 bg-white p-3 text-sm text-black" role="status">
              This page could not render. <a href={`${CONSTITUTION_PDF}#page=${pageNumber}`} className="underline">Open PDF page {pageNumber}</a>.
            </p>
          )}
        </div>
      </div>
      {pageText && (
        <details className="border-t border-border p-3 text-sm">
          <summary className="cursor-pointer font-semibold text-accent">Read or copy page text</summary>
          <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-text">{pageText}</p>
        </details>
      )}
    </>
  )
}
