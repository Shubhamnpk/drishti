import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { sources } from '@/lib/data'
import { SOURCE_GROUPS, sourceGroup, sourceGroupAnchor } from '@/lib/source-groups'
import { SourceRegistry } from '@/components/source-registry'

export default function SourcesPage() {
  const publishers = new Set(sources.map((s) => s.publisher)).size
  const liveFeeds = sources.filter((s) => sourceGroup(s) === 'Live feeds, APIs and datasets').length
  const verified = sources.filter((s) => s.verified).length
  const groupCounts = SOURCE_GROUPS.map((group) => ({
    group,
    count: sources.filter((s) => sourceGroup(s) === group).length,
  }))

  return (
    <div className="content-wrap">
      <header className="led-hero">
        <div className="led-head">
        <h1>The source registry</h1>
        <p className="led-lede">
          Every public source behind this site, from election results and live market feeds to
          boundaries, weather and disasters. Election data is stored as verified snapshots; most
          other feeds are fetched live and cached by how fast they change. A source being listed
          does not mean every document it publishes is machine-readable.
        </p>
        <p className="led-meta">
          <strong>{sources.length} sources</strong> from {publishers} publishers, {liveFeeds} of
          them live feeds. Every record carries its publisher and its date, so nothing here asks
          you to take a number on faith.
        </p>
        <p className="led-crosslink">
          <Link href="/datasets" className="text-button">
            Looking for downloadable files instead? Open the datasets catalog <ArrowRight size={13} aria-hidden />
          </Link>
        </p>
        </div>
        <aside className="led-side" aria-label="Registry index">
          <h2>Registry index</h2>
          <div className="led-side-list">
            {groupCounts.map(({ group, count }) => (
              <a className="led-side-row" key={group} href={`#${sourceGroupAnchor(group)}`}>
                <span>{group}</span>
                <strong>{count}</strong>
              </a>
            ))}
            <div className="led-side-row">
              <span>Publishers represented</span>
              <strong>{publishers}</strong>
            </div>
            <div className="led-side-row">
              <span>Verified sources</span>
              <strong>
                {verified} of {sources.length}
              </strong>
            </div>
          </div>
        </aside>
      </header>

      <SourceRegistry items={sources} />
    </div>
  )
}
