// Bundled palika snapshot: land area (OCHA COD via DataNepal). These numbers
// only move with the boundaries dataset, not with censuses.
import snapshot from '@/lib/palika-facts.json'

export type PalikaFact = {
  name: string
  slug: string
  district: string | null
  /** Land area, km². */
  areaSqKm: number | null
  /** Centroid of the COD boundary (for flying to the place from search). */
  lat: number | null
  lon: number | null
}

const LIST = snapshot as PalikaFact[]
const BY_NAME = new Map(LIST.map(f => [f.name, f]))
const BY_NORM = new Map(LIST.map(f => [normKey(f.name), f]))

function normKey(s: string) {
  return s.toLowerCase().replace(/[^a-z]/g, '')
}

/** Palika area, matched by name or by the same canonical key the rest of the
 *  app uses for district/palika matching. */
export function palikaFact(name: string | null | undefined): PalikaFact | null {
  if (!name) return null
  return BY_NAME.get(name) ?? BY_NORM.get(normKey(name)) ?? null
}
