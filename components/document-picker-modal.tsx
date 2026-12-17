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
      className="fixed inset-0 z-[9998] bg-[#050a12]/62 backdrop-blur-[6px] flex items-center justify-center p-[clamp(0.75rem,3vw,1.5rem)]"
    >
      <div className="bg-card w-[min(540px,100%)] max-h-[min(78vh,640px)] flex flex-col border border-line rounded-[16px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
        <header className="bg-sunken flex items-center justify-between gap-3 px-4 py-3 border-b border-line-light">
          <div className="min-w-0">
            <strong className="block text-[0.82rem] leading-[1.3] truncate">
              {title}
            </strong>
            <span className="text-tertiary block mt-[0.1rem] text-[0.64rem]">
              {documents.length} files attached · pick one to open
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document list"
            className="bg-card grid place-items-center w-[30px] h-[30px] rounded-md border border-line text-ink cursor-pointer shrink-0 transition-colors hover:bg-sunken"
          >
            <X size={15} />
          </button>
        </header>
        <div className="overflow-y-auto p-[0.4rem]">
          {documents.map((document, index) => (
            <button
              key={`${document.url}-${index}`}
              type="button"
              onClick={() => onSelect(document)}
              className="flex items-center gap-[0.55rem] w-full px-[0.65rem] py-[0.6rem] border border-transparent rounded-[10px] text-left text-ink cursor-pointer transition-colors hover:bg-sunken"
            >
              <span className="bg-sunken text-primary grid place-items-center w-[30px] h-[30px] rounded-md shrink-0">
                <FileText size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-[0.74rem] truncate">
                  {document.name || `Document ${index + 1}`}
                </strong>
                {document.submittedDate ? (
                  <span className="text-tertiary block mt-[0.1rem] text-[0.61rem]">
                    Submitted {document.submittedDate}
                  </span>
                ) : null}
              </span>
              <ChevronRight size={14} className="text-tertiary shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
