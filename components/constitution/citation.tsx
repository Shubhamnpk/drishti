import Link from 'next/link'
import { CONSTITUTION_READER, constitutionHref } from '@/lib/constitution'
import { localizeDigits, type Locale } from '@/lib/i18n'

export function ConstitutionCitation({ citation, locale = 'en', displayLabel }: { citation: string; locale?: Locale; displayLabel?: string }) {
  const display = (text: string) => locale === 'en' ? text : localizeDigits(text.replace(/\bConstitution\b/g, 'संविधान').replace(/\bParts?\b/g, 'भाग').replace(/\bArts?\.?/g, 'धारा').replace(/\bSchedules?\b/g, 'अनुसूची').replace(/\band\b/g, 'र').replaceAll('&', 'र').replace(/\bto\b/g, 'देखि'), locale)
  if (!citation.startsWith('Constitution')) return <span>{displayLabel ?? display(citation)}</span>

  const groups = [...citation.matchAll(/\b(?:Arts?\.?|Parts?|Schedules?)\s+(\d+(?:\(\d+\))?(?:\s*(?:[–—-]|to|,|&|and)\s*\d+(?:\(\d+\))?)*)/gi)]
  if (!groups.length) return <Link href={CONSTITUTION_READER} className="underline underline-offset-2">{displayLabel ?? display(citation)}</Link>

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
        display(before),
        <Link key={offset} href={constitutionHref(kind, Number(number[1]))} aria-label={locale === 'ne' ? `${kind === 'part' ? 'भाग' : kind === 'schedule' ? 'अनुसूची' : 'धारा'} ${localizeDigits(number[0], locale)} पढ्नुहोस्` : `Read ${kind} ${number[0]}`} className="underline underline-offset-2 hover:text-accent">
          {display(number[0])}
        </Link>,
      ]
    })
  })

  return <span>{content}{display(citation.slice(cursor))}</span>
}
