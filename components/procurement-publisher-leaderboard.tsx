'use client'
import { procurementMessages, procurementNumberMessage } from '@/lib/procurement-messages'
import { useLanguage, LocalizedText } from '@/components/language-provider'

import { PublisherRanking } from './publisher-ranking'
import Link from 'next/link'

export type ProcurementPublisher = {
  name: string
  count: number
  slug: string
}

export function ProcurementPublisherLeaderboard({
  publishers,
  totalPublishers,
  sampledNotices,
  totalNotices,
  complete,
}: {
  publishers: ProcurementPublisher[]
  totalPublishers: number
  sampledNotices: number
  totalNotices: number
  complete: boolean
}) {
  const { t, locale } = useLanguage()
  const visible = publishers.slice(0, 10)
  const maxCount = publishers[0]?.count ?? 1

  return (
    <section className="panel procurement-publisher-panel" aria-labelledby="procurement-publishers-title">
      <header className="procurement-publisher-header">
        <div>
          <p className="eyebrow" style={{ margin: 0 }}>{t(procurementMessages["LIVE E-GP · PUBLISHER RANKING"])}</p>
          <h2 id="procurement-publishers-title">{t(procurementMessages["Top tender publishers"])}</h2>
          <p className="muted">{t(procurementMessages[complete ? 'Ranked across {count} notices returned by the e-GP register.' : 'Ranked across the fetched {count} notices returned by the e-GP register.'],{count:t(procurementNumberMessage(sampledNotices))})}</p>
        </div>
        <PublisherRanking kind="notices" complete={complete} rows={publishers.map(({ slug, name, count }) => ({ id: slug, name, count }))} />
      </header>

      {visible.length ? (
        <ol className="procurement-publisher-list" aria-label={t(procurementMessages["Top tender publishers"])}>
          {visible.map((publisher, index) => (
            <li key={publisher.slug}>
              <span className={`procurement-publisher-rank${index < 3 ? ' is-leader' : ''}`}>{index + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="procurement-publisher-label">
                  <Link href={`/procurement/agencies/${publisher.slug}`} title={`Open ${publisher.name} agency profile`}>{publisher.name}</Link>
                  <span>{t(procurementNumberMessage(publisher.count))} {publisher.count === 1 ? t(procurementMessages["notice"]) : t(procurementMessages["notices"])}</span>
                </div>
                <span className="progress-track procurement-publisher-track" aria-hidden="true">
                  <span style={{ width: `${Math.max(3, (publisher.count / maxCount) * 100)}%` }} />
                </span>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted procurement-publishers-empty">{t(procurementMessages["Publisher rankings will appear when live e-GP notices are available."])}</p>
      )}

      <footer className="procurement-publisher-footnote">
        <span>{t(procurementNumberMessage(totalPublishers))} {t(procurementMessages["offices with notices"])}</span>
        <span>{t(procurementMessages["Portal total:"])}{' '}{t(procurementNumberMessage(totalNotices))} {t(procurementMessages["notices"])}</span>
      </footer>
    </section>
  )
}
