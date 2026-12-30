import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, CircleHelp, ExternalLink, Eye, FileCheck2, Scale } from 'lucide-react'
import { companies, projects, sources } from '@/lib/data'
import { pageMetadata } from '@/lib/seo'
import { LocalizedText } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { aboutMessage } from '@/lib/about-i18n'

export const metadata: Metadata = pageMetadata({
  title: 'About Drishti and our data methodology',
  description: 'Learn what Drishti stands for, where its public records come from, how fresh each feed is, and how to trace a figure back to its source.',
  path: '/about',
})

const principles = [
  {
    icon: Eye,
    number: '01',
    title: 'Make public records easier to see',
    text: 'Useful information is often spread across reports, portals and data feeds. Drishti brings those records into one place so people can explore them without losing sight of where they came from.',
  },
  {
    icon: FileCheck2,
    number: '02',
    title: 'Put evidence before claims',
    text: 'A figure should come with its publisher, reporting period and source notes wherever those details are available. The original source remains the authority for its record.',
  },
  {
    icon: Scale,
    number: '03',
    title: 'Keep context attached',
    text: 'Budgets, spending, progress and economic indicators can use different periods and definitions. Notes help explain those differences before numbers are compared.',
  },
  {
    icon: CircleHelp,
    number: '04',
    title: 'Be clear about what is unknown',
    text: 'Public data can be late, incomplete or unavailable. Drishti aims to show those gaps honestly instead of presenting missing values as facts.',
  },
]

const cadence = [
  ['Currency', 'Nepal Rastra Bank official fixing', 'Hourly', true],
  ['NEPSE market', 'NEPSE prices and indices via YONepse', 'About every 5 minutes', true],
  ['Disasters and alerts', 'BIPAD portal, Ministry of Home Affairs', 'Hourly', true],
  ['Weather, rainfall and rivers', 'DHM and Open-Meteo feeds', 'Hourly cache; DHM publishes twice daily', true],
  ['Earthquakes', 'USGS earthquake catalogue', 'Hourly', true],
  ['Macro indicators', 'World Bank Open Data, 36 Nepal series', 'Daily', false],
  ['Forecasts', 'IMF World Economic Outlook', 'Daily', false],
  ['Procurement', 'OCDS and e-GP tender archive', 'Every 24 hours', false],
  ['Census, places and local units', 'Bundled administrative and published census records', 'When records are revised', false],
  ['Enterprises and projects', 'Ministry of Finance, NPC and cited project sources', 'When records are revised', false],
] as const

const faqs = [
  {
    q: 'Is Drishti an official government website?',
    a: 'No. Drishti is an independent, open-source index. Every record points back to the government, multilateral or market publisher that issued it, and that publisher remains the authority for the record.',
  },
  {
    q: 'Where does the data actually come from?',
    a: 'From public endpoints and published documents: Nepal Rastra Bank, NEPSE, BIPAD, DHM, USGS, the World Bank, the IMF, Open Data Nepal and OCDS, among others. Some feeds update live or on demand; company, project and administrative records also include curated snapshots. The source registry lists the publishers and endpoints.',
  },
  {
    q: 'How current is what I am looking at?',
    a: 'It depends on the feed. NEPSE data is cached for about five minutes, currency and most environment feeds for about an hour, and slower datasets are checked daily or when records are revised. The table above describes the app cache, not how often a publisher releases new information.',
  },
  {
    q: 'Can I reuse the data?',
    a: 'The site code is released under the MIT licence. The underlying records belong to their publishers, so check the publisher terms before republishing a dataset or a figure.',
  },
  {
    q: 'A number looks wrong. What should I do?',
    a: 'Send the page and the supporting source to the public issue tracker. Corrections are most useful when they include the official document, the reporting period and the figure you expected to see.',
  },
  {
    q: 'Is there an account, a paywall or advertising?',
    a: 'No. Drishti is free to read, needs no account, and carries no ads. It is maintained as a public-interest project.',
  },
]

const projectFacts = [
  {
    title: 'Who builds it',
    text: 'Drishti is built and maintained independently as an open-source project. There is no newsroom behind it, just a small codebase, public feeds and a lot of checking.',
  },
  {
    title: 'Licence and reuse',
    text: 'The code is MIT licensed. Public records keep the terms of the body that published them. If you reuse a figure, credit the original publisher, not Drishti.',
  },
  {
    title: 'Corrections and contact',
    text: 'Questions, corrections and feature requests all go through the public issue tracker. Reports that cite a source get looked at first.',
  },
]

