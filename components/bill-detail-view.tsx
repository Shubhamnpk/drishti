import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { billSteps, type BillDetail, type BillSummaryItem } from '@/lib/parliament'
import { CATEGORY_LABEL, HOUSE_LABEL, KIND_LABEL, formatAdDate } from '@/lib/bill-labels'
import { BillJourney } from '@/components/bill-journey'

export function BillDetailView({
  detail,
  summary,
  related,
}: {
  detail: BillDetail
  summary: BillSummaryItem | null
  related: BillSummaryItem[]
}) {
  const steps = billSteps(detail)
  const completedSteps = steps.filter(s => s.state === 'completed').length
  const primaryDoc =
    detail.documents.find(d => d.slug === 'bill_registration') ?? detail.documents[0] ?? null
  const isCompleted = detail.status === 'completed'
  // Portal quirk: steps that never happened stay "upcoming" with no date even
  // after later steps complete. Footnote it rather than hiding it.
  const hasSkippedSteps = steps.some(
    (s, i) => s.state === 'upcoming' && !s.dateLabel && steps.slice(0, i).some(p => p.state === 'completed'),
  )

  return (
    <div className="content-wrap bill-detail-wrap pb-[1rem]!">
      <Link href="/bills" className="bill-back-link inline-flex items-center gap-[.35rem] mb-[.8rem] text-[.76rem] font-semibold text-text-tertiary [&:hover]:text-accent">
        <ArrowLeft size={14} aria-hidden="true" /> All bills
      </Link>

      <article className="bill-sheet">
        {/* ── The file head ── */}
        <header className="relative">
          <div className="flex items-baseline justify-between gap-[1rem] flex-wrap">
            <p className="m-0 text-[.62rem] tracking-[.14em] uppercase font-bold text-text-tertiary">
              Federal Parliament
              {detail.registrationNoRaw ? ` · Bill ${detail.registrationNoRaw}` : ''}
              {summary?.sessionLabel ? ` · Session ${summary.sessionLabel}` : ''}
            </p>
            <p className={(`bill-sheet-status${isCompleted ? ' is-done' : ''}`) + " inline-flex items-center gap-[0.4rem] m-0 text-[0.7rem] font-bold tracking-[.04em] text-warning [&.is-done]:text-accent"}>
              <span className="w-[7px] h-[7px] rounded-[50%] bg-current" aria-hidden="true" />
              {isCompleted ? 'Completed' : 'In progress'}
            </p>
          </div>

          {isCompleted && (
            <p className="bill-stamp absolute top-[2.4rem] right-[.5rem] m-0 pointer-events-none [transform:rotate(-5deg)] text-accent [border:2px_solid_var(--accent)] rounded-[4px] [padding:.45rem_.8rem] text-[.68rem] font-extrabold tracking-[.16em] uppercase opacity-[.8] max-w-[240px] text-center leading-[1.5] max-[640.01px]:static max-[640.01px]:inline-block max-[640.01px]:mt-[.8rem] max-[640.01px]:[transform:rotate(-3deg)]" aria-hidden="true">
              {detail.currentStageLabel ?? 'Certified'}
            </p>
          )}

          <h1 className="font-[family-name:var(--font-serif)] font-medium tracking-[-.02em] leading-[1.18] text-[clamp(1.7rem,_3.4vw,_2.5rem)] [margin:.7rem_0_.55rem] max-w-[30ch]">{detail.title}</h1>

          <p className="bill-sheet-byline m-0 text-[.82rem] leading-[1.6] text-text-secondary [&_span_+_span::before]:[content:'·'] [&_span_+_span::before]:[margin:0_.5rem] [&_span_+_span::before]:text-text-tertiary">
            {detail.ministry && <span>{detail.ministry}</span>}
            {detail.presenter && <span>{detail.presenter}</span>}
          </p>

          <dl className="bill-record-strip grid [grid-template-columns:repeat(auto-fit,_minmax(140px,_1fr))] gap-[1rem_1.5rem] [margin:1.5rem_0_0] [padding:1rem_0] [border-top:1px_solid_var(--border)] [border-bottom:1px_solid_var(--border-light)]">
            <div>
              <dt className="text-[0.56rem] tracking-[.11em] uppercase font-bold text-text-tertiary">Registered</dt>
              <dd className="[margin:.22rem_0_0] text-[0.84rem] font-semibold">{formatAdDate(detail.registeredDate)}</dd>
            </div>
            <div>
              <dt className="text-[0.56rem] tracking-[.11em] uppercase font-bold text-text-tertiary">Origin</dt>
              <dd className="[margin:.22rem_0_0] text-[0.84rem] font-semibold">{summary ? HOUSE_LABEL[summary.originHouse] : '—'}</dd>
            </div>
            <div>
              <dt className="text-[0.56rem] tracking-[.11em] uppercase font-bold text-text-tertiary">Type</dt>
              <dd className="[margin:.22rem_0_0] text-[0.84rem] font-semibold">
                {CATEGORY_LABEL[detail.category]} · {KIND_LABEL[detail.kind]}
              </dd>
            </div>
            <div>
              <dt className="text-[0.56rem] tracking-[.11em] uppercase font-bold text-text-tertiary">Days in process</dt>
              <dd className="[margin:.22rem_0_0] text-[0.84rem] font-semibold">{detail.daysInProcess != null ? `${detail.daysInProcess}` : '—'}</dd>
            </div>
            <div>
              <dt className="text-[0.56rem] tracking-[.11em] uppercase font-bold text-text-tertiary">Steps on record</dt>
              <dd className="[margin:.22rem_0_0] text-[0.84rem] font-semibold">
                {completedSteps} of {steps.length}
              </dd>
            </div>
          </dl>

          <p className="bill-sheet-actions flex gap-[1.4rem] flex-wrap [margin:1rem_0_0] text-[.8rem]">
            {primaryDoc && (
              <a href={primaryDoc.url} target="_blank" rel="noreferrer" className="is-primary inline-flex items-center gap-[0.3rem] font-bold text-accent underline [text-decoration-color:var(--accent-light)] [text-underline-offset:3px] [&:hover]:text-accent [&:hover]:[text-decoration-color:var(--accent-light)]">
                Bill document (PDF) <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
            <a href={detail.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-[0.3rem] font-semibold text-text-secondary underline [text-decoration-color:var(--border)] [text-underline-offset:3px] [&:hover]:text-accent [&:hover]:[text-decoration-color:var(--accent)]">
              Official record at Parliament <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </p>
        </header>

        <div className="bill-sheet-grid">
          {/* ── Main column ── */}
          <div className="bill-sheet-main">
            <section id="bill-journey" className="bill-section" aria-label="Legislative journey">
              <p className="bill-section-label m-0 text-[.6rem] tracking-[.14em] uppercase font-bold text-accent">Legislative journey</p>
              <h2 className="[font-family:var(--font-serif)] font-medium text-[clamp(1.25rem,_2vw,_1.55rem)] tracking-[-0.02em] [margin:.3rem_0_0]">How it made its way through Parliament</h2>
              <p className="[margin:.35rem_0_0] text-[.74rem] text-text-tertiary tabular-nums">
                {completedSteps} of {steps.length} steps are on the official record so far.
                Select a phase — or its stretch of the channel — to unfold its steps.
              </p>

              <BillJourney phases={detail.phases} />

              {hasSkippedSteps && (
                <p className="bill-footnote [margin:1.3rem_0_0] text-[.72rem] leading-[1.65] italic text-text-tertiary">
                  * Some steps still show as upcoming with no date, even where later steps are complete.
                  The portal only dates a step when that proceeding happened under that name — debate held
                  in committee, for instance, can leave the house step blank. The bill has not gone backwards.
                </p>
              )}
            </section>

            {detail.summaryParagraphs.length > 0 && (
              <section className="bill-section" aria-label="Bill summary">
                <p className="bill-section-label m-0 text-[.6rem] tracking-[.14em] uppercase font-bold text-accent">Summary</p>
                <h2 className="[font-family:var(--font-serif)] font-medium text-[clamp(1.25rem,_2vw,_1.55rem)] tracking-[-0.02em] [margin:.3rem_0_0]">What the bill proposes</h2>
                <div className="bill-summary-prose mt-[.9rem]">
                  <p className="is-lead [margin:0_0_.9rem] text-[1rem] leading-[1.7] text-text [&:last-child]:mb-[0] [&::first-letter]:[font-family:var(--font-serif)] [&::first-letter]:text-[2.6em] [&::first-letter]:[float:left] [&::first-letter]:leading-[.85] [&::first-letter]:[padding:.06em_.12em_0_0] [&::first-letter]:text-accent [&::first-letter]:font-medium">{detail.summaryParagraphs[0]}</p>
                  {detail.summaryParagraphs.slice(1).map((para, i) => (
                    <p key={i} className="[margin:0_0_.9rem] text-[.88rem] leading-[1.75] text-text-secondary [&:last-child]:mb-[0]">{para}</p>
                  ))}
                </div>
                <p className="bill-footnote [margin:1.3rem_0_0] text-[.72rem] leading-[1.65] italic text-text-tertiary">
                  Published by the Federal Parliament portal, in English. The authoritative text is in the
                  PDF documents.
                </p>
              </section>
            )}
          </div>

          {/* ── Side column ── */}
          <aside className="bill-side">
            <section className="bill-side-section" aria-label="Bill details">
              <h2 className="[font-family:var(--font-serif)] [font-weight:550] text-[1.05rem] tracking-[-.015em] [margin:0_0_.6rem]">The record</h2>
              <dl className="bill-details-list m-0 grid [grid-template-columns:1fr_1fr] gap-[.85rem_1rem] [&_>_div]:min-w-0 [&_>_div.is-wide]:[grid-column:1_/_-1]">
                <div>
                  <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Registration no.</dt>
                  <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{detail.registrationNoRaw || detail.registrationNo || '—'}</dd>
                </div>
                {summary?.sessionLabel && (
                  <div>
                    <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Session</dt>
                    <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{summary.sessionLabel}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Registered</dt>
                  <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{formatAdDate(detail.registeredDate)}</dd>
                </div>
                <div>
                  <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Origin</dt>
                  <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{summary ? HOUSE_LABEL[summary.originHouse] : '—'}</dd>
                </div>
                <div>
                  <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Category</dt>
                  <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">Government Bill · {CATEGORY_LABEL[detail.category]}</dd>
                </div>
                <div>
                  <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Kind</dt>
                  <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{KIND_LABEL[detail.kind]} Bill</dd>
                </div>
                {detail.ministry && (
                  <div className="is-wide">
                    <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Ministry</dt>
                    <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{detail.ministry}</dd>
                  </div>
                )}
                {detail.presenter && (
                  <div className="is-wide">
                    <dt className="text-[0.56rem] tracking-[0.1em] uppercase font-bold text-text-tertiary">Presented by</dt>
                    <dd className="[margin:.18rem_0_0] text-[0.78rem] font-semibold leading-[1.45]">{detail.presenter}</dd>
                  </div>
                )}
              </dl>
            </section>

            {detail.documents.length > 0 && (
              <section className="bill-side-section" aria-label="Documents">
                <h2 className="[font-family:var(--font-serif)] [font-weight:550] text-[1.05rem] tracking-[-.015em] [margin:0_0_.6rem]">Documents</h2>
                <ul className="list-none m-0 p-0">
                  {detail.documents.map((doc, i) => (
                    <li key={`${doc.url}-${i}`}>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="bill-doc-row flex items-baseline gap-[.7rem] [padding:.55rem_0] [border-bottom:1px_solid_var(--border-light)] text-text [&:hover_strong]:text-accent">
                        <span className="bill-doc-copy flex-1 min-w-0 flex flex-col gap-[.05rem]">
                          <strong className="text-[0.78rem] font-semibold [transition:color_0.15s_ease]">{doc.label}</strong>
                          {doc.stepLabel && <small className="text-[0.66rem] text-text-tertiary">{doc.stepLabel}</small>}
                        </span>
                        <span className="inline-flex items-center gap-[.15rem] shrink-0 text-[.66rem] font-bold tracking-[.06em] text-danger">
                          PDF <ArrowUpRight size={11} aria-hidden="true" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="bill-side-source m-0 text-[.7rem] leading-[1.65] text-text-tertiary">
              Recorded from the Federal Parliament digital portal; documents open on Parliament&apos;s own
              file server. Drishti refreshes this file hourly and never alters the official text.{' '}
              <a href={detail.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-accent underline [text-decoration-color:var(--accent-light)] [text-underline-offset:3px]">
                View the original
              </a>
            </p>
          </aside>
        </div>
      </article>

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="mt-[2rem]" aria-label="Related bills">
          <div className="bill-related-head flex items-baseline justify-between gap-[1rem] flex-wrap">
            <h2 className="[font-family:var(--font-serif)] font-medium text-[1.25rem] tracking-[-0.02em] m-0">More from the directory</h2>
            <Link href="/bills" className="inline-flex items-center gap-1 text-[0.74rem] font-bold text-accent">
              Full directory <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <ul className="list-none [margin:.7rem_0_0] p-0">
            {related.map(bill => (
              <li key={bill.id}>
                <Link href={`/bills/${bill.id}`} className="bill-related-row flex items-baseline justify-between gap-[1.2rem] [padding:.7rem_0] [border-bottom:1px_solid_var(--border-light)] max-[640.01px]:flex-col max-[640.01px]:gap-[.15rem] [&:hover_.bill-related-title]:text-accent">
                  <span className="bill-related-title [font-family:var(--font-serif)] text-[.95rem] [font-weight:550] leading-[1.4]">{bill.title}</span>
                  <span className="bill-related-meta shrink-0 text-[.68rem] text-text-tertiary tabular-nums text-right max-[640.01px]:text-left">
                    {bill.status === 'completed' ? 'Completed' : (bill.currentStageLabel ?? 'In progress')}
                    {' · '}
                    {formatAdDate(bill.registeredDate)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
