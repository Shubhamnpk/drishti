import Link from 'next/link'
import { LocalizedText } from '@/components/language-provider'
import { ORGANOGRAM_PAGES, type OrganogramPage } from '@/lib/institution-organograms'

export function OrganogramNavigation({ current }: { current: OrganogramPage['slug'] }) {
  return (
    <nav aria-label="Organograms" className="mb-4 flex flex-wrap gap-1.5 max-sm:mb-2.5 max-sm:grid max-sm:grid-cols-[.75fr_1fr_1fr]">
      {ORGANOGRAM_PAGES.map(page => (
        <Link key={page.slug} href={page.href}
          data-institution-chart={current === 'state' && page.slug !== 'state' ? page.slug : undefined}
          aria-current={page.slug === current ? 'page' : undefined}
          className="org-back min-h-9 max-sm:justify-center max-sm:px-0! max-sm:rounded-[var(--radius-md)]! max-sm:shadow-none! max-sm:aria-[current=page]:border-accent! max-sm:aria-[current=page]:bg-accent-light! max-sm:aria-[current=page]:text-accent! aria-[current=page]:border-accent aria-[current=page]:bg-accent-light aria-[current=page]:text-accent">
          <LocalizedText message={{en:page.title,ne:page.slug==='state'?'राज्य':page.slug==='nepal-police'?'नेपाल प्रहरी':'नेपाली सेना'}} />
        </Link>
      ))}
    </nav>
  )
}
