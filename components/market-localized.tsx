'use client'

import { useLanguage } from '@/components/language-provider'
import { marketNumber } from '@/lib/market-messages'

export function MarketDisplayNumber({ value }: { value: string | number }) {
  const { locale } = useLanguage()
  return <>{marketNumber(value, locale)}</>
}
