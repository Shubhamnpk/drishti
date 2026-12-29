export const JUDICIARY_SOURCES = {
  courts: 'https://supremecourt.gov.np/web/',
  annualIndex: 'https://supremecourt.gov.np/web/yearlyreps',
  annualReport: 'https://supremecourt.gov.np/web/assets/downloads/annual/barsik-pratibedan-208182.pdf#page=17',
  daily: 'https://supremecourt.gov.np/weekly_dainik/report/daily_court_report',
  causeList: 'https://supremecourt.gov.np/lic/sys.php?d=reports&f=daily_public',
  precedents: 'https://nkp.gov.np/',
  fullJudgments: 'https://supremecourt.gov.np/cp/',
  council: 'https://www.jcs.gov.np/',
  councilBulletin: 'https://www.jcs.gov.np/content/140/justice-council-bulletin--2083/',
  councilDecision: 'https://www.jcs.gov.np/content/131/nirnaya-20830620/',
} as const

export const JUDICIARY_FISCAL_PERIOD = { bs: '2081/82', ad: '2024/25', reportPage: 17, scope: 'Cases and writs only' } as const

/** Official annual report (PDF page 17, tables 1.1–1.3), cases + writs rows only.
 * Do not combine with the report's wider totals including miscellaneous petitions. */
export const JUDICIARY_ANNUAL = [
  { id: 'supreme', label: 'Supreme Court', opening: 25481, filed: 13866, disposed: 15561, pending: 23786, publishedDisposalShare: 39.55 },
  { id: 'high', label: 'High Courts', opening: 24329, filed: 43003, disposed: 46426, pending: 20906, publishedDisposalShare: 68.95 },
  { id: 'district', label: 'District Courts', opening: 109763, filed: 154947, disposed: 164171, pending: 100539, publishedDisposalShare: 62.02 },
] as const

export type JudiciaryAnnualRow = {
  id: 'supreme' | 'high' | 'district'
  label: string
  opening: number
  filed: number
  disposed: number
  pending: number
  publishedDisposalShare: number
}
export type JudiciaryAnnualPeriod = {
  bs: string
  ad: string
  sourceUrl: string
  reportPage: number
  reportEndPage?: number
  rows: readonly JudiciaryAnnualRow[]
}
export const JUDICIARY_LATEST: JudiciaryAnnualPeriod = {
  bs: JUDICIARY_FISCAL_PERIOD.bs,
  ad: JUDICIARY_FISCAL_PERIOD.ad,
  sourceUrl: JUDICIARY_SOURCES.annualReport,
  reportPage: JUDICIARY_FISCAL_PERIOD.reportPage,
  rows: JUDICIARY_ANNUAL,
}

/** Totals across court-level proceedings, not unique disputes or people.
 * Do not average tier percentages; derive from summed denominators. */
export function summarizeCourtRows(rows: readonly JudiciaryAnnualRow[]) {
  const totals = rows.reduce((sum, row) => ({
    opening: sum.opening + row.opening, filed: sum.filed + row.filed,
    disposed: sum.disposed + row.disposed, pending: sum.pending + row.pending,
  }), { opening: 0, filed: 0, disposed: 0, pending: 0 })
  return { ...totals, ...caseMetrics(totals) }
}
/** Compare adjacent documented fiscal years only. A report may reclassify or
 * correct carry-over counts; display the published discontinuity, never adjust it. */
export function annualCarryoverDifferences(periods: readonly JudiciaryAnnualPeriod[]) {
  const sorted = [...periods].sort((a, b) => a.bs.localeCompare(b.bs))
  return sorted.slice(1).flatMap((current, index) => {
    const previous = sorted[index]
    if (Number(current.bs.slice(0, 4)) - Number(previous.bs.slice(0, 4)) !== 1) return []
    return current.rows.flatMap(row => {
      const prior = previous.rows.find(item => item.id === row.id)
      return prior && prior.pending !== row.opening ? [{ tier: row.label, previousPeriod: previous.bs, currentPeriod: current.bs, pending: prior.pending, opening: row.opening }] : []
    })
  })
}
export function caseMetrics(row: { opening: number; filed: number; disposed: number; pending: number }) {
  const workload = row.opening + row.filed
  return {
    workload,
    backlogChange: row.pending - row.opening,
    reconciles: workload - row.disposed === row.pending,
    clearanceRate: row.filed > 0 ? row.disposed / row.filed * 100 : null,
    disposalShare: workload > 0 ? row.disposed / workload * 100 : null,
  }
}

