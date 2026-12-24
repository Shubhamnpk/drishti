'use client'

import { useEffect, useRef, useState } from 'react'
import { Expand, X } from 'lucide-react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'

type PreviewImage = {
  src: string
  alt: string
}

export function BlogCoverImage({
  src,
  alt,
  caption,
}: {
  src: string
  alt: string
  caption?: string
}) {
  const [preview, setPreview] = useState<PreviewImage | null>(null)
  useEscapeScrollLock(Boolean(preview), () => setPreview(null))

  return (
    <>
      <figure className="blog-article-cover">
        <button
          type="button"
          className="blog-cover-trigger"
          onClick={() => setPreview({ src, alt })}
          aria-label={`Enlarge image: ${alt}`}
        >
          <img src={src} alt={alt} />
          <span className="blog-image-expand" aria-hidden="true">
            <Expand size={14} /> View image
          </span>
        </button>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>

      {preview && (
        <div
          className="gov-image-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={preview.alt}
          onMouseDown={event => {
            if (event.target === event.currentTarget) setPreview(null)
          }}
        >
          <button
            type="button"
            className="gov-image-close"
            onClick={() => setPreview(null)}
            aria-label="Close image"
          >
            <X size={22} />
          </button>
          <img src={preview.src} alt={preview.alt} />
          <p>
            {preview.alt}
            <span>Click outside or press Esc to close</span>
          </p>
        </div>
      )}
    </>
  )
}

export function BlogProseLightbox({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [preview, setPreview] = useState<PreviewImage | null>(null)
  useEscapeScrollLock(Boolean(preview), () => setPreview(null))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target || target.tagName !== 'IMG') return
      const img = target as HTMLImageElement
      if (!img.currentSrc && !img.src) return
      event.preventDefault()
      setPreview({
        src: img.currentSrc || img.src,
        alt: img.alt || 'Article image',
      })
    }

    el.addEventListener('click', onClick)
    return () => el.removeEventListener('click', onClick)
  }, [])

  return (
    <>
      <div
        ref={containerRef}
        className="blog-prose"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {preview && (
        <div
          className="gov-image-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={preview.alt}
          onMouseDown={event => {
            if (event.target === event.currentTarget) setPreview(null)
          }}
        >
          <button
            type="button"
            className="gov-image-close"
            onClick={() => setPreview(null)}
            aria-label="Close image"
          >
            <X size={22} />
          </button>
          <img src={preview.src} alt={preview.alt} />
          <p>
            {preview.alt}
            <span>Click outside or press Esc to close</span>
          </p>
        </div>
      )}
    </>
  )
}
