import type { Metadata } from 'next'
import Link from 'next/link'
import {
  TrendingUp,
  MapPin,
  Construction,
  Building2,
  CloudSun,
  FileText,
  ArrowRight,
} from 'lucide-react'
import { NotFoundInteractive } from '@/components/not-found-interactive'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Page Not Found (404) · पृष्ठ भेटिएन',
  description: 'The requested page or record could not be found in the Drishti Nepal public data index.',
  path: '/404',
  noindex: true,
})

const DIRECTORY_HUBS = [
  {
    href: '/market',
    title: 'NEPSE & Capital Market',
    desc: 'Real-time benchmark, live market board, sector heatmaps, listed equities and floor sheets.',
    tag: 'Live feed',
    category: 'market',
    icon: TrendingUp,
  },
  {
    href: '/places',
    title: 'Provinces & Districts',
    desc: 'Profiles for 7 provinces, 77 districts, and all 753 local units with 2021 Census data.',
    tag: '753 Local units',
    category: 'places',
    icon: MapPin,
  },
  {
    href: '/projects',
    title: 'Infrastructure Projects',
    desc: 'National pride projects, budgets, reported physical progress and contractor audit trails.',
    tag: 'Civic works',
    category: 'projects',
    icon: Construction,
  },
  {
    href: '/companies',
    title: 'Public Enterprises',
    desc: 'Financial health, annual net profits, balance sheets and state equity in public corporations.',
    tag: 'State enterprises',
    category: 'companies',
    icon: Building2,
  },
  {
    href: '/environment',
    title: 'Environment & Hazards',
    desc: 'DHM real-time river gauges, weather forecasts, air quality index, and USGS seismic alerts.',
    tag: 'Hourly feeds',
    category: 'environment',
    icon: CloudSun,
  },
  {
    href: '/sources',
    title: 'Official Sources Registry',
    desc: 'Directory of 40+ government ministries, Nepal Rastra Bank, World Bank, and open endpoints.',
    tag: 'Primary sources',
    category: 'sources',
    icon: FileText,
  },
]

export default function NotFound() {
  return (
    <main className="content-wrap not-found-page">
      {/* ─── Hero Row ─── */}
      <section className="not-found-hero">
        <div className="flex flex-col">

          <h1 className="font-[family-name:var(--font-serif)] text-[clamp(2rem,_3.8vw,_3.1rem)] font-medium leading-[1.06] tracking-[-0.04em] m-0 text-text text-balance">Page not found</h1>
          <p className="text-text-secondary text-[0.92rem] leading-[1.65] max-w-[540px] [margin:0.8rem_0_1.5rem]">
            The page or dataset you requested does not exist in Drishti&apos;s index. It may have
            been moved, updated to a newer reporting period, or is pending publication in official gazettes.
          </p>
          <NotFoundInteractive />
        </div>

        {/* ─── 404 Visual Showcase Card (Rich Color Palette) ─── */}
        <aside className="not-found-snapshot" aria-label="404 Record Not Found">
          <div className="flex justify-between items-center relative z-[1]">
            <span className="text-[0.62rem] tracking-[0.16em] font-bold uppercase text-[#e5ad45]">STATUS CODE</span>
            <span className="[font-family:ui-monospace,_SFMono-Regular,_Menlo,_Monaco,_Consolas,_monospace] text-[0.62rem] font-bold tracking-[0.08em] [padding:0.15rem_0.45rem] rounded-[4px] [background:rgba(196,_55,_58,_0.22)] text-[#fca5a5] [border:1px_solid_rgba(196,_55,_58,_0.35)]">UNRESOLVED</span>
          </div>

          <div className="flex items-baseline justify-between gap-[1rem] [margin:1.2rem_0_0.8rem] relative z-[1]">
            <span className="font-[family-name:var(--font-serif)] text-[clamp(3.8rem,_6.5vw,_5.2rem)] font-medium leading-[0.95] tracking-[-0.05em] [background:linear-gradient(180deg,_#ffffff_35%,_#b8e4cc_100%)] [-webkit-background-clip:text] [-webkit-text-fill-color:transparent]">404</span>
            <span className="font-[family-name:var(--font-serif)] text-[clamp(2.4rem,_4vw,_3.2rem)] font-medium leading-[0.95] text-[#e5ad45] [text-shadow:0_0_20px_rgba(229,_173,_69,_0.25)] select-none">४०४</span>
          </div>

          <div className="mt-auto pt-[1rem] [border-top:1px_solid_rgba(255,_255,_255,_0.12)] flex items-center justify-between relative z-[1]">
            <span className="[font-family:ui-monospace,_SFMono-Regular,_Menlo,_Monaco,_Consolas,_monospace] text-[0.62rem] font-bold tracking-[0.12em] text-[rgba(255,_255,_255,_0.55)] uppercase">DRISHTI · PUBLIC RECORD</span>
            <span className="w-[7px] h-[7px] rounded-[50%] bg-[#e5ad45] [box-shadow:0_0_8px_rgba(229,_173,_69,_0.6)]" title="Ledger status active" />
          </div>
        </aside>
      </section>

      {/* ─── Directory Grid ─── */}
      <section className="flex flex-col" aria-label="Explore public data registers">
        <div className="section-heading">
          <div>
            <p className="eyebrow">VERIFIED REGISTERS</p>
            <h2>Explore public records across Nepal</h2>
          </div>
          <Link href="/sources" className="text-button">
            <span>All sources</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="not-found-grid">
          {DIRECTORY_HUBS.map((hub) => {
            const Icon = hub.icon
            return (
              <Link
                key={hub.href}
                href={hub.href}
                className={`not-found-card panel card-theme-${hub.category}`}
              >
                <div className="flex justify-between items-center mb-[0.75rem]">
                  <div className={`not-found-card-icon icon-theme-${hub.category}`}>
                    <Icon size={16} />
                  </div>
                  <span className={`not-found-card-tag tag-theme-${hub.category}`}>
                    {hub.tag}
                  </span>
                </div>
                <h3>{hub.title}</h3>
                <p className="muted">{hub.desc}</p>
                <div className="flex items-center gap-[0.35rem] text-[0.72rem] font-[650] text-accent mt-auto">
                  <span>Open register</span>
                  <ArrowRight size={13} className="not-found-card-arrow" />
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ─── Quiet Bottom Note ─── */}
      <div className="not-found-footer-note">
        <p>
          Looking for a specific official gazette or public filing? Trace verified endpoints in our{' '}
          <Link href="/sources">Sources Registry</Link> or view{' '}
          <Link href="/about">our data methodology</Link>.
        </p>
      </div>
    </main>
  )
}
