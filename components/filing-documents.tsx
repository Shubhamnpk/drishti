'use client'

import { useState, type CSSProperties } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDocViewer } from './document-viewer-provider'
import { DocumentPickerModal, type PickerDocument } from './document-picker-modal'

type FilingDocumentsProps = {
  documents: PickerDocument[]
  title: string
  label: string
  className?: string
  style?: CSSProperties
}

/**
 * One entry point for a filing's PDFs.
 * A single document opens straight into the viewer; several open a picker.
 */
export function FilingDocuments({ documents, title, label, className, style }: FilingDocumentsProps) {
  const { openDocument } = useDocViewer()
  const [pickerOpen, setPickerOpen] = useState(false)

  if (documents.length === 0) return null

  const open = (document: PickerDocument) => {
    setPickerOpen(false)
    openDocument(document.url, documents.length === 1 ? title : `${title} · ${document.name}`)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => (documents.length === 1 ? open(documents[0]!) : setPickerOpen(true))}
        className={cn(
          'inline-flex items-center gap-1 text-type-caption font-semibold text-primary bg-transparent border-0 p-0 cursor-pointer hover:underline',
          className,
        )}
        style={style}
      >
        <FileText size={10} />
        {label}
        {documents.length > 1 ? ` · ${documents.length} files` : ''}
        <ExternalLink size={9} />
      </button>
      {documents.length > 1 && (
        <DocumentPickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title={title}
          documents={documents}
          onSelect={open}
        />
      )}
    </>
  )
}
