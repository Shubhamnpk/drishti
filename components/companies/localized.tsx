'use client'

import { useLanguage } from '@/components/language-provider'
import { companyLabel, companyValue, companyDate } from '@/lib/companies/messages'

export function CompanyDisplayText({ text }: { text: string }) {
  const { locale } = useLanguage()
  return <>{companyLabel(text, locale)}</>
}
export function CompanyDisplayValue({ value }: { value: string | number }) {
  const { locale } = useLanguage()
  return <>{companyValue(value, locale)}</>
}
export function CompanyDisplayDate({ value }: { value: string }) {
  const { locale } = useLanguage()
  return <>{companyDate(value, locale)}</>
}
