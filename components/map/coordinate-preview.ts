import { loadArcgisRasterTile, paintResolvedRasterTile } from '@/lib/arcgis-raster'

export const PREVIEW_ZOOM = 16
export const PREVIEW_WIDTH = 300
export const PREVIEW_HEIGHT = 134
const TILE_SIZE = 256
const MAX_LATITUDE = 85.05112878

type PreviewTile = { x: number; y: number; left: number; top: number }
export type CoordinatePreviewFrame = { zoom: number; width: number; height: number }
const DEFAULT_FRAME: CoordinatePreviewFrame = { zoom: PREVIEW_ZOOM, width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT }

/** Web Mercator pixel offsets relative to the precisely selected point.
 * Wrap columns across the antimeridian without shifting the center marker. */
export function planCoordinatePreview(lat: number, lng: number, frame: CoordinatePreviewFrame = DEFAULT_FRAME): PreviewTile[] {
  const { zoom, width, height } = frame
  if (!Number.isInteger(zoom) || zoom < 1 || zoom > 19 || !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 1024 || height > 1024) return []
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > MAX_LATITUDE || Math.abs(lng) > 180) return []
  const count = 2 ** zoom
  const world = count * TILE_SIZE
  const rad = lat * Math.PI / 180
  const centerX = (lng + 180) / 360 * world
  const centerY = (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2 * world
  const left = centerX - width / 2
  const top = centerY - height / 2
  const tiles: PreviewTile[] = []
  for (let y = Math.floor(top / TILE_SIZE); y < Math.ceil((top + height) / TILE_SIZE); y++) {
    if (y < 0 || y >= count) return []
    for (let x = Math.floor(left / TILE_SIZE); x < Math.ceil((left + width) / TILE_SIZE); x++) {
      tiles.push({ x: ((x % count) + count) % count, y, left: x * TILE_SIZE - left, top: y * TILE_SIZE - top })
    }
  }
  return tiles
}

/** Reuse the atlas's existing raster cache and geographically correct fallback.
 * Only show the preview once the complete image is painted. */
export async function drawCoordinatePreview(canvas: HTMLCanvasElement, lat: number, lng: number, signal: AbortSignal, frame: CoordinatePreviewFrame = DEFAULT_FRAME) {
  const tiles = planCoordinatePreview(lat, lng, frame)
  if (!tiles.length) throw new Error('Satellite preview unavailable for this location')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Satellite preview canvas unavailable')
  canvas.width = frame.width
  canvas.height = frame.height
  const loaded = await Promise.all(tiles.map(async tile => {
    const raster = await loadArcgisRasterTile('drishti-raster://satellite/' + frame.zoom + '/' + tile.x + '/' + tile.y, signal)
    const image = document.createElement('canvas')
    image.width = image.height = TILE_SIZE
    await paintResolvedRasterTile(image, raster, signal)
    return { tile, image }
  }))
  if (signal.aborted) throw new DOMException('Preview cancelled', 'AbortError')
  for (const { tile, image } of loaded) context.drawImage(image, tile.left, tile.top)
}
