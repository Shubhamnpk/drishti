'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { useLanguage } from '@/components/language-provider'
import type { Message } from '@/lib/i18n'

type LeaderFilterParam = 'chamber' | 'seat' | 'office' | 'province' | 'party' | 'gender' | 'sort'
export type LeadershipToolbarFilter = {
  param: LeaderFilterParam
  label: Message
  ariaLabel?: Message
  value: string
  defaultValue: string
  options: { value: string; label: Message }[]
}

type FilterValues = Partial<Record<LeaderFilterParam, string>>
type RouteFilter = Pick<LeadershipToolbarFilter, 'param' | 'value' | 'defaultValue'>

/** Match the canonical Leadership links: keep the active tier and filters,
 * omit each filter's own default, and reset pagination for a new search.
 * In particular, chamber=all is not a default and must survive other changes. */
export function leadershipSearchHref(tier: string, query: string, filters: readonly RouteFilter[], values: FilterValues = {}) {
  const params = new URLSearchParams({ tier })
  const valuesByParam = new Map(filters.map(filter => [filter.param, {
    value: values[filter.param] ?? filter.value,
    defaultValue: filter.defaultValue,
  }]))
  for (const key of ['chamber', 'seat', 'office', 'party', 'gender', 'sort', 'q', 'province'] as const) {
    if (key === 'q') {
      if (query.trim()) params.set('q', query.trim())
      continue
    }
    const filter = valuesByParam.get(key)
    if (filter?.value && filter.value !== filter.defaultValue) params.set(key, filter.value)
  }
  return `/leadership?${params.toString()}`
}

function filterValues(filters: readonly LeadershipToolbarFilter[]): FilterValues {
  return Object.fromEntries(filters.map(filter => [filter.param, filter.value]))
}

export function LeadershipSearchToolbar({
  tier, query, placeholder, searchLabel, filters, clearHref, hasFilters,
}: {
  tier: string
  query: string
  placeholder: Message
  searchLabel: Message
  filters: LeadershipToolbarFilter[]
  clearHref: string
  hasFilters: boolean
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [draftQuery, setDraftQuery] = useState(query)
  const [values, setValues] = useState<FilterValues>(() => filterValues(filters))

  // Router navigation, tier tabs and browser back/forward can deliver a new
  // server-rendered result snapshot while this client toolbar stays mounted.
  useEffect(() => {
    setDraftQuery(query)
    setValues(filterValues(filters))
  }, [query, filters, tier])

  function navigate(nextQuery: string, nextValues: FilterValues) {
    router.replace(leadershipSearchHref(tier, nextQuery, filters, nextValues), { scroll: false })
  }

  return (
    <SearchFilterBar
      layout="directory"
      query={draftQuery}
      onQueryChange={setDraftQuery}
      placeholder={t(placeholder)}
      searchLabel={t(searchLabel)}
      onSearch={() => navigate(draftQuery, values)}
      onClearQuery={() => { setDraftQuery(''); navigate('', values) }}
      searchActionLabel={t({ en: 'Search', ne: 'खोज्नुहोस्' })}
      formAction="/leadership"
      formId="leadership-search-form"
      searchName="q"
      hiddenInputs={{ tier }}
      filters={filters.map(filter => ({
        id: `leadership-${filter.param}-select`,
        name: filter.param,
        label: t(filter.label),
        ariaLabel: filter.ariaLabel ? t(filter.ariaLabel) : undefined,
        value: values[filter.param] ?? filter.value,
        options: filter.options.map(option => ({ value: option.value, label: t(option.label) })),
        onChange: value => {
          const next = { ...values, [filter.param]: value }
          setValues(next)
          navigate(draftQuery, next)
        },
      }))}
      trailing={hasFilters && (
        <Link href={clearHref} scroll={false} className="agencies-reset-link">
          {t({ en: 'Clear filters', ne: 'छनोट हटाउनुहोस्' })}
        </Link>
      )}
    />
  )
}