const areas = [
  ['/companies', 'Public companies', 'Financial reports and public enterprise records'],
  ['/projects', 'Infrastructure projects', 'Budgets, reported progress and project evidence'],
  ['/procurement', 'Procurement', 'Public tender and contract records'],
  ['/economy', 'Economy', 'National indicators and forecasts'],
  ['/market', 'NEPSE market', 'Market activity, listed companies and disclosures'],
  ['/places', 'Places in Nepal', 'Province, district and local unit profiles'],
  ['/environment', 'Environment', 'Weather, air quality, rivers and earthquakes'],
  ['/datasets', 'Open datasets', 'Searchable datasets from public data portals'],
  ['/map', 'National map', 'Flat and 3D maps with boundaries, census and live-condition layers'],
  ['/news', 'News and bills', 'Recent government updates and parliamentary activity'],
]

export default function AboutPage() {
  return (
    <main className="content-wrap about-page max-w-[1480px] mx-auto">
      <section className="about-hero grid [grid-template-columns:minmax(0,_1.35fr)_minmax(270px,_.65fr)] gap-[clamp(1.5rem,_4vw,_4rem)] items-center [padding:clamp(1.5rem,_4vw,_3.5rem)] [border:1px_solid_var(--border-light)] rounded-[var(--radius-xl)] [background:linear-gradient(125deg,_var(--bg-elevated)_0%,_var(--accent-light)_100%)] [box-shadow:var(--shadow-sm)] max-[760.01px]:grid-cols-[1fr] max-[760.01px]:gap-[1.5rem]">
        <div className="about-hero-copy">
          <p className="eyebrow"><LocalizedText message={aboutMessage("ABOUT DRISHTI")} /></p>
          <h1 className="max-w-[760px] [margin:.25rem_0_.9rem] [font-family:var(--font-serif)] text-[clamp(2.5rem,_5.7vw,_5rem)] font-medium tracking-[-.065em] leading-[.98] text-balance"><LocalizedText message={aboutMessage("Public data belongs in public view.")} /></h1>
          <p className="max-w-[690px] m-0 text-text-secondary text-[clamp(.95rem,_1.5vw,_1.12rem)] leading-[1.75]">
            <LocalizedText message={aboutMessage("Drishti is an open-source civic data project that makes Nepal's public records easier to find, understand and verify. It brings information about public companies, infrastructure, the economy, places and the environment into one clear view.")} />
          </p>
          <div className="flex items-center gap-[.7rem] flex-wrap mt-[1.5rem]">
            <Link href="/sources" className="cta-primary"><LocalizedText message={aboutMessage("See our sources")} /> <ArrowRight size={15} /></Link>
            <Link href="#ideology" className="cta-ghost"><LocalizedText message={aboutMessage("What we believe")} /></Link>
          </div>
        </div>

        <aside className="about-snapshot relative isolate flex min-h-[420px] overflow-hidden p-0 rounded-[var(--radius-lg)] text-white [background:#123b37] [box-shadow:var(--shadow-md)] max-[760.01px]:min-h-[360px] max-[760.01px]:max-w-[none] [&::before]:absolute [&::before]:z-[-1] [&::before]:[inset:0] [&::before]:[background:linear-gradient(180deg,_rgba(6,25,22,.16)_0%,_rgba(6,25,22,.42)_35%,_rgba(6,25,22,.96)_100%)] [&::before]:[content:''] [&::after]:absolute [&::after]:z-[0] [&::after]:right-[-42px] [&::after]:top-[-52px] [&::after]:w-[175px] [&::after]:h-[175px] [&::after]:[border:1px_solid_rgba(255,255,255,.24)] [&::after]:rounded-[50%] [&::after]:[content:''] [&::after]:[box-shadow:0_0_0_24px_rgba(255,255,255,.055),_0_0_0_48px_rgba(255,255,255,.035)] [&::after]:pointer-events-none" aria-label="Drishti public data coverage">
          <img
            className="absolute z-[-2] inset-0 w-full h-full object-cover [object-position:center_42%]"
            src="/images/nepal-infrastructure-about.webp"
            alt="Illustrative image of road construction in a mountainous landscape"
            width={1024}
            height={1024}
          />
          <div className="relative z-[1] w-full mt-auto [padding:clamp(1.2rem,_2.5vw,_1.7rem)]">
            <p className="eyebrow [color:rgba(255,255,255,.7)]!"><LocalizedText message={aboutMessage("THE IDEA")} /></p>
            <p className="about-snapshot-quote relative z-[1] [margin:.5rem_0_1rem] [font-family:var(--font-serif)] text-[clamp(1.8rem,_3vw,_2.4rem)] tracking-[-.045em] leading-[1.02]"><LocalizedText message={aboutMessage("Evidence first.")} /><br /><span className="[color:#b8e4cc]"><LocalizedText message={aboutMessage("Context always.")} /></span></p>
            <div className="about-snapshot-stats grid gap-[.5rem] [&_>_div]:flex [&_>_div]:items-baseline [&_>_div]:gap-[0.55rem] [&_>_div]:[padding:.52rem_.65rem] [&_>_div]:[border:1px_solid_rgba(255,255,255,.2)] [&_>_div]:rounded-[9px] [&_>_div]:[background:rgba(9,35,31,.52)] [&_>_div]:[backdrop-filter:blur(8px)]">
              <div><strong className="min-w-8 text-type-lead tabular-nums"><LocalizedText message={{ en: String(companies.length), ne: localizeDigits(companies.length, 'ne') }} /></strong><span className="[color:rgba(255,255,255,.8)] text-type-label"><LocalizedText message={aboutMessage("public enterprises")} /></span></div>
              <div><strong className="min-w-8 text-type-lead tabular-nums"><LocalizedText message={{ en: String(projects.length), ne: localizeDigits(projects.length, 'ne') }} /></strong><span className="[color:rgba(255,255,255,.8)] text-type-label"><LocalizedText message={aboutMessage("infrastructure projects")} /></span></div>
              <div><strong className="min-w-8 text-type-lead tabular-nums"><LocalizedText message={{ en: String(sources.length), ne: localizeDigits(sources.length, 'ne') }} /></strong><span className="[color:rgba(255,255,255,.8)] text-type-label"><LocalizedText message={aboutMessage("listed sources")} /></span></div>
            </div>
            <p className="[margin:.75rem_0_0] text-[rgba(255,255,255,.62)] text-type-caption leading-[1.5]"><LocalizedText message={aboutMessage("Coverage reflects the records currently catalogued in Drishti. Image is illustrative.")} /></p>
          </div>
        </aside>
      </section>

      <nav className="about-index flex flex-wrap items-center gap-[.4rem] mt-[1.2rem] pt-[1.1rem] [border-top:1px_solid_var(--border-light)] [&_>_span]:mr-1 [&_>_span]:text-text-tertiary [&_>_span]:text-type-caption [&_>_span]:font-extrabold [&_>_span]:tracking-[0.12em] [&_>_span]:uppercase" aria-label="On this page">
        <span><LocalizedText message={aboutMessage("On this page")} /></span>
        <a href="#ideology" className="[padding:.3rem_.62rem] [border:1px_solid_var(--border-light)] rounded-[999px] text-text-secondary text-type-caption font-semibold no-underline [transition:border-color_.15s_ease,_background_.15s_ease,_color_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Ideology")} /></a>
        <a href="#methodology" className="[padding:.3rem_.62rem] [border:1px_solid_var(--border-light)] rounded-[999px] text-text-secondary text-type-caption font-semibold no-underline [transition:border-color_.15s_ease,_background_.15s_ease,_color_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Methodology")} /></a>
        <a href="#coverage" className="[padding:.3rem_.62rem] [border:1px_solid_var(--border-light)] rounded-[999px] text-text-secondary text-type-caption font-semibold no-underline [transition:border-color_.15s_ease,_background_.15s_ease,_color_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Coverage")} /></a>
        <a href="#faq" className="[padding:.3rem_.62rem] [border:1px_solid_var(--border-light)] rounded-[999px] text-text-secondary text-type-caption font-semibold no-underline [transition:border-color_.15s_ease,_background_.15s_ease,_color_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Questions")} /></a>
        <a href="#project" className="[padding:.3rem_.62rem] [border:1px_solid_var(--border-light)] rounded-[999px] text-text-secondary text-type-caption font-semibold no-underline [transition:border-color_.15s_ease,_background_.15s_ease,_color_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Project")} /></a>
      </nav>

      <section id="ideology" className="about-section mt-[clamp(3rem,_7vw,_6rem)] [scroll-margin-top:84px]">
        <div className="about-section-heading max-w-[760px] mb-[1.3rem] [&_>_p:last-child]:max-w-[680px] [&_>_p:last-child]:m-0 [&_>_p:last-child]:text-text-secondary [&_>_p:last-child]:text-type-copy [&_>_p:last-child]:leading-[1.75]">
          <p className="eyebrow"><LocalizedText message={aboutMessage("OUR IDEOLOGY")} /></p>
          <h2 className="[margin:.25rem_0_.55rem] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("Public information should be useful, traceable and open to question.")} /></h2>
          <p><LocalizedText message={aboutMessage("We believe people should be able to follow a number back to its source, understand what it measures, and see where the record leaves questions unanswered.")} /></p>
        </div>
        <div className="about-principles grid grid-cols-4 gap-[.75rem] max-[1000.01px]:grid-cols-2 max-[520.01px]:grid-cols-[1fr]">
          {principles.map(({ icon: Icon, number, title, text }) => (
            <article className="about-principle min-h-[230px] [padding:1.1rem] [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] [background:linear-gradient(155deg,_var(--bg-elevated),_color-mix(in_oklab,_var(--accent-light)_32%,_var(--bg-elevated)))] [box-shadow:var(--shadow-sm)] [transition:transform_.18s_ease,_border-color_.18s_ease,_box-shadow_.18s_ease] max-[520.01px]:min-h-0 [&:hover]:[transform:translateY(-3px)] [&:hover]:[border-color:color-mix(in_oklab,_var(--accent)_45%,_var(--border))] [&:hover]:[box-shadow:var(--shadow-md)]" key={number}>
              <div className="about-principle-top flex items-center justify-between text-accent"><span className="text-type-caption font-extrabold tracking-[0.1em]"><LocalizedText message={{ en: String(number), ne: localizeDigits(number, 'ne') }} /></span><span className="grid w-[2.35rem] h-[2.35rem] place-items-center [border:1px_solid_var(--border-light)] rounded-[11px] bg-accent-light text-accent text-type-caption font-extrabold tracking-[0.1em]"><Icon size={17} aria-hidden="true" /></span></div>
              <h3 className="[margin:1.6rem_0_.5rem] [font-family:var(--font-serif)] text-type-lead font-medium tracking-[-0.025em] leading-[1.2] max-[520.01px]:mt-4"><LocalizedText message={aboutMessage(title)} /></h3>
              <p className="m-0 text-text-secondary text-type-label leading-[1.7]"><LocalizedText message={aboutMessage(text)} /></p>
            </article>
          ))}
        </div>
      </section>

      <section id="methodology" className="about-methodology grid [grid-template-columns:minmax(220px,_.7fr)_minmax(0,_1.3fr)] gap-[clamp(1.5rem,_5vw,_5rem)] mt-[clamp(3rem,_7vw,_6rem)] [padding:clamp(1.25rem,_3vw,_2.2rem)] [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] bg-sunken max-[760.01px]:grid-cols-[1fr] [scroll-margin-top:84px] [&_>_div_>_p:last-child]:max-w-[680px] [&_>_div_>_p:last-child]:m-0 [&_>_div_>_p:last-child]:text-text-secondary [&_>_div_>_p:last-child]:text-type-copy [&_>_div_>_p:last-child]:leading-[1.75]">
        <div>
          <p className="eyebrow"><LocalizedText message={aboutMessage("HOW TO READ DRISHTI")} /></p>
          <h2 className="[margin:.25rem_0_.55rem] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("A guide to the records")} /></h2>
          <p><LocalizedText message={aboutMessage("Drishti is an index and analysis interface, not the original record holder. Use it to explore and compare; follow the source link when you need the complete document or the latest official revision.")} /></p>
        </div>
        <ol className="about-method-list grid gap-[.2rem] m-0 p-0 list-none">
          <li className="grid [grid-template-columns:2rem_1fr] gap-[.7rem] [padding:.85rem_0] [border-bottom:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:0]"><span className="grid w-[1.8rem] h-[1.8rem] place-items-center [border:1px_solid_var(--border)] rounded-[50%] text-accent text-type-caption font-extrabold"><LocalizedText message={{ en: '01', ne: localizeDigits('01', 'ne') }} /></span><div><strong className="block text-type-support"><LocalizedText message={aboutMessage("Start with the source")} /></strong><p className="[margin:.22rem_0_0] text-text-secondary text-type-label leading-[1.65]"><LocalizedText message={aboutMessage("Publishers and source links are listed in the")} />{' '}<Link href="/sources" className="inline-flex items-center gap-[0.2rem] text-accent [font-weight:650] underline [text-underline-offset:2px]"><LocalizedText message={aboutMessage("public source registry")} /></Link>{' '}<LocalizedText message={aboutMessage("and alongside records where available.")} /></p></div></li>
          <li className="grid [grid-template-columns:2rem_1fr] gap-[.7rem] [padding:.85rem_0] [border-bottom:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:0]"><span className="grid w-[1.8rem] h-[1.8rem] place-items-center [border:1px_solid_var(--border)] rounded-[50%] text-accent text-type-caption font-extrabold"><LocalizedText message={{ en: '02', ne: localizeDigits('02', 'ne') }} /></span><div><strong className="block text-type-support"><LocalizedText message={aboutMessage("Check the reporting period")} /></strong><p className="[margin:.22rem_0_0] text-text-secondary text-type-label leading-[1.65]"><LocalizedText message={aboutMessage("Publication date, reporting year and live update time can mean different things. Read the labels and notes on each page.")} /></p></div></li>
          <li className="grid [grid-template-columns:2rem_1fr] gap-[.7rem] [padding:.85rem_0] [border-bottom:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:0]"><span className="grid w-[1.8rem] h-[1.8rem] place-items-center [border:1px_solid_var(--border)] rounded-[50%] text-accent text-type-caption font-extrabold"><LocalizedText message={{ en: '03', ne: localizeDigits('03', 'ne') }} /></span><div><strong className="block text-type-support"><LocalizedText message={aboutMessage("Compare like with like")} /></strong><p className="[margin:.22rem_0_0] text-text-secondary text-type-label leading-[1.65]"><LocalizedText message={aboutMessage("Project figures may use different cost estimates, dates or progress measures. Notes explain known differences; unlike measures should not be treated as directly comparable.")} /></p></div></li>
          <li className="grid [grid-template-columns:2rem_1fr] gap-[.7rem] [padding:.85rem_0] [border-bottom:1px_solid_var(--border-light)] [&:last-child]:[border-bottom:0]"><span className="grid w-[1.8rem] h-[1.8rem] place-items-center [border:1px_solid_var(--border)] rounded-[50%] text-accent text-type-caption font-extrabold"><LocalizedText message={{ en: '04', ne: localizeDigits('04', 'ne') }} /></span><div><strong className="block text-type-support"><LocalizedText message={aboutMessage("Report a correction with evidence")} /></strong><p className="[margin:.22rem_0_0] text-text-secondary text-type-label leading-[1.65]"><LocalizedText message={aboutMessage("If a record looks wrong or its source has changed, send the page and supporting source to the")} />{' '}<a href="https://github.com/Shubhamnpk/drishti/issues" target="_blank" rel="noreferrer" className="inline-flex items-center gap-[0.2rem] text-accent [font-weight:650] underline [text-underline-offset:2px]"><LocalizedText message={aboutMessage("project issue tracker")} /> <ExternalLink size={12} /></a>.</p></div></li>
        </ol>
      </section>

      <section id="coverage" className="about-section mt-[clamp(3rem,_7vw,_6rem)] [scroll-margin-top:84px]">
        <div className="about-section-heading max-w-[760px] mb-[1.3rem] [&_>_p:last-child]:max-w-[680px] [&_>_p:last-child]:m-0 [&_>_p:last-child]:text-text-secondary [&_>_p:last-child]:text-type-copy [&_>_p:last-child]:leading-[1.75]">
          <p className="eyebrow"><LocalizedText message={aboutMessage("COVERAGE AND FRESHNESS")} /></p>
          <h2 className="[margin:.25rem_0_.55rem] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("What moves, and how often.")} /></h2>
          <p><LocalizedText message={aboutMessage("Live feeds are cached before they reach the page. Other sections use curated records from cited documents and datasets, which change when those records are reviewed and updated.")} /></p>
        </div>
        <div className="overflow-hidden [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] bg-elevated [box-shadow:var(--shadow-sm)]">
          <div className="about-cadence-head grid [grid-template-columns:minmax(160px,_.9fr)_minmax(0,_1.5fr)_minmax(120px,_.55fr)] items-center gap-[1rem] [padding:.72rem_1rem] [border-bottom:1px_solid_var(--border)] bg-sunken text-text-tertiary text-type-caption font-extrabold tracking-[.12em] uppercase max-[760.01px]:hidden" aria-hidden="true">
            <span><LocalizedText message={aboutMessage("Coverage")} /></span><span><LocalizedText message={aboutMessage("Publisher")} /></span><span><LocalizedText message={aboutMessage("Refresh")} /></span>
          </div>
          {cadence.map(([label, source, refresh, live]) => (
            <div className="about-cadence-row grid [grid-template-columns:minmax(160px,_.9fr)_minmax(0,_1.5fr)_minmax(120px,_.55fr)] items-center gap-[1rem] [padding:.72rem_1rem] [border-bottom:1px_solid_var(--border-light)] max-[760.01px]:[grid-template-columns:1fr_auto] max-[760.01px]:gap-[.15rem_.6rem] max-[760.01px]:[padding:.8rem_.9rem] [&:last-child]:[border-bottom:0] [&_>_strong]:text-type-support [&_>_strong]:font-semibold [&_>_span]:min-w-0 [&_>_span]:text-text-secondary [&_>_span]:text-type-label [&_>_span]:leading-[1.5] max-[760.01px]:[&_>_strong]:[grid-column:1] max-[760.01px]:[&_>_strong]:[grid-row:1] max-[760.01px]:[&_>_.about-badge]:[grid-column:2] max-[760.01px]:[&_>_.about-badge]:[grid-row:1] max-[760.01px]:[&_>_span:not(.about-badge)]:[grid-column:1_/_-1] max-[760.01px]:[&_>_span:not(.about-badge)]:[grid-row:2]" key={label}>
              <strong><LocalizedText message={aboutMessage(label)} /></strong>
              <span>{source}</span>
              <span className={(live ? 'about-badge live' : 'about-badge') + " [justify-self:end] [padding:.22rem_.55rem] [border:1px_solid_var(--border)] rounded-[999px] text-text-secondary text-type-caption font-bold whitespace-nowrap [&.live]:[border-color:color-mix(in_oklab,_var(--accent)_38%,_var(--border))] [&.live]:bg-accent-light [&.live]:text-accent"}><LocalizedText message={aboutMessage(refresh)} /></span>
            </div>
          ))}
        </div>
        <p className="about-cadence-note max-w-[720px] [margin:.85rem_0_0] text-text-tertiary text-type-caption leading-[1.65]">
          <LocalizedText message={aboutMessage("These intervals describe Drishti's cache or record review cycle, not the publisher's release schedule. A slow or unavailable publisher may leave an older cached value or an empty state. Bundled company, project, census and place records are curated snapshots, not continuously monitored feeds. The")} />{' '}<Link href="/sources" className="text-accent [font-weight:650] underline [text-underline-offset:2px]"><LocalizedText message={aboutMessage("source registry")} /></Link>{' '}<LocalizedText message={aboutMessage("lists publishers and endpoints.")} />
        </p>
      </section>

      <section className="about-explore mt-[clamp(3rem,_7vw,_6rem)]">
        <div className="about-section-heading max-w-[760px] mb-[1.3rem] [&_>_p:last-child]:max-w-[680px] [&_>_p:last-child]:m-0 [&_>_p:last-child]:text-text-secondary [&_>_p:last-child]:text-type-copy [&_>_p:last-child]:leading-[1.75]">
          <p className="eyebrow"><LocalizedText message={aboutMessage("EXPLORE")} /></p>
          <h2 className="[margin:.25rem_0_.55rem] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("Follow the public record across Nepal")} /></h2>
        </div>
        <div className="about-area-grid grid grid-cols-4 gap-[.65rem] max-[1000.01px]:grid-cols-2 max-[520.01px]:grid-cols-[1fr]">
          {areas.map(([href, title, description]) => (
            <Link href={href} className="about-area-link flex min-h-[94px] items-center justify-between gap-[.8rem] [padding:.85rem] [border:1px_solid_var(--border-light)] rounded-[10px] bg-elevated text-text no-underline [transition:border-color_.15s_ease,_transform_.15s_ease,_box-shadow_.15s_ease] [&:hover]:[transform:translateY(-2px)] [&:hover]:[border-color:var(--accent)] [&:hover]:[box-shadow:var(--shadow-sm)] [&_>_span]:grid [&_>_span]:gap-1 [&_>_svg]:[flex:0_0_auto] [&_>_svg]:text-accent" key={href}>
              <span><strong className="text-type-label"><LocalizedText message={aboutMessage(title)} /></strong><small className="text-text-secondary text-type-caption leading-[1.45]"><LocalizedText message={aboutMessage(description)} /></small></span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section id="faq" className="about-section mt-[clamp(3rem,_7vw,_6rem)] [scroll-margin-top:84px]">
        <div className="about-faq-split grid [grid-template-columns:minmax(250px,_.72fr)_minmax(0,_1.28fr)] gap-[clamp(1.5rem,_4.5vw,_3.75rem)] [align-items:start] max-[760.01px]:grid-cols-[1fr]">
          <div className="about-faq-intro sticky top-[96px] grid gap-[.9rem] [align-content:start] max-[760.01px]:static">
            <p className="eyebrow"><LocalizedText message={aboutMessage("QUESTIONS")} /></p>
            <h2 className="[margin:.15rem_0_0] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("Questions people ask")} /></h2>
            <p className="m-0 text-text-secondary text-type-copy leading-[1.75]"><LocalizedText message={aboutMessage("The short version of what Drishti is, what it is not, and how to check it.")} /></p>

            <div className="about-faq-aside grid gap-[.45rem] mt-[.35rem] [padding:1rem_1.05rem] [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] [background:linear-gradient(160deg,_var(--bg-elevated),_color-mix(in_oklab,_var(--accent-light)_45%,_var(--bg-elevated)))] [box-shadow:var(--shadow-sm)]">
              <p className="eyebrow text-text-tertiary! m-0! text-type-label! leading-[1.65]!"><LocalizedText message={aboutMessage("STILL UNANSWERED")} /></p>
              <strong className="[font-family:var(--font-serif)] text-type-body font-medium tracking-[-0.02em] leading-[1.25]"><LocalizedText message={aboutMessage("Send the page, not just the number.")} /></strong>
              <p className="m-0! text-text-secondary text-type-label! leading-[1.65]!"><LocalizedText message={aboutMessage("If a figure looks wrong, include the page, the reporting period and the document you expected it to match. Reports that cite a source are the fastest to verify.")} /></p>
              <a href="https://github.com/Shubhamnpk/drishti/issues" target="_blank" rel="noreferrer" className="inline-flex items-center gap-[0.3rem] [justify-self:start] mt-[0.2rem] [padding:.38rem_.68rem] [border:1px_solid_var(--border)] rounded-[8px] text-text-secondary text-type-caption [font-weight:650] no-underline [transition:color_.15s_ease,_border-color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent">
                <LocalizedText message={aboutMessage("Open the issue tracker")} /> <ExternalLink size={12} />
              </a>
            </div>

            <p className="about-faq-note m-0 text-text-tertiary text-type-caption leading-[1.65]">
              <LocalizedText message={aboutMessage("Answers here describe how the site is built, not the underlying record. For a figure itself, always follow the publisher link on the page. The")} />{' '}<Link href="/sources" className="text-accent [font-weight:650] underline [text-underline-offset:2px]"><LocalizedText message={aboutMessage("source registry")} /></Link>{' '}<LocalizedText message={aboutMessage("lists every endpoint.")} />
            </p>
          </div>

          <div className="about-faq grid gap-[.5rem] [&_details[open]]:[border-color:color-mix(in_oklab,_var(--accent)_35%,_var(--border-light))] [&_details[open]_summary::after]:[content:'−']">
            {faqs.map((item, index) => (
              <details key={item.q} open={index === 0} className="[border:1px_solid_var(--border-light)] rounded-[10px] bg-elevated [transition:border-color_.15s_ease]">
                <summary className="flex items-center justify-between gap-4 [padding:.92rem_1.05rem] text-type-support font-semibold cursor-pointer [list-style:none] [&::-webkit-details-marker]:hidden [&::after]:[content:'+'] [&::after]:[flex:0_0_auto] [&::after]:text-accent [&::after]:text-type-body [&::after]:font-bold [&::after]:leading-[1] [&:hover]:text-accent"><LocalizedText message={aboutMessage(item.q)} /></summary>
                <p className="max-w-[760px] m-0 [padding:0_1rem_.95rem] text-text-secondary text-type-label leading-[1.7]"><LocalizedText message={aboutMessage(item.a)} /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="project" className="about-section mt-[clamp(3rem,_7vw,_6rem)] [scroll-margin-top:84px]">
        <div className="about-section-heading max-w-[760px] mb-[1.3rem] [&_>_p:last-child]:max-w-[680px] [&_>_p:last-child]:m-0 [&_>_p:last-child]:text-text-secondary [&_>_p:last-child]:text-type-copy [&_>_p:last-child]:leading-[1.75]">
          <p className="eyebrow"><LocalizedText message={aboutMessage("THE PROJECT")} /></p>
          <h2 className="[margin:.25rem_0_.55rem] [font-family:var(--font-serif)] text-[clamp(1.7rem,_3.6vw,_2.65rem)] font-medium tracking-[-.045em] leading-[1.08] text-balance"><LocalizedText message={aboutMessage("Independent, open source, open to correction.")} /></h2>
        </div>
        <div className="about-project-grid grid grid-cols-3 gap-[.7rem] max-[760.01px]:grid-cols-[1fr]">
          {projectFacts.map(fact => (
            <article className="about-project-card [padding:1.1rem] [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] bg-elevated [box-shadow:var(--shadow-sm)]" key={fact.title}>
              <h3 className="[margin:0_0_.45rem] [font-family:var(--font-serif)] text-type-body font-medium tracking-[-0.02em]"><LocalizedText message={aboutMessage(fact.title)} /></h3>
              <p className="m-0 text-text-secondary text-type-label leading-[1.68]"><LocalizedText message={aboutMessage(fact.text)} /></p>
            </article>
          ))}
        </div>
        <div className="about-project-links flex flex-wrap gap-[.5rem] mt-[.85rem]">
          <a href="https://github.com/Shubhamnpk/drishti/issues" target="_blank" rel="noreferrer" className="inline-flex items-center gap-[0.3rem] [padding:.45rem_.75rem] [border:1px_solid_var(--border)] rounded-[8px] text-text-secondary text-type-label font-semibold no-underline [transition:color_.15s_ease,_border-color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Report an issue")} /> <ExternalLink size={12} /></a>
          <a href="https://github.com/Shubhamnpk/drishti/blob/main/LICENSE" target="_blank" rel="noreferrer" className="inline-flex items-center gap-[0.3rem] [padding:.45rem_.75rem] [border:1px_solid_var(--border)] rounded-[8px] text-text-secondary text-type-label font-semibold no-underline [transition:color_.15s_ease,_border-color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Read the MIT licence")} /> <ExternalLink size={12} /></a>
          <Link href="/releases" className="inline-flex items-center gap-[0.3rem] [padding:.45rem_.75rem] [border:1px_solid_var(--border)] rounded-[8px] text-text-secondary text-type-label font-semibold no-underline [transition:color_.15s_ease,_border-color_.15s_ease,_background_.15s_ease] [&:hover]:[border-color:var(--accent)] [&:hover]:bg-accent-light [&:hover]:text-accent"><LocalizedText message={aboutMessage("Release history")} /> <ArrowRight size={12} /></Link>
        </div>
      </section>

      <div className="about-open-source flex items-center justify-between gap-[1rem] mt-[1.2rem] [padding:1.1rem_1.2rem] [border:1px_solid_var(--border-light)] rounded-[var(--radius-lg)] bg-accent-light max-[520.01px]:items-start max-[520.01px]:flex-col [&_>_div]:grid [&_>_div]:gap-1">
        <div><strong className="[font-family:var(--font-serif)] text-type-lead font-medium"><LocalizedText message={aboutMessage("Want to support Drishti?")} /></strong><span className="text-text-secondary text-type-label leading-[1.6]"><LocalizedText message={aboutMessage("Sharing this site with friends, colleagues and communities is a meaningful contribution. If you would like to help build it, explore the code or report an issue on GitHub.")} /></span></div>
        <a href="https://github.com/Shubhamnpk/drishti" target="_blank" rel="noreferrer" className="outline-button"><LocalizedText message={aboutMessage("Contribute on GitHub")} /> <ExternalLink size={14} /></a>
      </div>
    </main>
  )
}
