import { localizeDigits, type Locale } from '@/lib/i18n'

const MONTHS_NE: Record<string, string> = {
  Jan: 'जन', Feb: 'फेब', Mar: 'मार्च', Apr: 'अप्रि', May: 'मे', Jun: 'जुन',
  Jul: 'जुला', Aug: 'अग', Sep: 'सेप्ट', Oct: 'अक्टो', Nov: 'नोभे', Dec: 'डिसे',
}

/** Gregorian display dates retain the original observation day and time. */
export function localizeFinancialDate(value: string, locale: Locale): string {
  if (locale === 'en') return value
  return localizeDigits(value.replace(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, month => MONTHS_NE[month]), locale)
}
