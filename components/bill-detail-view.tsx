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
    <div className="content-wrap bill-detail-wrap">
      <Link href="/bills" className="bill-back-link">
        <ArrowLeft size={14} aria-hidden="true" /> All bills
      </Link>

      <article className="bill-sheet">
        {/* ── The file head ── */}
        <header className="bill-sheet-head">
          <div className="bill-sheet-topline">
            <p className="bill-sheet-kicker">
              Federal Parliament
              {detail.registrationNoRaw ? ` · Bill ${detail.registrationNoRaw}` : ''}
              {summary?.sessionLabel ? ` · Session ${summary.sessionLabel}` : ''}
            </p>
            <p className={`bill-sheet-status${isCompleted ? ' is-done' : ''}`}>
              <span className="bill-sheet-status-dot" aria-hidden="true" />
              {isCompleted ? 'Completed' : 'In progress'}
            </p>
          </div>

          {isCompleted && (
            <p className="bill-stamp" aria-hidden="true">
              {detail.currentStageLabel ?? 'Certified'}
            </p>
          )}

          <h1 className="bill-sheet-title">{detail.title}</h1>

          <p className="bill-sheet-byline">
            {detail.ministry && <span>{detail.ministry}</span>}
            {detail.presenter && <span>{detail.presenter}</span>}
          </p>

          <dl className="bill-record-strip">
            <div>
              <dt>Registered</dt>
              <dd>{formatAdDate(detail.registeredDate)}</dd>
            </div>
            <div>
              <dt>Origin</dt>
              <dd>{summary ? HOUSE_LABEL[summary.originHouse] : '—'}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>
                {CATEGORY_LABEL[detail.category]} · {KIND_LABEL[detail.kind]}
              </dd>
            </div>
            <div>
              <dt>Days in process</dt>
              <dd>{detail.daysInProcess != null ? `${detail.daysInProcess}` : '—'}</dd>
            </div>
            <div>
              <dt>Steps on record</dt>
              <dd>
                {completedSteps} of {steps.length}
              </dd>
            </div>
          </dl>

          <p className="bill-sheet-actions">
            {primaryDoc && (
              <a href={primaryDoc.url} target="_blank" rel="noreferrer" className="is-primary">
                Bill document (PDF) <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
            <a href={detail.sourceUrl} target="_blank" rel="noreferrer">
              Official record at Parliament <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </p>
        </header>

        <div className="bill-sheet-grid">
          {/* ── Main column ── */}
          <div className="bill-sheet-main">
            <section id="bill-journey" className="bill-section" aria-label="Legislative journey">
              <p className="bill-section-label">Legislative journey</p>
              <h2>How it made its way through Parliament</h2>
              <p className="bill-section-note">
                {completedSteps} of {steps.length} steps are on the official record so far.
                Select a phase — or its stretch of the channel — to unfold its steps.
              </p>

              <BillJourney phases={detail.phases} />

              {hasSkippedSteps && (
                <p className="bill-footnote">
                  * Some steps still show as upcoming with no date, even where later steps are complete.
                  The portal only dates a step when that proceeding happened under that name — debate held
                  in committee, for instance, can leave the house step blank. The bill has not gone backwards.
                </p>
              )}
            </section>

            {detail.summaryParagraphs.length > 0 && (
              <section className="bill-section" aria-label="Bill summary">
                <p className="bill-section-label">Summary</p>
                <h2>What the bill proposes</h2>
                <div className="bill-summary-prose">
                  <p className="is-lead">{detail.summaryParagraphs[0]}</p>
                  {detail.summaryParagraphs.slice(1).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <p className="bill-footnote">
                  Published by the Federal Parliament portal, in English. The authoritative text is in the
                  PDF documents.
                </p>
              </section>
            )}
          </div>

          {/* ── Side column ── */}
          <aside className="bill-side">
            <section className="bill-side-section" aria-label="Bill details">
              <h2>The record</h2>
              <dl className="bill-details-list">
                <div>
                  <dt>Registration no.</dt>
                  <dd>{detail.registrationNoRaw || detail.registrationNo || '—'}</dd>
                </div>
                {summary?.sessionLabel && (
                  <div>
                    <dt>Session</dt>
                    <dd>{summary.sessionLabel}</dd>
                  </div>
                )}
                <div>
                  <dt>Registered</dt>
                  <dd>{formatAdDate(detail.registeredDate)}</dd>
                </div>
                <div>
                  <dt>Origin</dt>
                  <dd>{summary ? HOUSE_LABEL[summary.originHouse] : '—'}</dd>
                </div>
                <div>
                  <dt>Category</dt>
                  <dd>Government Bill · {CATEGORY_LABEL[detail.category]}</dd>
                </div>
                <div>
                  <dt>Kind</dt>
                  <dd>{KIND_LABEL[detail.kind]} Bill</dd>
                </div>
                {detail.ministry && (
                  <div className="is-wide">
                    <dt>Ministry</dt>
                    <dd>{detail.ministry}</dd>
                  </div>
                )}
                {detail.presenter && (
                  <div className="is-wide">
                    <dt>Presented by</dt>
                    <dd>{detail.presenter}</dd>
                  </div>
                )}
              </dl>
            </section>

            {detail.documents.length > 0 && (
              <section className="bill-side-section" aria-label="Documents">
                <h2>Documents</h2>
                <ul className="bill-docs-list">
                  {detail.documents.map((doc, i) => (
                    <li key={`${doc.url}-${i}`}>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="bill-doc-row">
                        <span className="bill-doc-copy">
                          <strong>{doc.label}</strong>
                          {doc.stepLabel && <small>{doc.stepLabel}</small>}
                        </span>
                        <span className="bill-doc-format">
                          PDF <ArrowUpRight size={11} aria-hidden="true" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="bill-side-source">
              Recorded from the Federal Parliament digital portal; documents open on Parliament&apos;s own
              file server. Drishti refreshes this file hourly and never alters the official text.{' '}
              <a href={detail.sourceUrl} target="_blank" rel="noreferrer">
                View the original
              </a>
            </p>
          </aside>
        </div>
      </article>

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="bill-related" aria-label="Related bills">
          <div className="bill-related-head">
            <h2>More from the directory</h2>
            <Link href="/bills">
              Full directory <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <ul className="bill-related-list">
            {related.map(bill => (
              <li key={bill.id}>
                <Link href={`/bills/${bill.id}`} className="bill-related-row">
                  <span className="bill-related-title">{bill.title}</span>
                  <span className="bill-related-meta">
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
