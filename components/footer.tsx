'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUp, ArrowUpRight, Bug, Tag } from 'lucide-react'
import { Logo } from '@/components/logo'
import { AppDownloadButton } from '@/components/app-download-button'
import { AccessibilityFooterButton } from '@/components/accessibility'
import { companies, projects, sources } from '@/lib/data'
import { APP_VERSION } from '@/lib/site'

const exploreLinks = [
  { href: '/', label: 'Overview' },
  { href: '/companies', label: 'Companies' },
  { href: '/market', label: 'Market' },
  { href: '/projects', label: 'Projects' },
  { href: '/places', label: 'Places' },
  { href: '/map', label: 'National Map' },
  { href: '/procurement', label: 'Procurement' },
  { href: '/economy', label: 'Economy' },
  { href: '/environment', label: 'Environment' },
  { href: '/disasters', label: 'Disasters' },
]

const liveDataLinks = [
  { href: 'https://www.nrb.org.np/api-docs-v1/', label: 'NRB forex API' },
  { href: 'https://data.worldbank.org/country/nepal', label: 'World Bank · Nepal' },
  { href: 'https://opendatanepal.com', label: 'Open Data Nepal' },
  { href: 'https://datanepal.org', label: 'DataNepal registry' },
  { href: 'https://hydro.naxa.com.np', label: 'Naxa hydro portal' },
  { href: 'https://data.open-contracting.org/en/publication/36', label: 'OCDS tender archive' },
]

const projectLinks = [
  { href: '/about', label: 'About Drishti' },
  { href: '/blog', label: 'Blog & guides' },
  { href: '/constitution', label: 'Constitution of Nepal' },
  { href: '/about#ideology', label: 'Our ideology' },
  { href: '/about#methodology', label: 'Data methodology' },
  { href: '/datasets', label: 'Open datasets' },
  { href: '/sources', label: 'Source registry' },
  { href: '/procurement', label: 'Tender archive' },
  { href: '/releases', label: 'Release history' },
]

export function Footer() {
  const pathname = usePathname()
  // Full-bleed atlas route renders its own chrome.
  if (pathname === '/map' || pathname === '/map/flat-preview' || pathname === '/projects/map') return null

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/')

  return (
    <footer className="mt-auto [border-top:1px_solid_var(--border)] bg-elevated">
      <div className="w-full [margin:0_auto] [padding:3rem_clamp(1.25rem,_4vw,_4rem)_1.5rem]">
        <div className="footer-top">
          <div className="max-w-[280px]">
            <Logo size={28} showText />
            <p className="[margin:.75rem_0_0] text-[.78rem] leading-[1.6] text-text-secondary">
              Promoting transparency and accountability in Nepal&apos;s public sector through open data.
            </p>
            <div className="flex gap-[0.35rem] flex-wrap mt-[0.85rem]">
              {[
                `${companies.length} enterprises`,
                `${projects.length} projects`,
                `${sources.length} sources`,
              ].map(chip => (
                <span
                  key={chip}
                  className="text-[0.62rem] font-bold text-accent bg-accent-light px-[0.55rem] py-1 rounded-[20px] border border-accent whitespace-nowrap"
                >
                  {chip}
                </span>
              ))}
            </div>
            <a
              className="footer-report"
              href="https://github.com/Shubhamnpk/drishti/issues/new/choose"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Bug size={13} aria-hidden="true" />
              Report a problem or a wrong figure
              <ArrowUpRight size={11} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <AppDownloadButton />
          </div>

          <div className="footer-links">
            <div className="footer-col">
              <h4>Explore</h4>
              {exploreLinks.map(l => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  style={isActive(l.href) ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
                >
                  {l.label}
                </Link>
              ))}
            </div>
            <div className="footer-col">
              <h4>Live data</h4>
              {liveDataLinks.map(l => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-[0.2rem]"
                >
                  {l.label}
                  <ArrowUpRight size={11} className="shrink-0" />
                </a>
              ))}
            </div>
            <div className="footer-col">
              <h4>Drishti</h4>
              {projectLinks.map(l => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  style={isActive(l.href) ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
                >
                  {l.label}
                </Link>
              ))}
              <span>Open source project</span>
              <span>Data sourced from public records</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Drishti · Public data for public good.</span>
          <span className="inline-flex items-center justify-center gap-x-[0.9rem] gap-y-[0.55rem] flex-wrap">
            <span className="font-medium text-accent text-[.65rem] tracking-[.05em] uppercase">Built from published records · live where marked</span>
            <Link href="/releases" className="footer-version" aria-label={`Drishti version ${APP_VERSION}; open release notes`}>
              <Tag size={11} /> v{APP_VERSION}
            </Link>
            <AccessibilityFooterButton />
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer text-[0.68rem] font-bold text-accent p-0 hover:underline"
              aria-label="Back to top"
            >
              Top <ArrowUp size={12} />
            </button>
          </span>
        </div>
      </div>
    </footer>
  )
}
