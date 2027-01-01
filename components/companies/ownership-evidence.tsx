import { ExternalLink } from 'lucide-react'
import { LocalizedText } from '@/components/language-provider'
import { CompanyDisplayValue } from '@/components/companies/localized'
import { companyMessages } from '@/lib/companies/messages'
import type { CompanyProfile } from '@/lib/types'

/** Ownership dates describe their own evidence, never the latest profit/revenue year. */
export function OwnershipEvidence({ profile, statutory = false }: { profile?: CompanyProfile; statutory?: boolean }) {
  return (
    <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-type-caption text-tertiary [overflow-wrap:anywhere]">
      {profile?.ownershipAsOf ? (
        <span><LocalizedText message={companyMessages[statutory ? "Status evidence as of" : "Ownership as of"]} />{' '}<strong className="font-semibold text-secondary"><CompanyDisplayValue value={profile.ownershipAsOf} /></strong></span>
      ) : (
        <span><LocalizedText message={companyMessages["Year not disclosed"]} /></span>
      )}
      {profile?.ownershipSourceUrl && (
        <a href={profile.ownershipSourceUrl} target="_blank" rel="noreferrer" title={profile.ownershipSource}
          className="inline-flex min-w-0 max-w-full items-center gap-1 font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          <LocalizedText message={companyMessages[statutory ? "Status source" : "Ownership source"]} />
          <ExternalLink size={11} className="shrink-0" aria-hidden="true" />
        </a>
      )}
    </div>
  )
}
