'use client'

import { useEffect, useState } from 'react'
import { Expand, X } from 'lucide-react'

/**
 * Official portrait with the project gallery lightbox behaviour: click the
 * photo (or tab to it and press Enter) to see it full size in the same
 * modal the project photos use. Esc, the close button or a click outside
 * closes it.
 */
export function LeaderPhotoLightbox({
  photo,
  name,
  office,
  area,
  sourceLabel,
}: {
  photo: string
  name: string
  office: string
  area: string
  sourceLabel: string
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        className="leader-photo-button"
        onClick={() => setOpen(true)}
        aria-label={`View full portrait of ${name}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="leader-photo leader-photo-lg" src={photo} alt={name} width={140} height={170} />
        <span className="leader-photo-expand">
          <Expand size={13} /> View
        </span>
      </button>

      {open && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`Portrait of ${name}`} onClick={() => setOpen(false)}>
          <div className="gallery-lightbox-shell leader-photo-shell" onClick={event => event.stopPropagation()}>
            <header className="gallery-lightbox-header">
              <div>
                <span className="gallery-lightbox-kicker">OFFICIAL PORTRAIT</span>
                <strong>{name}</strong>
              </div>
              <div className="gallery-lightbox-controls">
                <button type="button" className="gallery-control" onClick={() => setOpen(false)} aria-label="Close portrait">
                  <X size={19} />
                </button>
              </div>
            </header>
            <div className="gallery-stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt={name} />
            </div>
            <div className="gallery-photo-meta">
              <p>{name}</p>
              <span>
                {office} · {area} · Portrait from {sourceLabel}
              </span>
            </div>
            <footer className="gallery-lightbox-footer">
              <span>Press Esc or click outside to close</span>
            </footer>
          </div>
        </div>
      )}
    </>
  )
}
