'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import { useMap } from 'react-leaflet'
import { loadArcgisRasterTile, paintResolvedRasterTile } from '@/lib/arcgis-raster'

/** Leaflet compatibility mode shares the exact raster source and crop
 * behavior with MapLibre, while retaining a native non-WebGL canvas layer. */
export function ResilientRasterLayer({ url, maxNativeZoom }: { url: string; maxNativeZoom: number }) {
  const map = useMap()
  useEffect(() => {
    const requests = new WeakMap<HTMLElement, AbortController>()
    const active = new Set<AbortController>()
    class RasterLayer extends L.GridLayer {
      protected createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
        const canvas = document.createElement('canvas')
        const size = this.getTileSize()
        canvas.width = size.x; canvas.height = size.y
        const controller = new AbortController()
        requests.set(canvas, controller); active.add(controller)
        const tileUrl = L.Util.template(url, { x: coords.x, y: coords.y, z: coords.z })
        void loadArcgisRasterTile(tileUrl, controller.signal)
          .then(async result => {
            await paintResolvedRasterTile(canvas, result, controller.signal)
            canvas.dataset.nativeZoom = String(result.nativeZoom)
            if (!controller.signal.aborted) done(undefined, canvas)
          })
          .catch(error => {
            if (!controller.signal.aborted) done(error instanceof Error ? error : new Error('Basemap unavailable'), canvas)
          })
          .finally(() => { active.delete(controller); requests.delete(canvas) })
        return canvas
      }
    }
    const layer = new RasterLayer({ maxNativeZoom, maxZoom: 23, tileSize: 256 })
    layer.on('tileunload', event => requests.get(event.tile)?.abort())
    layer.addTo(map)
    return () => { for (const controller of active) controller.abort(); layer.remove() }
  }, [map, url, maxNativeZoom])
  return null
}
