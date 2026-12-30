'use client'

import { useLanguage } from '@/components/language-provider'
import { localizeDigits, formatLocaleDate, type Locale } from '@/lib/i18n'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import type { ProjectPhoto } from '@/lib/types'

type ProjectGalleryProps = {
  images: ProjectPhoto[]
  projectName: string
}

export function ProjectGallery({ images, projectName }: ProjectGalleryProps) {
  const {t,locale}=useLanguage()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const isOpen = activeIndex !== null

  const orderedImages = [...images].sort((a, b) => (b.capturedAt || b.publishedAt || '').localeCompare(a.capturedAt || a.publishedAt || ''))
  const showImage = (index: number) => setActiveIndex((index + orderedImages.length) % orderedImages.length)

  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null)
      if (event.key === 'ArrowRight') setActiveIndex(index => index === null ? null : (index + 1) % orderedImages.length)
      if (event.key === 'ArrowLeft') setActiveIndex(index => index === null ? null : (index - 1 + orderedImages.length) % orderedImages.length)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [orderedImages.length, isOpen])

  if (!images.length) return null

  return (
    <>
      <div className={`project-gallery-grid${orderedImages.length === 1 ? ' single' : ''}`}>
        {orderedImages.map((photo, index) => (
          <button
            key={`${photo.src}-${index}`}
            type="button"
            className={`project-gallery-tile${index === 0 ? ' featured' : ''}`}
            onClick={() => showImage(index)}
            aria-label={t({en:'Open image {index} of {total} for {project}',ne:'{project} का {total} मध्ये {index} तस्बिर खोल्नुहोस्'},{index:localizeDigits(index+1,locale),total:localizeDigits(images.length,locale),project:projectName})}
          >
            <img src={photo.src} alt={photo.caption || `Photo ${index + 1} for ${projectName}`} loading={index === 0 ? 'eager' : 'lazy'} referrerPolicy="no-referrer" />
            {index === 0 && (
              <span className="project-gallery-feature-copy">
                <strong>{photo.caption || `${projectName} project photo`}</strong>
                <span>{photo.credit || t({en:'Photo credit not provided',ne:'तस्बिरको स्रोत उल्लेख छैन'})}{photo.capturedAt ? ` · ${formatPhotoDate(photo.capturedAt,locale)}` : photo.publishedAt ? ` · Published ${formatPhotoDate(photo.publishedAt,locale)}` : ''}</span>
              </span>
            )}
            <span className="project-gallery-expand"><Expand size={15} /> {t({en:'View',ne:'हेर्नुहोस्'})}</span>
          </button>
        ))}
      </div>

      {activeIndex !== null && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`${projectName} photo gallery`} onClick={() => setActiveIndex(null)}>
          <div className="gallery-lightbox-shell" onClick={event => event.stopPropagation()}>
            <header className="gallery-lightbox-header">
              <div>
                <span className="gallery-lightbox-kicker">{t({en:"PROJECT PHOTOS",ne:"आयोजनाका तस्बिर"})}</span>
                <strong>{projectName}</strong>
              </div>
              <div className="gallery-lightbox-controls">
                <span className="gallery-lightbox-count">{localizeDigits(activeIndex+1,locale)} <span>/</span> {localizeDigits(orderedImages.length,locale)}</span>
                <button type="button" className="gallery-control" onClick={() => setActiveIndex(null)} aria-label={t({en:"Close gallery",ne:"तस्बिर ग्यालरी बन्द गर्नुहोस्"})}><X size={19} /></button>
              </div>
            </header>
            <div className="gallery-stage">
              <img src={orderedImages[activeIndex].src} alt={orderedImages[activeIndex].caption || `Photo ${activeIndex + 1} for ${projectName}`} referrerPolicy="no-referrer" />
              {orderedImages.length > 1 && <>
                <button type="button" className="gallery-arrow previous" onClick={() => showImage(activeIndex - 1)} aria-label={t({en:"Previous image",ne:"अघिल्लो तस्बिर"})}><ChevronLeft size={22} /></button>
                <button type="button" className="gallery-arrow next" onClick={() => showImage(activeIndex + 1)} aria-label={t({en:"Next image",ne:"अर्को तस्बिर"})}><ChevronRight size={22} /></button>
              </>}
            </div>
            <div className="gallery-photo-meta">
              <p>{orderedImages[activeIndex].caption}</p>
              <span>{orderedImages[activeIndex].credit || t({en:'Photo credit not provided',ne:'तस्बिरको स्रोत उल्लेख छैन'})}{orderedImages[activeIndex].capturedAt ? ` · Photo taken ${formatPhotoDate(orderedImages[activeIndex].capturedAt,locale)}` : orderedImages[activeIndex].publishedAt ? ` · Capture date unavailable · Story published ${formatPhotoDate(orderedImages[activeIndex].publishedAt,locale)}` : ' · Photo date unavailable'}</span>
              {orderedImages[activeIndex].sourceUrl && <a href={orderedImages[activeIndex].sourceUrl} target="_blank" rel="noreferrer">{t({en:"Open original source",ne:"मूल स्रोत खोल्नुहोस्"})} <Expand size={11} /></a>}
            </div>
            {orderedImages.length > 1 && <div className="gallery-filmstrip" aria-label={t({en:"Choose a photo",ne:"तस्बिर छान्नुहोस्"})}>
              {orderedImages.map((photo, index) => <button type="button" key={`${photo.src}-${index}`} onClick={() => setActiveIndex(index)} aria-label={`Show image ${index + 1}: ${photo.caption}`} aria-current={index === activeIndex}>
                <img src={photo.src} alt="" referrerPolicy="no-referrer" />
              </button>)}
            </div>}
            <footer className="gallery-lightbox-footer"><span>{t({en:"Use arrow keys to browse",ne:"तस्बिर हेर्न तीर कुञ्जी प्रयोग गर्नुहोस्"})}</span><span>{t({en:'{index} of {total} photos · newest first',ne:'{total} मध्ये {index} तस्बिर · नयाँ पहिले'},{index:localizeDigits(activeIndex+1,locale),total:localizeDigits(orderedImages.length,locale)})}</span></footer>
          </div>
        </div>
      )}
    </>
  )
}

function formatPhotoDate(value: string, locale: Locale = 'en') {
  if (/^\d{4}-\d{2}$/.test(value)) {
    const date = new Date(`${value}-01T00:00:00Z`)
    return locale==='ne' ? formatLocaleDate(date,locale,{timeZone:'UTC',month:'short',year:'numeric'}) : new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(date)
  }
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`)
  if (!Number.isFinite(date.getTime())) return value
  return locale==='ne' ? formatLocaleDate(date,locale,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}) : new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}
