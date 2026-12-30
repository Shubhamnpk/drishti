import type { Map as LibreMap } from 'maplibre-gl'
import { AREA_UNITS, formatAreaIn, type AreaUnitKey } from '@/lib/area-units'
import { sampleElevationPath, type ElevationProfile } from '@/lib/elevation'
import { edgePoint, measureDistanceM, measureEdge, measurePath, traceMeasurePath, type MeasurePoint } from '@/lib/measure-geometry'
import { areaFeature, downloadMeasureFile, measureFileStem, type SavedMeasureArea } from './saved-measures'

export async function downloadMeasureReport(area: SavedMeasureArea, unit: AreaUnitKey, profile?: ElevationProfile | null) {
  const closed = area.kind !== 'line'
  const elevation = profile ?? await sampleElevationPath(area.points, closed)
  const complete = elevation.available && elevation.samples.length === elevation.requestedSamples
  const report = {
    version: 1,
    exported_at: new Date().toISOString(),
    ...(closed ? { area: areaFeature(area) } : { line: areaFeature(area), distance_m: area.perimeterM }),
    horizontal_method: 'WGS 84 ellipsoidal geodesics',
    ...(closed ? { preferred_area_unit: unit } : {}),
    ...(closed ? { area_display: Object.fromEntries(AREA_UNITS.map(({ key }) => [key, formatAreaIn(key, area.areaM2)])) } : {}),
    vertices: area.points.map(({ lat, lng }, i) => ({
      number: i + 1,
      longitude: lng,
      latitude: lat,
      edge_to_next_m: !closed && i === area.points.length - 1 ? null : measureDistanceM(area.points[i], area.points[(i + 1) % area.points.length]),
    })),
    elevation: {
      source: 'Mapzen Terrarium DEM (AWS Open Data)',
      coverage: closed ? 'Boundary' : 'Path',
      status: complete ? 'complete' : elevation.available ? 'partial' : 'unavailable',
      tile_zoom: elevation.tileZoom,
      requested_samples: elevation.requestedSamples,
      ...(closed ? { boundary_length_m: elevation.totalM } : { path_length_m: elevation.totalM }),
      sample_spacing_m: elevation.requestedSamples > 1 ? elevation.totalM / (elevation.requestedSamples - 1) : null,
      summary: elevation.available ? {
        minimum_m: elevation.minM,
        maximum_m: elevation.maxM,
        average_m: elevation.avgM,
        ascent_m: complete ? elevation.gainM : null,
        descent_m: complete ? elevation.lossM : null,
      } : null,
      samples: elevation.samples.map(({ lat, lng, elevation, distanceM }) => ({
        longitude: lng, latitude: lat, elevation_m: elevation, ...(closed ? { along_boundary_m: distanceM } : { along_path_m: distanceM }),
      })),
    },
  }
  downloadMeasureFile(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }), `${measureFileStem(area.name)}-measurement.json`)
}

type LineScreenPoint = { x: number; y: number }
type LineLabelBox = { x: number; y: number; w: number; h: number }

function overlapsLabel(a: LineLabelBox, b: LineLabelBox) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
}

/** Route midpoint by measured WGS84 distance, not by screen-pixel distance or vertex count. */
export function lineMeasurementAnchors(points: readonly MeasurePoint[]) {
  const length = measurePath(points, false).lengthM
  if (points.length < 2 || !Number.isFinite(length) || length <= 0) return null
  let remaining = length / 2
  for (let i = 1; i < points.length; i++) {
    const edge = measureEdge(points[i - 1], points[i])
    if (remaining <= edge.s13) return { length, start: points[0], end: points[points.length - 1], midpoint: edgePoint(edge, Math.max(0, remaining)) }
    remaining -= edge.s13
  }
  return null
}

