import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, CircleDot, GitBranch, PackageCheck, Sparkles } from 'lucide-react'
import { ReleaseTimeline, type ReleaseEntry } from '@/components/release-browser'
import { APP_VERSION } from '@/lib/site'
import { pageMetadata } from '@/lib/seo'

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
    <main className="release-page">
      <section className="release-hero">
        <div className="release-hero-copy">
          <div className="release-kicker"><span className="release-kicker-mark"><Sparkles size={13} /></span> THE DRISHTI CHANGELOG</div>
          <h1>Built in the open.<br /><span>Improved over time.</span></h1>
          <p>A clear record of what changes in Drishti: new public data, sharper tools, and a more useful view of Nepal.</p>
          <div className="release-hero-actions">
            {repositoryUrl ? <a className="release-primary-link" href={`${repositoryUrl}/releases`} target="_blank" rel="noreferrer"><GitBranch size={16} /> View on GitHub <ArrowUpRight size={14} /></a> : <span className="release-primary-link release-link-disabled"><GitBranch size={16} /> GitHub releases</span>}
            <Link href="/sources" className="release-secondary-link">How we source data <ArrowUpRight size={14} /></Link>
          </div>
        </div>
        <div className="release-hero-art" aria-hidden="true">
          <div className="release-orbit release-orbit-one" /><div className="release-orbit release-orbit-two" />
          <div className="release-art-core"><span>दृष्टि</span><i /></div>
          <span className="release-art-coordinate release-art-coordinate-top">27°42′N · 85°19′E</span>
          <span className="release-art-coordinate release-art-coordinate-bottom">NEPAL · OPEN DATA</span>
        </div>
        <div className="release-hero-foot"><span><CircleDot size={13} /> Version history</span><span>{releases.length ? `${releases.length} GitHub ${releases.length === 1 ? 'release' : 'releases'} · running v${APP_VERSION}` : `Running v${APP_VERSION} · release notes load from GitHub`}</span></div>
      </section>

      <section className="release-history-section" aria-label="Release catalog">
        <div className="release-section-heading">
          <div><p className="eyebrow">CHANGE HISTORY</p><h2>Release catalog</h2><p>Every published version, newest first, rendered live from GitHub. Pick a version in the catalog to jump straight to it.</p></div>
        </div>
        {failed && <p className="release-fetch-note">GitHub could not be reached just now. Release notes will appear once the API responds.</p>}
        {releases.length ? (
          <>
            <ReleaseTimeline releases={releases} currentVersion={`v${APP_VERSION}`} />
            {repositoryUrl && (
              <div className="mt-2 rounded-2xl border border-line bg-card p-6 text-center shadow-sm">
                <p className="text-sm font-semibold text-ink">Have feedback or a data correction?</p>
                <p className="mx-auto mt-1 max-w-md text-xs text-secondary">Drishti is open source. Report a problem, request a dataset, or read the full history on GitHub.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <a href={`${repositoryUrl}/releases`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink">
                    <GitBranch size={14} className="text-accent" /> All GitHub Releases
                  </a>
                  <a href={`${repositoryUrl}/issues/new`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink">
                    <CircleDot size={14} className="text-accent" /> Open an Issue
                  </a>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="release-empty-state"><div className="release-empty-icon"><PackageCheck size={20} /></div><h3>No release notes are available yet</h3><p>{validRepository ? 'Published versions will appear here automatically after GitHub releases are created.' : 'Set NEXT_PUBLIC_GITHUB_REPOSITORY to connect this catalog to the project releases.'}</p>{repositoryUrl && <a href={`${repositoryUrl}/releases/new`} target="_blank" rel="noreferrer">Create the first GitHub release <ArrowUpRight size={14} /></a>}</div>
        )}
      </section>
    </main>
  )
}
