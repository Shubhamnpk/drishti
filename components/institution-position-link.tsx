'use client'

import type { ReactNode } from 'react'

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
