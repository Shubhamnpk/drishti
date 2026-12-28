import type { Metadata } from 'next'
import { ArrowUpRight, Download } from 'lucide-react'
import { ConstitutionReader } from '@/components/constitution-reader'
import index from '@/lib/constitution-index.json'
import { CONSTITUTION_PDF, CONSTITUTION_READER, CONSTITUTION_SOURCE } from '@/lib/constitution'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Constitution of Nepal | Article and PDF reader',
  description: 'Search all 308 articles, 35 parts and nine schedules in the Nepal Law Commission’s English Constitution PDF, as amended through 2020.',
  path: CONSTITUTION_READER,
})

export default function ConstitutionPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">Constitution of Nepal</h1>
          <p className="mt-2 text-sm text-text-secondary">Nepal Law Commission English edition, through the Second Amendment (2020).</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a href={CONSTITUTION_PDF} download className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-bg-elevated px-3 text-sm font-semibold text-text hover:border-accent">
            <Download size={16} aria-hidden /> Download PDF
          </a>
          <a href={CONSTITUTION_SOURCE} className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
            Law Commission editions <ArrowUpRight size={14} aria-hidden />
          </a>
        </div>
      </header>
      <ConstitutionReader entries={index.entries} pageCount={index.pages} />
    </main>
  )
}
