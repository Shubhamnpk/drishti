import { LocalizedText } from '@/components/language-provider'
import { companyMessages } from '@/lib/companies/messages'
import { CompanyDisplayText, CompanyDisplayValue } from '@/components/companies/localized'
import { ExternalLink, Landmark, PieChart, Wallet } from 'lucide-react'
import { companyProfiles } from '@/lib/companies/profiles'
import { OwnershipEvidence } from '@/components/companies/ownership-evidence'
import { OwnershipChart } from '@/components/companies/ownership-chart'
import { symbolForCompany } from '@/lib/companies/symbols'
import { CompanyMarketLink } from '@/components/companies/market'
import { formatNprText } from '@/lib/currency'
import type { Company } from '@/lib/types'

const colorByKind = { government: '#0d7c5f', public: '#4387d8', other: '#a7b0bd' }

export function CompanyAccountability({ company }: { company: Company }) {
  const profile = companyProfiles[company.name]
  // Use explicitly sourced share records; never infer an undocumented remainder.
  const slices = profile?.ownershipSourceUrl ? profile.ownershipSlices : undefined
  const hasCompleteSplit = !!slices?.length
    && Math.abs(slices.reduce((sum, item) => sum + item.percent, 0) - 100) < 1e-6
  const symbol = symbolForCompany(company.name)
  return (
    <section className="bg-card border border-line-light rounded-lg shadow-sm p-[clamp(1rem,2vw,1.4rem)] mt-4">
      <p className="m-0 text-accent text-type-caption tracking-[0.16em] font-bold uppercase">
        {company.entityType ? <LocalizedText message={companyMessages["PUBLIC STATUS & FUNDING"]} /> : <LocalizedText message={companyMessages["BUSINESS MODEL & OWNERSHIP"]} />}
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-[0.8rem] mt-[0.8rem]">
        <article className="min-w-0 bg-sunken rounded-[10px] p-4 [overflow-wrap:anywhere]">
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
        <article className="min-w-0 bg-sunken rounded-[10px] p-4 [overflow-wrap:anywhere]">
          <div className="flex items-center gap-[0.45rem] text-primary">
            <Landmark size={16} />
            <h3 className="m-0 text-type-support">
              {company.entityType ? <LocalizedText message={companyMessages["Legal status & stewardship"]} /> : <LocalizedText message={companyMessages["Ownership structure"]} />}
            </h3>
          </div>
          <p className="text-secondary text-type-support leading-[1.6] mt-[0.55rem] mb-0">
            {profile?.ownershipContext ?? company.ownership ?? 'Government participation is recorded in the public-enterprise inventory; a verified shareholder split is not attached.'}
          </p>
          <OwnershipEvidence profile={profile} statutory={!!company.entityType} />
          {hasCompleteSplit && profile?.ownershipAsOf && profile.ownershipSource && profile.ownershipSourceUrl ? <OwnershipChart companyName={company.name} slices={slices!} asOf={profile.ownershipAsOf} sourceName={profile.ownershipSource} sourceUrl={profile.ownershipSourceUrl} /> : !!slices?.length && (
            <div className="flex min-w-0 gap-4 items-center flex-wrap mt-[0.85rem]">
              <div className="grid min-w-0 flex-1 gap-[0.42rem]">
                {slices.map(slice => (
                  <div key={slice.label} className="flex min-w-0 gap-[0.45rem] items-center text-type-label">
                    <span
                      aria-hidden="true"
                      className="w-[9px] h-[9px] shrink-0 rounded-full"
                      style={{ background: colorByKind[slice.kind] }}
                    />
                    <span className="min-w-0 text-secondary">{<CompanyDisplayText text={slice.label} />}</span>
                    <strong className="ml-auto shrink-0">{<CompanyDisplayValue value={slice.percent} />}%</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!hasCompleteSplit && (
            <div className="flex items-start gap-[0.4rem] mt-3 text-type-caption text-tertiary">
              <PieChart size={14} className="shrink-0" aria-hidden="true" />
              <LocalizedText message={companyMessages[slices?.length ? "Reported shares do not total exactly 100%; pie chart omitted." : "Pie chart omitted because the complete shareholder percentages are not verified."]} />
            </div>
          )}
        </article>
      </div>
      <div className="border-t border-line-light flex gap-[0.6rem] items-center flex-wrap mt-[0.85rem] pt-[0.7rem]">
        <span className="text-tertiary text-type-caption font-bold tracking-[0.06em]"><LocalizedText message={companyMessages["NEPSE CONNECTION"]} /></span>
        {symbol ? (
          <>
            <span className="bg-primary-50 text-primary rounded-[20px] px-[0.55rem] py-1 text-type-caption font-bold"><LocalizedText message={companyMessages["Listed ·"]} />{' '}{symbol}
            </span>
            <CompanyMarketLink />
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
