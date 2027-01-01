'use client'

import { useLanguage } from '@/components/language-provider'
import { localizeDigits, formatLocaleDate, type Locale } from '@/lib/i18n'

import { useState } from 'react'
import { GalleryLightbox } from '@/components/gallery-lightbox'
import { Expand } from 'lucide-react'
import type { ProjectPhoto } from '@/lib/types'

type ProjectGalleryProps = {
  images: ProjectPhoto[]
  projectName: string
}

export function ProjectGallery({ images, projectName }: ProjectGalleryProps) {
  const {t,locale}=useLanguage()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const orderedImages = [...images].sort((a, b) => (b.capturedAt || b.publishedAt || '').localeCompare(a.capturedAt || a.publishedAt || ''))
  const showImage = (index: number) => setActiveIndex((index + orderedImages.length) % orderedImages.length)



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

      {activeIndex !== null && <GalleryLightbox
        images={orderedImages.map(photo => ({
          ...photo,
          alt: photo.caption || projectName,
          metadata: (photo.credit || t({en:'Photo credit not provided',ne:'तस्बिरको श्रेय खुलाइएको छैन'})) + (photo.capturedAt ? ` · Photo taken ${formatPhotoDate(photo.capturedAt,locale)}` : photo.publishedAt ? ` · Capture date unavailable · Story published ${formatPhotoDate(photo.publishedAt,locale)}` : ' · Photo date unavailable'),
        }))}
        activeIndex={activeIndex}
        onIndexChange={showImage}
        onClose={() => setActiveIndex(null)}
        title={projectName}
        kicker={t({en:'PROJECT PHOTOS',ne:'आयोजनाका तस्बिर'})}
        footerText={t({en:'{index} of {total} photos · newest first',ne:'{total} मध्ये {index} तस्बिर · नयाँ पहिले'},{index:localizeDigits(activeIndex+1,locale),total:localizeDigits(orderedImages.length,locale)})}
      />}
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
