import type { Map as MapLibreMap } from 'maplibre-gl'

type AtlasBounds = [[number, number], [number, number]] | null
type Ref<T> = { current: T }

/** Apply a newly resolved regional selection once a real camera exists.
 * Bounds may already be present on mount; the explicit skip flag is what
 * preserves a camera carried over from a mode change or a direct fly-to.
 */
export function fitAtlasRegion(
  map: Pick<MapLibreMap, 'fitBounds'> | null,
  bounds: AtlasBounds,
  lastKey: Ref<string | null>,
  skipNext?: Ref<boolean>,
  northUpOverview = false,
) {
  if (!bounds) { lastKey.current = null; return }
  if (!map) return // The same requested bounds must be retried at renderer creation.
  const key = bounds.flat().join(',')
  if (lastKey.current === key) return
  lastKey.current = key
  if (skipNext?.current) { skipNext.current = false; return }
  map.fitBounds(
    [[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]],
    { padding: 70, maxZoom: 12, duration: 900, ...(northUpOverview ? { pitch: 0, bearing: 0 } : {}) },
  )
}
