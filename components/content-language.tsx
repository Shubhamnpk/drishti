'use client'

import { useLanguage } from '@/components/language-provider'
import { translate, localizeDigits, formatLocaleDate, type Locale } from '@/lib/i18n'
import { CONTENT_MESSAGES, type ContentMessageKey } from '@/lib/content-messages'

export function contentLabel(value: string, locale: Locale): string {
  return Object.prototype.hasOwnProperty.call(CONTENT_MESSAGES, value) ? translate(CONTENT_MESSAGES[value as ContentMessageKey], locale) : value
}

export function useContentLanguage() {
  const language = useLanguage()
  return { ...language, contentT: (key: ContentMessageKey) => language.t(CONTENT_MESSAGES[key]), display: (value: string) => contentLabel(value, language.locale) }
}
export function ContentNumber({ value }: { value: number | string }) {
  const { locale } = useLanguage()
  return <>{localizeDigits(value, locale)}</>
}

export function ContentDate({ iso, fallback }: { iso: string; fallback: string }) {
  const { locale } = useLanguage()
  const parsed = new Date(iso)
  return <>{locale === 'ne' && !Number.isNaN(parsed.getTime()) ? formatLocaleDate(parsed, locale, { year: 'numeric', month: 'short', day: 'numeric' }) : fallback}</>
}

export function ContentText({ label }: { label: string }) {
  const { display } = useContentLanguage()
  return <>{display(label)}</>
}

