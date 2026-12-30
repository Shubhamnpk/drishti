import { drawCoordinatePreview, type CoordinatePreviewFrame } from './coordinate-preview'
import { downloadMeasureFile, measureFileStem } from './saved-measures'
import type { SavedMapPoint } from './saved-points'

// At z17 this frames roughly the same neighborhood as the compact z16 preview,
// but exports native map pixels rather than upscaling the card thumbnail.
export const COORDINATE_EXPORT_FRAME: CoordinatePreviewFrame = { zoom: 17, width: 840, height: 400 }
const MARGIN = 32
const MAP_TOP = 132
const FOOTER_HEIGHT = 138

export function coordinateImageDetails(point: SavedMapPoint) {
  const name = point.name.trim() || 'Saved location'
  const locality = [point.place, point.district, point.province]
    .filter((value): value is string => !!value?.trim())
    .map(value => value.trim())
    .filter((value, index, all) => all.indexOf(value) === index)
    .join(' · ')
  return {
    name,
    locality,
    latitude: String(point.lat),
    longitude: String(point.lng),
    elevation: point.elevationM != null && Number.isFinite(point.elevationM)
      ? 'Approx. ' + Math.round(point.elevationM).toLocaleString('en-US') + ' m above sea level'
      : 'Elevation unavailable',
  }
}

/** North-up image framing and exact marker position; no WebGL context needed. */
export function coordinateImageLayout(frame: Pick<CoordinatePreviewFrame, 'width' | 'height'> = COORDINATE_EXPORT_FRAME) {
  return {
    width: frame.width + MARGIN * 2,
    height: MAP_TOP + frame.height + FOOTER_HEIGHT,
    map: { x: MARGIN, y: MAP_TOP, width: frame.width, height: frame.height },
    pin: { x: MARGIN + frame.width / 2, y: MAP_TOP + frame.height / 2 },
  }
}

function drawText(ctx: CanvasRenderingContext2D, content: string, x: number, y: number, size: number, weight: number, color: string, family: string, maxWidth: number) {
  // Long names and Nepali text remain within the card without clipping.
  let fontSize = size
  ctx.font = weight + ' ' + fontSize + 'px ' + family
  while (fontSize > 14 && ctx.measureText(content).width > maxWidth) {
    fontSize--
    ctx.font = weight + ' ' + fontSize + 'px ' + family
  }
  ctx.fillStyle = color
  ctx.fillText(content, x, y, maxWidth)
}

export function paintCoordinateImage(ctx: CanvasRenderingContext2D, image: CanvasImageSource, point: SavedMapPoint, family = 'system-ui, "Nirmala UI", sans-serif') {
  const layout = coordinateImageLayout()
  const { map, pin } = layout
  const { name, locality, latitude, longitude, elevation } = coordinateImageDetails(point)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, layout.width, layout.height)
  const width = layout.width - 2 * MARGIN

  drawText(ctx, 'DRISHTI  /  SAVED LOCATION', MARGIN, 32, 15, 700, '#64748b', family, width)
  drawText(ctx, name, MARGIN, 76, 36, 700, '#0f172a', family, width)
  drawText(ctx, locality || 'Pinned coordinates', MARGIN, 107, 20, 500, '#475569', family, width)

  ctx.drawImage(image, map.x, map.y, map.width, map.height)
  // The marker's center equals the selected coordinate's projected pixel.
  // A target marker avoids the ambiguity of a shifted pin icon's tip.
  ctx.save()
  ctx.shadowColor = '#0009'
  ctx.shadowBlur = 9
  ctx.beginPath()
  ctx.arc(pin.x, pin.y, 16, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.beginPath()
  ctx.arc(pin.x, pin.y, 12, 0, Math.PI * 2)
  ctx.strokeStyle = '#b91c1c'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(pin.x, pin.y, 4, 0, Math.PI * 2)
  ctx.fillStyle = '#b91c1c'
  ctx.fill()
  ctx.restore()

  // The raster is Web Mercator, north-up. Keep attribution in the exported image.
  const northX = map.x + map.width - 24
  const northY = map.y + 30
  ctx.fillStyle = '#0f172add'
  ctx.fillRect(northX - 15, northY - 20, 30, 44)
  ctx.beginPath()
  ctx.moveTo(northX, northY - 13)
  ctx.lineTo(northX - 8, northY + 3)
  ctx.lineTo(northX + 8, northY + 3)
  ctx.closePath()
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = '700 13px ' + family
  ctx.fillText('N', northX, northY + 18)
  ctx.textAlign = 'left'

  const footerTop = map.y + map.height
  const half = width / 2
  drawText(ctx, 'LATITUDE', MARGIN, footerTop + 26, 14, 700, '#64748b', family, half - 16)
  drawText(ctx, latitude + '°', MARGIN, footerTop + 51, 21, 600, '#0f172a', family, half - 16)
  drawText(ctx, 'LONGITUDE', MARGIN + half, footerTop + 26, 14, 700, '#64748b', family, half - 16)
  drawText(ctx, longitude + '°', MARGIN + half, footerTop + 51, 21, 600, '#0f172a', family, half - 16)
  drawText(ctx, elevation, MARGIN, footerTop + 82, 17, 500, '#334155', family, width)
  drawText(ctx, 'Imagery © Esri, Maxar — World Imagery  |  WGS 84 coordinates', MARGIN, footerTop + 115, 14, 500, '#475569', family, width)
}

export async function downloadCoordinateImage(point: SavedMapPoint): Promise<void> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 20000)
  try {
    const mapCanvas = document.createElement('canvas')
    await drawCoordinatePreview(mapCanvas, point.lat, point.lng, controller.signal, COORDINATE_EXPORT_FRAME)
    const canvas = document.createElement('canvas')
    const { width, height } = coordinateImageLayout()
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Coordinate image canvas unavailable')
    const family = getComputedStyle(document.body).fontFamily || 'system-ui, "Nirmala UI", sans-serif'
    paintCoordinateImage(ctx, mapCanvas, point, family)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(image => image ? resolve(image) : reject(new Error('Coordinate image encoding failed')), 'image/png'),
    )
    downloadMeasureFile(blob, measureFileStem(point.name) + '-location.png')
  } finally {
    window.clearTimeout(timeout)
    controller.abort()
  }
}
