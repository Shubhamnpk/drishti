'use client'
import { localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { billsMessages, billsMessage, billDateMessage, billAgeMessage } from '@/lib/bills-messages'
import { useLanguage } from '@/components/language-provider'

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
  const { t, locale } = useLanguage()
  return (
    <div className="bill-phase-body [padding:0_.15rem_1.1rem_calc(1.8rem_+_.9rem)] animate-bill-phase-in motion-reduce:animate-none max-[640.01px]:pl-[.15rem]">
      {phase.processes.map((process, pi) => (
        <div className="bill-process mt-[1.15rem] [&:first-child]:mt-[0.35rem]" key={`${process.title}-${pi}`}>
          <h4 className="flex items-baseline gap-[.5rem] [margin:0_0_.35rem] font-[family-name:var(--font-serif)] italic font-medium text-type-body text-text-secondary">
            {t(billsMessage(process.title))}
            {process.state === 'current' && <span className="[font-family:var(--font)] not-italic text-type-caption font-bold tracking-[.08em] uppercase text-warning">{t(billsMessages["underway"])}</span>}
          </h4>
          <ol className="list-none m-0 p-0">
            {process.steps.map((step, si) => (
              <li key={`${step.title}-${si}`} className={(`bill-step is-${step.state}`) + " grid [grid-template-columns:96px_14px_minmax(0,_1fr)_auto] [align-items:start] gap-[0.65rem] [padding:.55rem_0] [border-bottom:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:0] [&.is-current_.bill-step-dot]:[background:var(--warning)] [&.is-current_.bill-step-dot]:[border-color:var(--warning)] [&.is-current_.bill-step-dot]:[box-shadow:0_0_0_3px_var(--warning-light)] [&.is-current_.bill-step-title]:font-bold max-[640.01px]:[grid-template-columns:78px_12px_minmax(0,_1fr)]"}>
                {step.dateIso || step.dateLabel ? (
                  <time className="bill-step-date text-type-label font-semibold tabular-nums text-text-tertiary pt-[.12rem] whitespace-nowrap [&.is-empty]:[color:var(--border)] max-[640.01px]:text-type-caption" dateTime={step.dateIso ?? undefined}>
                    {step.dateIso ? t(billDateMessage(step.dateIso)) : step.dateLabel}
                  </time>
                ) : (
                  <span className="bill-step-date is-empty text-type-label font-semibold tabular-nums text-text-tertiary pt-[.12rem] whitespace-nowrap [&.is-empty]:[color:var(--border)] max-[640.01px]:text-type-caption" aria-hidden="true">—</span>
                )}
                <span className="bill-step-dot w-[8px] h-[8px] rounded-[50%] mt-[.38rem] [border:1.5px_solid_var(--border)] bg-elevated" aria-hidden="true" />
                <span className="bill-step-title text-type-support [font-weight:550] leading-[1.45] text-text">
                  {t(billsMessage(step.title))}
                  {step.state === 'current' && <span className="inline-block ml-[.5rem] [vertical-align:2px] text-type-caption font-extrabold tracking-[.1em] uppercase text-warning [border:1px_solid_var(--warning)] rounded-[3px] [padding:.08rem_.3rem]">{t(billsMessages["now"])}</span>}
                </span>
                {step.documents.length > 0 && (
                  <span className="bill-step-docs inline-flex gap-[.8rem] pt-[.18rem] max-[640.01px]:[grid-column:3] max-[640.01px]:pt-[0]">
                    {step.documents.map((doc, di) => (
                      <a
                        key={`${doc.url}-${di}`}
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="bill-step-doc inline-flex items-center gap-[.15rem] text-type-caption font-bold tracking-[.05em] text-accent whitespace-nowrap [&:hover]:underline [&:hover]:[text-underline-offset:2px]"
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
  const { t, locale } = useLanguage()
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
      <div className="bill-channel flex items-start gap-[.5rem] mt-[1.5rem] max-[640.01px]:gap-[.35rem]" role="group" aria-label={t(billsMessages["Journey progress by phase"])}>
        {phases.map((phase, i) => {
          const steps = phaseSteps(phase)
          const done = steps.filter(step => step.state === 'completed').length
          const pct = steps.length ? Math.round((done / steps.length) * 100) : 0
          const isCurrent = phase.state === 'current'
          const isOpen = openIndex === i
          return (
            <div key={`${phase.title}-${i}`} className="contents">
              {i > 0 && (
                <span className="bill-channel-arrow shrink-0 pt-[30px] text-text-tertiary inline-flex items-center max-[640.01px]:hidden" aria-hidden="true">
                  <MoveRight size={15} />
                </span>
              )}
              <div
                className={(`bill-channel-seg${isCurrent ? ' is-current' : ''}${isOpen ? ' is-open' : ''}`) + " [flex-basis:0] min-w-0 [&.is-current_.bill-channel-label]:text-accent [&.is-open_.bill-channel-bar]:[box-shadow:0_0_0_2px_var(--accent-light)] [&.is-open_.bill-channel-bar]:[border-color:var(--accent)] [&.is-current_.bill-channel-fill]:bg-accent [&.is-current_.bill-channel-caption]:text-accent [&.is-current_.bill-channel-caption]:font-bold"}
                style={{ flexGrow: Math.max(1, steps.length) }}
              >
                <span className="bill-channel-label flex items-baseline gap-[.4rem] whitespace-nowrap text-type-caption tracking-[.1em] uppercase font-bold text-text-tertiary mb-[.45rem]">
                  {ROMAN_NUMERALS[i] ?? i + 1} · {t(billsMessage(shortHouse(phase)))}
                  {isCurrent && <span className="text-type-micro font-extrabold text-warning [border:1px_solid_var(--warning)] rounded-[3px] [padding:.05rem_.28rem] tracking-[.08em]">{t(billsMessages["now"])}</span>}
                </span>
                <button
                  type="button"
                  className="bill-channel-bar relative block w-full h-[12px] p-0 rounded-[99px] bg-sunken [border:1px_solid_var(--border-light)] cursor-pointer [transition:box-shadow_.15s_ease,_border-color_.15s_ease] [&:hover]:[border-color:var(--accent)]"
                  onClick={() => openPhase(i)}
                  aria-expanded={isOpen}
                  aria-label={`Phase ${ROMAN_NUMERALS[i] ?? i + 1}, ${phase.title}: ${done} of ${steps.length} steps complete. ${isOpen ? 'Showing steps below.' : 'Show steps below.'}`}
                >
                  <span className="bill-channel-fill absolute [inset:0_auto_0_0] rounded-[99px] bg-accent [transition:width_.3s_ease]" style={{ width: `${pct}%` }} />
                  {isCurrent && (
                    <span
                      className="absolute top-[50%] w-[15px] h-[15px] rounded-[50%] [transform:translate(-50%,_-50%)] bg-elevated [border:2px_solid_var(--warning)] [box-shadow:inset_0_0_0_2.5px_var(--bg-elevated),_inset_0_0_0_6px_var(--warning)]"
                      style={{ left: `${pct}%` }}
                      aria-hidden="true"
                    />
                  )}
                </button>
                <span className="bill-channel-caption block mt-[.4rem] text-type-caption tabular-nums text-text-tertiary">
                  {t(billsMessages['{count} of {total} steps'],{count:localizeDigits(done,locale),total:localizeDigits(steps.length,locale)})}{' '}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Phases, unfolded on demand ── */}
      <div className="mt-[1.6rem]">
        {phases.map((phase, i) => {
          const steps = phaseSteps(phase)
          const done = steps.filter(step => step.state === 'completed').length
          const isOpen = openIndex === i
          return (
            <section
              key={`${phase.title}-${i}`}
              className={(`bill-phase${isOpen ? ' is-open' : ''}`) + " [border-top:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:1px_solid_var(--border-light)] [&.is-open_.bill-phase-chevron]:[transform:rotate(180deg)]"}
              aria-label={phase.title}
            >
              <button
                type="button"
                className="bill-phase-head flex items-center gap-[0.9rem] w-full text-left [padding:.85rem_.15rem] cursor-pointer [background:none] [border:0] [font:inherit] [color:inherit] [&:hover_.bill-phase-name]:text-accent"
                onClick={() => toggle(i)}
                aria-expanded={isOpen}
              >
                <span className="font-[family-name:var(--font-serif)] text-type-title-sm leading-[1] text-text-tertiary min-w-[1.8rem] text-center" aria-hidden="true">
                  {ROMAN_NUMERALS[i] ?? i + 1}
                </span>
                <span className="flex-1 min-w-0 flex flex-col">
                  {phase.kicker && <span className="text-type-caption tracking-[.12em] uppercase font-bold text-text-tertiary">{phase.kicker}</span>}
                  <span className="bill-phase-name [font-family:var(--font-serif)] [font-weight:550] text-type-lead tracking-[-.015em] leading-[1.3] mt-[.1rem] [transition:color_.15s_ease]">{t(billsMessage(phase.title))}</span>
                </span>
                <span className="flex items-center gap-[.7rem] shrink-0" aria-hidden="true">
                  <span className="inline-flex gap-[5px] items-center">
                    {phase.processes.map((process, pi) => (
                      <span
                        key={pi}
                        className={(`bill-phase-dot is-${process.state ?? 'upcoming'}`) + " w-[8px] h-[8px] rounded-[50%] [border:1.5px_solid_var(--border)] bg-elevated [&.is-current]:[background:var(--warning)] [&.is-current]:[border-color:var(--warning)] [&.is-current]:[box-shadow:0_0_0_3px_var(--warning-light)]"}
                        title={t(billsMessage(process.title))}
                      />
                    ))}
                  </span>
                  <span className="text-type-label font-bold tabular-nums text-text-secondary">
                    {localizeDigits(done,locale)}/{localizeDigits(steps.length,locale)}
                  </span>
                  <span className="bill-phase-state text-type-caption font-semibold italic text-text-tertiary whitespace-nowrap max-[640.01px]:hidden">{t(billsMessage(billStateWord(phase.state)))}</span>
                  <ChevronDown size={15} className="bill-phase-chevron text-text-tertiary [transition:transform_.18s_ease] shrink-0" aria-hidden="true" />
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
