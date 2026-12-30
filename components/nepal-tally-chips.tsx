'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeDigits } from '@/lib/place-locale'

import Link from 'next/link'
import { useState } from 'react'

export type NepalTallyChip = { label: string; seats: number; href: string; color: string }

/**
 * Party tally chips for one /nepal leadership card. The top five parties
 * render immediately; the rest stay unrendered until the reader expands
 * them, so the collapsed card pays nothing for the long tail.
 */
export function NepalTallyChips({ chips }: { chips: NepalTallyChip[] }) {
  const { locale, t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const top = chips.slice(0, 5)
  const rest = chips.slice(5)

  const renderChip = (chip: NepalTallyChip) => (
    <Link
      key={chip.label}
      href={chip.href}
      className="nepal-party-chip"
      title={`${chip.label}: ${chip.seats} seats`}
      aria-label={`${chip.label}: ${chip.seats} seats, open party page`}
    >
      <i className="w-[8px] h-[8px] rounded-[50%] shrink-0" style={{ background: chip.color }} />
      <b>{placeDigits(chip.seats,locale)}</b> {chip.label}
    </Link>
  )

  return (
    <div className="chip-list nepal-party-chips">
      {top.map(renderChip)}
      {expanded && rest.map(renderChip)}
      {rest.length > 0 && (
        <button
          type="button"
          className="nepal-party-chip nepal-party-more"
          aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}
        >
          {expanded ? t(placeMessages["Show less"]) : `+${rest.length} more`}
        </button>
      )}
    </div>
  )
}
