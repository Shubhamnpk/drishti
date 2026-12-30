import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, CircleDot, GitBranch, PackageCheck, Sparkles } from 'lucide-react'
import { ReleaseTimeline, type ReleaseEntry } from '@/components/release-browser'
import { APP_VERSION } from '@/lib/site'
import { pageMetadata } from '@/lib/seo'
import { LocalizedText } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { releaseMessage } from '@/lib/release-i18n'

export const metadata: Metadata = pageMetadata({
  title: 'Release history',
  description: 'Version history and release notes for Drishti, Nepal’s public data and civic intelligence platform.',
  path: '/releases',
})

const rawRepository = (process.env.NEXT_PUBLIC_GITHUB_REPOSITORY || process.env.GITHUB_REPOSITORY || 'Shubhamnpk/drishti').trim()
const REPOSITORY = rawRepository.replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '')
const validRepository = /^[\w.-]+\/[\w.-]+$/.test(REPOSITORY) ? REPOSITORY : null

/**
 * GitHub is the only source of release notes. The page reads the published
 * releases straight from the repository, so a version shows up here the moment
 * it is published and nowhere else.
 */
async function getReleases(): Promise<{ releases: ReleaseEntry[]; failed: boolean }> {
  if (!validRepository) return { releases: [], failed: false }

  try {
    const response = await fetch(`https://api.github.com/repos/${validRepository}/releases?per_page=30`, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      next: { revalidate: 3600 },
    })
    if (!response.ok) return { releases: [], failed: true }
    const releases = (await response.json()) as ReleaseEntry[]
    return { releases: releases.filter(release => !release.draft), failed: false }
  } catch {
    return { releases: [], failed: true }
  }
}

