'use client'

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LOCALE, LANGUAGE_STORAGE_KEY, LANGUAGE_PREFERENCE_ATTRIBUTE, isLocale, translate, readSavedLocale, writeSavedLocale, type Locale, type Message, type MessageValues } from '@/lib/i18n'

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

function recordPreference(locale: Locale) {
  document.documentElement.setAttribute(LANGUAGE_PREFERENCE_ATTRIBUTE, locale)
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Match static English HTML when hydrating. Apply the saved preference in a
  // layout effect so the first hydrated paint uses the selected language.
  // If JS is delayed, the original readable English HTML remains visible.
  // No per-request cookies or dynamic rendering.
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE)

  useLayoutEffect(() => {
    const early = document.documentElement.getAttribute(LANGUAGE_PREFERENCE_ATTRIBUTE)
    let initial = isLocale(early) ? early : DEFAULT_LOCALE
    // Re-read so changes from another tab between head parsing and hydration
    // win over the early snapshot. If storage is inaccessible, keep the
    // already validated bootstrap value (or English if none is available).
    try { initial = readSavedLocale(window.localStorage, initial) } catch {}
    setLocaleState(initial)
    recordPreference(initial)

    const sync = (event: StorageEvent) => {
      if (event.key !== LANGUAGE_STORAGE_KEY && event.key !== null) return
      const next = isLocale(event.newValue) ? event.newValue : DEFAULT_LOCALE
      setLocaleState(next)
      recordPreference(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Only label the document with the language of the committed React text,
  // rather than relabeling still-English HTML before the update.
  useLayoutEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    if (!isLocale(next)) return
    setLocaleState(next)
    recordPreference(next)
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
