import Image from 'next/image'
import { institutionMessage, hasInstitutionTranslation } from '@/lib/institution-locale'
import { InstitutionList, InstitutionSection, InstitutionImage } from './institution-localized'
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { INSTITUTION_ORGANOGRAMS, type InstitutionSlug } from '@/lib/institution-organograms'
import { INSTITUTION_RANKS } from '@/lib/institution-ranks'
import { RANK_DETAILS } from '@/lib/institution-rank-details'
import { InstitutionPositionLink, SecondaryInstitutionName } from './institution-position-link'
import { LocalizedText } from '@/components/language-provider'

export function InstitutionOrganogram({ institution, embedded = false }: { institution: InstitutionSlug; embedded?: boolean }) {
  const chart = INSTITUTION_ORGANOGRAMS[institution]
  const ranks = INSTITUTION_RANKS[institution]
  const Title = embedded ? 'h2' : 'h1'
  const Heading = embedded ? 'h3' : 'h2'
  const ranksId = `${institution}-ranks`
  const positionId = (target: string) => `${institution}-position-${target}`

  return (
    <>
      <header className="org-page-header max-sm:gap-2! max-sm:pb-2! max-sm:mb-3!">
        <div className="org-page-title max-sm:[&>:first-child]:text-xl!">
          <Title className={embedded ? 'font-serif text-2xl font-medium leading-tight tracking-tight text-text' : undefined}><LocalizedText message={{en:`${chart.title} organogram`,ne:`${chart.nepali}को संगठन संरचना`}} /></Title>
          <p className="org-page-sub"><SecondaryInstitutionName english={chart.title} nepali={chart.nepali} /></p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary"><LocalizedText message={institutionMessage(chart.description)} /></p>
        </div>
        <a href={`#${ranksId}`} className="org-back max-sm:min-h-9"><LocalizedText message={{en:"Rank ladder",ne:"दर्जाक्रम"}} /> <ArrowDown size={13} aria-hidden /></a>
      </header>

      <div className="mx-auto max-w-5xl">
        <InstitutionList label={institutionMessage("Institutional leadership")} className="mx-auto mb-5 max-w-xl">
          <li className="rounded-xl border border-border-light bg-sunken px-4 py-3">
            <p className="text-xs font-medium text-text-secondary"><LocalizedText message={institutionMessage(chart.oversight.relationship)} /></p>
            <Heading className="mt-1 text-base font-semibold text-text"><LocalizedText message={{en:chart.oversight.title,ne:chart.oversight.nepali??chart.oversight.title}} /></Heading>
            <p className="text-sm text-text-secondary"><SecondaryInstitutionName english={chart.oversight.title} nepali={chart.oversight.nepali??chart.oversight.title} /></p>
            <a className="text-button mt-2" href={chart.oversight.source.href}><LocalizedText message={institutionMessage(chart.oversight.source.title)} /> <ArrowUpRight size={12} aria-hidden /></a>
          </li>
          <li>
            <div aria-hidden className="mx-auto h-5 w-px bg-border" />
            <div id={positionId('leader')} tabIndex={-1} className="flex scroll-mt-24 items-start gap-3 rounded-xl border border-border-light bg-bg-elevated px-4 py-4 focus:outline-2 focus:outline-accent sm:gap-4">
              <InstitutionImage src={chart.image.src} altMessage={institutionMessage(chart.image.alt)}
                width={chart.image.width} height={chart.image.height}
                className="size-16 shrink-0 rounded-lg border border-border-light bg-white object-contain p-1 sm:size-20" />
              <div className="min-w-0">
                <Heading className="text-base font-semibold leading-tight text-text"><LocalizedText message={{en:chart.leader.title,ne:chart.leader.nepali??chart.leader.title}} /></Heading>
                <p className="mt-0.5 text-sm text-text-secondary"><SecondaryInstitutionName english={chart.leader.title} nepali={chart.leader.nepali??chart.leader.title} /></p>
                <p lang="en" className="mt-1 text-sm font-semibold text-text">{chart.leader.holder}</p>
                <p className="mt-1 text-sm text-text-secondary">{chart.leader.summary && <LocalizedText message={institutionMessage(chart.leader.summary)} />}</p>
                <a className="text-button mt-2" href={chart.leader.source.href}><LocalizedText message={institutionMessage(chart.leader.source.title)} /> <ArrowUpRight size={12} aria-hidden /></a>
              </div>
            </div>
            <div aria-hidden className="mx-auto h-5 w-px bg-border" />
          </li>
        </InstitutionList>

        <InstitutionSection label={institutionMessage("Organizational branches")} className="-mt-5 border-t border-border-light pt-4">
          <div className="grid items-start gap-3 md:grid-cols-2">
            {chart.branches.map(branch => (
              <details key={branch.id} id={positionId(branch.id)} tabIndex={-1} className="group scroll-mt-24 rounded-xl border border-border-light bg-bg-elevated focus:outline-2 focus:outline-accent">
                <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 rounded-xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-sm font-semibold text-text"><LocalizedText message={{en:branch.title,ne:branch.nepali??branch.title}} /></span>
                    <span className="block text-sm text-text-secondary"><SecondaryInstitutionName english={branch.title} nepali={branch.nepali??branch.title} /></span>
                    <span className="mt-1 block text-sm leading-snug text-text-secondary">{branch.summary && <LocalizedText message={institutionMessage(branch.summary)} />}</span>
                  </span>
                  <ChevronDown size={17} aria-hidden className="mt-0.5 shrink-0 text-text-secondary group-open:rotate-180" />
                </summary>
                <div className="px-4 pb-4">
                  <ul className="space-y-2 border-l border-border pl-3">
                    {branch.offices.map(office => (
                      <li key={office.title} id={office.id ? positionId(office.id) : undefined} tabIndex={office.id ? -1 : undefined}
                        className="relative scroll-mt-24 rounded-lg bg-sunken px-3 py-2 before:absolute before:-left-3 before:top-4 before:h-px before:w-3 before:bg-border focus:outline-2 focus:outline-accent">
                        {office.href ? (
                          <a href={office.href} className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
                            <LocalizedText message={institutionMessage(office.title, office.nepali)} /> <ArrowUpRight size={12} className="shrink-0" aria-hidden />
                          </a>
                        ) : <p className="text-sm font-semibold text-text"><LocalizedText message={institutionMessage(office.title, office.nepali)} /></p>}
                        {hasInstitutionTranslation(office.title, office.nepali) && <p className="text-sm text-text-secondary"><SecondaryInstitutionName english={office.title} nepali={institutionMessage(office.title, office.nepali).ne} /></p>}
                        {office.summary && <p className="mt-0.5 text-sm text-text-secondary"><LocalizedText message={institutionMessage(office.summary)} /></p>}
                      </li>
                    ))}
                  </ul>
                  <a className="text-button mt-3" href={branch.source.href}><LocalizedText message={institutionMessage(branch.source.title)} /> <ArrowUpRight size={12} aria-hidden /></a>
                </div>
              </details>
            ))}
          </div>
        </InstitutionSection>

        {chart.notes && (
          <section className="mt-5 rounded-xl border border-border-light bg-sunken p-4">
            <Heading className="text-sm font-semibold text-text"><LocalizedText message={institutionMessage(chart.notes.title)} /></Heading>
            <p className="mt-1 text-sm leading-relaxed text-text-secondary"><LocalizedText message={institutionMessage(chart.notes.body)} /></p>
            <a className="text-button mt-2" href={chart.notes.source.href}><LocalizedText message={institutionMessage(chart.notes.source.title)} /> <ArrowUpRight size={12} aria-hidden /></a>
          </section>
        )}

        <section id={ranksId} tabIndex={-1} aria-labelledby={`${ranksId}-heading`} className="mt-6 scroll-mt-24 border-t border-border-light pt-4">
          <Heading id={`${ranksId}-heading`} className="text-lg font-semibold text-text"><LocalizedText message={{en:"Rank ladder",ne:"दर्जाक्रम"}} /></Heading>
          <p className="mt-1 text-sm text-text-secondary">
            <LocalizedText message={{en:"From most senior to most junior. Select a badge or rank to see where it fits in the chart.",ne:"वरिष्ठदेखि कनिष्ठसम्म। संरचनामा यसको स्थान हेर्न दर्जा वा दर्जा चिन्ह छान्नुहोस्।"}} />
          </p>
          <div className="mt-3 space-y-3">
            {ranks.groups.map(group => (
              <details key={group.title} open className="group rounded-xl border border-border-light bg-bg-elevated">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2 text-sm font-semibold text-text focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                  <LocalizedText message={institutionMessage(group.title)} />
                  <ChevronDown size={16} aria-hidden className="shrink-0 text-text-secondary group-open:rotate-180" />
                </summary>
                <ol className="divide-y divide-border-light border-t border-border-light">
                  {group.ranks.map(([english, nepali, abbreviation]) => {
                    const { badge, meaning, connection } = RANK_DETAILS[institution][english]
                    const badgePath = badge && `/images/organogram/${institution}/${badge}.png`
                    return (
                      <li key={english}>
                        <details name={`${ranksId}-details`} className="group/rank">
                          <summary className="grid min-h-18 cursor-pointer list-none grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-sm hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-4 [&::-webkit-details-marker]:hidden">
                            <span className="grid h-14 place-items-center rounded-md border border-border-light bg-white px-1">
                              {badgePath ? <InstitutionImage src={badgePath} altMessage={{en:english+" rank insignia",ne:nepali+"को पदचिह्न"}} width={72} height={56} className="h-full max-h-13 w-full object-contain" />
                                : <span className="text-center text-xs leading-tight text-slate-600"><LocalizedText message={{en:"No insignia",ne:"दर्जा चिन्ह छैन"}} /></span>}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-semibold text-text"><LocalizedText message={{en:english,ne:nepali}} />{abbreviation && <span className="font-normal text-text-secondary"> ({abbreviation})</span>}</span>
                              <span className="block text-text-secondary"><SecondaryInstitutionName english={english} nepali={nepali} /></span>
                            </span>
                            <ChevronDown size={16} aria-hidden className="shrink-0 text-text-secondary group-open/rank:rotate-180" />
                          </summary>
                          <div className="border-t border-border-light bg-sunken px-3 pb-4 pt-3 sm:px-4">
                            <p className="mb-3 text-sm leading-relaxed text-text-secondary"><LocalizedText message={institutionMessage(meaning)} /></p>
                            <InstitutionList label={{en:"How "+english+" connects to the organizational chart",ne:nepali+"को सङ्गठन संरचनासँगको सम्बन्ध"}} className="grid items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                              <li className="flex items-center gap-3 rounded-lg border border-border-light bg-bg-elevated p-3">
                                {badgePath && <Image src={badgePath} alt="" width={68} height={76} className="h-19 w-17 shrink-0 rounded border border-border-light bg-white p-1 object-contain" />}
                                <div className="min-w-0">
                                  <p className="text-xs text-text-secondary"><LocalizedText message={{en:"Rank",ne:"दर्जा"}} /></p>
                                  <p className="text-sm font-semibold text-text"><LocalizedText message={{en:english,ne:nepali}} /></p>
                                </div>
                              </li>
                              <li aria-hidden className="flex items-center justify-center text-accent">
                                <ArrowRight size={18} className="rotate-90 sm:rotate-0" />
                              </li>
                              <li className="flex flex-col justify-center rounded-lg border border-border-light bg-bg-elevated p-3 text-sm">
                                <p className="text-xs text-text-secondary"><LocalizedText message={institutionMessage(connection.kind)} /></p>
                                <InstitutionPositionLink target={positionId(connection.target)}>
                                  <LocalizedText message={institutionMessage(connection.title)} /> <ArrowUpRight size={13} aria-hidden className="shrink-0" />
                                </InstitutionPositionLink>
                                {connection.context && <p className="text-xs leading-relaxed text-text-secondary"><LocalizedText message={institutionMessage(connection.context)} /></p>}
                              </li>
                            </InstitutionList>
                            {connection.source && <a href={connection.source} className="text-button mt-3"><LocalizedText message={{en:"Source for this connection",ne:"यस सम्बन्धको स्रोत"}} /> <ArrowUpRight size={12} aria-hidden /></a>}
                          </div>
                        </details>
                      </li>
                    )
                  })}
                </ol>
              </details>
            ))}
          </div>
          {ranks.note && <p className="mt-3 text-sm leading-relaxed text-text-secondary"><LocalizedText message={institutionMessage(ranks.note)} /></p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {ranks.sources.map(source => (
              <a key={source.href} href={source.href} className="text-button"><LocalizedText message={institutionMessage(source.title)} /> <ArrowUpRight size={12} aria-hidden /></a>
            ))}
          </div>
          <p className="mt-3 text-xs text-text-secondary">
            {institution === 'nepal-police'
              ? <><LocalizedText message={institutionMessage("Badge artwork from the")} /> <a className="underline" href="https://nepalpolice.gov.np/ne/about-us/police-ranks/"><LocalizedText message={institutionMessage("Nepal Police rank directory")} /></a>.</>
              : <><LocalizedText message={institutionMessage("Army shoulder board illustrations by")} /> <a className="underline" href="https://commons.wikimedia.org/wiki/Category:SVG_military_rank_insignia_of_Nepalese_Army">MrInfo2012 on Wikimedia Commons</a> (<a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a><LocalizedText message={institutionMessage(", rasterized for display")} />). <LocalizedText message={institutionMessage("Chevron images from the")} /> <a className="underline" href="https://topnepali.com/nepal-army-ranking"><LocalizedText message={institutionMessage("TopNepali rank guide")} /></a>.</>}
          </p>
        </section>

        <p className="mt-4 text-xs text-text-secondary">
          <LocalizedText message={institutionMessage("Leadership checked 27 December 2026. Image by")} /> <a className="underline" href={chart.image.source}>{chart.image.author}</a>, <a className="underline" href={chart.image.license.href}>{chart.image.license.title}</a> <LocalizedText message={institutionMessage("(resized for display).")} />
        </p>
      </div>
    </>
  )
}