function intersectsLineBox(a: LineScreenPoint, b: LineScreenPoint, box: LineLabelBox) {
  // Liang–Barsky clip of a projected segment against the label rectangle.
  const dx = b.x - a.x, dy = b.y - a.y
  const p = [-dx, dx, -dy, dy], q = [a.x - box.x, box.x + box.w - a.x, a.y - box.y, box.y + box.h - a.y]
  let low = 0, high = 1
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue }
    const t = q[i] / p[i]
    if (p[i] < 0) low = Math.max(low, t)
    else high = Math.min(high, t)
    if (low > high) return false
  }
  return true
}

function selectLineLabelBox(anchor: LineScreenPoint, w: number, h: number, width: number, height: number, route: readonly LineScreenPoint[], reserved: LineLabelBox[]) {
  let best: LineLabelBox | null = null, bestScore = Infinity
  for (const gap of [18, 36, 56, 80]) {
    for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
      const x = Math.max(10, Math.min(width - w - 10, anchor.x + dx * (gap + w / 2) - w / 2))
      const y = Math.max(10, Math.min(height - h - 10, anchor.y + dy * (gap + h / 2) - h / 2))
      const box = { x, y, w, h }
      const overlap = reserved.reduce((sum, other) => sum + overlapsLabel(box, other), 0)
      const crossesRoute = route.some((point, i) => i > 0 && intersectsLineBox(route[i - 1], point, box))
      const score = overlap * 10000 + (crossesRoute ? 500 : 0) + Math.hypot(x + w / 2 - anchor.x, y + h / 2 - anchor.y)
      if (score < bestScore) { bestScore = score; best = box }
    }
  }
  return best!
}

function formatLineLength(metres: number) {
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(metres >= 1000 ? metres / 1000 : metres)
  return formatted + (metres >= 1000 ? ' km' : ' m')
}

/** Label the actual projected route; label positioning may move, but markers stay exact.
 * This renderer is used only for open-line PNGs. */
