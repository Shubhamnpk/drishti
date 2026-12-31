'use client'

import { useContentLanguage } from '@/components/content-language'
import { useEffect, useRef, useState } from 'react'
import { Expand, X } from 'lucide-react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'

type PreviewImage = {
  src: string
  alt: string
}

function ImageLightbox({
  preview,
  onClose,
}: {
  preview: PreviewImage | null
  onClose: () => void
}) {
  const { contentT } = useContentLanguage()
  if (!preview) return null
  return (
    <div
      className="gov-image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={preview.alt}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <button
        type="button"
        className="absolute top-[max(1rem,_env(safe-area-inset-top))] right-[max(1rem,_env(safe-area-inset-right))] grid w-[42px] h-[42px] place-items-center [border:1px_solid_#ffffff4a] rounded-[50%] bg-[#ffffff1c] text-[white] cursor-pointer"
        onClick={onClose}
        aria-label={contentT("Close image")}
      >
        <X size={22} />
      </button>
      <img src={preview.src} alt={preview.alt} />
      <p>
        {preview.alt}
        <span>{contentT("Click outside or press Esc to close")}</span>
      </p>
    </div>
  )
}

export function ArticleAttachmentImage({ src, alt }: PreviewImage) {
  const [open, setOpen] = useState(false)
  useEscapeScrollLock(open, () => setOpen(false))

  return (
    <>
      <button type="button" className="gov-attachment-image" onClick={() => setOpen(true)} aria-label={`Enlarge ${alt}`}>
        <img src={src} alt="" loading="lazy" />
      </button>
      <ImageLightbox preview={open ? { src, alt } : null} onClose={() => setOpen(false)} />
    </>
  )
}

export function BlogCoverImage({
  src,
  alt,
  caption,
  contain = false,
}: {
  src: string
  alt: string
  caption?: string
  contain?: boolean
}) {
  const { contentT } = useContentLanguage()
  const [preview, setPreview] = useState<PreviewImage | null>(null)
  useEscapeScrollLock(Boolean(preview), () => setPreview(null))

  return (
    <>
      <figure className="mb-10 mt-0 border-b border-border-light pb-6">
        <button
          type="button"
          onClick={() => setPreview({ src, alt })}
          aria-label={`Enlarge image: ${alt}`}
          className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-border bg-bg-sunken"
        >
          <img
            src={src}
            alt={alt}
            className={`w-full ${contain ? "h-auto object-contain" : "aspect-[16/9] max-h-[320px] object-cover object-center"} transition-transform duration-300 ease-out group-hover:scale-[1.015]`}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 inline-flex translate-y-1 items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-2.5 py-1 text-type-caption font-semibold text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          >
            <Expand className="size-3" /> {contentT("View full")}
          </span>
        </button>
        {caption && (
          <figcaption className="mt-2 text-left text-type-label text-text-tertiary">
            {caption}
          </figcaption>
        )}
      </figure>

      <ImageLightbox preview={preview} onClose={() => setPreview(null)} />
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
        className={[
          'mt-6 font-[family-name:var(--font-editorial-serif),var(--font-devanagari),serif] text-type-lead leading-[1.76] text-text',
          '[&>*:first-child]:mt-0',
          '[&_p]:mb-5',
          '[&_h2]:mb-3 [&_h2]:mt-11 [&_h2]:scroll-mt-24 [&_h2]:font-[family-name:var(--font-editorial-serif)] [&_h2]:text-type-title-lg [&_h2]:font-medium [&_h2]:leading-tight [&_h2]:tracking-[-0.02em] [&_h2]:text-text',
          '[&_h3]:mb-2.5 [&_h3]:mt-8 [&_h3]:scroll-mt-24 [&_h3]:font-sans [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-text',
          '[&_a]:text-accent [&_a]:underline [&_a]:decoration-accent/40 [&_a]:underline-offset-[3px] [&_a]:transition-colors hover:[&_a]:decoration-accent',
          '[&_strong]:font-sans [&_strong]:font-bold [&_strong]:tracking-[-0.01em] [&_strong]:text-text',
          '[&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6',
          '[&_li]:mb-2 [&_li]:pl-0.5 marker:[&_li]:text-accent marker:[&_li]:font-semibold',
          '[&_blockquote]:my-6 [&_blockquote]:border-l-[3px] [&_blockquote]:border-accent [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-text-secondary',
          '[&_code]:rounded-md [&_code]:border [&_code]:border-border-light [&_code]:bg-bg-sunken [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.82em]',
          '[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-border [&_pre]:bg-bg-elevated [&_pre]:p-4 [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0',
          '[&_hr]:my-10 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-border',
          '[&_img]:my-6 [&_img]:cursor-zoom-in [&_img]:rounded-xl [&_img]:border [&_img]:border-border',
          '[&_th]:border-b [&_th]:border-border [&_th]:bg-bg-sunken [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-left [&_th]:text-type-caption [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-text-tertiary',
          '[&_td]:border-b [&_td]:border-border-light [&_td]:px-4 [&_td]:py-2.5 [&_td]:text-text-secondary [&_tr:last-child_td]:border-b-0',
        ].join(' ')}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      <ImageLightbox preview={preview} onClose={() => setPreview(null)} />
    </>
  )
}
