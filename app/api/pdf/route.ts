import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const TIMEOUT_MS = 25_000
const MAX_BYTES = 35 * 1024 * 1024 // 35 MB
const MAX_REDIRECTS = 5

/**
 * Same-origin PDF and image proxy for the in-app document viewer.
 * Third-party government and financial endpoints (SEBON, NEPSE, MoF, DCGF, OAG, IBN)
 * often omit CORS headers or set strict X-Frame-Options that block inline browser viewing.
 * This proxy streams the document bytes with inline disposition and stripped frame-blocking headers.
 *
 * Hardened after the 2026-12-13 security audit: https-only, an allowlist of the
 * government/financial hosts the viewer actually serves (any *.gov.np, plus NEPSE),
 * manual redirect handling that revalidates every hop, a Content-Type allowlist with a
 * forced safe response type, and a byte-counting stream so MAX_BYTES and the deadline
 * cover the body actually transferred, not just the declared Content-Length.
 */

const ALLOWED_HOSTS = new Set(['nepalstock.com.np', 'www.nepalstock.com.np'])

const IMAGE_TYPES = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/gif', '.gif'],
  ['image/webp', '.webp'],
  ['image/bmp', '.bmp'],
  ['image/avif', '.avif'],
])

function isAllowedTarget(u: URL): boolean {
  if (u.protocol !== 'https:') return false
  if (u.username || u.password) return false
  if (u.port && u.port !== '443') return false
  const host = u.hostname.toLowerCase()
  if (host === 'gov.np' || host.endsWith('.gov.np')) return true
  return ALLOWED_HOSTS.has(host)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const target = searchParams.get('url') ?? ''
  const isDownload = searchParams.get('download') === '1'
  const customFilename = searchParams.get('filename') ?? ''

  if (!target) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
  }

  let parsed: URL
  try {
    parsed = new URL(target)
  } catch {
    return NextResponse.json({ error: 'Invalid url parameter' }, { status: 400 })
  }

  if (!isAllowedTarget(parsed)) {
    return NextResponse.json({ error: 'Document host is not allowed' }, { status: 403 })
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  const stopTimer = () => clearTimeout(timer)

  try {
    let current = parsed
    let upstream: Response | undefined

    for (let hop = 0; ; hop++) {
      upstream = await fetch(current.toString(), {
        signal: ctrl.signal,
        redirect: 'manual',
        headers: {
          Accept: 'application/pdf,image/png,image/jpeg,image/gif,image/webp,*/*',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 Drishti/1.0',
        },
      })

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location')
        await upstream.body?.cancel().catch(() => {})
        if (!location || hop >= MAX_REDIRECTS) {
          stopTimer()
          return NextResponse.json({ error: 'Upstream redirect could not be followed' }, { status: 502 })
        }
        let next: URL
        try {
          next = new URL(location, current)
        } catch {
          stopTimer()
          return NextResponse.json({ error: 'Upstream redirect was invalid' }, { status: 502 })
        }
        if (!isAllowedTarget(next)) {
          stopTimer()
          return NextResponse.json({ error: 'Document host is not allowed' }, { status: 403 })
        }
        current = next
        continue
      }
      break
    }

    if (!upstream?.ok || !upstream.body) {
      stopTimer()
      return NextResponse.json({ error: `Upstream responded with ${upstream?.status ?? 502}` }, { status: 502 })
    }

    const declaredType = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
    const isImage = IMAGE_TYPES.has(declaredType)
    if (declaredType && declaredType !== 'application/pdf' && declaredType !== 'application/octet-stream' && !isImage) {
      stopTimer()
      return NextResponse.json({ error: 'Upstream did not serve a PDF or image document' }, { status: 415 })
    }
    const servedType = isImage ? declaredType : 'application/pdf'

    const contentLength = Number(upstream.headers.get('content-length') ?? 0)
    if (Number.isFinite(contentLength) && contentLength > MAX_BYTES) {
      stopTimer()
      return NextResponse.json({ error: 'Document too large to preview' }, { status: 413 })
    }

    let defaultName = 'document.pdf'
    try {
      const pathname = current.pathname
      const last = pathname.split('/').filter(Boolean).pop()
      if (last) {
        defaultName = decodeURIComponent(last.split('?')[0])
      }
    } catch {
      // fallback to defaultName
    }

    const safeName = (customFilename || defaultName).replace(/[^\w\s.-]/g, '_').trim()
    const extension = isImage ? (IMAGE_TYPES.get(declaredType) ?? '.pdf') : '.pdf'
    const finalFilename = safeName.toLowerCase().endsWith(extension) ? safeName : `${safeName}${extension}`

    const disposition = isDownload
      ? `attachment; filename="${finalFilename}"`
      : 'inline'

    let transferred = 0
    const limiting = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        transferred += chunk.byteLength
        if (transferred > MAX_BYTES) {
          ctrl.abort()
          stopTimer()
          controller.error(new Error('Document too large to preview'))
          return
        }
        controller.enqueue(chunk)
      },
      flush() {
        stopTimer()
      },
    })

    return new Response(upstream.body.pipeThrough(limiting), {
      status: 200,
      headers: {
        'Content-Type': servedType,
        'Content-Disposition': disposition,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (err: unknown) {
    stopTimer()
    const message = err instanceof Error ? err.message : 'Could not fetch document'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
