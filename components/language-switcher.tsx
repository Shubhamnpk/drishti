'use client'

import { useLanguage } from '@/components/language-provider'

/** A compact language toggle shared by the global shell and full-screen maps. */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale } = useLanguage()
  const target = locale === 'en' ? 'ne' : 'en'
  const label = locale === 'en' ? 'Switch to Nepali' : 'अङ्ग्रेजीमा बदल्नुहोस्'
  return (
    <button
      type="button"
      onClick={() => setLocale(target)}
      aria-label={label}
      title={label}
      className={`inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-[8px] px-[.5rem] text-type-support font-semibold text-text-secondary hover:bg-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      <span lang={target}>{target === 'ne' ? 'नेपाली' : 'EN'}</span>
    </button>
  )
}
