import type { ReactNode } from 'react'
import { ArrowDownToLine, ArrowUpRight, CalendarDays, GitBranch, Tag } from 'lucide-react'
import { LocalizedText } from '@/components/language-provider'
import { formatLocaleDate, localizeDigits } from '@/lib/i18n'
import { releaseMessage } from '@/lib/release-i18n'

export type ReleaseAsset = { name: string; browser_download_url: string; download_count: number; size: number }
export type ReleaseAuthor = { login: string; html_url: string; avatar_url: string }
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
  author?: ReleaseAuthor | null
  assets: ReleaseAsset[]
}

function formatDate(value: string, locale: 'en' | 'ne' = 'en') {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return locale === 'ne' ? formatLocaleDate(date, 'ne', { dateStyle: 'long' }) : new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'Asia/Kathmandu' }).format(date)
}

/** Catalog label: release names open with "Drishti vX.Y.Z -", the catalog
 *  shows only the description after that prefix. */
function catalogLabel(release: ReleaseEntry): string {
  const raw = (release.name || release.tag_name).trim()
  const escapedTag = release.tag_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const cleaned = raw
    .replace(/^drishti\s+/i, '')
    .replace(new RegExp(`^${escapedTag}\\s*[-:\\u2013\\u2014]?\\s*`, 'i'), '')
    .trim()
  return cleaned || release.tag_name
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function inlineMarkdown(text: string, prefix: string): ReactNode[] {
  const parts: ReactNode[] = []
  const pattern = /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|\*([^*]+)\*|~~([^~]+)~~|(https?:\/\/[^\s<]+)/g
  let cursor = 0
  let match: RegExpExecArray | null
  let index = 0
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) parts.push(text.slice(cursor, match.index))
    const k = `${prefix}-${index}`
    if (match[1] !== undefined && match[2]) parts.push(<img key={k} src={match[2]} alt={match[1]} loading="lazy" className="mt-2 rounded-lg" />)
    else if (match[3] && match[4]) parts.push(<a key={k} href={match[4]} target="_blank" rel="noreferrer">{match[3]}<ArrowUpRight size={11} /></a>)
    else if (match[5]) parts.push(<code key={k}>{match[5]}</code>)
    else if (match[6]) parts.push(<strong key={k}><em>{match[6]}</em></strong>)
    else if (match[7]) parts.push(<strong key={k}>{match[7]}</strong>)
    else if (match[8]) parts.push(<em key={k}>{match[8]}</em>)
    else if (match[9]) parts.push(<del key={k}>{match[9]}</del>)
    else if (match[10]) parts.push(<a key={k} href={match[10]} target="_blank" rel="noreferrer">{match[10]}<ArrowUpRight size={11} /></a>)
    cursor = pattern.lastIndex
    index++
  }
  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}

