'use client'
import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react'
import { useLanguage } from '@/components/language-provider'
import { politicalMessage } from '@/lib/political-locale'

export function PoliticalSearchInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useLanguage()
  return <input {...props}
    placeholder={props.placeholder ? t(politicalMessage(props.placeholder)) : undefined}
    aria-label={props['aria-label'] ? t(politicalMessage(props['aria-label'])) : undefined}
  />
}

export function PoliticalSelect({ options, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
  options?: readonly { value: string; label: string }[]
}) {
  const { t } = useLanguage()
  return <select {...props} aria-label={props['aria-label'] ? t(politicalMessage(props['aria-label'])) : undefined}>
    {options ? options.map(option => <option key={option.value} value={option.value}>{t(politicalMessage(option.label))}</option>) : children}
  </select>
}
