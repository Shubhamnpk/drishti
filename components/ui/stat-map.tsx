'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { Maximize2, X } from 'lucide-react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'

type DialogProps = {
  titleId: string
  title: ReactNode
  subtitle: ReactNode
  icon: ReactNode
  onClose: () => void
  children: ReactNode
}

/** One visual and interaction shell for Nepal, province, district and palika stat maps. */
export function StatMapDialog({ titleId, title, subtitle, icon, onClose, children }: DialogProps) {
  useEscapeScrollLock(true, onClose)
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-[rgba(15,23,42,.48)] p-[clamp(.75rem,3vw,1.5rem)] backdrop-blur-[6px]">
      <div onClick={event => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-[860px] overflow-y-auto rounded-[20px] border border-border-light bg-bg [padding:1.1rem_1.15rem_1rem]">
        <div className="flex items-start gap-[.75rem]">
          <span className="place-stat-icon mt-[.15rem]">{icon}</span>
          <div className="min-w-0 flex-1">
            <h3 id={titleId} className="m-0 text-type-body">{title}</h3>
            <p className="text-text-secondary text-type-support leading-[1.55] [margin:.15rem_0_0]">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="grid h-[32px] w-[32px] flex-none cursor-pointer place-items-center rounded-full border border-border-light bg-elevated [color:inherit]">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function StatMapLoading({ loading, aspectRatio }: { loading: boolean; aspectRatio: string }) {
  return (
    <div className="mt-[.6rem] grid place-items-center text-xs text-tertiary" style={{ aspectRatio }}>
      {loading ? 'Loading map…' : 'Map unavailable right now.'}
    </div>
  )
}

export function StatMapLegend({ children, min, max, rampStart, rampEnd }: {
  children: ReactNode
  min: string
  max: string
  rampStart: string
  rampEnd: string
}) {
  return (
    <div className="mt-[.35rem] flex flex-wrap items-center justify-between gap-x-[1rem] gap-y-[.5rem] text-type-label">
      <span className="muted" aria-live="polite">{children}</span>
      <span className="muted inline-flex items-center gap-[.45rem]">
        <span>{min}</span>
        <span className="inline-block h-[8px] w-[90px] rounded-full" style={{ background: 'linear-gradient(90deg, ' + rampStart + ', ' + rampEnd + ')' }} />
        <span>{max}</span>
      </span>
    </div>
  )
}

type Extreme = { name: string; value: string }

function StatMapExtremeCard({ label, item }: { label: string; item: Extreme }) {
  return (
    <div className="rounded-[10px] bg-sunken [padding:.6rem_.75rem]">
      <span className="text-type-caption font-bold tracking-[.07em] uppercase text-tertiary">{label}</span>
      <strong className="mt-[.15rem] block text-type-copy">{item.name}</strong>
      <span className="muted" style={{ fontSize: 'var(--type-label)' }}>{item.value}</span>
    </div>
  )
}

export function StatMapExtremes({ unitLabel, highest, lowest }: {
  unitLabel: string
  highest: Extreme
  lowest: Extreme
}) {
  return (
    <div className="mt-[.8rem] grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[.6rem]">
      <StatMapExtremeCard label={'Highest ' + unitLabel} item={highest} />
      <StatMapExtremeCard label={'Lowest ' + unitLabel} item={lowest} />
    </div>
  )
}

type History = { title: string; rows: [string, string][]; note: string }

export function StatMapHistory({ history }: { history: History }) {
  return (
    <div className="mt-4">
      <h4 className="text-type-support [margin:0_0_.4rem]">{history.title}</h4>
      <div className="flex flex-wrap items-center gap-x-[.6rem] gap-y-[.45rem]">
        {history.rows.map(([when, what], i) => (
          <span key={when} className="inline-flex items-center gap-[.45rem]">
            {i > 0 && <span className="muted">→</span>}
            <span className="rounded-full bg-sunken text-type-label [padding:.28rem_.7rem]">
              <span className="muted">{when}</span> · <strong>{what}</strong>
            </span>
          </span>
        ))}
      </div>
      <p className="text-text-secondary text-type-label leading-[1.55] [margin:.5rem_0_0]">{history.note}</p>
    </div>
  )
}

export function StatMapFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-[.6rem] border-t border-border-light pt-[.8rem]">
      <span className="muted" style={{ fontSize: 'var(--type-label)' }}>{children}</span>
      <Link href="/map" className="inline-flex items-center gap-[.35rem] text-type-support font-semibold">
        <Maximize2 size={14} /> Open in the national map
      </Link>
    </div>
  )
}

export function StatMapCardButton({ label, value, note, icon, title, ariaLabel, onClick }: {
  label: string
  value: string
  note: string | undefined
  icon: ReactNode
  title: string
  ariaLabel: string
  onClick: () => void
}) {
  return (
    <button type="button" className="place-stat w-full cursor-pointer text-left [font:inherit] [color:inherit]" onClick={onClick} aria-label={ariaLabel} title={title}>
      <span className="place-stat-icon">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </button>
  )
}
