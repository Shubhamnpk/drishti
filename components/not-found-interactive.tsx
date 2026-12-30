'use client'

import { useState, useEffect } from 'react'
import { useLanguage } from '@/components/language-provider'
import type { Message } from '@/lib/i18n'
const labels:Record<string,Message> = {Home:{en:'Home',ne:'गृहपृष्ठ'},Places:{en:'Places',ne:'स्थानहरू'},Projects:{en:'Projects',ne:'आयोजना'},Companies:{en:'Companies',ne:'संस्थान'},Environment:{en:'Environment',ne:'वातावरण'},Economy:{en:'Economy',ne:'अर्थतन्त्र'},Sources:{en:'Sources',ne:'स्रोत'},Datasets:{en:'Datasets',ne:'तथ्याङ्क समूह'},Search:{en:'Search',ne:'खोज्नुहोस्'},About:{en:'About',ne:'परिचय'},'NEPSE Market':{en:'NEPSE Market',ne:'नेप्से बजार'},'previous page':{en:'previous page',ne:'अघिल्लो पृष्ठ'},'NEPSE Index':{en:'NEPSE Index',ne:'नेप्से सूचकाङ्क'},'Kathmandu Palika':{en:'Kathmandu Palika',ne:'काठमाडौं पालिका'},'Upper Tamakoshi':{en:'Upper Tamakoshi',ne:'माथिल्लो तामाकोशी'},'Nepal Telecom':{en:'Nepal Telecom',ne:'नेपाल टेलिकम'},'DHM River Gauges':{en:'DHM River Gauges',ne:'नदी जलस्तर'},'Inflation & GDP':{en:'Inflation & GDP',ne:'मुद्रास्फीति र कुल गार्हस्थ्य उत्पादन'}};

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Search, ArrowLeft, Home, ArrowRight, CornerDownLeft } from 'lucide-react'

type Suggestion = {
  label: string
  query: string
  colorClass: string
}

const SUGGESTIONS: Suggestion[] = [
  { label: 'NEPSE Index', query: 'nepse', colorClass: 'chip-green' },
  { label: 'Kathmandu Palika', query: 'kathmandu', colorClass: 'chip-blue' },
  { label: 'Upper Tamakoshi', query: 'upper tamakoshi', colorClass: 'chip-amber' },
  { label: 'Nepal Telecom', query: 'nepal telecom', colorClass: 'chip-purple' },
  { label: 'DHM River Gauges', query: 'river', colorClass: 'chip-teal' },
  { label: 'Inflation & GDP', query: 'inflation', colorClass: 'chip-rose' },
]

function getPageLabel(pathname: string): string {
  if (!pathname || pathname === '/') return 'Home'
  if (pathname.startsWith('/market')) return 'NEPSE Market'
  if (pathname.startsWith('/projects')) return 'Projects'
  if (pathname.startsWith('/companies')) return 'Companies'
  if (pathname.startsWith('/places') || pathname.startsWith('/provinces') || pathname.startsWith('/districts')) return 'Places'
  if (pathname.startsWith('/environment') || pathname.startsWith('/disasters')) return 'Environment'
  if (pathname.startsWith('/economy')) return 'Economy'
  if (pathname.startsWith('/sources')) return 'Sources'
  if (pathname.startsWith('/datasets')) return 'Datasets'
  if (pathname.startsWith('/search')) return 'Search'
  if (pathname.startsWith('/about')) return 'About'

  const segments = pathname.split('/').filter(Boolean)
  if (segments.length > 0) {
    const last = segments[segments.length - 1]
    const clean = decodeURIComponent(last).replace(/-/g, ' ')
    return clean.charAt(0).toUpperCase() + clean.slice(1)
  }
  return 'previous page'
}

