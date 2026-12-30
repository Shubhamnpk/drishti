'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LOCALE, LANGUAGE_STORAGE_KEY, isLocale, translate, readSavedLocale, writeSavedLocale, type Locale, type Message, type MessageValues } from '@/lib/i18n'

type LanguageContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (message: Message, values?: MessageValues) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (message, values) => translate(message, DEFAULT_LOCALE, values),
})

function applyLocale(locale: Locale) {
  document.documentElement.lang = locale
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Match the static English HTML on the first client render; hydrate before
  // applying a saved preference. No per-request cookies or dynamic rendering.
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE)

  useEffect(() => {
    let initial = DEFAULT_LOCALE
    try { initial = readSavedLocale(window.localStorage) } catch {}
    setLocaleState(initial)
    applyLocale(initial)

    const sync = (event: StorageEvent) => {
      if (event.key !== LANGUAGE_STORAGE_KEY && event.key !== null) return
      const next = isLocale(event.newValue) ? event.newValue : DEFAULT_LOCALE
      setLocaleState(next)
      applyLocale(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const setLocale = useCallback((next: Locale) => {
    if (!isLocale(next)) return
    setLocaleState(next)
    applyLocale(next)
    try { writeSavedLocale(window.localStorage, next) } catch {}
  }, [])

  const t = useCallback((message: Message, values?: MessageValues) => translate(message, locale, values), [locale])
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

/** Serializable text leaf for static Server Components. */
export function LocalizedText({ message, values }: { message: Message; values?: MessageValues }) {
  const { t } = useLanguage()
  return <>{t(message, values)}</>
}
