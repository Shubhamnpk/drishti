import { LocalizedText } from '@/components/language-provider'
import { companyMessages } from '@/lib/company-messages'
import { CompanyDisplayText, CompanyDisplayValue } from '@/components/company-localized'
import { ExternalLink, Landmark, PieChart, Wallet } from 'lucide-react'
import { companyProfiles } from '@/lib/company-profiles'
import { symbolForCompany } from '@/lib/company-symbols'
import { formatNprText } from '@/lib/currency'
import type { Company } from '@/lib/types'

const colorByKind = { government: '#0d7c5f', public: '#4387d8', other: '#a7b0bd' }

export function CompanyAccountability({ company }: { company: Company }) {
  const profile = companyProfiles[company.name]
  const isFund = company.entityType === 'Statutory public fund'
  const isRegulator = company.entityType === 'Statutory public regulator'
  const declaredGovernmentShare = company.ownership?.match(/(\d+(?:\.\d+)?)%\s*Government of Nepal/i)
  const declaredPercent = declaredGovernmentShare ? Number(declaredGovernmentShare[1]) : null
  const profileGovernmentShare = profile?.ownershipSlices?.find(item => item.kind === 'government')?.percent
  const profileHasPublishedPercentages = /\d+(?:\.\d+)?%/.test(profile?.ownershipContext ?? '')
  const profileMatchesDeclared = declaredPercent != null && profileGovernmentShare != null && Math.abs(declaredPercent - profileGovernmentShare) < 0.01
  const slices = declaredPercent != null && !profileMatchesDeclared
    ? [
      { label: 'Government of Nepal', percent: declaredPercent, kind: 'government' as const },
      ...(declaredPercent < 100 ? [{ label: 'Other shareholders', percent: Number((100 - declaredPercent).toFixed(2)), kind: 'other' as const }] : []),
    ]
    : profile?.ownershipSlices
  const hasCompleteSplit = !!slices?.length
    && (declaredPercent != null || profileHasPublishedPercentages)
    && Math.abs(slices.reduce((sum, item) => sum + item.percent, 0) - 100) < 0.01
  const symbol = symbolForCompany(company.name)
  const stops: string[] = []
  let start = 0
  if (hasCompleteSplit) {
    for (const slice of slices!) {
      const end = start + slice.percent
      stops.push(`${colorByKind[slice.kind]} ${start}% ${end}%`)
      start = end
    }
  }

  return (
    <section className="bg-card border border-line-light rounded-lg shadow-sm p-[clamp(1rem,2vw,1.4rem)] mt-4">
      <p className="m-0 text-accent text-type-caption tracking-[0.16em] font-bold uppercase">
        {company.entityType ? <LocalizedText message={companyMessages["PUBLIC STATUS & FUNDING"]} /> : <LocalizedText message={companyMessages["BUSINESS MODEL & OWNERSHIP"]} />}
      </p>
      <h2 className="font-serif font-medium text-type-title-sm mt-[0.2rem] mb-0">
        {isFund
          ? <LocalizedText message={companyMessages["How the fund works and who it serves"]} />
          : isRegulator
            ? <LocalizedText message={companyMessages["How the regulator is funded and governed"]} />
            : <LocalizedText message={companyMessages["Where the money comes from, and who owns it"]} />}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-[0.8rem] mt-[0.8rem]">
        <article className="bg-sunken rounded-[10px] p-4">
          <div className="flex items-center gap-[0.45rem] text-primary">
            <Wallet size={16} />
            <h3 className="m-0 text-type-support"><LocalizedText message={companyMessages["How it earns"]} /></h3>
          </div>
          <p className="text-secondary text-type-support leading-[1.65] mt-[0.55rem] mb-0">
            {formatNprText(profile?.earnsFrom ?? 'The company’s revenue source has not yet been summarized from a company-specific source.')}
          </p>
          {profile?.earningsCaveat && (
            <p className="text-tertiary text-type-label leading-[1.55] mt-[0.55rem] mb-0">
              {formatNprText(profile.earningsCaveat)}
            </p>
          )}
        </article>
        <article className="bg-sunken rounded-[10px] p-4">
          <div className="flex items-center gap-[0.45rem] text-primary">
            <Landmark size={16} />
            <h3 className="m-0 text-type-support">
              {company.entityType ? <LocalizedText message={companyMessages["Legal status & stewardship"]} /> : <LocalizedText message={companyMessages["Ownership structure"]} />}
            </h3>
          </div>
          <p className="text-secondary text-type-support leading-[1.6] mt-[0.55rem] mb-0">
            {profile?.ownershipContext ?? company.ownership ?? 'Government participation is recorded in the public-enterprise inventory; a verified shareholder split is not attached.'}
          </p>
          {hasCompleteSplit ? (
            <div className="flex gap-4 items-center flex-wrap mt-[0.85rem]">
              <div
                role="img"
                aria-label={`Ownership pie chart: ${slices!.map(s => `${s.label} ${s.percent}%`).join(', ')}`}
                className="w-28 h-28 rounded-full relative shrink-0"
                style={{ background: `conic-gradient(${stops.join(', ')})` }}
              >
                <div className="absolute inset-6 rounded-full bg-sunken" />
              </div>
              <div className="grid gap-[0.42rem]">
                {slices!.map(slice => (
                  <div key={slice.label} className="flex gap-[0.45rem] items-center text-type-label">
                    <span
                      aria-hidden="true"
                      className="w-[9px] h-[9px] rounded-full"
                      style={{ background: colorByKind[slice.kind] }}
                    />
                    <span className="text-secondary">{<CompanyDisplayText text={slice.label} />}</span>
                    <strong className="ml-auto">{<CompanyDisplayValue value={slice.percent} />}%</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-[0.4rem] mt-3 text-type-caption text-tertiary">
              <PieChart size={14} />{' '}<LocalizedText message={companyMessages["Pie chart omitted because the complete shareholder percentages are not verified."]} /></div>
          )}
        </article>
      </div>
      <div className="border-t border-line-light flex gap-[0.6rem] items-center flex-wrap mt-[0.85rem] pt-[0.7rem]">
        <span className="text-tertiary text-type-caption font-bold tracking-[0.06em]"><LocalizedText message={companyMessages["NEPSE CONNECTION"]} /></span>
        {symbol ? (
          <>
            <span className="bg-primary-50 text-primary rounded-[20px] px-[0.55rem] py-1 text-type-caption font-bold"><LocalizedText message={companyMessages["Listed ·"]} />{' '}{symbol}
            </span>
            <a
              href="#market-performance"
              className="text-secondary inline-flex items-center gap-1 text-type-caption font-semibold hover:text-primary"
            ><LocalizedText message={companyMessages["View live market and filings"]} />{' '}<ExternalLink size={12} />
            </a>
          </>
        ) : profile?.nepseContext ? (
          <span className="text-secondary text-type-caption leading-[1.55]">
            {profile.nepseContext}{' '}
            {profile.nepseUrl && (
              <a href={profile.nepseUrl} target="_blank" rel="noreferrer" className="text-primary whitespace-nowrap hover:underline"><LocalizedText message={companyMessages["NEPSE source"]} />{' '}<ExternalLink size={11} className="inline" />
              </a>
            )}{' '}
            {profile.nepseDirectoryUrl && (
              <a
                href={profile.nepseDirectoryUrl}
                target="_blank"
                rel="noreferrer"
                className="text-primary whitespace-nowrap ml-[0.35rem] hover:underline"
              ><LocalizedText message={companyMessages["EPF directory entry"]} />{' '}<ExternalLink size={11} className="inline" />
              </a>
            )}
          </span>
        ) : (
          <span className="text-secondary text-type-caption"><LocalizedText message={companyMessages["No exact NEPSE ticker is currently mapped for this company. No ticker was inferred from similar names."]} /></span>
        )}
      </div>
      <p className="text-tertiary text-type-caption leading-[1.5] mt-[0.55rem] mb-0"><LocalizedText message={companyMessages["Revenue descriptions summarize the enterprise’s main activity; they are not a breakdown of the latest reported revenue. Ownership charts appear only when disclosed shares add to 100%. Check linked evidence and company filings for reporting details."]} /></p>
    </section>
  )
}
