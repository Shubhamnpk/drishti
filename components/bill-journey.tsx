'use client'

import { useState } from 'react'
import { ChevronDown, MoveRight } from 'lucide-react'
import type { BillPhase } from '@/lib/parliament'
import { ROMAN_NUMERALS, billStateWord, formatAdDate } from '@/lib/bill-labels'

function phaseSteps(phase: BillPhase) {
  return phase.processes.flatMap(process => process.steps)
}

function shortHouse(phase: BillPhase): string {
  if (phase.house === 'na') return 'NA'
  if (phase.house === 'hor') return 'HoR'
  return phase.houseLabel || ''
}

function ProcessSteps({ phase }: { phase: BillPhase }) {
  return (
    <div className="bill-phase-body">
      {phase.processes.map((process, pi) => (
        <div className="bill-process" key={`${process.title}-${pi}`}>
          <h4 className="bill-process-title">
            {process.title}
            {process.state === 'current' && <span className="bill-process-now">underway</span>}
          </h4>
          <ol className="bill-steps">
            {process.steps.map((step, si) => (
              <li key={`${step.title}-${si}`} className={`bill-step is-${step.state}`}>
                {step.dateIso || step.dateLabel ? (
                  <time className="bill-step-date" dateTime={step.dateIso ?? undefined}>
                    {step.dateIso ? formatAdDate(step.dateIso) : step.dateLabel}
                  </time>
                ) : (
                  <span className="bill-step-date is-empty" aria-hidden="true">—</span>
                )}
                <span className="bill-step-dot" aria-hidden="true" />
                <span className="bill-step-title">
                  {step.title}
                  {step.state === 'current' && <span className="bill-step-now">now</span>}
                </span>
                {step.documents.length > 0 && (
                  <span className="bill-step-docs">
                    {step.documents.map((doc, di) => (
                      <a
                        key={`${doc.url}-${di}`}
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="bill-step-doc"
                        title={`${doc.label} (PDF)`}
                        aria-label={`${doc.label} — PDF document`}
                      >
                        PDF ↗
                      </a>
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

export function BillJourney({ phases }: { phases: BillPhase[] }) {
  const defaultOpen = (() => {
    const current = phases.findIndex(phase => phase.state === 'current')
    return current >= 0 ? current : Math.max(0, phases.length - 1)
  })()
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen)

  const toggle = (index: number) =>
    setOpenIndex(prev => (prev === index ? null : index))
  const openPhase = (index: number) => setOpenIndex(index)

  return (
    <div className="bill-journey-flow">
      {/* ── The channel: the bill's route through both houses ── */}
      <div className="bill-channel" role="group" aria-label="Journey progress by phase">
        {phases.map((phase, i) => {
          const steps = phaseSteps(phase)
          const done = steps.filter(step => step.state === 'completed').length
          const pct = steps.length ? Math.round((done / steps.length) * 100) : 0
          const isCurrent = phase.state === 'current'
          const isOpen = openIndex === i
          return (
            <div key={`${phase.title}-${i}`} className="bill-channel-item">
              {i > 0 && (
                <span className="bill-channel-arrow" aria-hidden="true">
                  <MoveRight size={15} />
                </span>
              )}
              <div
                className={`bill-channel-seg${isCurrent ? ' is-current' : ''}${isOpen ? ' is-open' : ''}`}
                style={{ flexGrow: Math.max(1, steps.length) }}
              >
                <span className="bill-channel-label">
                  {ROMAN_NUMERALS[i] ?? i + 1} · {shortHouse(phase)}
                  {isCurrent && <span className="bill-channel-now">now</span>}
                </span>
                <button
                  type="button"
                  className="bill-channel-bar"
                  onClick={() => openPhase(i)}
                  aria-expanded={isOpen}
                  aria-label={`Phase ${ROMAN_NUMERALS[i] ?? i + 1}, ${phase.title}: ${done} of ${steps.length} steps complete. ${isOpen ? 'Showing steps below.' : 'Show steps below.'}`}
                >
                  <span className="bill-channel-fill" style={{ width: `${pct}%` }} />
                  {isCurrent && (
                    <span
                      className="bill-channel-marker"
                      style={{ left: `${pct}%` }}
                      aria-hidden="true"
                    />
                  )}
                </button>
                <span className="bill-channel-caption">
                  {done} of {steps.length} steps
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Phases, unfolded on demand ── */}
      <div className="bill-phases">
        {phases.map((phase, i) => {
          const steps = phaseSteps(phase)
          const done = steps.filter(step => step.state === 'completed').length
          const isOpen = openIndex === i
          return (
            <section
              key={`${phase.title}-${i}`}
              className={`bill-phase${isOpen ? ' is-open' : ''}`}
              aria-label={phase.title}
            >
              <button
                type="button"
                className="bill-phase-head"
                onClick={() => toggle(i)}
                aria-expanded={isOpen}
              >
                <span className="bill-phase-roman" aria-hidden="true">
                  {ROMAN_NUMERALS[i] ?? i + 1}
                </span>
                <span className="bill-phase-titles">
                  {phase.kicker && <span className="bill-phase-kicker">{phase.kicker}</span>}
                  <span className="bill-phase-name">{phase.title}</span>
                </span>
                <span className="bill-phase-summary" aria-hidden="true">
                  <span className="bill-phase-dots">
                    {phase.processes.map((process, pi) => (
                      <span
                        key={pi}
                        className={`bill-phase-dot is-${process.state ?? 'upcoming'}`}
                        title={process.title}
                      />
                    ))}
                  </span>
                  <span className="bill-phase-count">
                    {done}/{steps.length}
                  </span>
                  <span className="bill-phase-state">{billStateWord(phase.state)}</span>
                  <ChevronDown size={15} className="bill-phase-chevron" aria-hidden="true" />
                </span>
              </button>
              {isOpen && <ProcessSteps phase={phase} />}
            </section>
          )
        })}
      </div>
    </div>
  )
}
