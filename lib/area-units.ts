// Area units used by the measure tool. Nepal uses two traditional systems on
// top of the metric and imperial units: Ropani-Aana-Paisa-Daam in the hills and
// Bigha-Kattha-Dhur in the Terai.

export type AreaUnitKey = 'm2' | 'ft2' | 'ha' | 'acre' | 'km2' | 'ropani' | 'bigha'

export const AREA_UNITS: { key: AreaUnitKey; chip: string; name: string }[] = [
  { key: 'm2', chip: 'm²', name: 'Square metres' },
  { key: 'ft2', chip: 'ft²', name: 'Square feet' },
  { key: 'ha', chip: 'ha', name: 'Hectares' },
  { key: 'acre', chip: 'acre', name: 'Acres' },
  { key: 'km2', chip: 'km²', name: 'Square kilometres' },
  { key: 'ropani', chip: 'Ropani', name: 'Ropani-Aana-Paisa (Nepali hills)' },
  { key: 'bigha', chip: 'Bigha', name: 'Bigha-Kattha-Dhur (Nepali Terai)' },
]

export const DEFAULT_AREA_UNIT: AreaUnitKey = 'm2'

const SQFT_M2 = 0.09290304
const ACRE_M2 = 4046.8564224
export const ROPANI_M2 = 508.74
const AANA_M2 = ROPANI_M2 / 16
const PAISA_M2 = AANA_M2 / 4
const DAAM_M2 = PAISA_M2 / 4
export const BIGHA_M2 = 6772.63
const KATTHA_M2 = BIGHA_M2 / 20
const DHUR_M2 = KATTHA_M2 / 20

const ROPANI_CHAIN = [
  { name: 'Ropani', m2: ROPANI_M2 },
  { name: 'Aana', m2: AANA_M2 },
  { name: 'Paisa', m2: PAISA_M2 },
  { name: 'Daam', m2: DAAM_M2 },
]

const BIGHA_CHAIN = [
  { name: 'Bigha', m2: BIGHA_M2 },
  { name: 'Kattha', m2: KATTHA_M2 },
  { name: 'Dhur', m2: DHUR_M2 },
]

function fmtScalar(value: number, decimals: number): string {
  const precision = value > 0 && value < 10 ** -decimals
    ? Math.min(12, Math.max(decimals, 1 - Math.floor(Math.log10(value))))
    : decimals
  return value.toLocaleString('en-US', { maximumFractionDigits: precision })
}

/** Traditional chain breakdown, e.g. "1 Ropani 4 Aana 2 Paisa" or "2 Bigha 6 Kattha 3 Dhur". */
function formatChain(m2: number, units: { name: string; m2: number }[]): string {
  if (!(m2 > 0)) return `0 ${units[0].name}`
  let rem = m2
  const counts: number[] = []
  for (let i = 0; i < units.length; i++) {
    const last = i === units.length - 1
    const raw = rem / units[i].m2
    const count = last ? Math.round(raw) : Math.floor(raw + 1e-9)
    counts.push(count)
    rem -= count * units[i].m2
    if (rem < 0) rem = 0
  }
  // Rounding the smallest unit can overflow into the next one up.
  for (let i = counts.length - 1; i > 0; i--) {
    const perNext = Math.round(units[i - 1].m2 / units[i].m2)
    if (counts[i] >= perNext) {
      counts[i] -= perNext
      counts[i - 1] += 1
    }
  }
  const first = counts.findIndex(count => count > 0)
  if (first === -1) {
    const smallest = units[units.length - 1]
    return `${fmtScalar(m2 / smallest.m2, 2)} ${smallest.name}`
  }
  const parts: string[] = []
  for (let i = first; i < counts.length; i++) {
    if (counts[i] > 0) parts.push(`${counts[i].toLocaleString('en-US')} ${units[i].name}`)
  }
  return parts.join(' ')
}

/** Format an area (square metres) in one unit; traditional units stay composite. */
export function formatAreaIn(unit: AreaUnitKey, m2: number): string {
  const v = Math.max(0, Number.isFinite(m2) ? m2 : 0)
  switch (unit) {
    case 'm2':
      return `${fmtScalar(v, v < 10 ? 2 : v < 100 ? 1 : 0)} m²`
    case 'ft2': {
      const ft2 = v / SQFT_M2
      return `${fmtScalar(ft2, ft2 < 10 ? 2 : ft2 < 100 ? 1 : 0)} ft²`
    }
    case 'ha': {
      const ha = v / 10000
      return `${fmtScalar(ha, ha < 1 ? 3 : ha < 100 ? 2 : 1)} ha`
    }
    case 'acre': {
      const acre = v / ACRE_M2
      return `${fmtScalar(acre, acre < 1 ? 3 : acre < 100 ? 2 : 1)} acre`
    }
    case 'km2': {
      const km2 = v / 1_000_000
      return `${fmtScalar(km2, km2 < 1 ? 4 : km2 < 100 ? 2 : 1)} km²`
    }
    case 'ropani':
      return formatChain(v, ROPANI_CHAIN)
    case 'bigha':
      return formatChain(v, BIGHA_CHAIN)
  }
}

/** Compact metric conversion line for the always-visible conversions card. */
export function metricAreaLine(m2: number): string {
  if (m2 >= 1_000_000) return `${formatAreaIn('km2', m2)} · ${formatAreaIn('ha', m2)}`
  if (m2 >= 10_000) return `${formatAreaIn('ha', m2)} · ${formatAreaIn('m2', m2)}`
  return formatAreaIn('m2', m2)
}

/** Compact imperial conversion line for the always-visible conversions card. */
export function imperialAreaLine(m2: number): string {
  if (m2 >= ACRE_M2) return `${formatAreaIn('acre', m2)} · ${formatAreaIn('ft2', m2)}`
  return formatAreaIn('ft2', m2)
}
