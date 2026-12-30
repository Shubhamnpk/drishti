'use client'
import { localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { billsMessages, billsMessage, billDateMessage, billAgeMessage } from '@/lib/bills-messages'
import { useLanguage } from '@/components/language-provider'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Landmark,
  Phone,
  Search,
  X,
} from 'lucide-react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import {
  CATEGORY_LABEL,
  KIND_LABEL,
  formatAdDate,
  type BillOrgGroup,
} from '@/lib/bill-labels'
import { FEDERAL_AGENCIES, type GovernmentAgency } from '@/lib/government-agencies'
import type { BillStatus, BillSummaryItem } from '@/lib/parliament'

type Props = {
  group: BillOrgGroup | null
  bills: BillSummaryItem[]
  onClose: () => void
  onFilterDirectory: (orgKey: string) => void
}

function cleanDevanagari(value: string): string {
  return value
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\s*मन्त्रालय\s*$/, '')
    .replace(/[\s,]+/g, '')
    .trim()
}

function matchFederalAgency(group: BillOrgGroup): GovernmentAgency | null {
  const candidates = [group.name, ...group.variants].map(cleanDevanagari).filter(Boolean)
  if (!candidates.length) return null
  for (const ag of FEDERAL_AGENCIES) {
    if (!ag.nameNe) continue
    const agNe = cleanDevanagari(ag.nameNe)
    if (!agNe) continue
    if (candidates.some(c => c === agNe || (c.length >= 4 && (agNe.includes(c) || c.includes(agNe))))) {
      return ag
    }
  }
  return null
}

function progressPct(item: BillSummaryItem): number {
  return Math.round((item.progressDone / Math.max(1, item.progressTotal)) * 100)
}

