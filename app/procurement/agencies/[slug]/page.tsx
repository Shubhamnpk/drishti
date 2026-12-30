import { procurementMessages, procurementNumberMessage } from '@/lib/procurement-messages'
import { LocalizedText } from '@/components/language-provider'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileArchive,
  FileText,
  Landmark,
  Layers,
  MapPin,
  PieChart,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { LiveProcurementTable } from '@/components/live-procurement'
import { egpAgencySlug, fetchEgpFeed, type EgpTender } from '@/lib/egp'
import { fetchOcdsTenders, type OcdsTender } from '@/lib/ocds'
import { slugify } from '@/lib/data'
import { tenderDeadline } from '@/lib/tender-deadline'
import { formatNepalDate } from '@/lib/time'
import { pageMetadata } from '@/lib/seo'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const feed = await fetchEgpFeed()
  const match = feed.tenders.find(t => egpAgencySlug(t.office_name, t.office_code) === slug || slugify(t.office_name) === slug)
  const name = match ? match.office_name : 'Procuring Agency'
  return pageMetadata({
    title: `${name} · Public Procurement & Tenders`,
    description: `Current procurement notices, tenders, and contracts published by ${name} on Nepal's e-GP portal.`,
    path: `/procurement/agencies/${slug}`,
    // Agency pages are thin and the list churns with every tender refresh.
    noindex: true,
  })
}

