'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeDigits } from '@/lib/place-locale'
import type { Message } from '@/lib/i18n'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Users } from 'lucide-react'

export type NepalMinisterItem = {
  name: string
  portfolio: string
  photo: string | null
  leaderId: string
  meta: Message
}

/** Council of Ministers toggle: a generous button header, a preview strip of
 *  the first ministers when closed, and the full grid when open. */
export function NepalMinisters({ ministers, people, portfolios }: {
  ministers: NepalMinisterItem[]
  people: number
  portfolios: number
}) {
  const { locale, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const panelId = 'nepal-ministers-panel'

  return (
    <div className="mt-3 border-t border-line pt-1">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls={panelId}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent py-2.5 text-left">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Users size={15} className="text-accent" />
          {t(placeMessages["Council of Ministers ·"])} {placeDigits(people,locale)} {t(placeMessages["people over"])} {placeDigits(portfolios,locale)} {t(placeMessages["portfolios"])}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-tertiary">
          {open ? t(placeMessages["Hide"]) : t(placeMessages["Show all"])}
          <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s ease' }} />
        </span>
      </button>

      {!open && (
        <div className="flex flex-wrap gap-1.5 pb-2" aria-hidden>
          {ministers.slice(0, 6).map(m => (
            <span key={m.name} className="inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-sunken py-1 pl-1 pr-2.5">
              {m.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.photo} alt="" width={26} height={26} loading="lazy" className="h-[26px] w-[26px] shrink-0 rounded-full object-cover" />
              )}
              <span className="max-w-[150px] truncate text-xs font-medium text-secondary">{m.name}</span>
            </span>
          ))}
          <span className="inline-flex items-center px-1 text-xs text-tertiary">+{ministers.length - 6} {t(placeMessages["more"])}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows .3s ease' }}>
        <div className="min-h-0 overflow-hidden">
          <div id={panelId} className="nepal-ministers grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" style={{ marginTop: '.4rem' }}>
            {ministers.map(m => (
              <article key={m.name} className="nepal-minister">
                <div className="rep-person">
                  {m.photo && (
                    <Link href={`/leadership/${m.leaderId}`} className="flex-none block" aria-label={`${m.name} profile`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="w-[44px] h-[54px] object-cover object-top block rounded-[5px] [border:1px_solid_var(--border-light)] bg-sunken" src={m.photo} alt="" loading="lazy" width={140} height={170} />
                    </Link>
                  )}
                  <div>
                    <Link href={`/leadership/${m.leaderId}`} className="rep-name-link">
                      <strong>{m.name}</strong>
                    </Link>
                    <span>{m.portfolio}</span>
                    <small>{t(m.meta)}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
