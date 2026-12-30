'use client'

import { useLanguage } from '@/components/language-provider'
import { translate, type Locale } from '@/lib/i18n'
import { MAP_MESSAGES, type MapMessageKey } from './map-messages'

export function mapLabel(text: string, locale: Locale): string {
  if (Object.prototype.hasOwnProperty.call(MAP_MESSAGES, text)) return translate(MAP_MESSAGES[text as MapMessageKey], locale)
  return locale === 'ne' && text.includes(' · ') ? text.split(' · ').map(part => mapLabel(part, locale)).join(' · ') : text
}

export function useMapLanguage() {
  const language = useLanguage()
  return { ...language, mapDisplay: (label: string) => mapLabel(label, language.locale), mapT: (label: MapMessageKey) => language.t(MAP_MESSAGES[label]) }
}

export function MapText({ label }: { label: MapMessageKey }) {
  const { mapT } = useMapLanguage()
  return <>{mapT(label)}</>
}
