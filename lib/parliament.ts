// Server-side scraper for the Federal Parliament digital portal bills section
// (https://digital.parliament.gov.np/bills). There is no JSON API: the portal
// is Laravel SSR, so we fetch the English-locale HTML and parse the stable
// `bills-demo-*` class hooks. See docs/apis.md section 22 for the full map.
// Server-only: never import this from a client component (import types only).

import { reachedBillDate, validBillDate } from '@/lib/bill-sorting'
import { kathmanduTodayIso } from '@/lib/time'

export type BillStatus = 'in_progress' | 'completed'
export type BillHouse = 'hor' | 'na'
export type BillCategory = 'ordinary' | 'finance'
export type BillKind = 'original' | 'amendment'
export type StepState = 'completed' | 'current' | 'upcoming'

export type BillSummaryItem = {
  id: string
  registrationNo: number | null
  registrationNoRaw: string
  title: string
  category: BillCategory
  kind: BillKind
  status: BillStatus
  originHouse: BillHouse
  sessionLabel: string | null
  registeredLabel: string | null
  registeredDate: string | null // ISO yyyy-mm-dd when the label parsed (EN locale)
  currentHouse: BillHouse | null
  currentStageLabel: string | null
  progressDone: number
  progressTotal: number
  sourceUrl: string
  ministry?: string | null
  presenter?: string | null
  lastUpdatedDate?: string | null
  lastUpdatedStage?: string | null
}

export type BillDocument = {
  label: string
  stepLabel: string | null
  slug: string
  url: string
}

export type BillStep = {
  title: string
  state: StepState
  dateLabel: string | null
  dateIso: string | null // year inferred from the registration year + sequence
  documents: BillDocument[]
}

export type BillProcess = {
  title: string
  state: StepState | null
  steps: BillStep[]
}

export type BillPhase = {
  index: number
  kicker: string
  house: BillHouse | null
  houseLabel: string
  title: string
  state: StepState | null
  processes: BillProcess[]
}

export type BillDetail = {
  id: string
  title: string
  status: BillStatus
  category: BillCategory
  kind: BillKind
  registrationNo: number | null
  registrationNoRaw: string
  registeredLabel: string | null
  registeredDate: string | null
  ministry: string | null
  presenter: string | null
  daysInProcess: number | null
  currentStageLabel: string | null
  currentStageProcess: string | null
  houseProgress: { house: BillHouse | null; label: string; state: StepState | null }[]
  summaryParagraphs: string[]
  phases: BillPhase[]
  documents: BillDocument[]
  sourceUrl: string
}

const BASE = 'https://digital.parliament.gov.np'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
}