export function drawLineMapAnnotations(
  ctx: CanvasRenderingContext2D, points: readonly MeasurePoint[],
  project: (point: MeasurePoint) => LineScreenPoint, width: number, height: number,
) {
  const anchors = lineMeasurementAnchors(points)
  if (!anchors) return
  const start = project(anchors.start), end = project(anchors.end), middle = project(anchors.midpoint)
  const route = traceMeasurePath(points, false).map(project)
  const close = Math.hypot(start.x - end.x, start.y - end.y) < 24
  const reserved: LineLabelBox[] = [
    // Existing scale bar and compass, plus the two exact endpoint markers.
    { x: 22, y: height - 98, w: 205, h: 90 },
    { x: width - 97, y: 12, w: 85, h: 90 },
    { x: start.x - 16, y: start.y - 16, w: 32, h: 32 },
    { x: end.x - 16, y: end.y - 16, w: 32, h: 32 },
  ]
  // All labels use a single paper/ink palette to read like a survey plan,
  // rather than three unrelated status badges.
  const ink = '#0f172a', paper = '#f8fafc'
  const annotations = [
    { anchor: start, text: 'Start', caption: null, size: 19 },
    { anchor: end, text: 'End', caption: null, size: 19 },
    { anchor: middle, text: formatLineLength(anchors.length), caption: 'TOTAL DISTANCE', size: 25 },
  ]
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const { anchor, text, caption, size } of annotations) {
    ctx.font = '600 ' + size + 'px system-ui, sans-serif'
    let labelWidth = ctx.measureText(text).width
    if (caption) {
      ctx.font = '600 12px system-ui, sans-serif'
      labelWidth = Math.max(labelWidth, ctx.measureText(caption).width)
    }
    const box = selectLineLabelBox(anchor, Math.ceil(labelWidth) + (caption ? 32 : 24), caption ? 59 : 34, width, height, route, reserved)
    reserved.push({ x: box.x - 5, y: box.y - 5, w: box.w + 10, h: box.h + 10 })
    const tip = {
      x: Math.max(box.x, Math.min(box.x + box.w, anchor.x)),
      y: Math.max(box.y, Math.min(box.y + box.h, anchor.y)),
    }
    // A narrow white casing keeps the charcoal leader readable on either
    // dark imagery or a pale topographic background without heavy shadows.
    ctx.beginPath()
    ctx.moveTo(anchor.x, anchor.y)
    ctx.lineTo(tip.x, tip.y)
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke()
    ctx.strokeStyle = ink; ctx.lineWidth = 1.25; ctx.stroke()
    ctx.fillStyle = paper
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 1
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath(); ctx.roundRect(box.x, box.y, box.w, box.h, 3); ctx.fill(); ctx.stroke()
    } else {
      ctx.fillRect(box.x, box.y, box.w, box.h); ctx.strokeRect(box.x, box.y, box.w, box.h)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const centerX = box.x + box.w / 2
    if (caption) {
      ctx.font = '600 12px system-ui, sans-serif'
      ctx.fillStyle = '#475569'
      ctx.fillText(caption, centerX, box.y + 16)
      ctx.font = '700 ' + size + 'px system-ui, sans-serif'
      ctx.fillStyle = ink
      ctx.fillText(text, centerX, box.y + 39)
    } else {
      ctx.font = '600 ' + size + 'px system-ui, sans-serif'
      ctx.fillStyle = ink
      ctx.fillText(text, centerX, box.y + box.h / 2)
    }
  }
  // Circle denotes the survey start; the diamond identifies the end.
  // Both symbols are centered on the original projected vertices. For
  // almost coincident endpoints, the larger start ring frames the smaller end mark.
  ctx.beginPath()
  ctx.arc(start.x, start.y, close ? 14 : 10, 0, 2 * Math.PI)
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke()
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke()
  if (!close) {
    ctx.beginPath()
    ctx.arc(start.x, start.y, 3, 0, 2 * Math.PI)
    ctx.fillStyle = paper; ctx.fill()
  }
  const radius = close ? 5 : 9
  ctx.beginPath()
  ctx.moveTo(end.x, end.y - radius)
  ctx.lineTo(end.x + radius, end.y)
  ctx.lineTo(end.x, end.y + radius)
  ctx.lineTo(end.x - radius, end.y)
  ctx.closePath()
  ctx.fillStyle = paper; ctx.fill()
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5; ctx.stroke()
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke()
  ctx.restore()
}

