'use client'

import { useState, type ReactNode } from 'react'
import { ArrowDownToLine, ArrowUpRight, CalendarDays, GitBranch, Tag } from 'lucide-react'

export type ReleaseAsset = { name: string; browser_download_url: string; download_count: number; size: number }
export type ReleaseEntry = {
  id: number | string
  name: string | null
  tag_name: string
  body: string | null
  html_url: string
  target_commitish: string
  published_at: string | null
  created_at: string
  prerelease: boolean
  draft: boolean
  assets: ReleaseAsset[]
}

function formatDate(value: string) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'Asia/Kathmandu' }).format(date)
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function inlineMarkdown(text: string, prefix: string): ReactNode[] {
  const parts: ReactNode[] = []
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g
  let cursor = 0
  let match: RegExpExecArray | null
  let index = 0
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) parts.push(text.slice(cursor, match.index))
    if (match[1] && match[2]) parts.push(<a key={`${prefix}-${index}`} href={match[2]} target="_blank" rel="noreferrer">{match[1]}<ArrowUpRight size={11} /></a>)
    else if (match[3]) parts.push(<code key={`${prefix}-${index}`}>{match[3]}</code>)
    else if (match[4]) parts.push(<strong key={`${prefix}-${index}`}>{match[4]}</strong>)
    cursor = pattern.lastIndex
    index++
  }
  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}

function ReleaseNotes({ body }: { body: string | null }) {
  const blocks: ReactNode[] = []
  const bullets: { text: string; key: number }[] = []
  const lines = (body ?? '').split(/\r?\n/)
  const flushBullets = () => {
    if (!bullets.length) return
    blocks.push(<ul key={`list-${bullets[0].key}`}>{bullets.map(item => <li key={item.key}>{inlineMarkdown(item.text, `bullet-${item.key}`)}</li>)}</ul>)
    bullets.length = 0
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) { flushBullets(); return }
    const heading = line.match(/^#{1,4}\s+(.+)$/)
    if (heading) {
      flushBullets()
      blocks.push(<h4 key={`heading-${index}`}>{inlineMarkdown(heading[1], `heading-${index}`)}</h4>)
      return
    }
    const bullet = line.match(/^(?:[-*+]\s+|\d+\.\s+)(.+)$/)
    if (bullet) { bullets.push({ text: bullet[1], key: index }); return }
    flushBullets()
    blocks.push(<p key={`paragraph-${index}`}>{inlineMarkdown(line, `paragraph-${index}`)}</p>)
  })
  flushBullets()
  return blocks.length ? <div className="release-notes">{blocks}</div> : <p className="release-notes-empty">No release notes were added for this version.</p>
}

export function ReleaseBrowser({ releases, currentVersion, selectedVersion }: { releases: ReleaseEntry[]; currentVersion: string; selectedVersion?: string }) {
  const [selectedTag, setSelectedTag] = useState(() => releases.some(release => release.tag_name === selectedVersion) ? selectedVersion! : releases[0]?.tag_name ?? '')
  const selected = releases.find(release => release.tag_name === selectedTag) ?? releases[0]
  if (!selected) return null

  const current = selected.tag_name === currentVersion
  const releasedAt = selected.published_at || selected.created_at
  const date = formatDate(releasedAt)

  return (
    <div className="release-browser">
      <article className="release-browser-detail" aria-live="polite">
        <div className="release-card-topline">
          <span className={`release-channel${selected.prerelease ? ' is-preview' : ''}`}><i />{current ? 'CURRENT VERSION' : selected.prerelease ? 'PRE-RELEASE' : 'STABLE RELEASE'}</span>
          {date ? <time dateTime={releasedAt}><CalendarDays size={13} />{date}</time> : <span className="release-current-label">Running in this build</span>}
        </div>
        <div className="release-title-row">
          <div>
            <h3>{selected.name || selected.tag_name}</h3>
            <div className="release-version"><Tag size={13} />{selected.tag_name}{selected.target_commitish && <span>· {selected.target_commitish}</span>}</div>
          </div>
          <a className="release-github-link" href={selected.html_url} target="_blank" rel="noreferrer" aria-label={`View ${selected.tag_name} on GitHub`}><GitBranch size={16} /><ArrowUpRight size={13} /></a>
        </div>
        <ReleaseNotes body={selected.body} />
        {selected.assets.length > 0 && <div className="release-assets"><span className="release-assets-label">DOWNLOADS</span>{selected.assets.map(asset => <a key={asset.name} href={asset.browser_download_url}><ArrowDownToLine size={13} /><span>{asset.name}</span><small>{formatSize(asset.size)}</small></a>)}</div>}
      </article>

      <aside className="release-version-rail" aria-label="Choose a release version">
        <div className="release-version-rail-heading"><span>VERSIONS</span><small>{releases.length} total</small></div>
        <nav className="release-version-list">
          {releases.map(release => {
            const isCurrent = release.tag_name === currentVersion
            const isSelected = release.tag_name === selected.tag_name
            const versionDate = formatDate(release.published_at || release.created_at)
            return (
              <button type="button" key={release.id} onClick={() => setSelectedTag(release.tag_name)} aria-current={isSelected ? 'true' : undefined} className={`release-version-option${isSelected ? ' is-selected' : ''}`}>
                <span className="release-version-option-top"><strong>{release.tag_name}</strong>{isCurrent && <i>Current</i>}</span>
                <span>{release.name || release.tag_name}</span>
                <small>{versionDate || 'In this build'}</small>
              </button>
            )
          })}
        </nav>
      </aside>
    </div>
  )
}
