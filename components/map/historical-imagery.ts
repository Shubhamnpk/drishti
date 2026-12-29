/** Historical NASA GIBS Landsat WELD annual true-color composites.
 *
 * Source: NASA GIBS Web Mercator WMTS capabilities:
 * https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml
 * Layer: Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual
 * Tile matrix: GoogleMapsCompatible_Level12 (z0–12, 256px tiles).
 *
 * On 2026-12-29, real JPEG imagery was checked in both Dhankuta and
 * Kathmandu for 1988–1990 and 1998–2000. The advertised 1983–1985
 * annual tiles at both locations returned identical blank JPEGs.
 * Do not offer those years or pretend the archive is continuous.
 * Data from a specific selected year may still have local coverage gaps.
 */
const LANDSAT_LAYER = 'Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual'
const LANDSAT_ROOT = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/' + LANDSAT_LAYER + '/default'
const LANDSAT_MATRIX = 'GoogleMapsCompatible_Level12'

export const LANDSAT_HISTORY_YEARS = [1988, 1989, 1990, 1998, 1999, 2000] as const
export type LandsatHistoryYear = typeof LANDSAT_HISTORY_YEARS[number]
export const LANDSAT_MAX_NATIVE_ZOOM = 12
export const LANDSAT_TILE_SIZE = 256
export const LANDSAT_HISTORY_ATTRIBUTION = 'NASA GIBS · Landsat / WELD'
export const LANDSAT_HISTORY_DESCRIPTION = 'Landsat annual true-color composite (~30 m resolution; not a single capture date). Local imagery may be incomplete.'

export function isLandsatHistoryYear(year: number): year is LandsatHistoryYear {
  return LANDSAT_HISTORY_YEARS.some(value => value === year)
}

/** Time is the server's annual composite identifier. It is not an acquisition
 * date. NASA's matrix path uses WMTS row {y} before column {x}. */
export function historicalImageryTileUrl(year: number): string | null {
  if (!isLandsatHistoryYear(year)) return null
  return LANDSAT_ROOT + '/' + year + '-12-01/' + LANDSAT_MATRIX + '/{z}/{y}/{x}.jpeg'
}

/** Exact supported XYZ tile URL for verification or a center-coverage probe. */
export function historicalImageryTile(year: number, z: number, x: number, y: number): string | null {
  const template = historicalImageryTileUrl(year)
  if (!template || !Number.isInteger(z) || z < 0 || z > LANDSAT_MAX_NATIVE_ZOOM) return null
  const count = 2 ** z
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= count || y >= count) return null
  return template.replace('{z}', String(z)).replace('{y}', String(y)).replace('{x}', String(x))
}
