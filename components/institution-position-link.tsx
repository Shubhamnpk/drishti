'use client'

import type { ReactNode } from 'react'
import { useLanguage } from '@/components/language-provider'

export function InstitutionPositionLink({ target, children }: { target: string; children: ReactNode }) {
  return (
    <a href={`#${target}`} className="flex min-h-10 items-center gap-1 rounded-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const position = document.getElementById(target)
        if (!position) return
        event.preventDefault()
        const branch = position.closest('details')
        if (branch) branch.open = true
        position.scrollIntoView({ block: 'start' })
        position.focus({ preventScroll: true })
      }}>
      {children}
    </a>
  )
}

/** Keep the alternate source name visible and mark its language for assistive technology. */
export function SecondaryInstitutionName({ english, nepali }: { english: string; nepali: string }) {
  const {locale}=useLanguage()
  if (!nepali || nepali===english) return null
  return <span lang={locale==='ne'?'en':'ne'}>{locale==='ne'?english:nepali}</span>
}