function cleanText(html: string | null | undefined): string {
  if (!html) return ''
  return decodeEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const DEVANAGARI_DIGITS = '०१२३४५६७८९'

export function toLatinDigits(text: string): string {
  return text.replace(/[०-९]/g, ch => String(DEVANAGARI_DIGITS.indexOf(ch)))
}

function parseDevanagariInt(text: string | null | undefined): number | null {
  if (!text) return null
  const digits = toLatinDigits(text).match(/\d+/)?.[0]
  if (!digits) return null
  const value = Number(digits)
  return Number.isFinite(value) ? value : null
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8,
  september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  'बैशाख': 3, 'वैशाख': 3, 'जेठ': 4, 'असार': 5, 'आषाढ': 5, 'साउन': 6, 'श्रावण': 6,
  'भदौ': 7, 'भाद्र': 7, 'असोज': 8, 'आश्विन': 8, 'कात्तिक': 9, 'मंसिर': 10,
  'मङ्सिर': 10, 'पौष': 11, 'पुष': 11, 'माघ': 0, 'फागुन': 1, 'चैत': 2,
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** "2nd Dec 2026" -> "2026-12-02" (English-locale registered labels). */
function parseAdDate(label: string | null): string | null {
  if (!label) return null
  const match = label.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/)
  if (!match) return null
  const month = MONTH_INDEX[match[2].toLowerCase()]
  if (month == null) return null
  const day = Number(match[1])
  const year = Number(match[3])
  if (day < 1 || day > 31) return null
  return validBillDate(`${year}-${pad2(month + 1)}-${pad2(day)}`)
}

/** Step dates carry no year ("Dec 2" / "मंसिर १६ गते"); extract month + day. */
function parseStepMonthDay(label: string): { month: number; day: number } | null {
  const latin = toLatinDigits(label)
  const en = latin.match(/([A-Za-z]+)\s+(\d{1,2})/)
  if (en && MONTH_INDEX[en[1].toLowerCase()] != null) {
    return { month: MONTH_INDEX[en[1].toLowerCase()], day: Number(en[2]) }
  }
  const key = Object.keys(MONTH_INDEX).find(k => label.includes(k))
  const day = latin.match(/\d{1,2}/)?.[0]
  if (key && day) return { month: MONTH_INDEX[key], day: Number(day) }
  return null
}

function houseFromText(text: string | null | undefined): BillHouse | null {
  if (!text) return null
  if (/national assembly|राष्ट्रिय\s*सभा/i.test(text)) return 'na'
  if (/house of representatives|प्रतिनिधि\s*सभा/i.test(text)) return 'hor'
  return null
}

function stepStateOf(token: string | undefined): StepState | null {
  if (!token) return null
  if (token.includes('completed') || token.includes('done')) return 'completed'
  if (token.includes('current') || token.includes('live')) return 'current'
  if (token.includes('upcoming') || token.includes('pending')) return 'upcoming'
  return null
}

function docSlug(url: string): string {
  return url.match(/\/storage\/bills\/[^/]+\/([^/]+)\//)?.[1] ?? ''
}

// ─── English-locale session ──────────────────────────────────────────────────
// The portal defaults to Nepali; POST /portal/locale with a cookie jar flips
// the session to English, which gives AD registration dates and English stage
// labels (titles, ministry and presenter stay Nepali). The session is rebuilt
// hourly, and dropped + rebuilt once whenever a fetch comes back unusable
// (expired upstream session), so a dead cookie can never wedge the scraper
// until a restart.

const SESSION_TTL_MS = 60 * 60 * 1000
let sessionPromise: Promise<string> | null = null
let sessionBuiltAt = 0

function resetEnglishSession() {
  sessionPromise = null
  sessionBuiltAt = 0
}

function cookieHeaderFrom(response: Response, jar: Map<string, string>) {
  const list =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie') ?? '']
  for (const raw of list.filter(Boolean)) {
    const pair = raw.split(';')[0].trim()
    const name = pair.split('=')[0]
    if (name) jar.set(name, pair)
  }
}

async function buildEnglishSession(): Promise<string> {
  const jar = new Map<string, string>()
  const first = await fetch(`${BASE}/bills`, {
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(20_000),
  })
  cookieHeaderFrom(first, jar)
  const html = await first.text()
  const token =
    html.match(/name="_token"[^>]*value="([^"]+)"/)?.[1] ??
    html.match(/value="([^"]+)"[^>]*name="_token"/)?.[1] ??
    null
  if (!token) return ''
  const body = new FormData()
  body.set('_token', token)
  body.set('locale', 'en')
  const post = await fetch(`${BASE}/portal/locale`, {
    method: 'POST',
    body,
    redirect: 'manual',
    headers: {
      'user-agent': UA,
      cookie: [...jar.values()].join('; '),
      referer: `${BASE}/bills`,
    },
    signal: AbortSignal.timeout(20_000),
  })
  cookieHeaderFrom(post, jar)
  return [...jar.values()].join('; ')
}

function englishSession(): Promise<string> {
  if (sessionPromise && Date.now() - sessionBuiltAt < SESSION_TTL_MS) {
    return sessionPromise
  }
  sessionBuiltAt = Date.now()
  sessionPromise = buildEnglishSession().catch(() => {
    resetEnglishSession()
    return ''
  })
  return sessionPromise
}

async function fetchBillHtml(path: string): Promise<string | null> {
  // One retry with a freshly built session: an expired upstream cookie shows
  // up as an error page or markup without the bills hooks, never as bills.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const cookie = await englishSession()
      const res = await fetch(`${BASE}${path}`, {
        headers: { 'user-agent': UA, ...(cookie ? { cookie } : {}) },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(30_000),
      })
      if (!res.ok) {
        if (attempt === 0) { resetEnglishSession(); continue }
        return null
      }
      const html = await res.text()
      if (!html.includes('bills-demo')) {
        if (attempt === 0) { resetEnglishSession(); continue }
        return null
      }
      return html
    } catch {
      if (attempt === 0) { resetEnglishSession(); continue }
      return null
    }
  }
  return null
}

// ─── List parsing ────────────────────────────────────────────────────────────

