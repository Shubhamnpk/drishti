export type Locale = 'en' | 'ne'
export type Message = { readonly en: string; readonly ne: string }
export type MessageValues = Record<string, string | number>

export const DEFAULT_LOCALE: Locale = 'en'
export const LANGUAGE_STORAGE_KEY = 'drishti:language:v1'
export const LANGUAGE_PREFERENCE_ATTRIBUTE = 'data-language-preference'

// Run inline in the document head, independent of the application bundle. This
// records the validated preference only: the server's visible text is English
// until React hydrates, so changing the document's lang here would be incorrect.
export const LANGUAGE_BOOTSTRAP_SCRIPT =
  `(function(){var l=${JSON.stringify(DEFAULT_LOCALE)};try{var s=localStorage.getItem(${JSON.stringify(LANGUAGE_STORAGE_KEY)});if(s==='en'||s==='ne')l=s}catch(e){}document.documentElement.setAttribute(${JSON.stringify(LANGUAGE_PREFERENCE_ATTRIBUTE)},l)})()`

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'ne'
}

export function readSavedLocale(storage: Pick<Storage, 'getItem'> | undefined, onError: Locale = DEFAULT_LOCALE): Locale {
  try {
    const saved = storage?.getItem(LANGUAGE_STORAGE_KEY)
    return isLocale(saved) ? saved : DEFAULT_LOCALE
  } catch { return onError }
}

export function writeSavedLocale(storage: Pick<Storage, 'setItem'> | undefined, locale: Locale): void {
  try { storage?.setItem(LANGUAGE_STORAGE_KEY, locale) } catch {}
}

/** English is a deliberate fallback; never machine-translate official records. */
export function translate(message: Message, locale: Locale, values?: MessageValues): string {
  const template = message[locale] || message.en
  if (!values) return template
  return template.replace(/\{([\w]+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match)
}

const NEPALI_DIGITS = '०१२३४५६७८९'

export function normalizeNepaliDigits(value: string): string {
  return value.replace(/[०-९]/g, digit => String(NEPALI_DIGITS.indexOf(digit)))
}

/** For display only. Coordinate parsing, URLs and API inputs remain normalized. */
export function localizeDigits(value: string | number, locale: Locale): string {
  return locale === 'ne' ? String(value).replace(/[0-9]/g, digit => NEPALI_DIGITS[Number(digit)]) : String(value)
}

export function intlLocale(locale: Locale): string {
  return locale === 'ne' ? 'ne-NP-u-nu-deva' : 'en-NP'
}

export function formatLocaleNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions): string {
  const formatter = new Intl.NumberFormat(intlLocale(locale), options)
  // Some Chromium distributions provide reduced ICU data. Explicitly apply
  // Nepali digits even if the browser falls back to a Latin-number locale.
  const fallback = locale === 'ne' && !formatter.resolvedOptions().locale.startsWith('ne')
    ? new Intl.NumberFormat('en-IN', options) : formatter
  return localizeDigits(fallback.format(value), locale)
}

export function formatLocaleDate(value: Date | number, locale: Locale, options?: Intl.DateTimeFormatOptions): string {
  const formatter = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: 'Asia/Kathmandu',
    calendar: 'gregory',
    ...options,
  })
  if (locale === 'en') return formatter.format(value)
  // Gregorian month/weekday names remain readable in builds without Nepali
  // ICU data. Explicit digit substitution also covers partial ICU support.
  const months: Record<string, string> = {
    jan: 'जनवरी', january: 'जनवरी', feb: 'फेब्रुअरी', february: 'फेब्रुअरी',
    mar: 'मार्च', march: 'मार्च', apr: 'अप्रिल', april: 'अप्रिल',
    may: 'मे', jun: 'जुन', june: 'जुन', jul: 'जुलाई', july: 'जुलाई',
    aug: 'अगस्ट', august: 'अगस्ट', sep: 'सेप्टेम्बर', sept: 'सेप्टेम्बर', september: 'सेप्टेम्बर',
    oct: 'अक्टोबर', october: 'अक्टोबर', nov: 'नोभेम्बर', november: 'नोभेम्बर',
    dec: 'डिसेम्बर', december: 'डिसेम्बर',
  }
  const weekdays: Record<string, string> = {
    sun: 'आइतबार', sunday: 'आइतबार', mon: 'सोमबार', monday: 'सोमबार',
    tue: 'मङ्गलबार', tuesday: 'मङ्गलबार', wed: 'बुधबार', wednesday: 'बुधबार',
    thu: 'बिहीबार', thursday: 'बिहीबार', fri: 'शुक्रबार', friday: 'शुक्रबार',
    sat: 'शनिबार', saturday: 'शनिबार',
  }
  const gregorian = formatter.resolvedOptions().calendar === 'gregory'
  const localized = formatter.formatToParts(value).map(part => {
    const key = part.value.toLowerCase()
    if (gregorian && part.type === 'month') return months[key] ?? part.value
    if (part.type === 'weekday') return weekdays[key] ?? part.value
    if (part.type === 'dayPeriod') return key === 'am' ? 'पूर्वाह्न' : key === 'pm' ? 'अपराह्न' : part.value
    return part.value
  }).join('')
  return localizeDigits(localized, locale)
}
