import { normalizeNepaliDigits } from './i18n'

export type CoordinatePoint = { lat: number; lng: number }
export const COORDINATE_SEARCH_ZOOM = 17

// The atlas is Web Mercator; beyond this latitude the actual point is not
// renderable. Reject instead of silently moving the pin to a different place.
const MAX_LATITUDE = 85.0511
const MAX_LONGITUDE = 180
const decimal = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)'
const axis = '(?:latitude|lat|longitude|long|lon|lng|[NSEW])'

const component = (n: string) =>
  `(?:(?<prefix${n}>${axis})\\s*[:=]?\\s*)?(?<value${n}>${decimal})(?:\\s*°)?(?:\\s*(?<suffix${n}>[NSEW]))?`
const pair = new RegExp(`^${component('A')}(?<separator>\\s*[,;]\\s*|\\s+)${component('B')}$`, 'iu')

function cleanInput(input: string) {
  let text = normalizeNepaliDigits(input).trim().replace(/−/g, '-').replace(/，/g, ',')
    .replace(/अक्षांश(?=\s*[:=]?\s*[+-]?\d)/gu, 'latitude')
    .replace(/(?:देशान्तर|देशांतर)(?=\s*[:=]?\s*[+-]?\d)/gu, 'longitude')
    .replace(/^(?:निर्देशांक|निर्देशाङ्क|निर्देशांकहरू|नक्सामा|नक्सा)\s*[:=]?\s*(?=[(+-\.\d])/u, 'coordinates ')
    .replace(/(?<=\d)\s*°?\s*(उत्तर|दक्षिण|पूर्व|पश्चिम)(?=\s*[,;]|\s+|$)/gu, (_, direction: string) => ({ उत्तर: 'N', दक्षिण: 'S', पूर्व: 'E', पश्चिम: 'W' })[direction] ?? direction)
  const intro = /^(?:(?:show(?: me)?|find|open|locate)\s+)?(?:(?:map|atlas)\s+(?:of\s+|for\s+|at\s+)|coordinates?\s*[:=]?\s*|gps\s*(?:coordinates?\s*)?[:=]?\s*)(?=[(+-\.\dNSEW])/iu
  const prefixed = intro.test(text)
  text = text.replace(intro, '').trim()
  if (text.startsWith('(') && text.endsWith(')')) text = text.slice(1, -1).trim()
  return { text, prefixed }
}

function syntax(input: string) {
  const cleaned = cleanInput(input)
  const match = pair.exec(cleaned.text)
  if (!match?.groups) return null
  const g = match.groups
  // Whitespace-only integers are normally a pair of numbers, not coordinates.
  // Explicit punctuation, a fractional degree or a named/compass axis removes
  // this ambiguity. "Coordinates 27 85" is also an explicit request.
  const explicit = cleaned.prefixed || /[,;]/.test(g.separator!) ||
    [g.valueA, g.valueB].some(v => v?.includes('.')) ||
    Boolean(g.prefixA || g.prefixB || g.suffixA || g.suffixB)
  return explicit ? g : null
}

type Axis = 'lat' | 'lng'

function readComponent(raw: string, prefix?: string, suffix?: string): { value: number; axis?: Axis } | null {
  const key = prefix?.toUpperCase()
  const direction = suffix?.toUpperCase()
  const prefixDirection = key && /^[NSEW]$/.test(key) ? key : undefined
  if (prefixDirection && direction && prefixDirection !== direction) return null
  const compass = direction ?? prefixDirection
  const labelAxis = key && !prefixDirection ? (key.startsWith('LAT') ? 'lat' : 'lng') : undefined
  const compassAxis = compass ? (/^[NS]$/.test(compass) ? 'lat' : 'lng') : undefined
  if (labelAxis && compassAxis && labelAxis !== compassAxis) return null
  let value = Number(raw)
  if (!Number.isFinite(value)) return null
  if (compass) {
    const sign = /^[SW]$/.test(compass) ? -1 : 1
    if ((raw.startsWith('-') && sign > 0) || (raw.startsWith('+') && sign < 0)) return null
    value = Math.abs(value) * sign
  }
  return { value, axis: labelAxis ?? compassAxis }
}

/**
 * Strict decimal-degree coordinate query. Unlabelled numbers always mean
 * latitude, longitude; any reversed order must be explicit (E/W before N/S,
 * or longitude/latitude labels). No guessed swaps or truncated numbers.
 */
export function parseCoordinateQuery(input: string): CoordinatePoint | null {
  const g = syntax(input)
  if (!g) return null
  const a = readComponent(g.valueA!, g.prefixA, g.suffixA)
  const b = readComponent(g.valueB!, g.prefixB, g.suffixB)
  if (!a || !b || (a.axis && a.axis === b.axis)) return null
  const reverse = a.axis === 'lng' || b.axis === 'lat'
  const lat = reverse ? b.value : a.value
  const lng = reverse ? a.value : b.value
  if (Math.abs(lat) > MAX_LATITUDE || Math.abs(lng) > MAX_LONGITUDE) return null
  return { lat, lng }
}

/** True for numeric coordinate-like requests that may need format/range guidance. */
export function isCoordinateQuery(input: string): boolean {
  if (syntax(input)) return true
  const { text, prefixed } = cleanInput(input)
  // A clearly coordinate-shaped pair should not fall through to unrelated
  // numeric text matches when it is invalid. Do not mistake a year or ID pair
  // separated by whitespace for coordinates.
  const numericStart = /^(?:[+-]?(?:\d|\.\d)|(?:lat(?:itude)?|lon(?:gitude)?|lng|[NSEW])\s*[:=]?\s*[+-]?\d)/iu.test(text)
  return numericStart && (prefixed || /[,;°]/u.test(text) || /\b(?:latitude|longitude|lat|lng|lon)\b/iu.test(text))
}

export function coordinateMapHref(point: CoordinatePoint): string {
  return `/map?${new URLSearchParams({ lat: String(point.lat), lng: String(point.lng), zoom: String(COORDINATE_SEARCH_ZOOM), point: '1' })}`
}
