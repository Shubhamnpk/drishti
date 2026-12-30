import { ContentText } from '@/components/content-language'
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
    <main id="main-content" className="mx-auto w-full max-w-[88rem] flex-1 px-3 py-5 sm:px-7 sm:py-8">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 rounded-t-2xl bg-[#112b47] px-5 py-5 text-white sm:px-8 sm:py-7">
        <div className="min-w-0">
          <p className="mb-1 font-[family-name:var(--font-devanagari)] text-base leading-relaxed text-[#c8dcf4] sm:text-lg"><ContentText label="Original English edition" /></p>
          <h1 className="font-[Georgia,serif] text-[clamp(2rem,4.5vw,3.7rem)] font-normal leading-[1.03] tracking-[-0.035em]"><ContentText label="Constitution of Nepal" /></h1>
          <p className="mt-2 text-sm leading-relaxed text-[#d4e2f2]"><ContentText label="Nepal Law Commission English edition, amended through 2020." /></p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <a href={CONSTITUTION_PDF} download className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-3.5 text-sm font-semibold text-[#112b47] hover:bg-[#e5eeff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            <Download size={16} aria-hidden /> <ContentText label="Download PDF" />
          </a>
          <a href={CONSTITUTION_SOURCE} className="inline-flex min-h-10 items-center gap-1.5 rounded-sm text-sm font-medium text-[#d4e2f2] hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            <ContentText label="Law Commission editions" /> <ArrowUpRight size={14} aria-hidden />
          </a>
        </div>
      </header>
      <ConstitutionReader entries={index.entries} pageCount={index.pages} />
    </main>
  )
}
