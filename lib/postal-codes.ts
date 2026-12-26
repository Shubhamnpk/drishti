import snapshot from '@/lib/postal-codes.json'
import { canonDistrictKey, normName } from '@/lib/district-geo'

type PostalSnapshot = {
  districts: Record<string, string>
  offices: Record<string, string[][]>
}

const DATA = snapshot as PostalSnapshot

const KEY_ALIAS: Record<string, string> = {
  syangja: 'syangja',
  syanja: 'syangja',
  tanahun: 'tanahu',
  tanahu: 'tanahu',
  chitawan: 'chitwan',
  chitwan: 'chitwan',
}

function postalDistrictKey(district: string): string {
  const k = canonDistrictKey(district)
  return KEY_ALIAS[k] ?? k
}

/** Main 5-digit Nepal Post D.P.O. / G.P.O. / R.P.D. postal code for a district. */
export function districtPostalCode(district: string | null | undefined): string | null {
  if (!district) return null
  return DATA.districts[postalDistrictKey(district)] ?? null
}

/** Closest 5-digit postal code for a palika: matches local Area/Sub Post Office
 *  by name within the district, otherwise falls back to the district D.P.O. code. */
export function palikaPostalCode(
  district: string | null | undefined,
  palikaName: string | null | undefined,
): { code: string; office: string | null; isDistrictFallback: boolean } | null {
  if (!district) return null
  const key = postalDistrictKey(district)
  const fallback = DATA.districts[key] ?? null
  if (!palikaName) {
    return fallback ? { code: fallback, office: null, isDistrictFallback: true } : null
  }
  const offices = DATA.offices[key] ?? []
  const target = normName(palikaName)
  if (target) {
    const exact = offices.find(([office]) => normName(office) === target)
    if (exact) return { code: exact[1], office: exact[0], isDistrictFallback: false }

    const partial = offices.find(([office]) => {
      const n = normName(office)
      return n.length >= 4 && (target.includes(n) || n.includes(target))
    })
    if (partial) return { code: partial[1], office: partial[0], isDistrictFallback: false }
  }
  return fallback ? { code: fallback, office: null, isDistrictFallback: true } : null
}
