'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { useLanguage } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'

export type GalleryImage = {
  src: string
  preview?: string
  alt?: string
  caption?: string
  metadata?: string
  sourceUrl?: string
  license?: string
  licenseUrl?: string
}

export function GalleryLightbox({ images, activeIndex, onIndexChange, onClose, title, kicker, footerText, returnFocus }: {
  images: GalleryImage[]
  activeIndex: number
  onIndexChange: (index: number) => void
  onClose: () => void
  title: string
  kicker: string
  footerText?: string
  returnFocus?: HTMLElement | null
}) {
  const { t, locale } = useLanguage()
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const trigger = returnFocus || (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus() })
    }
  }, [returnFocus])
  const showImage = (index: number) => onIndexChange((index + images.length) % images.length)
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    } else if (images.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault()
      showImage(activeIndex + (event.key === 'ArrowRight' ? 1 : -1))
    } else if (event.key === 'Tab') {
      const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')]
      const first = items[0], last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
  }
  if (!images[activeIndex]) return null
  return (
        <div className="gallery-lightbox" onKeyDown={keyDown} role="dialog" aria-modal="true" aria-label={title} onClick={() => onClose()}>
          <div className="gallery-lightbox-shell" onClick={event => event.stopPropagation()}>
            <header className="gallery-lightbox-header">
              <div>
                <span className="gallery-lightbox-kicker">{kicker}</span>
                <strong>{title}</strong>
              </div>
              <div className="gallery-lightbox-controls">
                <span className="gallery-lightbox-count">{localizeDigits(activeIndex+1,locale)} <span>/</span> {localizeDigits(images.length,locale)}</span>
                <button type="button" ref={closeRef} className="gallery-control" onClick={() => onClose()} aria-label={t({en:"Close gallery",ne:"तस्बिर ग्यालरी बन्द गर्नुहोस्"})}><X size={19} /></button>
              </div>
            </header>
            <div className="gallery-stage">
              <img src={images[activeIndex].src} alt={images[activeIndex].alt || images[activeIndex].caption || title} referrerPolicy="no-referrer" />
              {images.length > 1 && <>
                <button type="button" className="gallery-arrow previous" onClick={() => showImage(activeIndex - 1)} aria-label={t({en:"Previous image",ne:"अघिल्लो तस्बिर"})}><ChevronLeft size={22} /></button>
                <button type="button" className="gallery-arrow next" onClick={() => showImage(activeIndex + 1)} aria-label={t({en:"Next image",ne:"अर्को तस्बिर"})}><ChevronRight size={22} /></button>
              </>}
            </div>
            <div className="gallery-photo-meta">
              <p>{images[activeIndex].caption}</p>
              <span>{images[activeIndex].metadata}</span>
              {images[activeIndex].licenseUrl && <a href={images[activeIndex].licenseUrl} target="_blank" rel="noreferrer">{images[activeIndex].license}</a>}
              {images[activeIndex].sourceUrl && <a href={images[activeIndex].sourceUrl} target="_blank" rel="noreferrer">{t({en:"Open original source",ne:"मूल स्रोत खोल्नुहोस्"})} <Expand size={11} /></a>}
            </div>
            {images.length > 1 && <div className="gallery-filmstrip" aria-label={t({en:"Choose a photo",ne:"तस्बिर छान्नुहोस्"})}>
              {images.map((photo, index) => <button type="button" key={`${photo.src}-${index}`} onClick={() => onIndexChange(index)} aria-label={`Show image ${index + 1}: ${photo.caption}`} aria-current={index === activeIndex}>
                <img src={photo.preview || photo.src} alt="" referrerPolicy="no-referrer" />
              </button>)}
            </div>}
            <footer className="gallery-lightbox-footer"><span>{images.length > 1 ? t({en:"Use arrow keys to browse",ne:"तस्बिर हेर्न तीर कुञ्जी प्रयोग गर्नुहोस्"}) : t({en:"Press Esc to close",ne:"बन्द गर्न Esc थिच्नुहोस्"})}</span>{images.length > 1 && <span>{footerText || t({en:"{index} of {total} images",ne:"{total} मध्ये {index} तस्बिर"},{index:localizeDigits(activeIndex+1,locale),total:localizeDigits(images.length,locale)})}</span>}</footer>
          </div>
        </div>
  )
}
