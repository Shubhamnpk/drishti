'use client'
import { useLanguage } from '@/components/language-provider'
import { environmentMessages, environmentMessage } from '@/lib/environment-messages'
import { localizeDigits, formatLocaleDate, normalizeNepaliDigits } from '@/lib/i18n'

import { useMemo, useState } from 'react'
import { ChevronDown, Flame, TriangleAlert } from 'lucide-react'
import type { BipadIncident, BipadAlert } from '@/lib/bipad'
import { timeAgo } from '@/lib/time'

type Item = {
  key: string
  kind: 'incident' | 'alert'
  title: string
  when: string
  dist: string
  raw: BipadIncident | BipadAlert
}

function toItems(
  incidents: BipadIncident[],
  alerts: BipadAlert[],
  distances?: Record<string, number>,
): Item[] {
  const items: Item[] = []
  for (const inc of incidents) {
    const km = distances?.[`i${inc.id}`]
    items.push({
      key: `i${inc.id}`,
      kind: 'incident',
      title: inc.title,
      when: inc.createdOn ?? '',
      dist: km != null ? ` · ${Math.round(km)} km away` : '',
      raw: inc,
    })
  }
  for (const a of alerts) {
    const km = distances?.[`a${a.id}`]
    items.push({
      key: `a${a.id}`,
      kind: 'alert',
      title: a.title,
      when: a.createdOn ?? '',
      dist: km != null ? ` · ${Math.round(km)} km away` : '',
      raw: a,
    })
  }
  // Latest first — the API returns oldest-mixed order, so sort client-side.
  return items.sort((x, y) => (y.when ? Date.parse(y.when) : 0) - (x.when ? Date.parse(x.when) : 0))
}

function str(v: unknown): string {
  return typeof v === 'string' && v.trim() ? v : ''
}

/** Newest-first, expandable incident/alert feed with "show older" paging. */
export function HazardFeed({
  incidents,
  alerts,
  distances,
  initial = 5,
}: {
  incidents: BipadIncident[]
  alerts: BipadAlert[]
  distances?: Record<string, number>
  initial?: number
}) {
  const {t,locale}=useLanguage()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const items = useMemo(() => toItems(incidents, alerts, distances), [incidents, alerts, distances])
  const visible = expanded ? items : items.slice(0, initial)

  if (!items.length) return null

  return (
    <div>
      {visible.map(it => {
        const open = openKey === it.key
        const r = it.raw as Record<string, unknown>
        const desc = str(r.description) || str(r.titleNe)
        const meta: [string, string][] = [
          ['Reported', it.when ? (locale==='ne'?formatLocaleDate(new Date(it.when),locale,{day:'numeric',month:'short',year:'numeric'}):new Date(it.when).toLocaleDateString('en-NP',{day:'numeric',month:'short',year:'numeric'})) : ''],
          ['Cause', str(r.cause)],
          ['Hazard', str((r.hazard as Record<string, unknown> | null)?.title ?? r.event)],
          ['Source', str((r.source as Record<string, unknown> | null)?.title ?? r.dataSource)],
          ['Verified', r.verified === true ? 'Yes' : r.verified === false ? 'No' : ''],
          ['Wards', Array.isArray(r.wards) ? `${(r.wards as unknown[]).length} ward${(r.wards as unknown[]).length === 1 ? '' : 's'}` : ''],
        ].filter(([, v]) => v) as [string, string][]
        return (
          <div
            key={it.key}
            className="flex items-start gap-[0.65rem] py-[0.85rem] border-t border-line-light first:border-t-0 cursor-pointer"
            onClick={() => setOpenKey(open ? null : it.key)}
          >
            {it.kind === 'incident'
              ? <Flame size={15} className="text-danger shrink-0 mt-[0.15rem]" />
              : <TriangleAlert size={15} className="text-warning shrink-0 mt-[0.15rem]" />}
            <div className="flex-1 min-w-0">
              <strong className="block text-type-support mb-[0.15rem]">{locale==='ne'?(str(r.titleNe)||it.title):it.title}</strong>
              <p className="m-0 text-type-label text-secondary leading-[1.45]">
                {it.when ? localizeDigits(timeAgo(it.when),locale) : ''}{it.dist && (locale==='ne'?' · '+t(environmentMessages['{count} km away'],{count:localizeDigits(it.dist.match(/\d+/)?.[0]??'',locale)}):it.dist)}
              </p>
              {open && (
                <div
                  className="mt-2 px-[0.7rem] py-[0.6rem] bg-sunken rounded-md"
                  onClick={e => e.stopPropagation()}
                >
                  {desc && <p className="mt-0 mb-2 text-type-label text-ink leading-[1.55]">{desc}</p>}
                  {meta.length > 0 && (
                    <div className="grid grid-cols-[auto_1fr] gap-x-[0.8rem] gap-y-[0.2rem] text-type-caption">
                      {meta.map(([k, v]) => (
                        <span key={k} className="contents">
                          <span className="text-tertiary">{t(environmentMessage(k))}</span>
                          <span className="text-secondary font-semibold">{k==='Verified'?t(environmentMessage(v)):localizeDigits(v,locale)}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {!desc && !meta.length && (
                    <p className="m-0 text-type-caption text-tertiary">
                      {t(environmentMessages["No further details published for this record."])}{' '}</p>
                  )}
                </div>
              )}
            </div>
            <ChevronDown
              size={14}
              className={`text-tertiary shrink-0 mt-[0.2rem] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </div>
        )
      })}
      {items.length > initial && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-accent text-type-label font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
        >
          {expanded ? t(environmentMessages["Show less"]) : t(environmentMessages['Show older ({count} more)'],{count:localizeDigits(items.length-initial,locale)})}
          <ChevronDown
            size={13}
            className={`transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      )}
    </div>
  )
}
