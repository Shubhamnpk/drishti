import Link from 'next/link'
import { ORGANOGRAM_PAGES, type OrganogramPage } from '@/lib/institution-organograms'

export function OrganogramNavigation({ current }: { current: OrganogramPage['slug'] }) {
  return (
    <nav aria-label="Organograms" className="mb-4 flex flex-wrap gap-1.5">
      {ORGANOGRAM_PAGES.map(page => (
        <Link key={page.slug} href={page.href}
          data-institution-chart={current === 'state' && page.slug !== 'state' ? page.slug : undefined}
          aria-current={page.slug === current ? 'page' : undefined}
          className="org-back min-h-9 aria-[current=page]:border-accent aria-[current=page]:bg-accent-light aria-[current=page]:text-accent">
          {page.title}
        </Link>
      ))}
    </nav>
  )
}
