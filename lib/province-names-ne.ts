import data from './province-names-ne.json'

/** Small province-only lookup generated from the canonical nepal_geo name index. */
const provinces: Readonly<Record<string, string>> = data
export function provinceNameNe(name: string): string | undefined {
  return provinces[name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')]
}
