import { LocalizedText } from '@/components/language-provider'
import { companyMessages } from '@/lib/company-messages'
import { CompanyDisplayText } from '@/components/company-localized'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ExternalLink, FileText, Building2, CalendarDays } from 'lucide-react'
import { companies, slugify, findCompanyBySlug } from '@/lib/data'
import { StatusBadge } from '@/components/shared'
import { CompanyLogo } from '@/components/company-logo'
import { CompanyFinancialYear, CompanyLiveResult, CompanyMarketProvider, CompanyMarketSections, CompanyRevenue, CompanyUpdatedDate } from '@/components/company-market'
import { RelatedDatasets } from '@/components/related-datasets'
import { CompanyAccountability } from '@/components/company-accountability'
import { companyProfiles } from '@/lib/company-profiles'
import { formatNprText } from '@/lib/currency'
import { getCompanyCategory } from '@/lib/company-categories'
import { resolveCompanyFinancials, formatMoney, fyLabel } from '@/lib/financials'
import { pageMetadata, truncate } from '@/lib/seo'
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld'

export function generateStaticParams() {
  return companies.map(c => ({ slug: slugify(c.name) }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = findCompanyBySlug(slug)
  if (!company) return { title: 'Company not found' }
  const financials = resolveCompanyFinancials(company)
  const headline = financials.result ?? financials.headline
  const fact = headline
    ? `${headline.label}: ${formatMoney(headline.value)} · FY ${fyLabel(headline.fy)}`
    : `Latest filing: ${financials.latestValuedFiling?.title ?? 'none published'}`
  return pageMetadata({
    title: `${company.name} financial profile`,
    description: truncate(`${getCompanyCategory(company)} · ${company.operatingStatus} · ${fact} · ${company.source}`, 155),
    path: `/companies/${slug}`,
    image: company.logo,
    imageAlt: `${company.name} logo`,
  })
}

export default async function CompanyDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = findCompanyBySlug(slug)
  if (!company) notFound()

  const idx = companies.findIndex(c => slugify(c.name) === slug)
  const prev = idx > 0 ? companies[idx - 1] : null
  const next = idx < companies.length - 1 ? companies[idx + 1] : null
  const companyProfile = companyProfiles[company.name]
  return (
    <CompanyMarketProvider company={company}>
    <BreadcrumbJsonLd
      items={[
        { name: 'Home', path: '/' },
        { name: 'Companies', path: '/companies' },
        { name: company.name, path: `/companies/${slug}` },
      ]}
    />
    <div className="content-wrap">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
        <Link
          href="/companies"
          className="text-secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '.4rem',
            fontSize: 'var(--type-support)',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={16} />{' '}<LocalizedText message={companyMessages["Back to companies"]} /></Link>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          {prev ? (
            <Link
              href={`/companies/${slugify(prev.name)}`}
              className="border border-line bg-card text-secondary rounded-[6px]"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '.3rem',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                padding: '.4rem .65rem',
              }}
            >
              <ArrowLeft size={13} /> {prev.name.length > 18 ? prev.name.slice(0, 18) + '…' : prev.name}
            </Link>
          ) : (
            <span
              className="border border-line-light text-tertiary bg-sunken rounded-[6px]"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: 'var(--type-label)',
                padding: '.4rem .65rem',
              }}
            ><LocalizedText message={companyMessages["No previous"]} /></span>
          )}
          {next ? (
            <Link
              href={`/companies/${slugify(next.name)}`}
              className="border border-line bg-card text-secondary rounded-[6px]"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '.3rem',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                padding: '.4rem .65rem',
              }}
            >
              {next.name.length > 18 ? next.name.slice(0, 18) + '…' : next.name} <ArrowRight size={13} />
            </Link>
          ) : (
            <span
              className="border border-line-light text-tertiary bg-sunken rounded-[6px]"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: 'var(--type-label)',
                padding: '.4rem .65rem',
              }}
            ><LocalizedText message={companyMessages["No next"]} /></span>
          )}
        </div>
      </div>

      {/* Hero */}
      <section
        className="bg-card border border-line-light rounded-lg shadow-sm"
        style={{
          padding: 'clamp(1.25rem, 3vw, 1.9rem)',
          marginBottom: '1rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'var(--border)',
          }}
        />
        <p className="eyebrow" style={{ margin: 0 }}>
          {<CompanyDisplayText text={(company.entityType ?? getCompanyCategory(company))} />} · <CompanyFinancialYear company={company} />
        </p>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginTop: '.35rem' }}>
          <div style={{ flex: '1 1 280px', minWidth: 0, display: 'flex', gap: '.85rem', alignItems: 'flex-start' }}>
            <CompanyLogo src={company.logo} alt={company.name} size={56} rounded={12} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1
                className="font-serif"
                style={{
                  fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                  fontWeight: 500,
                  letterSpacing: '-.04em',
                  lineHeight: 1.05,
                  margin: 0,
                }}
              >
                {company.name}
              </h1>
              <div style={{ display: 'flex', gap: '.4rem', marginTop: '.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <StatusBadge status={company.operatingStatus} />
                <span
                  className="text-tertiary bg-sunken rounded-[20px]"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '.3rem',
                    fontSize: 'var(--type-caption)',
                    padding: '.2rem .5rem',
                  }}
                >
                  <Building2 size={12} /> {<CompanyDisplayText text={company.entityType ?? getCompanyCategory(company)} />}
                </span>
              </div>
              {(companyProfile?.ministry || companyProfile?.websiteUrl) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.45rem', marginTop: '.55rem', fontSize: 'var(--type-caption)' }}>
                {companyProfile.ministry && <span className="text-secondary"><LocalizedText message={companyMessages["Under:"]} />{' '}{companyProfile.ministry}</span>}
                {companyProfile.ministryUrl && <a href={companyProfile.ministryUrl} target="_blank" rel="noreferrer" className="text-primary" aria-label={`Visit ${companyProfile.ministry}`}><ExternalLink size={12} /></a>}
                {companyProfile.websiteUrl && <a href={companyProfile.websiteUrl} target="_blank" rel="noreferrer" className="text-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '.2rem', fontWeight: 700 }}><LocalizedText message={companyMessages["Official website"]} />{' '}<ExternalLink size={12} /></a>}
              </div>}
            </div>
          </div>

          {/* Profit / Loss hero */}
          <div
            className="rounded-lg"
            style={{
              flexShrink: 0,
              background: 'var(--bg-sunken)',
              border: '1px solid var(--border-light)',
              padding: '1rem 1.25rem',
              minWidth: 220,
              textAlign: 'left',
            }}
          >
            <CompanyLiveResult company={company} />
          </div>
        </div>

        {/* Stats grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '.6rem',
            marginTop: '1.2rem',
          }}
        >
          <div className="bg-sunken rounded-[10px]" style={{ padding: '.85rem .95rem' }}>
            <CompanyRevenue company={company} />
          </div>
          <div className="bg-sunken rounded-[10px]" style={{ padding: '.85rem .95rem' }}>
            <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}><LocalizedText message={companyMessages["Fiscal year"]} /></span>
            <strong style={{ display: 'block', fontSize: 'var(--type-body)', marginTop: '.15rem' }}><CompanyFinancialYear company={company} /></strong>
            <span className="text-secondary" style={{ fontSize: 'var(--type-caption)' }}>{<CompanyDisplayText text={company.operatingStatus} />}</span>
          </div>
          {company.ownership && <div className="bg-sunken rounded-[10px]" style={{ padding: '.85rem .95rem' }}>
            <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}>{company.entityType ? <LocalizedText message={companyMessages["Public status"]} /> : <LocalizedText message={companyMessages["Government ownership"]} />}</span>
            <strong style={{ display: 'block', fontSize: 'var(--type-body)', marginTop: '.15rem' }}>{company.ownership}</strong>
            <span className="text-secondary" style={{ fontSize: 'var(--type-caption)' }}>{company.entityType ? <LocalizedText message={companyMessages["Not a share-based ownership structure"]} /> : <LocalizedText message={companyMessages["As stated in the attached ownership record"]} />}</span>
          </div>}
          <div className="bg-sunken rounded-[10px]" style={{ padding: '.85rem .95rem' }}>
            <span className="text-tertiary" style={{ fontSize: 'var(--type-caption)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}><LocalizedText message={companyMessages["Last updated"]} /></span>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '.35rem', fontSize: 'var(--type-copy)', marginTop: '.2rem' }}><CalendarDays size={14} className="text-primary" /><CompanyUpdatedDate /></strong>
            <span className="text-secondary" style={{ fontSize: 'var(--type-caption)' }}><LocalizedText message={companyMessages["Based on the latest dated filing we found"]} /></span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 min-[901px]:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
        {/* Main column: market first, filings second, facts third */}
        <div className="flex flex-col gap-4 min-w-0">
          <CompanyMarketSections company={company} />
        </div>

        {/* Sticky rail: single source of truth for provenance + market */}
        <aside className="static min-[901px]:sticky min-[901px]:top-20 flex flex-col gap-4">
          <div
            className="bg-card border border-line-light rounded-lg shadow-sm"
            style={{
              padding: '1.1rem',
            }}
          >
            <div style={{ display: 'flex', gap: '.6rem', alignItems: 'flex-start' }}>
              <div className="rounded-[8px] bg-sunken text-primary" style={{ width: 32, height: 32, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <FileText size={16} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: 'var(--type-support)' }}><LocalizedText message={companyMessages["Source evidence"]} /></strong>
                <p className="text-secondary" style={{ margin: '.25rem 0 0', fontSize: 'var(--type-label)', lineHeight: 1.55 }}>
                  {formatNprText(company.note)}
                </p>
                <p className="text-secondary" style={{ margin: '.6rem 0 0', fontSize: 'var(--type-label)' }}><LocalizedText message={companyMessages["Reported by"]} />{' '}<strong className="text-ink">{company.source}</strong>
                </p>
                <a
                  href={company.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary bg-primary-50 rounded-[6px]"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '.3rem',
                    marginTop: '.55rem',
                    fontSize: 'var(--type-label)',
                    fontWeight: 600,
                    padding: '.45rem .65rem',
                  }}
                ><LocalizedText message={companyMessages["View official source"]} />{' '}<ExternalLink size={13} />
                </a>
                <p className="text-tertiary" style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.5 }}><LocalizedText message={companyMessages["Evidence attached from the latest public record. Quarter figures are shown only where the publication provides a usable breakdown; otherwise marked Unavailable."]} /></p>
              </div>
            </div>
          </div>

          <RelatedDatasets query={company.sector} title={`Open data: ${getCompanyCategory(company)}`} />
        </aside>
      </div>

      <CompanyAccountability company={company} />

      {/* Bottom nav */}
      <div className="border-t border-line-light" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem' }}>
        {prev ? (
          <Link href={`/companies/${slugify(prev.name)}`} className="text-secondary" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: 'var(--type-support)', fontWeight: 600 }}>
            <ArrowLeft size={14} /> {prev.name}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/companies/${slugify(next.name)}`} className="text-secondary" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: 'var(--type-support)', fontWeight: 600 }}>
            {next.name} <ArrowRight size={14} />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
    </CompanyMarketProvider>
  )
}
