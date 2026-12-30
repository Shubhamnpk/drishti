'use client'

import { useContentLanguage } from '@/components/content-language'
import { useEffect, useState } from 'react'
import { List } from 'lucide-react'
import type { TocHeading } from '@/lib/markdown'

export function ArticleToc({ headings }: { headings: TocHeading[] }) {
  const { contentT, display } = useContentLanguage()
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? '')

  useEffect(() => {
    if (headings.length === 0) return

    const elements = headings
      .map(h => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el))

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length > 0) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-88px 0px -65% 0px', threshold: 0 },
    )

    elements.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [headings])

  if (headings.length === 0) return null

  return (
    <>
      <nav className="hidden rounded-2xl border border-border bg-bg-elevated p-4 lg:block" aria-label={contentT("On this page")}>
        <p className="mb-3 text-type-caption font-bold uppercase tracking-[0.12em] text-text-tertiary">
          {contentT("On this page")}
        </p>
        <ol className="flex flex-col gap-1">
          {headings.map(heading => {
            const active = heading.id === activeId
            return (
              <li key={heading.id} className={heading.level === 3 ? 'pl-3' : undefined}>
                <a
                  href={`#${heading.id}`}
                  aria-current={active ? 'true' : undefined}
                  className={
                    active
                      ? 'block border-l-2 border-accent py-1 pl-2.5 text-type-support font-semibold leading-snug text-accent transition-colors'
                      : 'block border-l-2 border-transparent py-1 pl-2.5 text-type-support leading-snug text-text-secondary transition-colors hover:border-border hover:text-text'
                  }
                >
                  {heading.id === 'compare-paddy' || heading.id === 'try-it-yourself' ? display(heading.text) : heading.text}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>

      <details className="mb-2 rounded-xl border border-border bg-bg-elevated px-4 py-3 lg:hidden">
        <summary className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-text">
          <List className="size-4 text-accent" aria-hidden="true" />
          <span>{contentT("On this page")}</span>
        </summary>
        <ol className="mt-3 flex flex-col gap-1.5 border-t border-border-light pt-3">
          {headings.map(heading => (
            <li key={heading.id} className={heading.level === 3 ? 'pl-3' : undefined}>
              <a
                href={`#${heading.id}`}
                className="block py-0.5 text-xs text-text-secondary transition-colors hover:text-accent"
              >
                {heading.id === 'compare-paddy' || heading.id === 'try-it-yourself' ? display(heading.text) : heading.text}
              </a>
            </li>
          ))}
        </ol>
      </details>
    </>
  )
}