export async function downloadMeasureImage(area: SavedMeasureArea, unit: AreaUnitKey, sourceMap: LibreMap | null) {
  const basemap = sourceMap?.getStyle()?.sources['atlas-base']
  if (basemap?.type !== 'raster') throw new Error('Basemap unavailable')
  const { Map, LngLatBounds } = await import('maplibre-gl')
  const width = 1400
  const mapHeight = 830
  const mapTop = 118
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = mapTop + mapHeight + 56
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image canvas unavailable')
  const container = document.createElement('div')
  container.setAttribute('aria-hidden', 'true')
  Object.assign(container.style, {
    position: 'fixed', left: '-10000px', top: '0', width: `${width}px`, height: `${mapHeight}px`,
  })
  document.body.append(container)
  let map: LibreMap | undefined
  try {
    const closed = area.kind !== 'line'
    const path = traceMeasurePath(area.points, closed)
    const bounds = new LngLatBounds()
    for (const point of path) bounds.extend(point)
    map = new Map({
      container, bounds, fitBoundsOptions: { padding: 105, maxZoom: 22 },
      interactive: false, attributionControl: false, pixelRatio: 1,
      renderWorldCopies: false, fadeDuration: 0, refreshExpiredTiles: false,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      style: {
        version: 8,
        sources: { basemap },
        layers: [
          { id: 'background', type: 'background', paint: { 'background-color': '#e2e8f0' } },
          { id: 'basemap', type: 'raster', source: 'basemap', paint: { 'raster-fade-duration': 0 } },
        ],
      },
    })
    const exportMap = map
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Basemap timed out')), 12000)
      const done = () => { window.clearTimeout(timeout); resolve() }
      const fail = () => { window.clearTimeout(timeout); reject(new Error('Basemap could not load')) }
      exportMap.once('idle', done)
      exportMap.once('error', fail)
    })
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(map.getCanvas(), 0, mapTop, width, mapHeight)
    ctx.beginPath()
    path.forEach((point, i) => {
      const { x, y } = exportMap.project(point)
      if (i === 0) ctx.moveTo(x, y + mapTop)
      else ctx.lineTo(x, y + mapTop)
    })
    if (closed) {
      ctx.closePath()
      ctx.fillStyle = '#ef444449'
      ctx.fill()
    }
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.strokeStyle = '#b91c1c'
    ctx.lineWidth = 5
    ctx.stroke()

    if (!closed) {
      ctx.save()
      ctx.translate(0, mapTop)
      drawLineMapAnnotations(ctx, area.points, point => exportMap.project(point), width, mapHeight)
      ctx.restore()
    }

    const scaleX = 50
    const scaleY = mapHeight - 43
    const scaleStart = exportMap.unproject([scaleX, scaleY])
    const scaleEdge = measureEdge(scaleStart, exportMap.unproject([scaleX + 160, scaleY]))
    const decade = 10 ** Math.floor(Math.log10(scaleEdge.s13))
    const scaleM = ([5, 2, 1].find(step => step * decade <= scaleEdge.s13) ?? 1) * decade
    const scaleEndX = exportMap.project(edgePoint(scaleEdge, scaleM)).x
    const scaleLabel = scaleM >= 1000 ? `${scaleM / 1000} km` : `${Number(scaleM.toPrecision(2))} m`
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(34, mapTop + mapHeight - 84, Math.max(104, scaleEndX - scaleX + 32), 58)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 18px system-ui, sans-serif'
    ctx.fillText(scaleLabel, scaleX, mapTop + scaleY - 10)
    ctx.fillRect(scaleX, mapTop + scaleY, scaleEndX - scaleX, 3)
    ctx.fillRect(scaleX, mapTop + scaleY - 4, 3, 10)
    ctx.fillRect(scaleEndX - 3, mapTop + scaleY - 4, 3, 10)
    const northX = width - 60
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(northX - 22, mapTop + 26, 44, 66)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.fillText('N', northX, mapTop + 81)
    ctx.textAlign = 'start'
    ctx.beginPath()
    ctx.moveTo(northX, mapTop + 37)
    ctx.lineTo(northX + 10, mapTop + 60)
    ctx.lineTo(northX - 10, mapTop + 60)
    ctx.fill()

    ctx.fillStyle = '#0f172a'
    ctx.font = '700 38px system-ui, sans-serif'
    ctx.fillText(area.name, 36, 51, width - 72)
    ctx.font = '24px system-ui, sans-serif'
    const boundary = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(closed ? area.perimeterM : measurePath(area.points, false).lengthM)
    if (closed) ctx.fillText(`Area ${formatAreaIn(unit, area.areaM2)}   ·   Boundary ${boundary} m`, 36, 90, width - 72)
    else ctx.fillText(`Distance ${boundary} m`, 36, 90, width - 72)
    const attribution = new DOMParser().parseFromString(basemap.attribution ?? '', 'text/html').body.textContent ?? ''
    ctx.fillStyle = '#334155'
    ctx.font = '18px system-ui, sans-serif'
    ctx.fillText(['Drishti', 'WGS 84 map measurement', attribution].filter(Boolean).join('  ·  '), 36, canvas.height - 21, width - 72)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(image => image ? resolve(image) : reject(new Error('PNG encoding failed')), 'image/png'),
    )
    downloadMeasureFile(blob, `${measureFileStem(area.name)}-map.png`)
  } finally {
    map?.remove()
    container.remove()
  }
}