export function NotFoundInteractive() {
  const {t}=useLanguage()
  const display=(label:string)=>t(labels[label]??{en:label,ne:label})
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [referrerPage, setReferrerPage] = useState<{ url: string; label: string } | null>(null)
  const [canGoBack, setCanGoBack] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // Check if user came from inside the app
    if (window.history.length > 1) {
      setCanGoBack(true)
    }

    const ref = document.referrer
    if (ref) {
      try {
        const refUrl = new URL(ref)
        if (refUrl.origin === window.location.origin && refUrl.pathname !== window.location.pathname) {
          setReferrerPage({
            url: refUrl.pathname + refUrl.search,
            label: getPageLabel(refUrl.pathname),
          })
        }
      } catch {
        // Ignore invalid URL
      }
    }
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`)
    } else {
      router.push('/search')
    }
  }

  function handleBack() {
    if (referrerPage) {
      router.push(referrerPage.url)
    } else if (canGoBack) {
      window.history.back()
    } else {
      router.push('/')
    }
  }

  return (
    <div className="not-found-interactive">
      {/* Search Input */}
      <form onSubmit={handleSubmit} className="w-full max-w-[520px] mb-[0.85rem]" role="search">
        <div className="not-found-search-input-wrap">
          <Search size={16} className="not-found-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t({en:"Search companies, projects, places, indicators...",ne:"संस्थान, आयोजना, स्थान वा सूचक खोज्नुहोस्..."})}
            className="not-found-search-input"
          />
          <button type="submit" className="not-found-search-submit">
            <span>{t({en:"Search",ne:"खोज्नुहोस्"})}</span>
            <CornerDownLeft size={12} />
          </button>
        </div>
      </form>

      {/* Suggested Search Terms with Color Accents */}
      <div className="flex items-center gap-[0.5rem] flex-wrap text-type-label">
        <span className="text-text-tertiary font-semibold">{t({en:"Try searching:",ne:"यी शब्द खोज्नुहोस्:"})}</span>
        <div className="flex flex-wrap gap-[0.35rem]">
          {SUGGESTIONS.map((item) => (
            <Link
              key={item.label}
              href={`/search?q=${encodeURIComponent(item.query)}`}
              className={`not-found-chip ${item.colorClass}`}
            >
              {display(item.label)}
            </Link>
          ))}
        </div>
      </div>

      {/* Dynamic Actions based on Referrer / History */}
      <div className="not-found-actions">
        {referrerPage ? (
          <>
            <button
              type="button"
              onClick={handleBack}
              className="cta-primary not-found-back-highlight"
              title={t({en:"Return to {page}",ne:"{page} मा फर्कनुहोस्"},{page:display(referrerPage.label)})}
            >
              <ArrowLeft size={15} />
              <span>{t({en:"Go back to {page}",ne:"{page} मा फर्कनुहोस्"},{page:display(referrerPage.label)})}</span>
            </button>
            <Link href="/" className="cta-ghost">
              <Home size={14} />
              <span>{t({en:"Home",ne:"गृहपृष्ठ"})}</span>
            </Link>
          </>
        ) : canGoBack ? (
          <>
            <button
              type="button"
              onClick={handleBack}
              className="cta-primary not-found-back-highlight"
            >
              <ArrowLeft size={15} />
              <span>{t({en:"Go back to previous page",ne:"अघिल्लो पृष्ठमा फर्कनुहोस्"})}</span>
            </button>
            <Link href="/" className="cta-ghost">
              <Home size={14} />
              <span>{t({en:"Home",ne:"गृहपृष्ठ"})}</span>
            </Link>
          </>
        ) : (
          <>
            <Link href="/" className="cta-primary">
              <Home size={14} />
              <span>{t({en:"Return home",ne:"गृहपृष्ठमा फर्कनुहोस्"})}</span>
            </Link>
            <Link href="/sources" className="cta-ghost">
              <span>{t({en:"Source registry",ne:"स्रोत सूची"})}</span>
              <ArrowRight size={14} />
            </Link>
          </>
        )}

        <Link href="/search" className="cta-ghost not-found-explore-btn">
          <Search size={14} />
          <span>{t({en:"Global search",ne:"सम्पूर्ण साइटमा खोज्नुहोस्"})}</span>
        </Link>
      </div>
    </div>
  )
}