export default async function ReleasesPage() {
  const { releases, failed } = await getReleases()
  const repositoryUrl = validRepository ? `https://github.com/${validRepository}` : null

  return (
    <main className="release-page flex-1 w-[min(1160px,_100%_-_2.5rem)] [margin:0_auto] [padding:2.25rem_0_4.5rem] max-[760.01px]:w-[min(100%_-_1.25rem,_600px)] max-[760.01px]:pt-[1rem]">
      <section className="release-hero relative isolate grid [grid-template-columns:minmax(0,_1.3fr)_minmax(270px,_.7fr)] min-h-[350px] overflow-hidden [padding:clamp(1.6rem,_5vw,_4rem)] [border:1px_solid_color-mix(in_srgb,_var(--accent)_22%,_var(--border))] rounded-[24px] [background:radial-gradient(ellipse_at_83%_42%,_color-mix(in_srgb,_var(--accent)_16%,_transparent),_transparent_34%),_linear-gradient(135deg,_var(--bg-elevated),_color-mix(in_srgb,_var(--accent)_5%,_var(--bg-elevated)))] [box-shadow:var(--shadow-md)] max-[760.01px]:[grid-template-columns:minmax(0,_1fr)] max-[760.01px]:min-h-[440px] max-[760.01px]:[padding:1.4rem_1.25rem_4.4rem] max-[440.01px]:min-h-[460px]">
        <div className="release-hero-copy relative z-[1] self-center max-w-[650px] max-[760.01px]:[align-self:start]">
          <div className="flex items-center gap-[8px] text-accent text-type-caption font-extrabold tracking-[.14em]"><span className="grid place-items-center w-[24px] h-[24px] [border:1px_solid_color-mix(in_srgb,_var(--accent)_25%,_var(--border))] rounded-[8px] bg-accent-light"><Sparkles size={13} /></span> <LocalizedText message={releaseMessage("THE DRISHTI CHANGELOG")} /></div>
          <h1><LocalizedText message={releaseMessage("Built in the open.")} /><br /><span><LocalizedText message={releaseMessage("Improved over time.")} /></span></h1>
          <p><LocalizedText message={releaseMessage("A clear record of what changes in Drishti: new public data, sharper tools, and a more useful view of Nepal.")} /></p>
          <div className="release-hero-actions flex items-center flex-wrap gap-[1rem] mt-[1.5rem] max-[440.01px]:gap-[.8rem]">
            {repositoryUrl ? <a className="release-primary-link [padding:.7rem_.95rem] [border:1px_solid_var(--accent)] rounded-[9px] bg-accent text-white [box-shadow:var(--shadow-sm)]" href={`${repositoryUrl}/releases`} target="_blank" rel="noreferrer"><GitBranch size={16} /> <LocalizedText message={releaseMessage("View on GitHub")} /> <ArrowUpRight size={14} /></a> : <span className="release-primary-link [padding:.7rem_.95rem] [border:1px_solid_var(--accent)] rounded-[9px] bg-accent text-white [box-shadow:var(--shadow-sm)] release-link-disabled opacity-[.58] cursor-default"><GitBranch size={16} /> <LocalizedText message={releaseMessage("GitHub releases")} /></span>}
            <Link href="/sources" className="release-secondary-link"><LocalizedText message={releaseMessage("How we source data")} /> <ArrowUpRight size={14} /></Link>
          </div>
        </div>
        <div className="release-hero-art relative self-center justify-self-center w-[min(100%,_300px)] aspect-[1] grid [place-items:center] max-[760.01px]:absolute max-[760.01px]:right-[-32px] max-[760.01px]:bottom-[38px] max-[760.01px]:w-[210px] max-[760.01px]:opacity-[.42]" aria-hidden="true">
          <div className="release-orbit release-orbit-one" /><div className="release-orbit release-orbit-two" />
          <div className="release-art-core relative grid [place-items:center] w-[118px] h-[118px] [border:1px_solid_color-mix(in_srgb,_var(--accent)_30%,_var(--border))] rounded-[32px] [background:color-mix(in_srgb,_var(--bg-elevated)_78%,_transparent)] [box-shadow:0_18px_50px_color-mix(in_srgb,_var(--accent)_13%,_transparent),_inset_0_1px_0_rgba(255,255,255,.6)] [transform:rotate(-8deg)]"><span>दृष्टि</span><i /></div>
          <span className="release-art-coordinate absolute text-text-tertiary text-type-micro font-bold tracking-[.13em] release-art-coordinate-top top-[11%] right-[0]">27°42′N · 85°19′E</span>
          <span className="release-art-coordinate absolute text-text-tertiary text-type-micro font-bold tracking-[.13em] release-art-coordinate-bottom bottom-[12%] left-[0]"><LocalizedText message={releaseMessage("NEPAL · OPEN DATA")} /></span>
        </div>
        <div className="release-hero-foot absolute right-[clamp(1.6rem,_5vw,_4rem)] bottom-[1.4rem] left-[clamp(1.6rem,_5vw,_4rem)] flex justify-between gap-[1rem] pt-[.8rem] [border-top:1px_solid_var(--border-light)] text-text-tertiary text-type-caption max-[760.01px]:right-[1.25rem] max-[760.01px]:left-[1.25rem] max-[760.01px]:bottom-[1rem] max-[440.01px]:text-type-caption"><span><CircleDot size={13} /> <LocalizedText message={releaseMessage("Version history")} /></span><span><LocalizedText message={{
            en: releases.length ? `${releases.length} GitHub ${releases.length === 1 ? 'release' : 'releases'} · running v${APP_VERSION}` : `Running v${APP_VERSION} · release notes load from GitHub`,
            ne: releases.length ? `GitHub का ${localizeDigits(releases.length, 'ne')} संस्करण · चलिरहेको v${APP_VERSION}` : `चलिरहेको v${APP_VERSION} · संस्करण विवरण GitHub बाट लोड हुन्छ`,
          }} /></span></div>
      </section>

      <section className="mt-[1.2rem]" aria-label="Release catalog">
        <div className="release-section-heading flex items-end justify-between gap-[1rem] mb-[1rem] max-[760.01px]:items-start max-[760.01px]:flex-col">
          <div><p className="eyebrow"><LocalizedText message={releaseMessage("CHANGE HISTORY")} /></p><h2><LocalizedText message={releaseMessage("Release catalog")} /></h2><p><LocalizedText message={releaseMessage("Every published version, newest first, rendered live from GitHub. Pick a version in the catalog to jump straight to it.")} /></p></div>
        </div>
        {failed && <p className="[margin:0_0_.75rem] [padding:.65rem_.8rem] [border:1px_solid_var(--border-light)] rounded-[10px] text-text-secondary bg-elevated text-type-caption"><LocalizedText message={releaseMessage("GitHub could not be reached just now. Release notes will appear once the API responds.")} /></p>}
        {releases.length ? (
          <>
            <ReleaseTimeline releases={releases} currentVersion={`v${APP_VERSION}`} />
            {repositoryUrl && (
              <div className="mt-2 rounded-2xl border border-line bg-card p-6 text-center shadow-sm">
                <p className="text-sm font-semibold text-ink"><LocalizedText message={releaseMessage("Have feedback or a data correction?")} /></p>
                <p className="mx-auto mt-1 max-w-md text-xs text-secondary"><LocalizedText message={releaseMessage("Drishti is open source. Report a problem, request a dataset, or read the full history on GitHub.")} /></p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <a href={`${repositoryUrl}/releases`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink">
                    <GitBranch size={14} className="text-accent" /> <LocalizedText message={releaseMessage("All GitHub Releases")} />
                  </a>
                  <a href={`${repositoryUrl}/issues/new`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink">
                    <CircleDot size={14} className="text-accent" /> <LocalizedText message={releaseMessage("Open an Issue")} />
                  </a>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="release-empty-state grid justify-items-center [padding:clamp(2rem,_7vw,_4rem)_1rem] [border:1px_dashed_var(--border)] rounded-[16px] [background:color-mix(in_srgb,_var(--bg-elevated)_70%,_transparent)] text-center"><div className="grid place-items-center w-[48px] h-[48px] [border:1px_solid_color-mix(in_srgb,_var(--accent)_22%,_var(--border))] rounded-[15px] bg-accent-light text-accent"><PackageCheck size={20} /></div><h3><LocalizedText message={releaseMessage("No release notes are available yet")} /></h3><p><LocalizedText message={releaseMessage(validRepository ? 'Published versions will appear here automatically after GitHub releases are created.' : 'Set NEXT_PUBLIC_GITHUB_REPOSITORY to connect this catalog to the project releases.')} /></p>{repositoryUrl && <a href={`${repositoryUrl}/releases/new`} target="_blank" rel="noreferrer"><LocalizedText message={releaseMessage("Create the first GitHub release")} /> <ArrowUpRight size={14} /></a>}</div>
        )}
      </section>
    </main>
  )
}
