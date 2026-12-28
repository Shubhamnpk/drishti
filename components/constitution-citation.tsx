import Link from 'next/link'
import { CONSTITUTION_READER, constitutionHref } from '@/lib/constitution'

export function ConstitutionCitation({ citation }: { citation: string }) {
  if (!citation.startsWith('Constitution')) return <span>{citation}</span>

  const groups = [...citation.matchAll(/\b(?:Arts?\.?|Parts?|Schedules?)\s+(\d+(?:\(\d+\))?(?:\s*(?:[–—-]|to|,|&|and)\s*\d+(?:\(\d+\))?)*)/gi)]
  if (!groups.length) return <Link href={CONSTITUTION_READER} className="underline underline-offset-2">{citation}</Link>

  let cursor = 0
  const content = groups.flatMap(group => {
    const start = group.index + group[0].length - group[1].length
    const keyword = group[0].toLowerCase()
    const kind = keyword.startsWith('part') ? 'part' : keyword.startsWith('schedule') ? 'schedule' : 'article'
    return [...group[1].matchAll(/(\d+)(?:\(\d+\))?/g)].flatMap(number => {
      const offset = start + number.index
      const before = citation.slice(cursor, offset)
      cursor = offset + number[0].length
      return [
        before,
        <Link key={offset} href={constitutionHref(kind, Number(number[1]))} aria-label={`Read ${kind} ${number[0]}`} className="underline underline-offset-2 hover:text-accent">
          {number[0]}
        </Link>,
      ]
    })
  })

  return <span>{content}{citation.slice(cursor)}</span>
}
