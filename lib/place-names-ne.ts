import data from './place-names-ne.json'
export { provinceNameNe } from './province-names-ne'

/** Nepali place names derived from the already-installed nepal_geo name index.
 * Source: Nepali Canonical Local Levels (CC BY 4.0),
 * https://github.com/ritushishir/nepali-canonical.
 * Only display names are extracted, not geometry or duplicate place metadata.
 */
const districts: Readonly<Record<string, string>> = data.districts
const palikas: Readonly<Record<string, string>> = data.palikas
const slug = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function districtNameNe(name: string): string | undefined {
  return districts[slug(name)]
}

/** Municipality names can repeat across districts: look up in parent scope. */
export function palikaNameNe(district: string, palika: string): string | undefined {
  return palikas[`${slug(district)}:${slug(palika)}`]
}
