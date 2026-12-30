'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/components/language-provider'
import { politicalMessage } from '@/lib/political-locale'

export type FilterOption = { value: string; label: string }

/**
 * One instant dropdown for /leadership sub-filters. Federal uses it for the
 * chamber (House of Representatives is the default, so it is the option with
 * no param in the URL), provincial for seat type, local for office group.
 * Changing it keeps the other filters and starts back at page 1.
 */
export function LeaderFilterSelect({
  label,
  param,
  value,
  options,
  preserve,
  defaultValue,
}: {
  label: string
  param: string
  value: string
  options: FilterOption[]
  /** Other active params to carry over, e.g. q, province, party, sort. */
  preserve: Record<string, string>
  /** Option that omits the param from the URL. */
  defaultValue: string
}) {
  const router = useRouter()
  const {t} = useLanguage()

  return (
    <label className="leader-chambers">
      <span>{t(politicalMessage(label))}</span>
      <select
        className="leader-chamber-select"
        aria-label={t(politicalMessage(label))}
        value={value}
        onChange={event => {
          const next = event.target.value
          const params = new URLSearchParams(preserve)
          if (next !== defaultValue) params.set(param, next)
          router.replace(`/leadership?${params.toString()}`, { scroll: false })
        }}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {t(politicalMessage(option.label))}
          </option>
        ))}
      </select>
    </label>
  )
}
