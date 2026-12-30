'use client'

import { Search, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLanguage } from '@/components/language-provider'

export type SearchFilterOption = { value: string; label: string }
export type SearchFilter = {
  id: string
  name?: string
  label: string
  ariaLabel?: string
  value: string
  options: SearchFilterOption[]
  onChange: (value: string) => void
}

type Props = {
  query: string
  onQueryChange: (value: string) => void
  placeholder: string
  filters: SearchFilter[]
  hasActiveFilters?: boolean
  onClear?: () => void
  trailing?: ReactNode
  className?: string
  /** Directory layout: full-width search above the Agencies inline selects. */
  layout?: 'default' | 'directory'
  searchLabel?: string
  /** Optional explicit submit for a remote search; omit for instant filtering. */
  onSearch?: () => void
  onClearQuery?: () => void
  searchActionLabel?: string
  busy?: boolean
  /** Optional native GET fallback for server-driven directory filters. */
  formAction?: string
  formId?: string
  searchName?: string
  hiddenInputs?: Readonly<Record<string, string>>
}

/** Shared, always-visible search and select filters for directory pages. */
export function SearchFilterBar({ query, onQueryChange, placeholder, filters, hasActiveFilters = false, onClear, trailing, className = '', layout = 'default', searchLabel, onSearch, onClearQuery, searchActionLabel, busy = false, formAction, formId, searchName, hiddenInputs }: Props) {
  const { t } = useLanguage()

  if (layout === 'directory') {
    // Use the original Agencies search row and inline-select presentation.
    // Remote and instant searches differ only by submit semantics, not style.
    const searchRow = (
      <>
        <Search size={17} aria-hidden="true" className="shrink-0" />
        <input
          aria-label={searchLabel ?? placeholder}
          name={searchName}
          placeholder={placeholder}
          value={query}
          onChange={event => onQueryChange(event.target.value)}
        />
        {query && (
          <button type="button" className="agencies-search-clear shrink-0" aria-label={t({ en: 'Clear search', ne: 'खोजी हटाउनुहोस्' })} onClick={onClearQuery ?? (() => onQueryChange(''))}>
            <X size={14} />
          </button>
        )}
        {onSearch && (
          <button type="submit" disabled={busy} className="shrink-0 cursor-pointer rounded-[8px] bg-accent px-3 py-2 text-type-label font-semibold text-white disabled:cursor-wait disabled:opacity-60">
            {searchActionLabel ?? t({ en: 'Search', ne: 'खोज्नुहोस्' })}
          </button>
        )}
      </>
    )
    return (
      <section className={`[border:1px_solid_var(--border-light)] rounded-[16px] bg-elevated [box-shadow:var(--shadow-sm)] mb-[1.15rem] overflow-hidden ${className}`.trim()} aria-label={t({ en: 'Search and filter', ne: 'खोजी र फिल्टर' })}>
        {onSearch
          ? <form className="agencies-search-bar" id={formId} action={formAction} method={formAction ? 'get' : undefined} onSubmit={event => { event.preventDefault(); onSearch() }}>
              {hiddenInputs && Object.entries(hiddenInputs).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
              {searchRow}
            </form>
          : <div className="agencies-search-bar">{searchRow}</div>}
        {(filters.length > 0 || trailing || (hasActiveFilters && onClear)) && (
          <div className="flex flex-wrap items-center [gap:.5rem_.85rem] [padding:.62rem_1.05rem] [border-top:1px_solid_var(--border-light)] [background:color-mix(in_srgb,_var(--bg-sunken)_55%,_var(--bg-elevated))]">
            {filters.map(filter => (
              <div className="agencies-inline-select max-w-full" key={filter.id}>
                <label htmlFor={filter.id}>{filter.label}</label>
                <select id={filter.id} name={filter.name} form={formId} aria-label={filter.ariaLabel} className="min-w-0 flex-1" value={filter.value} onChange={event => filter.onChange(event.target.value)}>
                  {filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            ))}
            {trailing}
            {hasActiveFilters && onClear && <button className="agencies-reset-link" type="button" onClick={onClear}>{t({ en: 'Clear filters', ne: 'फिल्टर हटाउनुहोस्' })} <X size={14} /></button>}
          </div>
        )}
      </section>
    )
  }

  return (
    <div className={`search-filter-bar ${className}`.trim()}>
      <label className="search-filter-input">
        <Search size={17} aria-hidden="true" />
        <input aria-label={placeholder} placeholder={placeholder} value={query} onChange={event => onQueryChange(event.target.value)} />
        {query && <button type="button" aria-label={t({ en: 'Clear search text', ne: 'खोजी पाठ हटाउनुहोस्' })} onClick={() => onQueryChange('')}><X size={15} /></button>}
      </label>
      {filters.map(filter => (
        <label className="search-filter-select" key={filter.id}>
          <span>{filter.label}</span>
          <select aria-label={filter.label} value={filter.value} onChange={event => filter.onChange(event.target.value)}>
            {filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      ))}
      {trailing}
      {hasActiveFilters && onClear && <button className="search-filter-clear" type="button" onClick={onClear}>{t({ en: 'Clear filters', ne: 'फिल्टर हटाउनुहोस्' })} <X size={14} /></button>}
    </div>
  )
}
