import { judiciaryMessages, judiciaryMessage } from '@/lib/judiciary-messages'
import { LocalizedText } from '@/components/language-provider'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'
import { JudiciaryDaily } from '@/components/judiciary/daily'
import { JudiciaryAnnual } from '@/components/judiciary/annual'
import { JUDICIARY_LATEST, JUDICIARY_SOURCES } from '@/lib/judiciary'
import { JUDICIARY_HISTORY } from '@/lib/judiciary-history'

export const metadata: Metadata = pageMetadata({
  title: 'Justice Tracker | Nepal judiciary',
  description: 'Explore Nepal court caseloads, case clearance, year-end pending cases, daily district court activity and official judicial institutions.',
  path: '/judiciary',
  keywords: ['Nepal judiciary', 'Nepal justice tracker', 'Supreme Court Nepal', 'Court backlog Nepal', 'district court hearings', 'न्यायपालिका', 'अदालत'],
})
const resources = [
  { title: 'Nepal Kanoon Patrika', description: 'Published precedents', url: JUDICIARY_SOURCES.precedents },
  { title: 'Full judgments and final orders', description: 'Official case search (CAPTCHA)', url: JUDICIARY_SOURCES.fullJudgments },
  { title: 'Judicial Council', description: 'Appointment and transfer notices', url: JUDICIARY_SOURCES.council },
  { title: 'Council bulletin 2083', description: 'Official publication, 3 Poush 2083', url: JUDICIARY_SOURCES.councilBulletin },
  { title: 'Daily cause list', description: 'Find your hearing on the court website', url: JUDICIARY_SOURCES.causeList },
] as const

export default function JudiciaryPage() {
  const periods = [...JUDICIARY_HISTORY.map(item => ({ ...item, reportEndPage: item.reportPages[1] })), JUDICIARY_LATEST]
  return (
    <main id="main-content" className="content-wrap space-y-5 pb-12 pt-5 sm:pt-6">
      <DatasetJsonLd name="Nepal judiciary annual court statistics" description="Cases and writs from the official Supreme Court of Nepal annual report for fiscal year 2081/82 (2024/25)." path="/judiciary" keywords={['Nepal judiciary', 'court cases', 'annual report', 'case disposal']}/>
      <JudiciaryAnnual periods={periods} />

      <JudiciaryDaily />

      <section id="court-directory" className="scroll-mt-20 rounded-xl border border-line bg-elevated shadow-sm" aria-labelledby="court-title">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-light px-4 py-4 sm:px-6"><div><p className="text-type-caption font-bold uppercase tracking-[.12em] text-accent"><LocalizedText message={judiciaryMessages["Court directory"]}/></p><h2 id="court-title" className="mt-1 text-xl font-semibold tracking-tight"><LocalizedText message={judiciaryMessages["Judicial institutions"]}/></h2></div><Link href="/leadership/organogram?target=judiciary" className="inline-flex items-center gap-1 text-xs font-semibold text-accent"><LocalizedText message={judiciaryMessages["View organogram"]}/>{' '}<ArrowUpRight size={13} aria-hidden="true"/></Link></div>
        <div className="grid grid-cols-3 divide-x divide-line-light px-2 py-4 sm:px-6">{[['1','Supreme Court'],['7','High Courts'],['77','District Courts']].map(([count,label])=><div key={label} className="px-2 sm:px-4"><strong className="block text-xl font-semibold tabular-nums sm:text-2xl">{count}</strong><p className="mt-1 text-type-label font-medium text-text-secondary sm:text-xs"><LocalizedText message={judiciaryMessage(label)}/></p></div>)}</div>
        <p className="px-4 pb-4 text-xs text-text-secondary sm:px-6"><LocalizedText message={judiciaryMessages["High Courts also sit at additional benches. Specialized courts and local judicial committees are separate."]}/>{' '}<a href={JUDICIARY_SOURCES.courts} target="_blank" rel="noreferrer" className="font-semibold text-accent underline-offset-2 hover:underline"><LocalizedText message={judiciaryMessages["Official court directory ↗"]}/></a></p>
      </section>

      <section id="official-records" className="scroll-mt-20 rounded-xl border border-line bg-elevated shadow-sm" aria-labelledby="records-title">
        <div className="border-b border-line-light px-4 py-4 sm:px-6"><p className="text-type-caption font-bold uppercase tracking-[.12em] text-accent"><LocalizedText message={judiciaryMessages["Original records"]}/></p><h2 id="records-title" className="mt-1 text-xl font-semibold tracking-tight"><LocalizedText message={judiciaryMessages["Judgments and appointments"]}/></h2></div>
        <ul className="divide-y divide-line-light px-4 sm:px-6">{resources.map(item=><li key={item.title}><a href={item.url} target="_blank" rel="noreferrer" className="flex items-start justify-between gap-3 py-3.5 text-sm hover:text-accent"><div><p className="font-semibold"><LocalizedText message={judiciaryMessage(item.title)}/></p><p className="mt-0.5 text-xs text-text-secondary"><LocalizedText message={judiciaryMessage(item.description)}/></p></div><ArrowUpRight size={14} className="mt-0.5 shrink-0 text-accent" aria-hidden="true"/></a></li>)}</ul>
        <p className="border-t border-line-light px-4 py-3 text-type-label leading-relaxed text-text-secondary sm:px-6"><LocalizedText message={judiciaryMessages["Precedents are selected publications, not every judgment. Appointment recommendations are not completed appointments. Certified court records remain authoritative; Drishti provides information, not legal advice."]}/></p>
      </section>
    </main>
  )
}