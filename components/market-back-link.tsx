'use client'

import { LocalizedText, useLanguage } from '@/components/language-provider'
import { marketMessages, marketLabel } from '@/lib/market-messages'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

/** Common market breadcrumb link used across quote, sector and fund pages. */
export function MarketBackLink() {
  const { locale: uiLocale } = useLanguage()
  return (
    <Link href="/market" aria-label={marketLabel("Back to market", uiLocale)} style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: 'inherit', textDecoration: 'none' }}><ArrowLeft size={14} />{' '}<LocalizedText message={marketMessages["Market"]} /></Link>
  )
}
