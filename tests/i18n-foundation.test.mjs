import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { runInNewContext } from 'node:vm'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  DEFAULT_LOCALE, LANGUAGE_STORAGE_KEY, LANGUAGE_PREFERENCE_ATTRIBUTE, LANGUAGE_BOOTSTRAP_SCRIPT, formatLocaleDate, formatLocaleNumber,
  isLocale, localizeDigits, normalizeNepaliDigits, readSavedLocale, translate, writeSavedLocale,
} from '../lib/i18n'
import { LanguageProvider, LocalizedText } from '../components/language-provider'
import { LanguageSwitcher } from '../components/language-switcher'
import { shellMessages } from '../lib/i18n-shell'
import { homeMessages } from '../lib/i18n-home'

describe('static and persistent bilingual foundation', () => {
  test('English and Nepali are the only accepted language codes', () => {
    expect(DEFAULT_LOCALE).toBe('en')
    expect(isLocale('en')).toBe(true)
    expect(isLocale('ne')).toBe(true)
    expect(isLocale('np')).toBe(false)
    expect(isLocale(null)).toBe(false)
  })

  test('typed messages interpolate all requested fields and safely fall back in English', () => {
    const message = { en: '{count} projects in {place}', ne: '{place}मा {count} आयोजना' }
    expect(translate(message, 'en', { count: 7, place: 'Nepal' })).toBe('7 projects in Nepal')
    expect(translate(message, 'ne', { count: '७', place: 'नेपाल' })).toBe('नेपालमा ७ आयोजना')
    expect(translate({ en: 'Official name', ne: '' }, 'ne')).toBe('Official name')
    expect(translate(message, 'en', { count: 0 })).toBe('0 projects in {place}')
  })

  test('language preference persists across reloads with a safe default on invalid or blocked storage', () => {
    const store = new Map()
    const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
    expect(readSavedLocale(storage)).toBe('en')
    writeSavedLocale(storage, 'ne')
    expect(store.get(LANGUAGE_STORAGE_KEY)).toBe('ne')
    expect(readSavedLocale(storage)).toBe('ne')
    store.set(LANGUAGE_STORAGE_KEY, 'invalid')
    expect(readSavedLocale(storage)).toBe('en')
    expect(readSavedLocale({ getItem: () => { throw Error('denied') } })).toBe('en')
    expect(() => writeSavedLocale({ setItem: () => { throw Error('denied') } }, 'ne')).not.toThrow()
    expect(readSavedLocale({ getItem: () => { throw Error('denied') } }, 'ne')).toBe('ne')
    expect(readSavedLocale({ getItem: () => 'invalid' }, 'ne')).toBe('en')
  })

  test('early head script captures only a validated preference without relabeling English HTML', () => {
    function bootstrap(saved) {
      const attrs = new Map([['lang', 'en']])
      const root = { lang: 'en', setAttribute: (name, value) => attrs.set(name, value) }
      const context = { document: { documentElement: root } }
      Object.defineProperty(context, 'localStorage', {
        get() {
          if (saved instanceof Error) throw saved
          return { getItem: key => key === LANGUAGE_STORAGE_KEY ? saved : null }
        },
      })

      runInNewContext(LANGUAGE_BOOTSTRAP_SCRIPT, context)

      expect(root.lang).toBe('en')
      expect(attrs.get('lang')).toBe('en')
      return attrs.get(LANGUAGE_PREFERENCE_ATTRIBUTE)
    }

    expect(bootstrap('ne')).toBe('ne')
    expect(bootstrap('en')).toBe('en')
    expect(bootstrap(null)).toBe('en')
    expect(bootstrap('invalid')).toBe('en')
    expect(bootstrap(new Error('denied'))).toBe('en')
  })

  test('SSR generates matching English content without browser preference or script access', () => {
    const html = renderToStaticMarkup(createElement(LanguageProvider, {},
      createElement('div', {}, createElement(LocalizedText, { message: { en: 'Search Nepal', ne: 'नेपाल खोज्नुहोस्' } }), createElement(LanguageSwitcher))))
    expect(html).toContain('Search Nepal')
    expect(html).toContain('aria-label="Switch to Nepali"')
    expect(html).toContain('lang="ne"')
    expect(html).not.toContain('नेपाल खोज्नुहोस्')
  })

  test('Nepali digits normalize exact ASCII coordinate and numeric inputs', () => {
    expect(normalizeNepaliDigits('२७.७१७२, ८५.३२४०')).toBe('27.7172, 85.3240')
    expect(normalizeNepaliDigits('Ward ३ · NH१७')).toBe('Ward 3 · NH17')
    expect(localizeDigits('-1,23,456.78%', 'ne')).toBe('-१,२३,४५६.७८%')
    expect(localizeDigits('12.5', 'en')).toBe('12.5')
    expect(normalizeNepaliDigits(formatLocaleNumber(123456, 'ne', { useGrouping: false }))).toBe('123456')
    expect(formatLocaleNumber(123456, 'ne')).toMatch(/[०-९]/)
    expect(formatLocaleDate(new Date('2026-12-29T23:00:00Z'), 'en', { day: 'numeric' })).toBe('30')
    expect(formatLocaleDate(new Date('2026-12-29T23:00:00Z'), 'ne', { day: 'numeric' })).toBe('३०')
  })

  test('shell and homepage dictionaries have the same substitution fields in both languages', () => {
    const fields = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    for (const dictionary of [shellMessages, homeMessages]) {
      for (const [key, message] of Object.entries(dictionary)) {
        expect(message.en).toBe(key)
        expect(message.ne.trim()).not.toBe('')
        expect(fields(message.ne)).toEqual(fields(message.en))
      }
    }
  })
})
