'use client'

import { useEffect } from 'react'
import { ChevronRight, FileText, X } from 'lucide-react'

export type PickerDocument = {
  url: string
  name: string
  submittedDate?: string
}

type DocumentPickerModalProps = {
  open: boolean
  onClose: () => void
  title: string
  documents: PickerDocument[]
  onSelect: (document: PickerDocument) => void
}

/** Shown only when a filing carries more than one PDF. Picks one to open. */
export function DocumentPickerModal({ open, onClose, title, documents, onSelect }: DocumentPickerModalProps) {
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} documents`}
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9998,
        background: 'rgba(5, 10, 18, 0.62)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(0.75rem, 3vw, 1.5rem)',
      }}
    >
      <div
        className="bg-card"
        style={{
          width: 'min(540px, 100%)',
          maxHeight: 'min(78vh, 640px)',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid var(--border)',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
        }}
      >
        <header
          className="bg-sunken"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '.75rem',
            padding: '.75rem 1rem',
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <strong
              style={{
                display: 'block',
                fontSize: '.82rem',
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {title}
            </strong>
            <span className="text-tertiary" style={{ display: 'block', marginTop: '.1rem', fontSize: '.64rem' }}>
              {documents.length} files attached · pick one to open
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document list"
            className="bg-card"
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 30,
              height: 30,
              borderRadius: 8,
              border: '1px solid var(--border)',
              color: 'var(--text)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={15} />
          </button>
        </header>
        <div style={{ overflowY: 'auto', padding: '.4rem' }}>
          {documents.map((document, index) => (
            <button
              key={`${document.url}-${index}`}
              type="button"
              onClick={() => onSelect(document)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '.55rem',
                width: '100%',
                padding: '.6rem .65rem',
                border: '1px solid transparent',
                borderRadius: 10,
                textAlign: 'left',
                color: 'var(--text)',
                background: 'none',
                cursor: 'pointer',
              }}
            >
              <span
                className="bg-sunken text-primary"
                style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, borderRadius: 8, flexShrink: 0 }}
              >
                <FileText size={15} />
              </span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <strong
                  style={{
                    display: 'block',
                    fontSize: '.74rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {document.name || `Document ${index + 1}`}
                </strong>
                {document.submittedDate ? (
                  <span className="text-tertiary" style={{ display: 'block', marginTop: '.1rem', fontSize: '.61rem' }}>
                    Submitted {document.submittedDate}
                  </span>
                ) : null}
              </span>
              <ChevronRight size={14} className="text-tertiary" style={{ flexShrink: 0 }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
