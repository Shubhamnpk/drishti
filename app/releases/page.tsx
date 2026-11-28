import type { Metadata } from 'next'
import Link from 'next/link'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ArrowUpRight, GitBranch, PackageCheck, Sparkles } from 'lucide-react'
import { ReleaseBrowser, type ReleaseEntry } from '@/components/release-browser'
import { APP_VERSION } from '@/lib/site'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Release history',
  description: 'Version history and release notes for Drishti, Nepal’s public data and civic intelligence platform.',
  path: '/releases',
})

const rawRepository = (process.env.NEXT_PUBLIC_GITHUB_REPOSITORY || process.env.GITHUB_REPOSITORY || 'Shubhamnpk/distri').trim()
const REPOSITORY = rawRepository.replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '')
const validRepository = /^[\w.-]+\/[\w.-]+$/.test(REPOSITORY) ? REPOSITORY : null

async function getReleases(): Promise<{ releases: ReleaseEntry[]; failed: boolean }> {
  let releases: ReleaseEntry[] = []
  let failed = false

  if (validRepository) {
    try {
      const response = await fetch(`https://api.github.com/repos/${validRepository}/releases?per_page=30`, {
        headers: {
          Accept: 'application/vnd.github+json',
          ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
        },
        next: { revalidate: 3600 },
      })
      if (!response.ok) failed = true
      else releases = ((await response.json()) as ReleaseEntry[]).filter(release => !release.draft)
    } catch {
      failed = true
    }
  }

  const currentTag = `v${APP_VERSION}`
  const currentRelease = releases.find(release => release.tag_name === currentTag)
  // Keep the running build visible even before its GitHub release has been published.
  if (!currentRelease) {
    try {
      const markdown = await readFile(join(process.cwd(), 'docs', 'releases', `${currentTag}.md`), 'utf8')
      const lines = markdown.split(/\r?\n/)
      const title = lines[0]?.replace(/^#\s*/, '').trim() || currentTag
      releases.unshift({
        id: `current-${currentTag}`,
        name: title,
        tag_name: currentTag,
        body: lines.slice(1).join('\n').trim(),
        html_url: validRepository ? `https://github.com/${validRepository}/releases` : 'https://github.com/Shubhamnpk/distri/releases',
        target_commitish: 'main',
        published_at: null,
        created_at: '',
        prerelease: false,
        draft: false,
        assets: [],
      })
    } catch {
      // Local release notes are optional; published GitHub releases remain available.
    }
  } else {
    releases = [currentRelease, ...releases.filter(release => release.tag_name !== currentTag)]
  }

  return { releases, failed }
}

export default async function ReleasesPage() {
  const { releases, failed } = await getReleases()
  const repositoryUrl = validRepository ? `https://github.com/${validRepository}` : null

  return (
    <main className="release-page">
      <section className="release-hero release-hero-compact">
        <div className="release-hero-copy">
          <div className="release-kicker"><span className="release-kicker-mark"><Sparkles size={13} /></span> THE DRISHTI CHANGELOG</div>
          <h1>What changed.<br /><span>Version by version.</span></h1>
          <p>Browse Drishti releases, see what shipped, and follow how Nepal&apos;s public data tools keep improving.</p>
          <div className="release-hero-actions">
            {repositoryUrl ? <a className="release-primary-link" href={`${repositoryUrl}/releases`} target="_blank" rel="noreferrer"><GitBranch size={16} /> GitHub releases <ArrowUpRight size={14} /></a> : <span className="release-primary-link release-link-disabled"><GitBranch size={16} /> GitHub releases</span>}
            <Link href="/sources" className="release-secondary-link">How we source data <ArrowUpRight size={14} /></Link>
          </div>
        </div>
        <div className="release-hero-foot"><span><PackageCheck size={13} /> Running version <strong>v{APP_VERSION}</strong></span><span>{releases.length ? `${releases.length} versions in the catalog` : 'Release notes will appear here'}</span></div>
      </section>

      <section className="release-history-section" aria-label="Release catalog">
        <div className="release-section-heading">
          <div><p className="eyebrow">CHANGE HISTORY</p><h2>Release catalog</h2><p>Select a version to read what changed. Published notes and downloads come from GitHub.</p></div>
        </div>
        {failed && <p className="release-fetch-note">GitHub could not be reached just now. Showing the running version&apos;s local notes where available.</p>}
        {releases.length ? (
          <ReleaseBrowser releases={releases} currentVersion={`v${APP_VERSION}`} />
        ) : (
          <div className="release-empty-state"><div className="release-empty-icon"><PackageCheck size={20} /></div><h3>No release notes are available yet</h3><p>{validRepository ? 'Published versions will appear here automatically after GitHub releases are created.' : 'Set NEXT_PUBLIC_GITHUB_REPOSITORY to connect this catalog to the project releases.'}</p>{repositoryUrl && <a href={`${repositoryUrl}/releases/new`} target="_blank" rel="noreferrer">Create the first GitHub release <ArrowUpRight size={14} /></a>}</div>
        )}
      </section>
    </main>
  )
}
