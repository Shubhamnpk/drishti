import type { ReactNode } from 'react'
import { FileText, ChevronDown } from 'lucide-react'
import { LocalizedText } from '@/components/language-provider'

/** Shared evidence rail: URLs must wrap without increasing the grid's min-content width. */
export function SourceEvidenceCard({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-line-light bg-card p-[1.1rem] shadow-sm [overflow-wrap:anywhere]">
      <div className="flex min-w-0 items-start gap-[0.6rem]">
        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-sunken text-primary">
          <FileText size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}

export function SourceEvidenceDescription({ text }: { text: string }) {
  const cutoff = 165
  if (text.length <= cutoff) {
    return <p className="mt-1 mb-0 text-secondary text-type-label leading-[1.55]">{text}</p>
  }
  const boundary = text.lastIndexOf(' ', cutoff)
  const preview = text.slice(0, boundary > 80 ? boundary : cutoff).trimEnd()
  return (
    <details className="group mt-1 text-secondary text-type-label leading-[1.55]">
      <summary className="list-none cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
        <span className="block group-open:hidden">{preview}…</span>
        <span className="mt-1 inline-flex items-center gap-1 text-primary font-semibold">
          <span className="group-open:hidden"><LocalizedText message={{ en: 'Show more', ne: 'थप हेर्नुहोस्' }} /></span>
          <span className="hidden group-open:inline"><LocalizedText message={{ en: 'Show less', ne: 'कम देखाउनुहोस्' }} /></span>
          <ChevronDown size={12} className="group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>
      <p className="mt-1 mb-0 [overflow-wrap:anywhere]">{text}</p>
    </details>
  )
}