'use client'

import { NepalStatCards, type NepalStatCardData } from '@/components/nepal-stat-map'
import { useLanguage } from '@/components/language-provider'
import { placeMessage, placeDigits } from '@/lib/place-locale'

/** Keep server data and map metric keys untouched; translate only card display. */
export function LocalizedNepalStatCards({ stats }: { stats: NepalStatCardData[] }) {
  const { locale, t } = useLanguage()
  return <NepalStatCards stats={stats.map(stat => ({
    ...stat,
    label: t(placeMessage(stat.label)),
    value: locale === 'ne' ? placeDigits(t(placeMessage(stat.value)).replace(/ years$/, ' वर्ष'), locale) : stat.value,
    note: stat.note ? (locale === 'ne' ? placeDigits(t(placeMessage(stat.note)).replace(/ metropolitan$/, ' महानगरपालिका'), locale) : stat.note) : stat.note,
  }))} />
}