const HEADING = /^(#{1,6})\s+(.+)$/
const BULLET = /^([-*+]|\d+\.)\s+(.+)$/
const TASK = /^\[( |x|X)\]\s+(.+)$/
const HR = /^(-{3,}|\*{3,}|_{3,})$/
const isTableSep = (line: string) => /^\|?[\s:|-]+\|?$/.test(line) && line.includes('-')

function ReleaseNotes({ body }: { body: string | null }) {
  const blocks: ReactNode[] = []
  const lines = (body ?? '').split(/\r?\n/)
  const blockStart = (raw: string) => {
    const line = raw.trim()
    return HEADING.test(line) || BULLET.test(line) || HR.test(line) || line.startsWith('```') || line.startsWith('>') || line.startsWith('|')
  }

  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const line = raw.trim()
    if (!line) { i++; continue }

    if (line.startsWith('```')) {
      const code: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) { code.push(lines[i]); i++ }
      i++
      blocks.push(<pre key={`pre-${i}`}><code>{code.join('\n')}</code></pre>)
      continue
    }

    const heading = line.match(HEADING)
    if (heading) {
      const level = heading[1].length
      const content = inlineMarkdown(heading[2], `h-${i}`)
      if (level <= 1) blocks.push(<h3 key={`h-${i}`}>{content}</h3>)
      else if (level === 2) blocks.push(<h4 key={`h-${i}`}>{content}</h4>)
      else blocks.push(<h5 key={`h-${i}`}>{content}</h5>)
      i++
      continue
    }

    if (HR.test(line)) { blocks.push(<hr key={`hr-${i}`} />); i++; continue }

    // Table: header row, separator row, body rows
    if (line.startsWith('|') && i + 1 < lines.length && isTableSep(lines[i + 1].trim())) {
      const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      const head = cells(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i])); i++ }
      blocks.push(
        <div key={`tbl-${i}`} className="max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Release notes table"><table>
          <thead><tr>{head.map((c, ci) => <th key={ci}>{inlineMarkdown(c, `th-${i}-${ci}`)}</th>)}</tr></thead>
          <tbody>{rows.map((row, ri) => (
            <tr key={ri}>{row.map((c, ci) => <td key={ci}>{inlineMarkdown(c, `td-${i}-${ri}-${ci}`)}</td>)}</tr>
          ))}</tbody>
        </table></div>,
      )
      continue
    }

    // Blockquote: consecutive quoted lines join into one paragraph
    if (line.startsWith('>')) {
      const parts: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) { parts.push(lines[i].trim().replace(/^>\s?/, '')); i++ }
      blocks.push(<blockquote key={`q-${i}`}>{inlineMarkdown(parts.join(' '), `q-${i}`)}</blockquote>)
      continue
    }

    // Lists: consecutive bullets, split when the list kind changes
    if (BULLET.test(line)) {
      let kind: 'ul' | 'ol' = /^\d+\./.test(line) ? 'ol' : 'ul'
      const items: ReactNode[] = []
      const first = i
      while (i < lines.length) {
        const rawItem = lines[i]
        const itemLine = rawItem.trim()
        const m = itemLine.match(BULLET)
        if (!m) break
        const itemKind = /^\d+\./.test(itemLine) ? 'ol' : 'ul'
        if (items.length && itemKind !== kind) break
        kind = itemKind
        const indent = rawItem.match(/^\s*/)?.[0].replace(/\t/g, '  ').length ?? 0
        const task = m[2].match(TASK)
        const text = task ? task[2] : m[2]
        items.push(
          <li key={i} className={indent >= 2 ? 'ml-4' : undefined}>
            {task && <input type="checkbox" checked={task[1].toLowerCase() === 'x'} readOnly className="mr-1.5 align-middle" style={{ accentColor: 'var(--accent)' }} />}
            {inlineMarkdown(text, `li-${i}`)}
          </li>,
        )
        i++
      }
      blocks.push(kind === 'ol' ? <ol key={`list-${first}`}>{items}</ol> : <ul key={`list-${first}`}>{items}</ul>)
      continue
    }

    // Paragraph: consecutive plain lines join with a space
    const parts: string[] = []
    const first = i
    while (i < lines.length && lines[i].trim() && !blockStart(lines[i])) { parts.push(lines[i].trim()); i++ }
    blocks.push(<p key={`p-${first}`}>{inlineMarkdown(parts.join(' '), `p-${first}`)}</p>)
  }

  if (!blocks.length) return <p className="mt-4 text-type-label italic text-tertiary"><LocalizedText message={releaseMessage("No release notes were added for this version.")} /></p>
  return (
    <div className="mt-4 min-w-0 max-w-full [overflow-wrap:anywhere] pt-0 text-type-label leading-[1.65] text-secondary
      [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:text-type-support [&_h3]:font-bold [&_h3]:text-ink [&_h3]:first:mt-0
      [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:text-type-label [&_h4]:font-semibold [&_h4]:text-ink first:[&_h4]:mt-0
      [&_h5]:mt-2.5 [&_h5]:mb-0.5 [&_h5]:text-type-caption [&_h5]:font-bold [&_h5]:uppercase [&_h5]:tracking-wide [&_h5]:text-accent
      [&_p]:my-[0.4rem] [&_p]:leading-[1.65]
      [&_ul]:my-[0.45rem] [&_ul]:list-disc [&_ul]:space-y-[0.3rem] [&_ul]:pl-[1.1rem]
      [&_ol]:my-[0.45rem] [&_ol]:list-decimal [&_ol]:space-y-[0.3rem] [&_ol]:pl-[1.1rem]
      [&_li]:pl-[0.15rem] [&_li]:leading-[1.65]
      [&_strong]:font-bold [&_strong]:text-ink
      [&_em]:italic
      [&_a]:inline-flex [&_a]:items-center [&_a]:gap-0.5 max-sm:[&_a]:inline max-sm:[&_a>svg]:inline-block max-sm:[&_a>svg]:ml-0.5 [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2
      [&_code]:rounded [&_code]:bg-sunken [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.92em] [&_code]:text-ink
      [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-sunken [&_pre]:p-3 [&_pre]:text-[0.92em]
      [&_pre_code]:bg-transparent [&_pre_code]:p-0
      [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:italic
      [&_hr]:my-3 [&_hr]:border-line
      [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left
      [&_th]:border [&_th]:border-line [&_th]:bg-sunken [&_th]:px-2 [&_th]:py-1 [&_th]:font-semibold [&_th]:text-ink
      [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1">
      {blocks}
    </div>
  )
}

function ChannelBadge({ label, preview = false }: { label: string; preview?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-type-caption font-extrabold uppercase tracking-[0.12em] ${preview ? 'text-[#ba7b22]' : 'text-accent'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <LocalizedText message={releaseMessage(label)} />
    </span>
  )
}

export function ReleaseTimeline({ releases, currentVersion }: { releases: ReleaseEntry[]; currentVersion: string }) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 lg:gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="grid min-w-0 gap-5">
        {releases.map((release, idx) => {
          const isCurrent = release.tag_name === currentVersion
          const releasedAt = release.published_at || release.created_at
          const date = formatDate(releasedAt)
          return (
            <article key={release.id} id={`release-${release.tag_name}`} className="scroll-mt-28 min-w-0 max-w-full rounded-2xl border border-line bg-card p-4 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {idx === 0 && <ChannelBadge label="Latest" />}
                    {isCurrent && <ChannelBadge label="Running now" />}
                    {release.prerelease && <ChannelBadge label="Pre-release" preview />}
                  </div>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-type-lead font-bold tracking-tight text-ink">{release.tag_name}</h3>
                    {release.name && release.name !== release.tag_name && (
                      <span className="min-w-0 [overflow-wrap:anywhere] text-sm font-semibold text-secondary">{release.name}</span>
                    )}
                  </div>
                  {release.target_commitish && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-tertiary">
                      <Tag size={13} className="text-accent" />
                      <span className="min-w-0 [overflow-wrap:anywhere] font-mono">{release.target_commitish}</span>
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-3 text-xs text-tertiary sm:shrink-0">
                  {date && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} />
                      <time dateTime={releasedAt}><LocalizedText message={{ en: date, ne: formatDate(releasedAt, 'ne') }} /></time>
                    </span>
                  )}
                  <a href={release.html_url} target="_blank" rel="noreferrer" aria-label={`View ${release.tag_name} on GitHub`}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-sunken px-2.5 py-1 font-medium text-secondary transition-colors hover:border-accent hover:text-accent">
                    <GitBranch size={13} />
                    <span><LocalizedText message={releaseMessage("View on GitHub")} /></span>
                    <ArrowUpRight size={12} />
                  </a>
                </div>
              </div>

              <ReleaseNotes body={release.body} />

              {release.assets.length > 0 && (
                <div className="mt-6 grid min-w-0 gap-2 border-t border-line pt-4">
                  <span className="text-type-caption font-extrabold uppercase tracking-[0.12em] text-tertiary"><LocalizedText message={releaseMessage("Downloads")} /></span>
                  {release.assets.map(asset => (
                    <a key={asset.name} href={asset.browser_download_url} className="flex min-w-0 items-center gap-2 text-sm text-secondary hover:text-accent">
                      <ArrowDownToLine size={13} className="shrink-0 text-accent" />
                      <span className="min-w-0 truncate">{asset.name}</span>
                      <small className="ml-auto whitespace-nowrap text-xs text-tertiary"><LocalizedText message={{ en: formatSize(asset.size), ne: localizeDigits(formatSize(asset.size), 'ne') }} /></small>
                    </a>
                  ))}
                </div>
              )}

              {release.author && (
                <div className="mt-6 flex items-center gap-2.5 border-t border-line pt-4 text-xs text-tertiary">
                  <img src={release.author.avatar_url} alt="" width={20} height={20} loading="lazy" className="h-5 w-5 rounded-full border border-line" />
                  <span><LocalizedText message={releaseMessage("Released by")} />{' '}<a href={release.author.html_url} target="_blank" rel="noreferrer" className="font-semibold text-ink hover:text-accent">@{release.author.login}</a></span>
                </div>
              )}
            </article>
          )
        })}
      </div>

      <aside aria-label="Release versions" className="order-first min-w-0 max-w-full rounded-2xl border border-line bg-card p-3 shadow-sm lg:order-none lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-2 border-b border-line px-1 pb-2.5">
          <span className="text-type-caption font-extrabold uppercase tracking-[0.12em] text-tertiary"><LocalizedText message={releaseMessage("Versions")} /></span>
          <span className="text-type-caption text-tertiary"><LocalizedText message={{ en: `${releases.length} total`, ne: `जम्मा ${localizeDigits(releases.length, 'ne')}` }} /></span>
        </div>
        <nav className="mt-2 flex min-w-0 max-w-full gap-1 overflow-x-auto pb-1 lg:max-h-[70vh] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pb-0" aria-label="Jump to a release">
          {releases.map(release => {
            const isCurrent = release.tag_name === currentVersion
            const versionDate = formatDate(release.published_at || release.created_at)
            return (
              <a key={release.id} href={`#release-${release.tag_name}`} aria-current={isCurrent ? 'true' : undefined}
                className="grid w-[150px] min-w-0 shrink-0 gap-0.5 rounded-lg px-2.5 py-2 hover:bg-sunken lg:w-auto lg:min-w-0">
                <span className="flex items-center justify-between gap-2">
                  <strong className="text-sm font-bold tabular-nums text-ink">{release.tag_name}</strong>
                  {isCurrent && <span className="rounded-full bg-accent px-1.5 py-px text-type-micro font-extrabold uppercase tracking-wide text-white"><LocalizedText message={releaseMessage("Current")} /></span>}
                </span>
                <span className="truncate text-xs text-secondary" title={catalogLabel(release)}>{catalogLabel(release)}</span>
                <span className="text-type-caption text-tertiary">{versionDate ? <LocalizedText message={{ en: versionDate, ne: formatDate(release.published_at || release.created_at, 'ne') }} /> : <LocalizedText message={releaseMessage("In this build")} />}</span>
              </a>
            )
          })}
        </nav>
      </aside>
    </div>
  )
}
