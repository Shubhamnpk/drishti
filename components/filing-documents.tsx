'use client'

import { useState, type CSSProperties } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import { useDocViewer } from './document-viewer-provider'
import { DocumentPickerModal, type PickerDocument } from './document-picker-modal'

type FilingDocumentsProps = {
  documents: PickerDocument[]
  title: string
  label: string
  style?: CSSProperties
}

/**
 * One entry point for a filing's PDFs.
 * A single document opens straight into the viewer; several open a picker.
 */
export function FilingDocuments({ documents, title, label, style }: FilingDocumentsProps) {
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
        className="text-primary"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '.25rem',
          fontSize: '.64rem',
          fontWeight: 650,
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          ...style,
        }}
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
