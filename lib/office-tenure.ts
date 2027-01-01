import { formatLocaleDate, localizeDigits, type Message } from '@/lib/i18n'

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december']
const DAY_MS = 86_400_000

const nepalDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kathmandu', calendar: 'gregory', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit',
})

/** Cabinet and organogram dates are published AD calendar dates, without a time. */
function parseOfficeDate(value: string | null | undefined): Date | null {
  const text = value?.trim() ?? ''
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const named = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(text)
  if (!iso && !named) return null
  const year = Number(iso?.[1] ?? named?.[3])
  const month = iso ? Number(iso[2]) : MONTHS.indexOf(named![2].toLowerCase()) + 1
  const day = Number(iso?.[3] ?? named?.[1])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date
}

function todayInNepal(now: Date): Date | null {
  if (!Number.isFinite(now.getTime())) return null
  const parts = nepalDate.formatToParts(now)
  const part = (type: 'year' | 'month' | 'day') => parts.find(item => item.type === type)?.value
  return parseOfficeDate(part('year') + '-' + part('month') + '-' + part('day'))
}

/** Whole calendar days in Nepal, then completed calendar months and years.
 * Show at least one month from 30 days onward, not a rounded-up year. */
export function officeTenureMessage(since: string | null | undefined, now = new Date()): Message | null {
  const start = parseOfficeDate(since)
  const today = todayInNepal(now)
  if (!start || !today || today < start) return null
  const days = (today.getTime() - start.getTime()) / DAY_MS
  if (days === 0) return { en: 'Less than a day', ne: '\u090f\u0915 \u0926\u093f\u0928\u092d\u0928\u094d\u0926\u093e \u0915\u092e' }
  const part = (amount: number, unit: string, ne: string): Message => ({
    en: amount + ' ' + unit + (amount === 1 ? '' : 's'),
    ne: localizeDigits(amount, 'ne') + ' ' + ne,
  })
  if (days < 30) return part(days, 'day', '\u0926\u093f\u0928')

  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  let months = (year - start.getUTCFullYear()) * 12 + (month - start.getUTCMonth())
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  if (today.getUTCDate() < Math.min(start.getUTCDate(), lastDayOfMonth)) months--
  months = Math.max(1, months)
  if (months < 12) return part(months, 'month', '\u092e\u0939\u093f\u0928\u093e')
  const years = part(Math.floor(months / 12), 'year', '\u0935\u0930\u094d\u0937')
  const rest = months % 12
  if (!rest) return years
  const extra = part(rest, 'month', '\u092e\u0939\u093f\u0928\u093e')
  return { en: years.en + ' ' + extra.en, ne: years.ne + ' ' + extra.ne }
}

export function officeSinceMessage(since: string | null | undefined): Message | null {
  const date = parseOfficeDate(since)
  if (!date) return null
  const options = { day: 'numeric', month: 'long', year: 'numeric' } as const
  return {
    en: 'Since ' + date.getUTCDate() + ' ' + MONTHS[date.getUTCMonth()][0].toUpperCase() + MONTHS[date.getUTCMonth()].slice(1) + ' ' + date.getUTCFullYear(),
    ne: formatLocaleDate(date, 'ne', options) + ' \u0926\u0947\u0916\u093f',
  }
}

export function officeMetaMessage(since: string, now: Date, prefix = ''): Message {
  const start = officeSinceMessage(since)
  const tenure = officeTenureMessage(since, now)
  const join = (locale: 'en' | 'ne') => [prefix, start?.[locale], tenure?.[locale]].filter(Boolean).join(' \u00b7 ')
  return { en: join('en'), ne: join('ne') }
}
