import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { sources } from '@/lib/data'
import { SOURCE_GROUPS, sourceGroup, sourceGroupAnchor } from '@/lib/source-groups'
import { SourceRegistry } from '@/components/source-registry'
import { LocalizedText } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { referenceMessage } from '@/lib/reference-i18n'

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
        <h1><LocalizedText message={referenceMessage("The source registry")} /></h1>
        <p className="led-lede">
          <LocalizedText message={referenceMessage("Every public source behind this site, from election results and live market feeds to boundaries, weather and disasters. Election data is stored as verified snapshots; most other feeds are fetched live and cached by how fast they change. A source being listed does not mean every document it publishes is machine-readable.")} />
        </p>
        <p className="led-meta">
          <strong><LocalizedText message={{ en: `${sources.length} sources`, ne: `${localizeDigits(sources.length, 'ne')} स्रोत` }} /></strong>{' '}
          <LocalizedText message={{
            en: `from ${publishers} publishers, ${liveFeeds} of them live feeds. Every record carries its publisher and its date, so nothing here asks you to take a number on faith.`,
            ne: referenceMessage('from {publishers} publishers, {live} of them live feeds. Every record carries its publisher and its date, so nothing here asks you to take a number on faith.').ne.replace('{publishers}', localizeDigits(publishers, 'ne')).replace('{live}', localizeDigits(liveFeeds, 'ne')),
          }} />
        </p>
        <p className="led-crosslink">
          <Link href="/datasets" className="text-button">
            <LocalizedText message={referenceMessage("Looking for downloadable files instead? Open the datasets catalog")} /> <ArrowRight size={13} aria-hidden />
          </Link>
        </p>
        </div>
        <aside className="led-side" aria-label="Registry index">
          <h2><LocalizedText message={referenceMessage("Registry index")} /></h2>
          <div className="led-side-list">
            {groupCounts.map(({ group, count }) => (
              <a className="led-side-row" key={group} href={`#${sourceGroupAnchor(group)}`}>
                <span><LocalizedText message={referenceMessage(group)} /></span>
                <strong><LocalizedText message={{ en: String(count), ne: localizeDigits(count, 'ne') }} /></strong>
              </a>
            ))}
            <div className="led-side-row">
              <span><LocalizedText message={referenceMessage("Publishers represented")} /></span>
              <strong><LocalizedText message={{ en: String(publishers), ne: localizeDigits(publishers, 'ne') }} /></strong>
            </div>
            <div className="led-side-row">
              <span><LocalizedText message={referenceMessage("Verified sources")} /></span>
              <strong>
                <LocalizedText message={{ en: `${verified} of ${sources.length}`, ne: `${localizeDigits(sources.length, 'ne')} मध्ये ${localizeDigits(verified, 'ne')}` }} />
              </strong>
            </div>
          </div>
        </aside>
      </header>

      <SourceRegistry items={sources} />
    </div>
  )
}
