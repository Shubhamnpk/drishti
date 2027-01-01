'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import {
  FileText,
  Download,
  ExternalLink,
  X,
  LoaderCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react'

export type DocumentPreviewModalProps = {
  open: boolean
  onClose: () => void
  url: string | null
  title?: string
}

function isImage(url: string | null): boolean {
  if (!url) return false
  return /\.(png|jpe?g|webp|bmp|svg|gif)(\?.*|#.*)?$/i.test(url)
}

export function isLocalArchiveImagePath(url: string | null): boolean {
  return /^\/images\/(?:historical-maps\/map|historical-flags\/flag)-\d{4}\.webp$/.test(url ?? '')
}

export async function loadPdfPreview(
  proxyUrl: string,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  onRetry?: () => void,
): Promise<Blob> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let retryable = true
    try {
      signal.throwIfAborted()
      const response = await fetcher(proxyUrl, { signal, cache: attempt ? 'no-store' : 'default' })
      if (!response.ok) {
        retryable = ![400, 403, 413, 415].includes(response.status)
        await response.body?.cancel().catch(() => {})
        throw new Error(`Document host returned HTTP ${response.status}`)
      }
      const blob = await response.blob()
      if (!(await blob.slice(0, 1024).text()).includes('%PDF-')) throw new Error('Source did not return a PDF')
      signal.throwIfAborted()
      return blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' })
    } catch (error) {
      if (signal.aborted || !retryable || attempt === 1) throw error
      onRetry?.()
      await new Promise(resolve => setTimeout(resolve, 350))
    }
  }
  throw new Error('Unable to load PDF')
}
export function DocumentPreview({
  open,
  onClose,
  url,
  title = 'Document Preview',
}: DocumentPreviewModalProps) {
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState(false)
  const [retryVersion, setRetryVersion] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const [pdfPreview, setPdfPreview] = useState<{ source: string; href: string } | null>(null)
  const [imageZoom, setImageZoom] = useState(1)
  const [imagePan, setImagePan] = useState({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })

  const isImg = isImage(url)
  const isLocalArchiveImage = isLocalArchiveImagePath(url)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const proxyUrl = url
    ? (isLocalArchiveImage ? url : `/api/pdf?url=${encodeURIComponent(url)}`)
    : ''

  // Reset state whenever URL changes or modal opens
  useEffect(() => {
    if (open && url) {
      setLoading(true)
      setError(false)
      setRetrying(false)
      setImageZoom(1)
      setImagePan({ x: 0, y: 0 })
    }
  }, [open, url])

  useEffect(() => {
    if (!open || !url || isImg) {
      setPdfPreview(null)
      return
    }
    const controller = new AbortController()
    let objectUrl: string | undefined
    setLoading(true)
    setError(false)
    setRetrying(false)
    setPdfPreview(null)
    const hash = url.indexOf('#')
    const source = hash < 0 ? url : url.slice(0, hash)
    const fragment = hash < 0 ? '' : url.slice(hash)
    void loadPdfPreview(`/api/pdf?url=${encodeURIComponent(source)}`, controller.signal, fetch, () => {
      if (!controller.signal.aborted) setRetrying(true)
    }).then(blob => {
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(blob)
      setPdfPreview({ source: url, href: objectUrl + fragment })
      setRetrying(false)
      setLoading(false)
    }).catch(() => {
      if (controller.signal.aborted) return
      setLoading(false)
      setRetrying(false)
      setError(true)
    })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [open, url, isImg, retryVersion])
  useEscapeScrollLock(open, onClose)
  useEffect(() => {
    if (open && isLocalArchiveImage) closeButtonRef.current?.focus()
  }, [open, isLocalArchiveImage])

  const handleDownload = async () => {
    if (!url) return
    setDownloading(true)
    try {
      const downloadUrl = isLocalArchiveImage ? url : `/api/pdf?url=${encodeURIComponent(url)}&download=1&filename=${encodeURIComponent(title || 'document')}`
      const res = await fetch(downloadUrl)
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const ext = isImg
        ? (url.match(/\.(png|jpe?g|gif|webp|svg)$/i)?.[0] ?? '.png')
        : '.pdf'
      const safeName = (title || 'document').replace(/[^\w\s.-]/g, '_').trim()
      const a = document.createElement('a')
      const blobUrl = URL.createObjectURL(blob)
      a.href = blobUrl
      a.download = `${safeName}${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer')
    } finally {
      setDownloading(false)
    }
  }

  const handleOpenInNewTab = () => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  // Image pan & drag handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isImg) return
    isDraggingRef.current = true
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: imagePan.x,
      panY: imagePan.y,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !isImg) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setImagePan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    })
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isImg) return
    isDraggingRef.current = false
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }

  const handleWheel = (e: React.WheelEvent) => {
    if (!isImg) return
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.15 : 0.15
    setImageZoom(z => Math.min(4, Math.max(0.5, z + delta)))
  }

  const resetZoom = useCallback(() => {
    setImageZoom(1)
    setImagePan({ x: 0, y: 0 })
  }, [])

  if (!open || !url) return null

  let domain = ''
  try {
    domain = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    domain = isLocalArchiveImage ? 'Local archive' : 'Document'
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="doc-preview-backdrop"
      onKeyDown={event => {
        if (!isLocalArchiveImage || event.key !== 'Tab') return
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])'))
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(5, 10, 18, 0.78)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(0.5rem, 2vw, 1.5rem)',
      }}
    >
      <div
        className="doc-preview-container"
        style={{
          width: 'min(1100px, 96vw)',
          height: 'min(90vh, 900px)',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-card, #ffffff)',
          color: 'var(--text, #111827)',
          border: '1px solid var(--border, #e5e7eb)',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          animation: 'docModalIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            padding: '0.75rem 1rem',
            borderBottom: '1px solid var(--border-light, #e5e7eb)',
            background: 'var(--bg-sunken, #f9fafb)',
            minHeight: 56,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: 1 }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'var(--bg, #ffffff)',
                border: '1px solid var(--border, #e5e7eb)',
                color: 'var(--primary, #0d7c5f)',
                flexShrink: 0,
              }}
            >
              {isImg ? <ImageIcon size={16} /> : <FileText size={16} />}
            </span>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 'var(--type-copy)',
                  fontWeight: 700,
                  lineHeight: 1.25,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={title}
              >
                {title}
              </h3>
              <p
                style={{
                  margin: '0.1rem 0 0',
                  fontSize: 'var(--type-caption)',
                  color: 'var(--text-tertiary, #9ca3af)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {isImg ? 'Image' : 'PDF Document'} · {domain}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
            {isImg && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', marginRight: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => setImageZoom(z => Math.max(0.5, z - 0.25))}
                  className="atlas-zoom-btn"
                  style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border)' }}
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  <ZoomOut size={13} />
                </button>
                <span style={{ fontSize: 'var(--type-caption)', fontWeight: 600, minWidth: 38, textAlign: 'center' }}>
                  {Math.round(imageZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImageZoom(z => Math.min(4, z + 0.25))}
                  className="atlas-zoom-btn"
                  style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border)' }}
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  <ZoomIn size={13} />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  className="atlas-zoom-btn"
                  style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border)' }}
                  title="Reset view"
                  aria-label="Reset view"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                padding: '0.38rem 0.65rem',
                borderRadius: 8,
                border: '1px solid var(--border, #e5e7eb)',
                background: 'var(--bg, #ffffff)',
                color: 'var(--text, #111827)',
                cursor: downloading ? 'wait' : 'pointer',
              }}
              title="Download file"
            >
              {downloading ? <LoaderCircle size={13} className="animate-spin" /> : <Download size={13} />}
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              type="button"
              onClick={handleOpenInNewTab}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                padding: '0.38rem 0.65rem',
                borderRadius: 8,
                border: '1px solid var(--border, #e5e7eb)',
                background: 'var(--bg, #ffffff)',
                color: 'var(--text, #111827)',
                cursor: 'pointer',
              }}
              title="Open raw document in new tab"
            >
              <ExternalLink size={13} />
              <span className="hidden sm:inline">New tab</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              ref={closeButtonRef}
              aria-label="Close document preview"
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 32,
                height: 32,
                borderRadius: 8,
                border: '1px solid var(--border, #e5e7eb)',
                background: 'var(--bg, #ffffff)',
                color: 'var(--text, #111827)',
                cursor: 'pointer',
                marginLeft: '0.2rem',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 0,
            background: isLocalArchiveImage ? '#fff' : isImg ? 'var(--bg-sunken, #111827)' : 'var(--bg, #ffffff)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {loading && !error && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 10,
                background: 'var(--bg-card, #ffffff)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
              }}
            >
              <LoaderCircle size={28} className="text-primary animate-spin" />
              <span style={{ fontSize: 'var(--type-support)', color: 'var(--text-secondary)' }}>
                {retrying ? 'Retrying document preview...' : 'Loading document preview...'}
              </span>
            </div>
          )}

          {error && (
            <div
              style={{
                padding: '2rem',
                maxWidth: 480,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.8rem',
              }}
            >
              <span
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--danger-light, #fee2e2)',
                  color: 'var(--danger, #dc2626)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <AlertCircle size={24} />
              </span>
              <strong style={{ fontSize: 'var(--type-body)' }}>Unable to load inline preview</strong>
              <p style={{ margin: 0, fontSize: 'var(--type-support)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                The document could not be loaded. Try again or open the original source in a new tab.
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {!isImg && (
                  <button type="button" onClick={() => setRetryVersion(version => version + 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-light px-3 py-2 text-type-support font-semibold text-accent hover:bg-muted focus-visible:ring-2 focus-visible:ring-accent">
                    <RotateCcw size={14} /> Retry preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownload}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.9rem',
                    borderRadius: 8,
                    background: 'var(--primary, #0d7c5f)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: 'var(--type-support)',
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} /> Download file
                </button>
                <button
                  type="button"
                  onClick={handleOpenInNewTab}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.9rem',
                    borderRadius: 8,
                    background: 'var(--bg, #ffffff)',
                    color: 'var(--text, #111827)',
                    border: '1px solid var(--border)',
                    fontWeight: 600,
                    fontSize: 'var(--type-support)',
                    cursor: 'pointer',
                  }}
                >
                  <ExternalLink size={14} /> Open original URL
                </button>
              </div>
            </div>
          )}

          {/* PDF Viewer. Deliberately no sandbox attribute: browsers block
              their built-in PDF viewers (Chrome/Edge plugin, Firefox pdf.js)
              inside a fully sandboxed frame, which rendered every document
              blank with a blocked-plugin icon. Safety instead comes from the
              /api/pdf proxy: https-only *.gov.np and NEPSE host allowlist,
              per-hop redirect revalidation, a PDF/raster content-type
              allowlist with the type forced on the response, and nosniff,
              so upstream bytes cannot execute as HTML in this origin. */}
          {!isImg && pdfPreview?.source === url && !error && (
            <iframe
              src={pdfPreview.href}
              title={title}
              onLoad={() => setLoading(false)}
              onError={() => {
                setLoading(false)
                setError(true)
              }}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                display: error ? 'none' : 'block',
              }}
            />
          )}

          {isImg && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: imageZoom > 1 ? 'grab' : 'default',
                userSelect: 'none',
                touchAction: 'none',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proxyUrl}
                alt={title}
                onLoad={() => setLoading(false)}
                onError={() => {
                  setLoading(false)
                  setError(true)
                }}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  transform: `translate(${imagePan.x}px, ${imagePan.y}px) scale(${imageZoom})`,
                  transition: isDraggingRef.current ? 'none' : 'transform 0.12s ease-out',
                  transformOrigin: 'center center',
                  pointerEvents: 'none',
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
