'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, X } from 'lucide-react'

type RankingRow = {
  id: string
  name: string
  count: number
  detail?: string
  aliases?: string[]
}

type Props = { rows: RankingRow[] } & (
  | { kind: 'bills'; onSelect: (id: string) => void }
  | { kind: 'notices'; complete: boolean }
)

export function PublisherRanking(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  type Column = 'rank' | 'name' | 'count' | 'share'
  const [sort, setSort] = useState<{ column: Column; ascending: boolean }>({ column: 'rank', ascending: true })
  const { rows, kind } = props
  if (!rows.length) return null
  const term = query.trim().toLowerCase()
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const matches = open ? rows.map((row, i) => ({ row, rank: i + 1 })).filter(({ row }) =>
    [row.name, ...(row.aliases ?? [])].some(name => name.toLowerCase().includes(term))
  ).sort((a, b) => {
    // Shares use the same denominator, so compare exact counts before rounding.
    const difference = sort.column === 'rank' ? a.rank - b.rank
      : sort.column === 'name' ? a.row.name.localeCompare(b.row.name, undefined, { numeric: true })
      : a.row.count - b.row.count
    return (sort.ascending ? difference : -difference) || a.rank - b.rank
  }) : []

  function heading(column: Column, label: string) {
    const active = sort.column === column
    const Icon = !active ? ArrowUpDown : sort.ascending ? ArrowUp : ArrowDown
    return (
      <th scope="col" aria-sort={active ? (sort.ascending ? 'ascending' : 'descending') : undefined}
        className={column === 'count' || column === 'share' ? 'text-right' : 'text-left'}>
        <button type="button" className={`inline-flex cursor-pointer items-center gap-1 py-3 hover:text-accent ${active ? 'text-accent' : ''} ${column === 'name' ? '' : 'px-1.5'}`}
          onClick={() => setSort({ column, ascending: active ? !sort.ascending : column === 'rank' || column === 'name' })}>
          {label}<Icon size={12} aria-hidden />
        </button>
      </th>
    )
  }
  const title = kind === 'bills' ? 'Bill presenters' : 'Tender publishers'
  const action = 'cursor-pointer text-left font-medium text-accent hover:underline'
  return (
    <>
      <button type="button" className="outline-button text-xs" aria-haspopup="dialog"
        onClick={() => { setOpen(true); dialog.current?.showModal() }}>
        View table ({rows.length.toLocaleString()})
      </button>
      <dialog ref={dialog} aria-label={title} className="m-auto w-[min(94vw,44rem)] rounded-xl border border-line-light bg-card p-0 text-foreground shadow-xl backdrop:bg-black/50"
        onClose={() => { setOpen(false); setQuery(''); setSort({ column: 'rank', ascending: true }) }}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
        <div className="flex max-h-[85dvh] flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-base font-semibold">{title}</h2>
            <button type="button" aria-label="Close rankings" className="cursor-pointer rounded-md p-2 hover:bg-sunken" onClick={() => dialog.current?.close()}><X size={16} /></button>
          </div>
          <p className="m-0 text-xs leading-relaxed text-secondary">
            {props.kind === 'bills'
              ? 'Ranked by bills presented, including certified and in-progress bills. Known spelling variants are grouped. Select a presenter to explore its bills.'
              : 'Ranked by notice count across ' + (props.complete ? 'the full e-GP feed' : 'the available portion of the e-GP feed') + '. Offices are grouped by code or, when unavailable, name. Select an office for its profile.'}
          </p>
          <input type="search" aria-label="Search rankings" placeholder="Search by name" value={query}
            onChange={event => setQuery(event.target.value)} className="w-full rounded-lg border border-line-light bg-sunken px-3 py-2 text-sm" />
          <span className="text-xs text-secondary" role="status">{matches.length.toLocaleString()} of {rows.length.toLocaleString()} · {total.toLocaleString()} {kind} overall</span>
          <div className="overflow-auto overscroll-contain">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="sticky top-0 bg-sunken">
                <tr>
                  {heading('rank', 'Rank')}
                  {heading('name', kind === 'bills' ? 'Presenter' : 'Office')}
                  {heading('count', kind === 'bills' ? 'Bills' : 'Notices')}
                  {heading('share', 'Share')}
                </tr>
              </thead>
              <tbody>
                {matches.map(({ row, rank }) => (
                  <tr key={row.id} className="border-b border-line-light">
                    <td className="p-2 text-secondary">{rank}</td>
                    <td className="py-3 pr-2 [overflow-wrap:anywhere]">
                      {props.kind === 'bills'
                        ? <button type="button" className={action} onClick={() => { dialog.current?.close(); props.onSelect(row.id) }}>{row.name}</button>
                        : <Link prefetch={false} href={`/procurement/agencies/${row.id}`} className={action}>{row.name}</Link>}
                      {row.detail && <div className="mt-1 text-secondary">{row.detail}</div>}
                    </td>
                    <td className="text-right">{row.count.toLocaleString()}</td>
                    <td className="p-2 text-right">{(100 * row.count / total).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!matches.length && <p className="py-4 text-center text-sm text-secondary">No matching names</p>}
          </div>
        </div>
      </dialog>
    </>
  )
}