function parseCard(segment: string, id: string): BillSummaryItem | null {
  const numberRaw = cleanText(segment.match(/bills-demo-card-number">([^<]+)</)?.[1])
  const statusToken = segment.match(/bills-demo-status--(\w+)/)?.[1]
  const title = cleanText(segment.match(/bills-demo-card-title">([\s\S]*?)<\/h2>/)?.[1])
  if (!title) return null

  const metaBlock = segment.match(/bills-demo-card-meta">([\s\S]*?)<\/div>/)?.[1] ?? ''
  const metaSpans = [...metaBlock.matchAll(/<span>([^<]+)<\/span>/g)].map(m => cleanText(m[1]))
  const category: BillCategory = metaSpans.some(s => /finance|अर्थ/i.test(s)) ? 'finance' : 'ordinary'
  const kind: BillKind = metaSpans.some(s => /amendment|संशोधन/i.test(s)) ? 'amendment' : 'original'

  const facts = new Map<string, string>()
  for (const m of segment.matchAll(
    /<dt class="bills-demo-fact-label">([^<]+)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g,
  )) {
    facts.set(cleanText(m[1]), cleanText(m[2]))
  }
  const factFor = (...labels: string[]) => labels.map(l => facts.get(l)).find(Boolean) ?? null

  const origin = factFor('Origin', 'उत्पत्ति')
  const phrase = cleanText(
    segment.match(/bills-demo-fact-value--phrase">([\s\S]*?)<\/dd>/)?.[1],
  )

  const segStates = [...segment.matchAll(/bills-demo-progress-seg (is-\w+)/g)].map(m => m[1])
  const progressMatch = segment.match(/Legislative progress:\s*(\d+) of (\d+)/)
  const progressDone = progressMatch
    ? Number(progressMatch[1])
    : segStates.filter(s => s === 'is-done').length
  const progressTotal = progressMatch ? Number(progressMatch[2]) : segStates.length || 11

  return {
    id,
    registrationNo: parseDevanagariInt(numberRaw),
    registrationNoRaw: numberRaw,
    title,
    category,
    kind,
    status: statusToken === 'done' ? 'completed' : 'in_progress',
    originHouse: houseFromText(origin) ?? 'hor',
    sessionLabel: factFor('Session', 'अधिवेशन'),
    registeredLabel: factFor('Registered', 'दर्ता मिति'),
    registeredDate: parseAdDate(factFor('Registered', 'दर्ता मिति')),
    currentHouse: phrase ? houseFromText(phrase) : null,
    currentStageLabel: cleanText(
      segment.match(/bills-demo-card-stage">[\s\S]*?bills-demo-fact-value">([^<]+)</)?.[1],
    ) || null,
    progressDone,
    progressTotal,
    sourceUrl: `${BASE}/bills/${id}`,
  }
}

export async function fetchBills(): Promise<BillSummaryItem[]> {
  const html = await fetchBillHtml('/bills')
  if (!html) return []
  const cardRe = /<a\s+href="https:\/\/digital\.parliament\.gov\.np\/bills\/([0-9a-f-]{36})"\s+class="bills-demo-card">/g
  const items: BillSummaryItem[] = []
  const seen = new Set<string>()
  let match: RegExpExecArray | null
  while ((match = cardRe.exec(html)) !== null) {
    const id = match[1]
    if (seen.has(id)) continue
    seen.add(id)
    const rest = html.slice(cardRe.lastIndex)
    const end = rest.indexOf('</a>')
    const segment = end >= 0 ? rest.slice(0, end) : rest.slice(0, 4000)
    const item = parseCard(segment, id)
    if (item) items.push(item)
  }
  return items
}

// ─── Detail parsing ──────────────────────────────────────────────────────────

function spanTexts(block: string | null | undefined): string[] {
  if (!block) return []
  return [...block.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)]
    .map(m => cleanText(m[1]))
    .filter(Boolean)
}

/** Split html at every match of `startRe` (global, first group = token),
 *  keeping each chunk with the match that opened it. Robust against the
 *  portal's nested lists, where lookahead terminators are fragile. */
function splitByStarts(html: string, startRe: RegExp): { token: string; seg: string }[] {
  const starts: { index: number; token: string }[] = []
  for (const m of html.matchAll(startRe)) {
    starts.push({ index: m.index, token: m[1] ?? '' })
  }
  return starts.map((s, i) => ({
    token: s.token,
    seg: html.slice(s.index, i + 1 < starts.length ? starts[i + 1].index : html.length),
  }))
}

type YearCursor = { year: number | null; prevMonth: number | null; registered: string | null; today: string }

/** A backwards month alone is not evidence of year rollover: real portal
 * journeys contain out-of-order September/August and September/July labels.
 * Never infer a reached event in the future or before registration. */
export function inferBillStepDate(cursor: YearCursor, month: number, day: number): string | null {
  if (cursor.year == null || !cursor.registered) return null
  const current = validBillDate(`${cursor.year}-${pad2(month + 1)}-${pad2(day)}`)
  const next = reachedBillDate(`${cursor.year + 1}-${pad2(month + 1)}-${pad2(day)}`, cursor.today)
  const possibleRollover = cursor.prevMonth != null && cursor.prevMonth >= 9 && month <= 2
  if (next && (possibleRollover || (current && current < cursor.registered && cursor.prevMonth != null && month < cursor.prevMonth))) {
    cursor.year += 1
    cursor.prevMonth = month
    return next
  }
  if (!current || current < cursor.registered || current > cursor.today) return null
  cursor.prevMonth = month
  return current
}

function parseSteps(stepsHtml: string, cursor: YearCursor): BillStep[] {
  const steps: BillStep[] = []
  for (const m of splitByStarts(stepsHtml, /<li class="bills-demo-step ([\w-]+)">/g)) {
    const seg = m.seg
    const title = cleanText(seg.match(/bills-demo-step-title">([^<]+)</)?.[1])
    if (!title) continue
    const dateLabel = cleanText(seg.match(/bills-demo-step-date">([^<]*)/)?.[1]) || null
    let dateIso: string | null = null
    const state = stepStateOf(m.token) ?? 'upcoming'
    if (dateLabel && state !== 'upcoming') {
      const parsed = parseStepMonthDay(dateLabel)
      if (parsed) dateIso = inferBillStepDate(cursor, parsed.month, parsed.day)
    }
    const documents: BillDocument[] = []
    for (const a of seg.matchAll(/<a\s+href="([^"]+)"[^>]*class="bills-demo-step-doc"[^>]*>/g)) {
      const url = decodeEntities(a[1])
      const label =
        cleanText(seg.slice(a.index).match(/title="([^"]+)"/)?.[1]) || 'Document'
      documents.push({ label, stepLabel: title, slug: docSlug(url), url })
    }
    steps.push({ title, state, dateLabel, dateIso, documents })
  }
  return steps
}

function parseDetail(html: string, id: string): BillDetail | null {
  const title = cleanText(html.match(/bills-demo-detail-title">([\s\S]*?)<\/h1>/)?.[1])
  if (!title) return null

  const tags = spanTexts(html.match(/bills-demo-detail-tags[^>]*>([\s\S]*?)<\/p>/)?.[1])
  const status: BillStatus = tags.some(t => /completed|सम्पन्न/i.test(t)) ? 'completed' : 'in_progress'
  const category: BillCategory = tags.some(t => /finance|अर्थ/i.test(t)) ? 'finance' : 'ordinary'
  const kind: BillKind = tags.some(t => /amendment|संशोधन/i.test(t)) ? 'amendment' : 'original'

  const rows = new Map<string, string>()
  for (const m of html.matchAll(
    /bills-demo-aside-details-row">\s*<dt>([^<]+)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g,
  )) {
    rows.set(cleanText(m[1]), cleanText(m[2]))
  }
  const rowFor = (...keys: string[]) =>
    labelsFromRows(rows, keys)
  const registeredLabel =
    rowFor('Registered', 'दर्ता मिति')
  const registeredDate = parseAdDate(registeredLabel)
  const daysRaw = rowFor('In process', 'प्रक्रियामा')
  const daysInProcess = daysRaw ? parseDevanagariInt(daysRaw) : null

  const houseProgress = [
    ...html.matchAll(/bills-demo-aside-house-seg ([\w-]+)">[\s\S]*?bills-demo-aside-house-label">([^<]+)</g),
  ].map(m => ({
    house: houseFromText(cleanText(m[2])),
    label: cleanText(m[2]),
    state: stepStateOf(m[1]),
  }))

  const documents: BillDocument[] = []
  const docSeen = new Set<string>()
  for (const m of html.matchAll(/<a[^>]*class="bills-demo-aside-doc"[\s\S]*?<\/a>/g)) {
    const seg = m[0]
    const url = decodeEntities(seg.match(/href="([^"]+)"/)?.[1] ?? '')
    if (!url || docSeen.has(url)) continue
    docSeen.add(url)
    documents.push({
      label: cleanText(seg.match(/bills-demo-aside-doc-title">([^<]+)</)?.[1]) || 'Document',
      stepLabel: cleanText(seg.match(/bills-demo-aside-doc-step">([^<]+)</)?.[1]) || null,
      slug: docSlug(url),
      url,
    })
  }
  if (documents.length === 0) {
    for (const m of html.matchAll(/href="(https:\/\/digitalsystem\.parliament\.gov\.np\/storage\/bills\/[^"]+)"/g)) {
      const url = decodeEntities(m[1])
      if (docSeen.has(url)) continue
      docSeen.add(url)
      documents.push({ label: 'Document', stepLabel: null, slug: docSlug(url), url })
    }
  }

  const summaryRaw = html.match(/bills-demo-bill-detail-body">([\s\S]*?)<\/div>\s*<\/section>/)?.[1] ?? ''
  const summaryParagraphs = summaryRaw
    .split(/\n\s*\n/)
    .map(p => cleanText(p))
    .filter(p => p.length > 0)

  const journeyStart = html.indexOf('id="bill-journey"')
  const journeyHtml = journeyStart >= 0 ? html.slice(journeyStart) : ''
  const phases: BillPhase[] = []
  const yearCursor: YearCursor = {
    year: registeredDate ? Number(registeredDate.slice(0, 4)) : null,
    prevMonth: registeredDate ? Number(registeredDate.slice(5, 7)) - 1 : null,
    registered: registeredDate,
    today: kathmanduTodayIso(),
  }
  let phaseIndex = 0
  for (const pm of splitByStarts(journeyHtml, /<li class="bills-demo-phase ([\w-]+)">/g)) {
    phaseIndex += 1
    const seg = pm.seg
    const kicker = cleanText(seg.match(/bills-demo-phase-kicker">([\s\S]*?)<\/p>/)?.[1])
    const phaseTitle = cleanText(seg.match(/bills-demo-phase-title">([^<]+)</)?.[1])
    const houseLabel =
      cleanText(seg.match(/bills-demo-phase-kicker">[\s\S]*?<\/span>\s*([^<]+)</)?.[1]) ||
      kicker.split('·').pop()?.trim() ||
      ''
    const processes: BillProcess[] = []
    for (const sm of splitByStarts(seg, /<li class="bills-demo-stage ([\w-]+)">/g)) {
      const stageSeg = sm.seg
      const processTitle = cleanText(stageSeg.match(/bills-demo-stage-title">([^<]+)</)?.[1])
      if (!processTitle) continue
      processes.push({
        title: processTitle,
        state: stepStateOf(sm.token),
        steps: parseSteps(stageSeg, yearCursor),
      })
    }
    phases.push({
      index: phaseIndex,
      kicker,
      house: houseFromText(kicker) ?? houseFromText(phaseTitle),
      houseLabel,
      title: phaseTitle,
      state: stepStateOf(pm.token),
      processes,
    })
  }

  return {
    id,
    title,
    status,
    category,
    kind,
    registrationNo: parseDevanagariInt(rowFor('Registration no.', 'दर्ता नं.')),
    registrationNoRaw: rowFor('Registration no.', 'दर्ता नं.') ?? '',
    registeredLabel,
    registeredDate,
    ministry: rowFor('Ministry', 'मन्त्रालय'),
    presenter: rowFor('Presented by', 'प्रस्तुतकर्ता'),
    daysInProcess,
    currentStageLabel: cleanText(html.match(/bills-demo-aside-stage-title">([^<]+)</)?.[1]) || null,
    currentStageProcess: cleanText(html.match(/bills-demo-aside-stage-sub">([^<]+)</)?.[1]) || null,
    houseProgress,
    summaryParagraphs,
    phases,
    documents,
    sourceUrl: `${BASE}/bills/${id}`,
  }
}

function labelsFromRows(rows: Map<string, string>, keys: string[]): string | null {
  for (const key of keys) {
    const direct = rows.get(key)
    if (direct) return direct
  }
  for (const [label, value] of rows) {
    if (keys.some(k => label.toLowerCase().includes(k.toLowerCase()))) return value
  }
  return null
}

export async function fetchBillDetail(id: string): Promise<BillDetail | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null
  const html = await fetchBillHtml(`/bills/${id}`)
  if (!html) return null
  try {
    return parseDetail(html, id)
  } catch {
    return null
  }
}

/** Preserve the portal's wording and citations, separating citation-ended statements for reading. */
export function billSummaryStatements(paragraphs: string[]): string[] {
  return paragraphs.flatMap(paragraph => paragraph.trim().split(/(?<=\)[.!?।])\s+/u)).filter(Boolean)
}

/** Style explicit references without guessing document page offsets or changing their text. */
export function billSummaryParts(statement: string): { text: string; reference: boolean }[] {
  return statement.split(/(\((?:Section|Subsection|Clause|Article|Preamble|Explanatory Note|Financial Note|Schedule|Page|दफा|उपदफा|प्रस्तावना|व्याख्यात्मक टिप्पणी|आर्थिक टिप्पणी|पेज)(?:[^()]|\([^()]*\))*\))/giu)
    .map((text, index) => ({ text, reference: index % 2 === 1 })).filter(part => part.text)
}
type BillSummaryGroupKind = 'purpose' | 'provisions' | 'financial' | 'commencement'
export type BillSummaryGroup = { kind: BillSummaryGroupKind; statements: string[] }

export function billSummaryGroups(statements: string[]): BillSummaryGroup[] {
  const groups: BillSummaryGroup[] = []
  for (const statement of statements) {
    const kind: BillSummaryGroupKind =
      /\((?:Financial Note|आर्थिक टिप्पणी)[^)]*\)/iu.test(statement) ? 'financial' :
      /\b(?:come into (?:force|effect)|commence|commencement|shall take effect)\b|प्रमाणीकरण[^।]*प्रारम्भ/iu.test(statement) ? 'commencement' :
      /\((?:Preamble|प्रस्तावना)[^)]*\)|\b(?:main purpose|main objective|purpose of this bill|name of this (?:bill|act))\b|विधेयकको (?:नाम|मुख्य उद्देश्य)/iu.test(statement) ? 'purpose' :
      'provisions'
    const previous = groups.at(-1)
    if (previous?.kind === kind) previous.statements.push(statement)
    else groups.push({ kind, statements: [statement] })
  }
  return groups
}
/** Flat step list across all phases, in journey order. */
export function billSteps(detail: BillDetail): BillStep[] {
  return detail.phases.flatMap(phase => phase.processes.flatMap(process => process.steps))
}

/**
 * Latest dated legislative step that has been reached (`completed` or `current`),
 * falling back to the bill's registration date when no step carries a date.
 */
export function billLatestUpdate(detail: BillDetail, today = kathmanduTodayIso()): { dateIso: string | null; stageTitle: string | null } {
  const steps = billSteps(detail)
  let bestDate: string | null = null
  let bestStage: string | null = null
  for (const step of steps) {
    if (step.state !== 'completed' && step.state !== 'current') continue
    const date = reachedBillDate(step.dateIso, today)
    if (!date || (detail.registeredDate && date < detail.registeredDate)) continue
    if (!bestDate || date >= bestDate) {
      bestDate = date
      bestStage = step.title
    }
  }
  if (bestDate) return { dateIso: bestDate, stageTitle: bestStage }
  return {
    dateIso: reachedBillDate(detail.registeredDate, today),
    stageTitle: detail.currentStageLabel,
  }
}

/**
 * Fetches the bills list enriched with per-bill ministry, presenter, and
 * latest progressed step date from each bill's detail page (individually
 * cached via Next.js `revalidate: 3600`). Gracefully keeps summary-only
 * fields if an individual detail fetch fails.
 */
export async function fetchBillsEnriched(concurrency = 8): Promise<BillSummaryItem[]> {
  const bills = await fetchBills()
  if (bills.length === 0) return bills

  const enriched = new Array<BillSummaryItem>(bills.length)
  let cursor = 0

  async function worker() {
    while (cursor < bills.length) {
      const index = cursor++
      const item = bills[index]
      const detail = await fetchBillDetail(item.id)
      if (!detail) {
        enriched[index] = {
          ...item,
          ministry: null,
          presenter: null,
          lastUpdatedDate: item.registeredDate,
          lastUpdatedStage: item.currentStageLabel,
        }
        continue
      }
      const latest = billLatestUpdate(detail)
      enriched[index] = {
        ...item,
        ministry: detail.ministry,
        presenter: detail.presenter,
        lastUpdatedDate: latest.dateIso ?? item.registeredDate,
        lastUpdatedStage: latest.stageTitle ?? item.currentStageLabel,
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, bills.length) }, worker))
  return enriched
}
