'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { getInstitutionOrganogram, type InstitutionSlug } from '@/lib/institution-organograms'
import { useLanguage } from '@/components/language-provider'

export function StateOrganogramCharts({ children, charts }: { children: ReactNode; charts: Record<InstitutionSlug, ReactNode> }) {
  const {t}=useLanguage()
  const [active, setActive] = useState<ReturnType<typeof getInstitutionOrganogram>>()
  const triggerRef = useRef<HTMLAnchorElement | null>(null)
  return (
    <div onClickCapture={event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const trigger = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-institution-chart]') : null
      const chart = trigger && getInstitutionOrganogram(trigger.dataset.institutionChart ?? '')
      if (!trigger || !chart) return
      event.preventDefault()
      triggerRef.current = trigger
      setActive(chart)
    }}>
      {children}
      {active && (
        <InstitutionOrganogramDialog label={t({en:`${active.title} organogram`,ne:active.slug==='nepal-police'?'नेपाल प्रहरीको संगठन संरचना':'नेपाली सेनाको संगठन संरचना'})} href={active.href} trigger={triggerRef.current} close={() => setActive(undefined)}>
          {charts[active.slug]}
        </InstitutionOrganogramDialog>
      )}
    </div>
  )
}

function InstitutionOrganogramDialog({ label, href, trigger, close, children }: {
  label: string
  href: string
  trigger: HTMLAnchorElement | null
  close: () => void
  children: ReactNode
}) {
  const {t}=useLanguage()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const overflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      window.requestAnimationFrame(() => {
        if (!dialog.open && trigger?.isConnected) trigger.focus({ preventScroll: true })
      })
    }
  }, [trigger])

  return (
    <dialog ref={dialogRef} aria-label={label}
      onCancel={event => { event.preventDefault(); close() }}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}
      onClick={event => {
        if (event.defaultPrevented) return
        if (event.target === event.currentTarget) {
          close()
          return
        }
        const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
        if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const section = document.getElementById(anchor.hash.slice(1))
        if (!section || !event.currentTarget.contains(section)) return
        event.preventDefault()
        section.scrollIntoView({ block: 'start' })
        section.focus({ preventScroll: true })
      }}
      className="fixed inset-0 max-sm:w-full max-sm:h-dvh max-sm:max-h-none max-sm:rounded-none max-sm:border-0 max-sm:pb-[env(safe-area-inset-bottom)] max-sm:[&_summary]:min-h-11 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-xl border border-border bg-bg-elevated p-0 text-text shadow-xl backdrop:bg-black/55 sm:max-h-[90dvh] sm:w-[calc(100%-3rem)]">
      <div className="sticky top-0 z-10 flex items-center justify-end gap-2 border-b border-border-light bg-bg-elevated px-3 py-1">
        <Link href={href} className="org-back min-h-9">{t({en:'Open full page',ne:'पूरा पृष्ठ खोल्नुहोस्'})}</Link>
        <button type="button" onClick={close} aria-label={t({en:'Close organogram',ne:'संगठन संरचना बन्द गर्नुहोस्'})}
          className="grid size-10 place-items-center rounded-lg text-text-secondary hover:bg-sunken focus-visible:outline-2 focus-visible:outline-accent">
          <X size={19} aria-hidden />
        </button>
      </div>
      <div className="px-3 py-4 sm:px-6">
        {children}
      </div>
    </dialog>
  )
}
