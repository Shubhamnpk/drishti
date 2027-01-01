'use client'

import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { useLanguage } from '@/components/language-provider'
import { formatLocaleNumber, type Message } from '@/lib/i18n'

const INITIAL_COUNT = 3
const recordLabels: Record<'updates' | 'contractors', { showAll: Message; showFirst: Message }> = {
  updates: {
    showAll: { en: 'Show all {count} updates', ne: 'सबै {count} अद्यावधिक देखाउनुहोस्' },
    showFirst: { en: 'Show first {count} updates', ne: 'पहिला {count} अद्यावधिक देखाउनुहोस्' },
  },
  contractors: {
    showAll: { en: 'Show all {count} contractors', ne: 'सबै {count} ठेकेदार देखाउनुहोस्' },
    showFirst: { en: 'Show first {count} contractors', ne: 'पहिला {count} ठेकेदार देखाउनुहोस्' },
  },
}

export function ProjectRecords({ items, kind, className }: {
  items: ReactNode[]
  kind: 'updates' | 'contractors'
  className?: string
}) {
  const { locale, t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()
  const labels = recordLabels[kind]

  return (
    <>
      <div id={panelId} className={className}>
        {expanded ? items : items.slice(0, INITIAL_COUNT)}
      </div>
      {items.length > INITIAL_COUNT && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => setExpanded(value => !value)}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-line-light bg-card px-3 py-2 text-type-label font-semibold text-primary hover:bg-sunken focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t(expanded ? labels.showFirst : labels.showAll, {
              count: formatLocaleNumber(expanded ? INITIAL_COUNT : items.length, locale),
            })}
            <ChevronDown size={15} aria-hidden className={expanded ? 'rotate-180' : undefined} />
          </button>
        </div>
      )}
    </>
  )
}
