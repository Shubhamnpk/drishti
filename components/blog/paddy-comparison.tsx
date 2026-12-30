'use client'

import { formatLocaleNumber, localizeDigits, type Locale } from '@/lib/i18n'
import { districtNameNe } from '@/lib/place-names-ne'
import { useContentLanguage } from '@/components/content-language'
import { useState } from 'react'

type Series = Record<string, Record<string, number | null>>
const numberFormat = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 2 })

function formatValue(value: number | null | undefined, locale: Locale) {
  return value == null ? (locale === 'ne' ? 'प्रतिवेदित छैन' : 'Not reported') : locale === 'ne' ? formatLocaleNumber(value, locale, { maximumFractionDigits: 2 }) : numberFormat.format(value)
}

function districtLabel(district: string, locale: Locale) {
  return locale === 'ne' ? districtNameNe(district) ?? district : district === 'Chitawan' ? 'Chitwan' : district
}

export function PaddyComparison({ production, yieldPerHectare }: { production: Series; yieldPerHectare: Series }) {
  const { contentT, locale } = useContentLanguage()
  const years = [...new Set([...Object.keys(production), ...Object.keys(yieldPerHectare)])].sort().reverse()
  const [year, setYear] = useState(years[0])
  const [first, setFirst] = useState('Chitawan')
  const [second, setSecond] = useState('Bhaktapur')
  const districts = [...new Set(years.flatMap(key => [
    ...Object.keys(production[key] ?? {}),
    ...Object.keys(yieldPerHectare[key] ?? {}),
  ]))].sort()
  const selectClass = 'w-full rounded-lg border border-border bg-bg px-2.5 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-accent'
  const harvested = production[year]
  const yields = yieldPerHectare[year]

  return (
    <section id="compare-paddy" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-bg-elevated p-4 sm:p-6" aria-labelledby="compare-paddy-title">
      <h2 id="compare-paddy-title" className="font-[family-name:var(--font-editorial-serif)] text-2xl font-medium text-text">{contentT("Compare paddy across districts")}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold text-text-secondary">
          {contentT("Fiscal year (BS)")}
          <select className={selectClass} value={year} onChange={event => setYear(event.target.value)}>
            {years.map(value => <option key={value} value={value}>{localizeDigits(value, locale)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-text-secondary">
          {contentT("First district")}
          <select className={selectClass} value={first} onChange={event => setFirst(event.target.value)}>
            {districts.map(value => <option key={value} value={value}>{districtLabel(value, locale)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-text-secondary">
          {contentT("Second district")}
          <select className={selectClass} value={second} onChange={event => setSecond(event.target.value)}>
            {districts.map(value => <option key={value} value={value}>{districtLabel(value, locale)}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 overflow-x-auto" aria-live="polite">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">{contentT("Paddy production and yield for fiscal year")} {localizeDigits(year, locale)}</caption>
          <thead className="border-b border-border text-text-secondary">
            <tr>
              <th scope="col" className="py-2 pr-2">{contentT("District")}</th>
              <th scope="col" className="px-2 py-2">{contentT("Production (t)")}</th>
              <th scope="col" className="py-2 pl-2">{contentT("Yield (t/ha)")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light text-text">
            {[...new Set([first, second])].map(district => (
              <tr key={district}>
                <th scope="row" className="py-2 pr-2 font-semibold">{districtLabel(district, locale)}</th>
                <td className="px-2 py-2">{formatValue(harvested?.[district], locale)}</td>
                <td className="py-2 pl-2">{formatValue(yields?.[district], locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-text-secondary">
        {contentT("Data comes from the Ministry of Agriculture and Livestock Development district tables used in the Atlas. Historical coverage and district names follow those tables.")}
      </p>
    </section>
  )
}
