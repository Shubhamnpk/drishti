'use client'

import { useEffect, useState } from 'react'
import { List } from 'lucide-react'
import type { TocHeading } from '@/lib/markdown'

export function ArticleToc({ headings }: { headings: TocHeading[] }) {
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
      <nav className="blog-toc" aria-label="On this page">
        <p className="blog-toc-title">On this page</p>
        <ol className="blog-toc-list">
          {headings.map(heading => {
            const active = heading.id === activeId
            return (
              <li key={heading.id} className={heading.level === 3 ? 'is-sub' : undefined}>
                <a
                  href={`#${heading.id}`}
                  className={active ? 'is-active' : undefined}
                  aria-current={active ? 'true' : undefined}
                >
                  {heading.text}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>

      <details className="blog-toc-mobile">
        <summary>
          <List size={15} aria-hidden="true" />
          <span>On this page</span>
        </summary>
        <ol className="blog-toc-list">
          {headings.map(heading => (
            <li key={heading.id} className={heading.level === 3 ? 'is-sub' : undefined}>
              <a href={`#${heading.id}`}>{heading.text}</a>
            </li>
          ))}
        </ol>
      </details>
    </>
  )
}