export function BillMinistryModal({ group, bills, onClose, onFilterDirectory }: Props) {
  const { t, locale } = useLanguage()
  const [statusFilter, setStatusFilter] = useState<'all' | BillStatus>('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    setStatusFilter('all')
    setQuery('')
  }, [group?.key])

  useEscapeScrollLock(Boolean(group), onClose)

  const matchedAgency = useMemo(
    () => (group ? matchFederalAgency(group) : null),
    [group],
  )

  const stats = useMemo(() => {
    const inCommittee = bills.filter(b => /committee/i.test(b.currentStageLabel ?? '')).length
    const hor = bills.filter(b => b.originHouse === 'hor').length
    const na = bills.filter(b => b.originHouse === 'na').length
    const finance = bills.filter(b => b.category === 'finance').length
    const amendment = bills.filter(b => b.kind === 'amendment').length
    const completed = bills.filter(b => b.status === 'completed').length
    const inProgress = bills.length - completed
    const doneShare = bills.length > 0 ? Math.round((completed / bills.length) * 100) : 0
    return { inCommittee, hor, na, finance, amendment, completed, inProgress, doneShare }
  }, [bills])

  const filteredBills = useMemo(() => {
    const q = normalizeNepaliDigits(query.trim()).normalize('NFC').toLowerCase()
    return [...bills]
      .filter(b => {
        if (statusFilter !== 'all' && b.status !== statusFilter) return false
        if (!q) return true
        return `${b.title} ${b.registrationNoRaw ?? ''} ${b.presenter ?? ''} ${b.currentStageLabel ?? ''} ${b.sessionLabel ?? ''}`
          .toLowerCase()
          .includes(q)
      })
      .sort(
        (a, b) =>
          (b.lastUpdatedDate ?? b.registeredDate ?? '').localeCompare(
            a.lastUpdatedDate ?? a.registeredDate ?? '',
          ) || (b.registeredDate ?? '').localeCompare(a.registeredDate ?? ''),
      )
  }, [bills, query, statusFilter])

  if (!group) return null

  const agencyValidUrl = Boolean(
    matchedAgency?.website &&
      (matchedAgency.website.startsWith('http://') || matchedAgency.website.startsWith('https://')),
  )

  return (
    <div
      className="drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-ministry-modal-title"
    >
      <div
        className="relative ml-auto flex h-full w-full max-w-[620px] flex-col border-l border-line-light bg-card text-foreground shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line-light px-5 py-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent">
              <Landmark size={19} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="m-0 text-type-caption font-bold uppercase tracking-[0.08em] text-accent">
                {t(billsMessages["Ministry legislative profile"])}{' '}</p>
              <h2
                id="bill-ministry-modal-title"
                className="m-0 mt-0.5 font-serif text-type-title-sm font-medium leading-snug tracking-[-0.02em] text-foreground"
              >
                {group.name}
              </h2>
              {matchedAgency?.name && matchedAgency.name !== group.name && (
                <p className="m-0 mt-0.5 text-type-label text-secondary">
                  {matchedAgency.name}
                  {matchedAgency.acronym ? ` (${matchedAgency.acronym})` : ''}
                </p>
              )}
              {group.variants.length > 0 && (
                <p className="m-0 mt-1 text-type-caption text-tertiary">
                  {t(billsMessages["Includes"])}{' '}{group.variants.length} {t(billsMessages["merged portal spelling"])}{group.variants.length === 1 ? '' : 's'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(billsMessages["Close ministry details"])}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line-light bg-sunken text-secondary hover:border-accent hover:text-foreground cursor-pointer transition-colors"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Stats summary */}
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg border border-line-light bg-sunken/60 px-3 py-2.5">
                <span className="block text-type-caption uppercase tracking-[0.06em] text-tertiary">{t(billsMessages["Total bills"])}</span>
                <strong className="block mt-0.5 text-type-lead leading-none tabular-nums">{bills.length}</strong>
              </div>
              <div className="rounded-lg border border-line-light bg-sunken/60 px-3 py-2.5">
                <span className="block text-type-caption uppercase tracking-[0.06em] text-tertiary">{t(billsMessages["In progress"])}</span>
                <strong className="block mt-0.5 text-type-lead leading-none tabular-nums text-warning">
                  {localizeDigits(stats.inProgress,locale)}
                </strong>
              </div>
              <div className="rounded-lg border border-line-light bg-sunken/60 px-3 py-2.5">
                <span className="block text-type-caption uppercase tracking-[0.06em] text-tertiary">{t(billsMessages["In committee"])}</span>
                <strong className="block mt-0.5 text-type-lead leading-none tabular-nums">{localizeDigits(stats.inCommittee,locale)}</strong>
              </div>
              <div className="rounded-lg border border-line-light bg-sunken/60 px-3 py-2.5">
                <span className="block text-type-caption uppercase tracking-[0.06em] text-tertiary">{t(billsMessages["Certified"])}</span>
                <strong className="block mt-0.5 text-type-lead leading-none tabular-nums text-accent">
                  {localizeDigits(stats.completed,locale)}
                </strong>
              </div>
            </div>

            {/* Completion bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-type-caption text-tertiary mb-1">
                <span>{localizeDigits(stats.doneShare,locale)}{t(billsMessages["% certified into law"])}</span>
                <span>{group.latestDate ? `Latest activity ${t(billDateMessage(group.latestDate))}` : t(billsMessages["No activity date"])}</span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-border-light/70" aria-hidden="true">
                {stats.doneShare > 0 && (
                  <span className="h-full bg-accent" style={{ width: `${localizeDigits(stats.doneShare,locale)}%` }} />
                )}
                <span className="h-full bg-warning/80" style={{ width: `${100 - stats.doneShare}%` }} />
              </div>
            </div>

            {/* Breakdown pills */}
            <div className="mt-3 flex flex-wrap gap-1.5 text-type-caption">
              <span className="rounded-full border border-line-light bg-sunken px-2.5 py-0.5 text-secondary tabular-nums">
                {t(billsMessages["HoR origin:"])}{' '}<strong className="text-foreground">{localizeDigits(stats.hor,locale)}</strong>
              </span>
              <span className="rounded-full border border-line-light bg-sunken px-2.5 py-0.5 text-secondary tabular-nums">
                {t(billsMessages["NA origin:"])}{' '}<strong className="text-foreground">{localizeDigits(stats.na,locale)}</strong>
              </span>
              {stats.finance > 0 && (
                <span className="rounded-full border border-line-light bg-sunken px-2.5 py-0.5 text-secondary tabular-nums">
                  {t(billsMessages["Finance:"])}{' '}<strong className="text-foreground">{localizeDigits(stats.finance,locale)}</strong>
                </span>
              )}
              {stats.amendment > 0 && (
                <span className="rounded-full border border-line-light bg-sunken px-2.5 py-0.5 text-secondary tabular-nums">
                  {t(billsMessages["Amendments:"])}{' '}<strong className="text-foreground">{localizeDigits(stats.amendment,locale)}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Matched federal agency details */}
          {matchedAgency && (
            <div className="rounded-xl border border-line-light bg-sunken/50 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="m-0 flex items-center gap-1.5 text-type-caption font-bold uppercase tracking-[0.07em] text-tertiary">
                    <Building2 size={11} aria-hidden="true" />
                    {t(billsMessages["Agency record"])}{' '}</p>
                  <p className="m-0 mt-1 text-type-label leading-relaxed text-secondary">
                    {matchedAgency.description}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-type-caption text-secondary">
                {matchedAgency.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone size={11} className="text-tertiary" aria-hidden="true" />
                    {matchedAgency.phone}
                  </span>
                )}
                {agencyValidUrl && matchedAgency.website && (
                  <a
                    href={matchedAgency.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    <Globe size={11} aria-hidden="true" />
                    {t(billsMessages["Official site"])}{' '}<ExternalLink size={10} aria-hidden="true" />
                  </a>
                )}
                <Link
                  href={`/agencies?q=${encodeURIComponent(matchedAgency.acronym || matchedAgency.name)}`}
                  className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  {t(billsMessages["Open in Agencies directory"])}{' '}<ArrowRight size={11} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* Bills list inside modal */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h3 className="m-0 text-type-label font-bold uppercase tracking-[0.06em] text-secondary">
                {t(billsMessages["Bills &amp; laws ("])}{filteredBills.length})
              </h3>
              <div className="inline-flex rounded-lg border border-line-light bg-sunken p-0.5 text-type-caption">
                {(
                  [
                    ['all', 'All'],
                    ['in_progress', t(billsMessages["In progress"])],
                    ['completed', 'Certified'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={statusFilter === value}
                    onClick={() => setStatusFilter(value)}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                      statusFilter === value
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-secondary hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {bills.length > 4 && (
              <label className="mb-2.5 flex items-center gap-2 rounded-lg border border-line-light bg-sunken px-2.5 py-1.5 text-type-label focus-within:border-accent">
                <Search size={13} className="shrink-0 text-tertiary" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={t(billsMessages["Filter this ministry's bills..."])}
                  aria-label={t(billsMessages["Filter this ministry's bills"])}
                  className="w-full min-w-0 bg-transparent border-0 outline-none text-foreground placeholder:text-tertiary"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={t(billsMessages["Clear filter"])}
                    className="text-tertiary hover:text-foreground cursor-pointer border-0 bg-transparent p-0"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                )}
              </label>
            )}

            {filteredBills.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line-light px-4 py-6 text-center text-type-label text-tertiary">
                {t(billsMessages["No bills match this filter."])}{' '}</p>
            ) : (
              <ul className="m-0 list-none space-y-2 p-0">
                {filteredBills.map(bill => {
                  const done = bill.status === 'completed'
                  const pct = progressPct(bill)
                  return (
                    <li key={bill.id}>
                      <Link
                        href={`/bills/${bill.id}`}
                        className="group block rounded-lg border border-line-light bg-sunken/40 p-3 text-decoration-none transition-colors hover:border-accent hover:bg-accent-light/40"
                      >
                        <div className="flex items-center justify-between gap-2 text-type-caption">
                          <span className="font-semibold text-tertiary tabular-nums">
                            {bill.registrationNoRaw || bill.registrationNo || 'No reg.'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                              done
                                ? 'bg-accent-light text-accent'
                                : 'bg-warning/15 text-warning'
                            }`}
                          >
                            {done ? <Check size={10} aria-hidden="true" /> : null}
                            {done ? t(billsMessages["Certified"]) : t(billsMessages["In progress"])}
                          </span>
                        </div>
                        <p lang={/[\u0900-\u097F]/.test(bill.title) ? 'ne' : undefined} className="m-0 mt-1 text-type-support font-semibold leading-snug text-foreground group-hover:text-accent">
                          {bill.title}
                        </p>
                        <p className="m-0 mt-1 text-type-caption text-secondary">
                          {t(billsMessage(CATEGORY_LABEL[bill.category]))} · {t(billsMessage(KIND_LABEL[bill.kind]))} ·{' '}
                          {bill.originHouse === 'na' ? t(billsMessages["NA"]) : t(billsMessages["HoR"])} {t(billsMessages["origin"])}{' '}{bill.sessionLabel ? ` · Session ${bill.sessionLabel}` : ''}
                        </p>
                        {!done && bill.currentStageLabel && (
                          <p className="m-0 mt-1 text-type-caption text-tertiary">
                            {t(billsMessages["Stage:"])}{' '}<span className="text-secondary">{t(billsMessage(bill.currentStageLabel))}</span>
                          </p>
                        )}
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-border-light/70" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${done ? 'bg-accent' : 'bg-warning/85'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-type-caption text-tertiary">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={10} aria-hidden="true" />
                            {bill.lastUpdatedDate
                              ? `Updated ${t(billDateMessage(bill.lastUpdatedDate))}`
                              : `Reg. ${t(billDateMessage(bill.registeredDate))}`}
                          </span>
                          <span className="font-semibold text-accent">{t(billsMessages["View journey →"])}</span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-light bg-sunken/40 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onFilterDirectory(group.key)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent px-3.5 py-1.5 text-type-label font-semibold text-white cursor-pointer hover:opacity-90 transition-opacity"
          >
            {t(billsMessages["Filter directory to this ministry"])}{' '}</button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line-light bg-card px-3.5 py-1.5 text-type-label font-medium text-secondary cursor-pointer hover:border-accent hover:text-foreground transition-colors"
          >
            {t(billsMessages["Close"])}{' '}</button>
        </div>
      </div>
    </div>
  )
}
