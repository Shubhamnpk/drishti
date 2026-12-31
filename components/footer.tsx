'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUp, ArrowUpRight, Bug, Tag } from 'lucide-react'
import { Logo } from '@/components/logo'
import { AppDownloadButton } from '@/components/app-download-button'
import { AccessibilityFooterButton } from '@/components/accessibility'
import { companies, projects, sources } from '@/lib/data'
import { APP_VERSION } from '@/lib/site'
import { useLanguage } from '@/components/language-provider'
import { shellMessages as m } from '@/lib/i18n-shell'
import { formatLocaleNumber, localizeDigits } from '@/lib/i18n'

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
] as const

const liveDataLinks = [
  { href: 'https://www.nrb.org.np/api-docs-v1/', label: 'NRB forex API' },
  { href: 'https://data.worldbank.org/country/nepal', label: 'World Bank · Nepal' },
  { href: 'https://opendatanepal.com', label: 'Open Data Nepal' },
  { href: 'https://datanepal.org', label: 'DataNepal registry' },
  { href: 'https://hydro.naxa.com.np', label: 'Naxa hydro portal' },
  { href: 'https://data.open-contracting.org/en/publication/36', label: 'OCDS tender archive' },
] as const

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
] as const

export function Footer() {
  const pathname = usePathname()
  const { locale, t } = useLanguage()
  const number = (value: number) => formatLocaleNumber(value, locale)
  // Full-bleed atlas route renders its own chrome.
  if (pathname === '/map' || pathname === '/map/flat-preview' || pathname === '/projects/map') return null

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/')

  return (
    <footer className="relative isolate mt-auto [border-top:1px_solid_var(--border)] bg-elevated">
      <div className="relative w-full [margin:0_auto] [padding:3rem_clamp(1.25rem,_4vw,_4rem)_1.5rem]">
        <div className="footer-top relative isolate">
      {/* Decorative composite of the Khumbu skyline, Kathmandu Valley and Mithila heritage, not a literal geographic panorama.
          References: Nepal Tourism Board, Everest region and World Heritage Sites booklet. */}
      <div aria-hidden="true" className="pointer-events-none absolute [inset-inline:calc(-1*clamp(1.25rem,4vw,4rem))] inset-y-0 -z-10 hidden overflow-hidden lg:block">
        <svg focusable="false" viewBox="0 0 1440 328" preserveAspectRatio="none"
          className="absolute bottom-0 h-full w-full text-accent" fill="none">
          <defs>
            <linearGradient id="footer-range-wash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".16" />
              <stop offset=".64" stopColor="currentColor" stopOpacity=".06" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="footer-range-ink" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="currentColor" stopOpacity=".035" />
              <stop offset=".28" stopColor="currentColor" stopOpacity=".16" />
              <stop offset=".48" stopColor="currentColor" stopOpacity=".22" />
              <stop offset=".72" stopColor="currentColor" stopOpacity=".10" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".025" />
            </linearGradient>
            <linearGradient id="footer-foreground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".09" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="footer-heritage-wash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".145" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".025" />
            </linearGradient>
          </defs>
          {/* Distant, interconnected Himalayan ridges; no peak markers or labels. */}
          <path d="M0 290 64 277 111 282 169 259 220 269 278 235 319 242 369 204 402 218 450 178 487 190 531 150 571 180 627 135 670 160 725 108 768 145 814 123 855 160 903 131 951 173 1003 159 1065 204 1100 192 1161 235 1210 224 1280 258 1340 246 1440 275V340H0Z" fill="url(#footer-foreground)" stroke="url(#footer-range-ink)" strokeWidth=".85" strokeLinejoin="round"/>
          <path d="M0 306 73 293 119 300 175 280 221 286 275 263 309 266 341 236 368 220 390 188 411 179 432 147 449 132 470 163 488 171 508 201 529 187 549 156 565 147 589 113 606 94 629 50 645 36 662 61 680 84 696 96 716 126 739 119 758 93 775 77 797 103 812 117 829 154 848 141 864 153 887 128 899 113 922 150 937 163 950 189 970 176 995 209 1026 197 1056 225 1091 214 1129 247 1169 235 1212 265 1264 252 1325 282 1388 264 1440 282V340H0Z" fill="url(#footer-range-wash)"/>
          <path d="M0 306 73 293 119 300 175 280 221 286 275 263 309 266 341 236 368 220 390 188 411 179 432 147 449 132 470 163 488 171 508 201 529 187 549 156 565 147 589 113 606 94 629 50 645 36 662 61 680 84 696 96 716 126 739 119 758 93 775 77 797 103 812 117 829 154 848 141 864 153 887 128 899 113 922 150 937 163 950 189 970 176 995 209 1026 197 1056 225 1091 214 1129 247 1169 235 1212 265 1264 252 1325 282 1388 264 1440 282" stroke="url(#footer-range-ink)" strokeWidth="1.35" strokeLinejoin="round"/>
          {/* Snow faces and angular ridgeline details. */}
          <g fill="currentColor" opacity=".045">
            <path d="M449 132 432 147 411 179 425 175 434 190 449 166 467 179 470 163Z"/>
            <path d="M645 36 629 50 606 94 589 113 612 105 625 122 640 94 651 115 662 91 680 84 662 61Z"/>
            <path d="M775 77 758 93 739 119 757 115 766 133 778 112 798 128 812 117 797 103Z"/>
            <path d="M899 113 887 128 864 153 886 151 895 165 906 148 923 161 922 150Z"/>
          </g>
          <g stroke="url(#footer-range-ink)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d="m449 132-8 35-22 18 7 20-23 31m46-104 17 42-8 23 22 33m-90-42-5 25-27 13-17 10"/>
            <path d="M645 36 636 77 615 103 627 123 600 158 606 180 577 218M645 36l17 57 17-9 17 12-11 32 31 19 23-28m-104-33 14 44-24 32 9 38m11-77 20 44 27 14 14 31"/>
            <path d="m775 77-5 39-24 22 10 31-28 36m47-128 23 43-10 21 22 34 20 16m-18-74 7 32-14 29 23 24"/>
            <path d="m899 113-4 40-15 21 10 21-21 23m30-105 20 47-8 21 22 32m17-24 17 34 28-14m61 16 14 29 31-1"/>
            <path d="M528 187l4 25 22 6 21-29 25-31m116-32 7 42 23-30m83 16 12 29 23-30"/>
          </g>
          {/* A softly contoured valley ties the heritage silhouettes into the mountain landscape. */}
          <path d="M0 314C79 299 141 310 219 317S355 302 411 277 508 249 565 267 655 296 717 274 809 246 880 265 993 310 1070 293 1220 304 1300 315L1440 310V340H0Z" fill="url(#footer-foreground)" stroke="url(#footer-range-ink)" strokeWidth="1.05"/>
          <g stroke="url(#footer-range-ink)" strokeWidth="1.1" strokeLinecap="round">
            <path d="M365 305c54-18 99-44 145-35s86 34 137 20 82-41 132-35"/>
            <path d="M348 322c68-18 116-43 166-33s86 29 139 15 92-34 134-33"/>
            <path d="M781 300c51-16 95-18 139-2s87 19 134 7m-239 14c62-17 88-10 128 1s83 8 129-3"/>
            <path d="M0 327c80-10 147-9 222 2s133 4 199-10m742 1c73-9 156 7 277-2"/>
            <path d="M378 313c59-19 103-42 140-32s76 30 120 20 61-28 88-29m61 34c53-18 96-17 133-3s83 18 124 10" opacity=".8"/>
          </g>
          <path d="M0 328C50 326 104 329 162 325S262 328 344 327l24 6H0Z" fill="url(#footer-heritage-wash)" stroke="currentColor" strokeOpacity=".15" strokeWidth=".9" />
          {/* Boudhanath: original vector interpretation, based on the monument's dome, mandala terraces, harmika, thirteen-step spire and canopy. */}
          <g transform="translate(0 192) scale(1.14 1)" stroke="currentColor" strokeOpacity=".39" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round">
            {/* Anchored prayer ropes run from the canopy to two courtyard poles behind the monument. */}
            <g strokeOpacity=".28" strokeWidth=".72">
              <path d="M96 19Q49 42 8 92V131M99 19q48 23 92 72v40M93 21Q53 59 14 103V131M103 21q45 39 82 82v28"/>
              <path d="M5 93h6m177-2h6" strokeWidth="1.05"/>
              <g fill="currentColor" fillOpacity=".13">
                {[{x:83,y:26},{x:68,y:34},{x:54,y:45},{x:40,y:58},{x:26,y:73},{x:14,y:86},{x:112,y:27},{x:126,y:35},{x:140,y:46},{x:154,y:59},{x:168,y:74},{x:181,y:86}].map(({x,y},i) => <path key={i} d={`M${x} ${y}l5 -2 1 5 -4 2Z`} />)}
              </g>
            </g>
            {/* The solid foreground silhouette occludes the distant mountain lines. */}
            <path d="M1 136H193V130L179 127V121L164 118V112L156 108H38L30 112V118L15 121V127L1 130Z" fill="var(--bg-elevated)"/>
            <path d="M39 108C44 82 67 65 97 65c30 0 53 17 58 43Z" fill="var(--bg-elevated)"/>
            <path d="M77 65V53h40v12Z M74 53v-5h46v5Z M76 48L88 20h18l12 28Z" fill="var(--bg-elevated)"/>
            <path d="M1 136h192v-6l-14-3v-6l-15-3v-6l-8-4H38l-8 4v6l-15 3v6l-14 3Z" fill="url(#footer-heritage-wash)" fillOpacity=".66"/>
            <path d="M39 108C44 82 67 65 97 65c30 0 53 17 58 43Z" fill="url(#footer-heritage-wash)" fillOpacity=".67"/>
            <path d="M97 65q44 7 58 43h-26q-8-31-32-43Z" fill="currentColor" fillOpacity=".055" stroke="none"/>
            <path d="M77 65V53h40v12Z M74 53v-5h46v5Z M76 48L88 20h18l12 28Z" fill="url(#footer-heritage-wash)"/>
            {/* Stepped gilded spire and its rounded, tiered metal canopy. */}
            <path d="M85 21h24v-5q0-4-3-6l-9-4-9 4q-3 2-3 6Z" fill="var(--bg-elevated)"/>
            <path d="M84 19q13 4 26 0v4q-13 4-26 0Z" fill="url(#footer-heritage-wash)"/>
            <path d="M87 15q10-5 20 0m-20 2q10-4 20 0M91 8l6-7 6 7M97 1V-2" strokeOpacity=".48"/>
            <g strokeWidth=".55" strokeOpacity=".37">
              {Array.from({length:13},(_,i)=>{const y=23+i*1.95;const w=9+i*.9;return <path key={i} d={`M${97-w} ${y}h${w*2}`}/>})}
              <path d="M97 22v26m-7-16-4 16m18-16 4 16"/>
            </g>
            <path d="M75 51h44M78 54h38M76 48h42M85 19h24" stroke="var(--warning)" strokeOpacity=".30"/>
            {/* Wisdom eyes on the harmika. */}
            <path d="M80 57q6-3 13 0-6 2-13 0Zm21 0q7-3 13 0-6 2-13 0Z" strokeWidth=".7"/>
            <path d="M82 54.8q6-2.5 10.5 0m9 0q5-2.5 10.5 0M97 59q-3 2 0 3t0 2" strokeWidth=".7"/>
            <circle cx="87" cy="57" r=".9" fill="currentColor" opacity=".8"/><circle cx="107" cy="57" r=".9" fill="currentColor" opacity=".8"/>
            <circle cx="97" cy="55" r=".65" fill="currentColor"/>
            {/* Dome ribs, niche arcade, broad masonry terraces and the axial staircase. */}
            <path d="M97 65c-21 8-34 25-40 42m40-42c21 8 34 25 40 42M97 67v39" strokeOpacity=".15"/>
            <path d="M38 108h118M31 113h132M30 118h134M16 122h162M15 127h164M2 131h190" strokeOpacity=".34"/>
            <g strokeOpacity=".36" strokeWidth=".65">
              {Array.from({length:15},(_,i)=>{const x=44+i*7.6;return <path key={i} d={`M${x} 109v-2h2.5v2`}/>})}
              <path d="M31 113q5 3 10 0t10 0 10 0 10 0m45 0q5 3 10 0t10 0 10 0 10 0"/>
            </g>
            <path d="M85 110H109L116 136H78Z" fill="var(--bg-elevated)" strokeOpacity=".38"/>
            <path d="M84 114h26M83 118h28M82 122h30M81 126h32M80 130h34M79 134h36" strokeOpacity=".35" strokeWidth=".75"/>
            <path d="M76 136 83 109h3l-7 27m39 0-7-27h-3l7 27" strokeOpacity=".28"/>
          </g>
          {/* Pashupatinath: square sanctuary, two tiered pagoda roofs, carved struts and finial. */}
          <g transform="translate(199 216.76) scale(1.04 1.03)" stroke="currentColor" strokeOpacity=".36" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 108h122l-7-7H12ZM14 101h104l-6-7H20Z" fill="url(#footer-heritage-wash)"/>
            <path d="M33 94V65h66v29Z" fill="url(#footer-heritage-wash)"/>
            <path d="M44 34v17h44V34Z" fill="url(#footer-heritage-wash)"/>
            <path d="M11 66q14-7 22-15h66q8 8 22 15l-7 4H18Z" fill="url(#footer-heritage-wash)"/>
            <path d="M26 35q27-12 40-24 14 12 40 24l-6 4H32Z" fill="url(#footer-heritage-wash)"/>
            <path d="M60 12h12l-2-3h-8Z M62 9q4-3 8 0l-2-3h-4Z M64 6q2-2 4 0l-2-5Z" fill="url(#footer-heritage-wash)" strokeOpacity=".48"/>
            <path d="M21 66h90M36 35h60M40 70l-5 13m20-13-5 13m32-13 5 13m10-13 5 13"/>
            <path d="M57 94V78q9-14 18 0v16M60 94V80q6-10 12 0v14M39 78h11v12H39Zm43 0h11v12H82Z" fill="url(#footer-heritage-wash)"/>
            <path d="M50 39v10m9-10v10m14-10v10m9-10v10M19 101h94M22 67h88M35 36h62" strokeOpacity=".27"/>
            <path d="M28 35q24-8 38-22 15 14 38 22M13 66q20-5 29-15m83 15q-20-5-29-15" stroke="var(--warning)" strokeOpacity=".22"/>
            <g strokeOpacity=".35" strokeWidth=".7">
              {[38,50,62,74,86,98].map(x => <path key={x} d={`M${x} 70l-3 5m3-5l3 5`} />)}
              <path d="M41 81h7m-7 4h7m-4-7v12m40-9h7m-7 4h7m-4-7v12M53 44h26M35 91h18m26 0h18M58 94h16"/>
            </g>
          </g>
          {/* Rebuilt Dharahara: tapered cylindrical tower, horizontal bands, observation balcony and domed crown. */}
          <g transform="translate(1383 165)" stroke="currentColor" strokeOpacity=".24" strokeWidth=".85" strokeLinejoin="round" strokeLinecap="round">
            <path d="M2 163H54l-4-5H6Z M9 158v-7h39v7Z" fill="url(#footer-heritage-wash)"/>
            <path d="M14 151 18 38h21l4 113Z" fill="var(--bg-elevated)"/>
            <path d="M14 151 18 38h21l4 113Z" fill="url(#footer-heritage-wash)"/>
            <path d="M28.5 38 33 151h10L39 38Z" fill="currentColor" fillOpacity=".05" stroke="none"/>
            {[51,65,79,93,107,121,135,149].map((y,i)=><path key={y} d={`M${17.7-i*.47} ${y}q${11+i*.48} 2 ${22+i*.94} 0`} strokeOpacity=".34"/>)}
            <g strokeWidth=".6" fill="currentColor" fillOpacity=".12">
              {[59,87,115,143].map((y,i)=><circle key={y} cx={i%2?25:33} cy={y} r="1.05"/>)}
            </g>
            <path d="M10 35h37v4q-18 5-37 0Z M11 29q17-5 35 0v6H11Z" fill="var(--bg-elevated)"/>
            <path d="M10 35h37v4q-18 5-37 0Z M11 29q17-5 35 0v6H11Z" fill="url(#footer-heritage-wash)"/>
            {[13,19,25,31,37,43].map(x=><path key={x} d={`M${x} 30v5`} strokeWidth=".65"/>)}
            <path d="M18 29V22h21v7M16 22h25v-3H16Z M18 19q1-10 10.5-11Q38 9 39 19Z" fill="var(--bg-elevated)"/>
            <path d="M18 19q1-10 10.5-11Q38 9 39 19Z" fill="url(#footer-heritage-wash)"/>
            <path d="M24 25q4.5-5 9 0m-16-6h22M20 15q8.5-3 17 0" strokeOpacity=".35"/>
            <path d="M25 8h7l-2-3h-3Z M27 5h3l-1.5-5Z" fill="url(#footer-heritage-wash)" stroke="var(--warning)" strokeOpacity=".3"/>
          </g>
          {/* Janaki Mandir: Mithila's wide, symmetrical palace-like temple, with domed pavilions and layered arcades. */}
          <g transform="translate(1196 230) scale(1.05 .95)" stroke="currentColor" strokeOpacity=".19" strokeWidth=".8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 103H180v-4l-8-3V48h-23v-7h-24V29H56v12H31v7H9v48l-8 3Z" fill="var(--bg-elevated)"/>
            <path d="M1 103H180v-4l-8-3V48h-23v-7h-24V29H56v12H31v7H9v48l-8 3Z" fill="url(#footer-heritage-wash)" fillOpacity=".8"/>
            <path d="M7 96h168M4 100h174M10 80h162M10 64h162M10 49h162M32 43h24m69 0h24" strokeOpacity=".38"/>
            {/* Raised central gate with the distinctive scalloped arch and upper balcony. */}
            <path d="M58 96V31h65v65Z M52 31h77l-4-4H56Z M61 28v-4h59v4Z" fill="url(#footer-heritage-wash)"/>
            <path d="M77 96V76q1-6 7-8 2-5 6-8 5 3 7 8 6 2 7 8v20Z" fill="currentColor" fillOpacity=".08"/>
            <path d="M74 96V76q0-9 9-12 2-6 7-10 5 4 7 10 9 3 9 12v20M80 96V78q10-13 20 0v18" strokeOpacity=".42"/>
            <path d="M56 59h69l-5 5H61Z M59 33h63M59 52h63M65 35v17m14-17v17m22-17v17m14-17v17" fill="url(#footer-heritage-wash)"/>
            {[69,83,97,111].map(x=><path key={x} d={`M${x-4} 49v-9q4-7 8 0v9Z`} fill="currentColor" fillOpacity=".045"/>)}
            <path d="M78 24q1-8 12-12 11 4 12 12H78Z M85 15q0-8 5-10 5 2 5 10M90 5V1" fill="url(#footer-heritage-wash)"/>
            {/* Corner towers, cupolas, gallery columns, and lower arcades. */}
            {[13,151].map(x=><g key={x} transform={`translate(${x} 0)`}>
              <path d="M-5 96V33h23v63Z" fill="var(--bg-elevated)"/>
              <path d="M-5 96V33h23v63Z" fill="url(#footer-heritage-wash)"/>
              <path d="M-9 33h31l-5-4H-4Z M-4 27q0-10 10.5-14Q17 17 17 27Z M3 13q-1-5 3.5-8Q11 8 10 13Z M6.5 5V1M-7 49h27M-7 65h27M-7 81h27" fill="url(#footer-heritage-wash)"/>
              <path d="M1 46V38q5-7 10 0v8Z M1 62V54q5-7 10 0v8Z M1 78V70q5-7 10 0v8Z M1 95V87q5-7 10 0v8Z" strokeOpacity=".32"/>
              <path d="M-2 30h17M-2 51h17m-17 16h17m-17 16h17M3 18q3-2 7 0M2 23h9" strokeOpacity=".23"/>
            </g>)}
            {[35,46,136,147].map(x=><g key={x} transform={`translate(${x} 0)`} strokeOpacity=".32">
              <path d="M-4 61v-8q4-6 8 0v8ZM-4 77v-8q4-6 8 0v8ZM-4 95V84q4-7 8 0v11Z" fill="currentColor" fillOpacity=".035"/>
              <path d="M-5 44h10v-3q-5-7-10 0Z M-3 41v-5m6 5v-5"/>
            </g>)}
            <g strokeOpacity=".24" strokeWidth=".65">
              {[64,72,108,116].map(x=><path key={x} d={`M${x-3} 77v-7q3-5 6 0v7h-6M${x-3} 94v-8q3-5 6 0v8h-6`}/>)}
              <path d="M63 56h56M61 67h58M61 80h14m31 0h14M3 103h176"/>
            </g>
          </g>
        </svg>
      </div>

          <div className="max-w-[280px]">
            <Logo size={28} showText />
            <p className="[margin:.75rem_0_0] text-type-support leading-[1.6] text-text-secondary">
              {t(m["Promoting transparency and accountability in Nepal's public sector through open data."])}
            </p>
            <div className="flex gap-[0.35rem] flex-wrap mt-[0.85rem]">
              {[
                t(m['{count} enterprises'], { count: number(companies.length) }),
                t(m['{count} projects'], { count: number(projects.length) }),
                t(m['{count} sources'], { count: number(sources.length) }),
              ].map(chip => (
                <span
                  key={chip}
                  className="text-type-caption font-bold text-accent bg-accent-light px-[0.55rem] py-1 rounded-[20px] border border-accent whitespace-nowrap"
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
              {t(m['Report a problem or a wrong figure'])}
              <ArrowUpRight size={11} aria-hidden="true" />
              <span className="sr-only">{t(m['(opens in a new tab)'])}</span>
            </a>
            <AppDownloadButton />
          </div>

          <div className="footer-links">
            <div className="footer-col">
              <h4>{t(m.Explore)}</h4>
              {exploreLinks.map(l => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  style={isActive(l.href) ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
                >
                  {t(m[l.label])}
                </Link>
              ))}
            </div>
            <div className="footer-col">
              <h4>{t(m['Live data'])}</h4>
              {liveDataLinks.map(l => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-[0.2rem]"
                >
                  {t(m[l.label])}
                  <ArrowUpRight size={11} className="shrink-0" />
                </a>
              ))}
            </div>
            <div className="footer-col">
              <h4>{t(m.Drishti)}</h4>
              {projectLinks.map(l => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  style={isActive(l.href) ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
                >
                  {t(m[l.label])}
                </Link>
              ))}
              <span>{t(m['Open source project'])}</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {localizeDigits(new Date().getFullYear(), locale)} {t(m.Drishti)} · {t(m['Public data for public good.'])}</span>
          <span className="inline-flex items-center justify-center gap-x-[0.9rem] gap-y-[0.55rem] flex-wrap">
            <span className="font-medium text-accent text-type-caption tracking-[.05em] uppercase">{t(m['Built from published records · live where marked'])}</span>
            <Link href="/releases" className="footer-version" aria-label={t(m['Drishti version {version}; open release notes'], { version: APP_VERSION })}>
              <Tag size={11} /> v{APP_VERSION}
            </Link>
            <AccessibilityFooterButton />
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer text-type-caption font-bold text-accent p-0 hover:underline"
              aria-label={t(m['Back to top'])}
            >
              {t(m.Top)} <ArrowUp size={12} />
            </button>
          </span>
        </div>
      </div>
    </footer>
  )
}