export type DailyCourtRow = {
  court: string
  scheduled: number | null
  judgments: number | null
  orders: number | null
  postponed: number | null
  unreported: number | null
  /** Difference from displayed categories, never silently imputed. */
  difference: number | null
}
export type DailyCourtReport = { reportDateBs: string; rows: DailyCourtRow[]; skippedRows: number }
export type DailyCourtResult =
  | { status: 'available' | 'stale'; checkedAt: string; capturedAt: string; report: DailyCourtReport }
  | { status: 'unavailable'; checkedAt: string }

/** Sum reported fields independently; omitted values remain unknown, never zero. */
export function summarizeDailyCourtRows(rows: readonly DailyCourtRow[]) {
  const keys = ['scheduled', 'judgments', 'orders', 'postponed', 'unreported'] as const
  const fields = Object.fromEntries(keys.map(key => {
    const known = rows.flatMap(row => row[key] === null ? [] : [row[key]])
    return [key, { total: known.length ? known.reduce((sum, value) => sum + value, 0) : null, reported: known.length }]
  })) as Record<(typeof keys)[number], { total: number | null; reported: number }>
  return {
    fields,
    listed: rows.length,
    missingCourts: Math.max(0, 77 - rows.length),
    zeroHearings: rows.filter(row => row.scheduled === 0).length,
    missingFields: rows.filter(row => keys.some(key => row[key] === null)).length,
    discrepancies: rows.filter(row => row.difference !== null && row.difference !== 0).length,
  }
}

const asciiDigits = (value: string) => value.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x0966))
const text = (value: string) => value.replace(/<[^>]*>/g, ' ')
  .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
  .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) => {
    const n = /^x/i.test(code) ? parseInt(code.slice(1), 16) : Number(code)
    return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
  }).replace(/[\u200b-\u200d\ufeff]/g, '').normalize('NFC').replace(/\s+/g, ' ').trim()

function count(value: string): number | null {
  const digits = asciiDigits(text(value)).replace(/[,\s]/g, '')
  if (!/^\d+$/.test(digits)) return null
  const n = Number(digits)
  return Number.isSafeInteger(n) && n >= 0 ? n : null
}

export function dailyDifference(scheduled: number | null, statuses: (number | null)[]): number | null {
  if (scheduled === null || statuses.some(value => value === null)) return null
  return scheduled - (statuses as number[]).reduce((sum, value) => sum + value, 0)
}

/** Parse only the official court-level table, never judges or personal cases.
 * Fail closed on wrong headers, missing date, anti-bot/error HTML or duplicates. */
export function parseDailyCourtReport(html: string): DailyCourtReport | null {
  if (html.length > 500_000) return null
  const dateInput = [...html.matchAll(/<input\b[^>]*>/gi)].find(match => /\bname\s*=\s*['"]pesi_date['"]/i.test(match[0]))?.[0]
  const rawDate = dateInput?.match(/\bvalue\s*=\s*['"]([^'"]+)['"]/i)?.[1]
  const reportDateBs = rawDate ? asciiDigits(text(rawDate)) : ''
  if (!/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[0-2])$/.test(reportDateBs)) return null
  const table = html.match(/<table\b(?=[^>]*\bid\s*=\s*['"]judge_report['"])[^>]*>([\s\S]*?)<\/table>/i)?.[1]
  if (!table) return null
  const header = [...(table.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i)?.[1] ?? '').matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(match => text(match[1]))
  const expected = ['क्र.स.', 'अदालत', 'पेशी', 'फैसला', 'आदेश', 'स्थगित', 'स्थिति नजनाएको']
  if (header.length !== expected.length || header.some((value, i) => value !== expected[i])) return null
  const body = table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1]
  if (body === undefined) return null
  const rows: DailyCourtRow[] = []
  const seen = new Set<string>()
  let skippedRows = 0
  for (const match of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...match[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => text(cell[1]))
    if (cells.some(cell => /^जम्मा\s*[:：]?$/u.test(cell))) continue
    if (cells.length !== 7 || count(cells[0]) === null || !/^[\u0900-\u097f\s]+ जिल्ला अदालत$/u.test(cells[1])) { skippedRows++; continue }
    const [, court, ...values] = cells
    if (seen.has(court)) return null
    seen.add(court)
    const [scheduled, judgments, orders, postponed, unreported] = values.map(count)
    rows.push({ court, scheduled, judgments, orders, postponed, unreported, difference: dailyDifference(scheduled, [judgments, orders, postponed, unreported]) })
  }
  if (rows.length > 77 || (rows.length === 0 && skippedRows > 0)) return null
  return { reportDateBs, rows, skippedRows }
}