export default async function AgencyProcurementPage({ params }: Props) {
  const { slug } = await params
  const [feed, historicalTenders] = await Promise.all([
    fetchEgpFeed(),
    fetchOcdsTenders().catch(() => [] as OcdsTender[]),
  ])

  // Use the official office code in new profile URLs; keep old name-only URLs working.
  const agencyTenders = feed.tenders.filter(t => egpAgencySlug(t.office_name, t.office_code) === slug || slugify(t.office_name) === slug)
  const agencyName = agencyTenders[0]?.office_name || 'Procuring Agency'
  const normalizedAgencyName = agencyName.toLocaleLowerCase('en')
  const ocdsMatches = historicalTenders.filter(t => {
    const buyer = t.buyer?.trim().toLocaleLowerCase('en') ?? ''
    return buyer.includes(normalizedAgencyName) || (normalizedAgencyName.length > 8 && normalizedAgencyName.includes(buyer))
  })

  if (agencyTenders.length === 0 && ocdsMatches.length === 0) {
    notFound()
  }

  const profileAgencyName = agencyTenders[0]?.office_name || ocdsMatches[0]?.buyer || agencyName

  // Statistics calculation
  let works = 0, goods = 0, consult = 0, others = 0, urgent = 0, soon = 0
  const locationMap = new Map<string, number>()
  const methodMap = new Map<string, number>()
  const statusMap = new Map<string, number>()
  const now = Date.now()

  for (const t of agencyTenders) {
    const cat = (t.category_name || t.category || '').toLowerCase()
    if (cat.includes('work')) works++
    else if (cat.includes('good')) goods++
    else if (cat.includes('consult')) consult++
    else others++

    if (t.location) {
      locationMap.set(t.location, (locationMap.get(t.location) ?? 0) + 1)
    }
    if (t.method) {
      methodMap.set(t.method, (methodMap.get(t.method) ?? 0) + 1)
    }
    if (t.status) {
      statusMap.set(t.status, (statusMap.get(t.status) ?? 0) + 1)
    }

    const info = tenderDeadline(t, now)
    if (info.urgent) urgent++
    else if (info.soon) soon++
  }

  const totalNotices = agencyTenders.length
  const worksPct = totalNotices > 0 ? Math.round((works / totalNotices) * 100) : 0
  const goodsPct = totalNotices > 0 ? Math.round((goods / totalNotices) * 100) : 0
  const consultPct = totalNotices > 0 ? Math.round((consult / totalNotices) * 100) : 0
  const othersPct = Math.max(0, 100 - worksPct - goodsPct - consultPct)

  const sortedLocations = Array.from(locationMap.entries())
    .sort((a, b) => b[1] - a[1])

  const sortedMethods = Array.from(methodMap.entries())
    .sort((a, b) => b[1] - a[1])

  // Upcoming deadlines sorted by closest
  const upcomingDeadlines = agencyTenders
    .filter(t => tenderDeadline(t, now).days !== null)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 4)

  // Rank among all agencies in feed
  const allAgencyCounts = new Map<string, number>()
  for (const t of feed.tenders) {
    const key = t.office_code?.toLowerCase() || t.office_name.trim().toLocaleLowerCase('en')
    allAgencyCounts.set(key, (allAgencyCounts.get(key) ?? 0) + 1)
  }
  const rankedAgencies = Array.from(allAgencyCounts.entries()).sort((a, b) => b[1] - a[1])
  const selectedAgencyKey = agencyTenders[0]?.office_code?.toLowerCase() || agencyName.trim().toLocaleLowerCase('en')
  const agencyRankIndex = rankedAgencies.findIndex(([key]) => key === selectedAgencyKey)
  const agencyRank = agencyRankIndex >= 0 ? agencyRankIndex + 1 : null

  return (
    <div className="content-wrap">
      {/* Breadcrumb Navigation */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: 'var(--type-caption)', margin: '.6rem 0 .75rem', flexWrap: 'wrap' }}>
        <Link href="/procurement" className="text-secondary hover:text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', textDecoration: 'none' }}>
          <ArrowLeft size={12} /> <LocalizedText message={procurementMessages["All procurement"]}/>{' '}</Link>
        <span className="text-tertiary">/</span>
        <span className="text-secondary"><LocalizedText message={procurementMessages["Agencies"]}/></span>
        <span className="text-tertiary">/</span>
        <span className="text-primary font-semibold" style={{ maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {profileAgencyName}
        </span>
      </nav>

      {/* Hero Header */}
      <div
        className="eco-hero"
        style={{
          background: 'linear-gradient(135deg, #162f4d 0%, #0f2238 60%, #0a1727 100%)',
          borderRadius: 16,
          padding: 'clamp(1.2rem, 3.5vw, 2.2rem)',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '.3rem',
              background: 'rgba(255,255,255,.12)',
              borderRadius: 20,
              padding: '.25rem .65rem',
              fontSize: 'var(--type-caption)',
              fontWeight: 700,
              letterSpacing: '.06em',
              textTransform: 'uppercase',
              color: '#ffffff',
            }}
          >
            <ShieldCheck size={12} style={{ color: '#38bdf8' }} /> <LocalizedText message={procurementMessages["Verified e-GP Procuring Entity"]}/>{' '}</span>
          {agencyRank && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '.3rem',
                background: 'rgba(255,255,255,.12)',
                borderRadius: 20,
                padding: '.25rem .65rem',
                fontSize: 'var(--type-caption)',
                fontWeight: 700,
                color: '#facc15',
              }}
            >
              <TrendingUp size={12} /> #{agencyRank} <LocalizedText message={procurementMessages["Procuring Volume Nationwide"]}/>{' '}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginTop: '.75rem', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: 'rgba(255,255,255,.12)',
              border: '1px solid rgba(255,255,255,.18)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              color: '#ffffff',
            }}
          >
            <Landmark size={26} />
          </div>

          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(1.6rem, 3.2vw, 2.4rem)',
                fontWeight: 500,
                letterSpacing: '-.03em',
                lineHeight: 1.15,
                margin: 0,
                color: '#ffffff',
              }}
            >
              {agencyName}
            </h1>

            <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '.65rem' }}>
              {sortedLocations.slice(0, 3).map(([loc]) => (
                <span
                  key={loc}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '.25rem',
                    background: 'rgba(255,255,255,.1)',
                    borderRadius: 20,
                    padding: '.25rem .6rem',
                    fontSize: 'var(--type-caption)',
                    fontWeight: 600,
                    color: '#ffffff',
                  }}
                >
                  <MapPin size={11} style={{ opacity: 0.8 }} /> {loc}
                </span>
              ))}
              <span
                style={{
                  background: 'rgba(255,255,255,.1)',
                  borderRadius: 20,
                  padding: '.25rem .6rem',
                  fontSize: 'var(--type-caption)',
                  fontWeight: 600,
                  color: '#ffffff',
                }}
              >
                <LocalizedText message={procurementNumberMessage(totalNotices)}/> <LocalizedText message={procurementMessages["active"]}/>{' '}<LocalizedText message={procurementMessages[totalNotices===1?'notice':'notices']}/>
              </span>
              <a
                href="https://bolpatra.gov.np/projects"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '.25rem',
                  background: 'rgba(255,255,255,.16)',
                  borderRadius: 20,
                  padding: '.25rem .65rem',
                  fontSize: 'var(--type-caption)',
                  fontWeight: 700,
                  color: '#ffffff',
                  textDecoration: 'none',
                }}
              >
                <LocalizedText message={procurementMessages["Official e-GP Portal"]}/>{' '}<ExternalLink size={10} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Main Content + Sticky Detail Aside */}
      <div className="grid grid-cols-1 min-[961px]:grid-cols-[minmax(0,1fr)_340px] gap-[1.1rem] items-start">
        {/* Main Column */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* Quick Metrics Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '.6rem',
            }}
          >
            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '.8rem .9rem' }}>
              <span className="text-secondary" style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 650 }}>
                <LocalizedText message={procurementMessages["Active tenders"]}/>{' '}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-title)', letterSpacing: '-.02em', marginTop: '.2rem', color: 'var(--text)' }}>
                <LocalizedText message={procurementNumberMessage(totalNotices)}/>
              </strong>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', marginTop: '.15rem', display: 'block' }}>
                <LocalizedText message={procurementMessages["Open on e-GP"]}/>{' '}</span>
            </div>

            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '.8rem .9rem' }}>
              <span className="text-secondary" style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 650 }}>
                <LocalizedText message={procurementMessages["Civil works share"]}/>{' '}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-title)', letterSpacing: '-.02em', marginTop: '.2rem', color: '#7c3aed' }}>
                {worksPct}%
              </strong>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', marginTop: '.15rem', display: 'block' }}>
                {works} <LocalizedText message={procurementMessages["works notices"]}/>{' '}</span>
            </div>

            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '.8rem .9rem' }}>
              <span className="text-secondary" style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 650 }}>
                <LocalizedText message={procurementMessages["Urgent deadlines"]}/>{' '}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-title)', letterSpacing: '-.02em', marginTop: '.2rem', color: urgent > 0 ? '#dc2626' : '#d97706' }}>
                {urgent}
              </strong>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', marginTop: '.15rem', display: 'block' }}>
                <LocalizedText message={procurementMessages["Closing in &lt;7 days"]}/>{' '}</span>
            </div>

            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '.8rem .9rem' }}>
              <span className="text-secondary" style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 650 }}>
                <LocalizedText message={procurementMessages["Lead procedure"]}/>{' '}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-body)', letterSpacing: '-.02em', marginTop: '.35rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#2563eb' }}>
                {sortedMethods[0]?.[0] || 'NCB'}
              </strong>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', marginTop: '.2rem', display: 'block' }}>
                {sortedMethods[0]?.[1] || totalNotices} <LocalizedText message={procurementMessages["notices"]}/>{' '}</span>
            </div>
          </div>

          {/* Imminent Deadlines Timeline Banner */}
          {upcomingDeadlines.length > 0 && (
            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.65rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                  <Clock size={15} className="text-primary" />
                  <strong style={{ fontSize: 'var(--type-support)' }}><LocalizedText message={procurementMessages["Imminent Bid Submissions"]}/></strong>
                </div>
                <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)' }}><LocalizedText message={procurementMessages["Closing soonest"]}/></span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                {upcomingDeadlines.map(t => {
                  const { days, urgent: isUrgent } = tenderDeadline(t, now)
                  return (
                    <div
                      key={t.id}
                      className="bg-sunken rounded-lg"
                      style={{
                        padding: '.6rem .75rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '.75rem',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <span style={{ display: 'block', fontSize: 'var(--type-label)', fontWeight: 650, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>
                          {t.title}
                        </span>
                        <span className="text-tertiary" style={{ display: 'block', fontSize: 'var(--type-caption)', marginTop: '.15rem' }}>
                          <LocalizedText message={procurementMessages["Ref:"]}/>{' '}{t.reference} · {t.location || <LocalizedText message={procurementMessages['Location unlisted']}/>}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '.25rem',
                            padding: '.2rem .55rem',
                            borderRadius: 99,
                            fontSize: 'var(--type-caption)',
                            fontWeight: 700,
                            background: isUrgent ? 'rgba(220,38,38,.12)' : 'rgba(217,119,6,.12)',
                            color: isUrgent ? '#dc2626' : '#d97706',
                          }}
                        >
                          <CalendarDays size={10} /> {days} <LocalizedText message={procurementMessages["days left"]}/>{' '}</span>
                        <span className="text-tertiary" style={{ fontSize: 'var(--type-micro)', marginTop: '.2rem' }}>
                          {formatNepalDate(t.deadline)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Live Procurement Tenders Table */}
          <section className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow"><LocalizedText message={procurementMessages["TENDER DIRECTORY"]}/></p>
                <h2><LocalizedText message={procurementMessages["All notices by"]}/>{' '}{profileAgencyName}</h2>
              </div>
              <span className="muted" style={{ fontSize: 'var(--type-caption)' }}>
                <LocalizedText message={procurementNumberMessage(totalNotices)}/> <LocalizedText message={procurementMessages["total loaded"]}/>{' '}</span>
            </div>

            <LiveProcurementTable
              tenders={agencyTenders}
              total={totalNotices}
              updatedAt={feed.updatedAt}
              complete={feed.complete}
              initialAgency={agencyName}
              hideTopAgencies={true}
            />
          </section>

          {/* Historical OCDS record if any exist for this entity */}
          {ocdsMatches.length > 0 && (
            <details className="panel">
              <summary style={{ cursor: 'pointer', padding: '1rem 1.1rem', display: 'flex', alignItems: 'center', gap: '.55rem', fontWeight: 650, fontSize: 'var(--type-support)' }}>
                <FileArchive size={16} className="text-primary" /> <LocalizedText message={procurementMessages["Historical OCDS records ("]}/>{ocdsMatches.length})
                <span className="muted" style={{ fontWeight: 400, fontSize: 'var(--type-caption)', marginLeft: 'auto' }}><LocalizedText message={procurementMessages["Archived 2016-2018"]}/></span>
              </summary>
              <div style={{ borderTop: '1px solid var(--border)', padding: '1rem 1.1rem' }}>
                <p className="muted" style={{ margin: '0 0 .75rem', fontSize: 'var(--type-label)', lineHeight: 1.55 }}>
                  <LocalizedText message={procurementMessages["Archived procurement records matched from the Open Contracting Partnership dataset."]}/>{' '}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
                  {ocdsMatches.slice(0, 10).map((t, index) => (
                    <div key={t.ocid || index} className="bg-sunken rounded-lg" style={{ padding: '.65rem .8rem' }}>
                      <strong style={{ fontSize: 'var(--type-label)', display: 'block' }}>{t.title || <LocalizedText message={procurementMessages['Untitled contract']}/>}</strong>
                      <span className="text-tertiary" style={{ display: 'block', fontSize: 'var(--type-caption)', marginTop: '.15rem' }}>
                        {t.date ? `Date: ${t.date.slice(0, 10)}` : ''} <LocalizedText message={procurementMessages["· Buyer:"]}/>{' '}{t.buyer}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          )}
        </div>

        {/* Sticky Detail Side Panel */}
        <aside className="static min-[961px]:sticky min-[961px]:top-20 flex flex-col gap-[0.9rem]">
          {/* Entity Profile Snapshot Card */}
          <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem', marginBottom: '.65rem' }}>
              <div className="rounded-[8px] bg-sunken text-primary" style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Building2 size={16} />
              </div>
              <strong style={{ fontSize: 'var(--type-support)' }}><LocalizedText message={procurementMessages["Procuring Entity Profile"]}/></strong>
            </div>

            <dl style={{ margin: 0, display: 'grid', gap: '.55rem', fontSize: 'var(--type-label)' }}>
              <div>
                <dt className="text-tertiary" style={{ fontSize: 'var(--type-caption)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}><LocalizedText message={procurementMessages["Official Name"]}/></dt>
                <dd style={{ margin: '.15rem 0 0', fontWeight: 650, color: 'var(--text)', lineHeight: 1.35 }}>{agencyName}</dd>
              </div>

              <div>
                <dt className="text-tertiary" style={{ fontSize: 'var(--type-caption)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}><LocalizedText message={procurementMessages["Portal Status"]}/></dt>
                <dd style={{ margin: '.15rem 0 0', display: 'flex', alignItems: 'center', gap: '.3rem', color: '#16a34a', fontWeight: 650 }}>
                  <CheckCircle2 size={12} /> <LocalizedText message={procurementMessages["Active Publisher on e-GP"]}/>{' '}</dd>
              </div>

              <div>
                <dt className="text-tertiary" style={{ fontSize: 'var(--type-caption)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}><LocalizedText message={procurementMessages["Oversight Authority"]}/></dt>
                <dd style={{ margin: '.15rem 0 0', color: 'var(--text-secondary)' }}><LocalizedText message={procurementMessages["Public Procurement Monitoring Office (PPMO)"]}/></dd>
              </div>

              <div>
                <dt className="text-tertiary" style={{ fontSize: 'var(--type-caption)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '.05em' }}><LocalizedText message={procurementMessages["Official Portal Source"]}/></dt>
                <dd style={{ margin: '.25rem 0 0' }}>
                  <a
                    href="https://bolpatra.gov.np/"
                    target="_blank"
                    rel="noreferrer"
                    className="outline-button"
                    style={{
                      width: '100%',
                      justifyContent: 'center',
                      fontSize: 'var(--type-caption)',
                      padding: '.4rem',
                      textDecoration: 'none',
                    }}
                  >
                    <LocalizedText message={procurementMessages["Open bolpatra.gov.np"]}/>{' '}<ExternalLink size={11} />
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Portfolio Category Mix Card */}
          <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                <PieChart size={15} className="text-primary" />
                <strong style={{ fontSize: 'var(--type-support)' }}><LocalizedText message={procurementMessages["Procurement Portfolio Mix"]}/></strong>
              </div>
              <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)' }}>{totalNotices} <LocalizedText message={procurementMessages["notices"]}/></span>
            </div>

            {/* Segmented bar */}
            <div style={{ height: 8, background: 'var(--bg-sunken)', borderRadius: 99, overflow: 'hidden', display: 'flex', marginBottom: '.75rem' }}>
              {worksPct > 0 && <div title={`Works: ${worksPct}%`} style={{ width: `${worksPct}%`, background: '#7c3aed' }} />}
              {goodsPct > 0 && <div title={`Goods: ${goodsPct}%`} style={{ width: `${goodsPct}%`, background: '#16a34a' }} />}
              {consultPct > 0 && <div title={`Consultancy: ${consultPct}%`} style={{ width: `${consultPct}%`, background: '#d97706' }} />}
              {othersPct > 0 && <div title={`Others: ${othersPct}%`} style={{ width: `${othersPct}%`, background: 'var(--text-tertiary)' }} />}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.45rem' }}>
              <div className="bg-sunken rounded-lg" style={{ padding: '.5rem .6rem' }}>
                <span style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 700, color: '#7c3aed' }}><LocalizedText message={procurementMessages["Works"]}/></span>
                <strong style={{ fontSize: 'var(--type-copy)', color: 'var(--text)' }}>{works}</strong>
                <span className="text-tertiary" style={{ fontSize: 'var(--type-micro)', marginLeft: '.25rem' }}>({worksPct}%)</span>
              </div>
              <div className="bg-sunken rounded-lg" style={{ padding: '.5rem .6rem' }}>
                <span style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 700, color: '#16a34a' }}><LocalizedText message={procurementMessages["Goods"]}/></span>
                <strong style={{ fontSize: 'var(--type-copy)', color: 'var(--text)' }}>{goods}</strong>
                <span className="text-tertiary" style={{ fontSize: 'var(--type-micro)', marginLeft: '.25rem' }}>({goodsPct}%)</span>
              </div>
              <div className="bg-sunken rounded-lg" style={{ padding: '.5rem .6rem' }}>
                <span style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 700, color: '#d97706' }}><LocalizedText message={procurementMessages["Consultancy"]}/></span>
                <strong style={{ fontSize: 'var(--type-copy)', color: 'var(--text)' }}>{consult}</strong>
                <span className="text-tertiary" style={{ fontSize: 'var(--type-micro)', marginLeft: '.25rem' }}>({consultPct}%)</span>
              </div>
              <div className="bg-sunken rounded-lg" style={{ padding: '.5rem .6rem' }}>
                <span style={{ display: 'block', fontSize: 'var(--type-caption)', fontWeight: 700, color: 'var(--text-secondary)' }}><LocalizedText message={procurementMessages["Others"]}/></span>
                <strong style={{ fontSize: 'var(--type-copy)', color: 'var(--text)' }}>{others}</strong>
                <span className="text-tertiary" style={{ fontSize: 'var(--type-micro)', marginLeft: '.25rem' }}>({othersPct}%)</span>
              </div>
            </div>
          </div>

          {/* Project Locations Card */}
          {sortedLocations.length > 0 && (
            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.65rem' }}>
                <MapPin size={15} className="text-primary" />
                <strong style={{ fontSize: 'var(--type-support)' }}><LocalizedText message={procurementMessages["Operational Locations"]}/></strong>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                {sortedLocations.slice(0, 6).map(([loc, count]) => (
                  <div key={loc} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--type-label)' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220, color: 'var(--text-secondary)' }}>
                      {loc}
                    </span>
                    <strong style={{ fontSize: 'var(--type-label)', color: 'var(--text)' }}>{count} {count === 1 ? 'notice' : 'notices'}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bidding Methods Card */}
          {sortedMethods.length > 0 && (
            <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '1rem 1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.65rem' }}>
                <Layers size={15} className="text-primary" />
                <strong style={{ fontSize: 'var(--type-support)' }}><LocalizedText message={procurementMessages["Procurement Methods"]}/></strong>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                {sortedMethods.map(([method, count]) => (
                  <div key={method} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--type-label)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{method}</span>
                    <span className="bg-sunken text-tertiary rounded-[6px]" style={{ padding: '.15rem .45rem', fontSize: 'var(--type-caption)', fontWeight: 650 }}>
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Regulatory Note Card */}
          <div className="bg-card border border-line-light rounded-lg shadow-sm" style={{ padding: '.85rem 1rem' }}>
            <strong style={{ display: 'block', fontSize: 'var(--type-label)', color: 'var(--text)' }}><LocalizedText message={procurementMessages["Legal Framework"]}/></strong>
            <p className="text-secondary" style={{ margin: '.3rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.55 }}>
              <LocalizedText message={procurementMessages["All notices published under the Public Procurement Act, 2063 (2007) and Public Procurement Rules, 2064. Bid submission and tender document access remain strictly with the official PPMO portal."]}/>{' '}</p>
          </div>
        </aside>
      </div>

      {/* Bottom Navigation */}
      <div className="border-t border-line-light" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', flexWrap: 'wrap', gap: '.5rem' }}>
        <Link href="/procurement" className="outline-button" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', textDecoration: 'none', fontSize: 'var(--type-label)' }}>
          <ArrowLeft size={13} /> <LocalizedText message={procurementMessages["Back to all procurement notices"]}/>{' '}</Link>
        <Link href="/sources" className="text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', fontSize: 'var(--type-label)', fontWeight: 600 }}>
          <LocalizedText message={procurementMessages["Official sources"]}/>{' '}<ArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  )
}
