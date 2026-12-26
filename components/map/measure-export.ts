import type { Map as LibreMap } from 'maplibre-gl'
import { AREA_UNITS, formatAreaIn, type AreaUnitKey } from '@/lib/area-units'
import { sampleElevationPath, type ElevationProfile } from '@/lib/elevation'
import { edgePoint, measureDistanceM, measureEdge, traceMeasurePath } from '@/lib/measure-geometry'
import { areaFeature, downloadMeasureFile, measureFileStem, type SavedMeasureArea } from './saved-measures'

export async function downloadMeasureReport(area: SavedMeasureArea, unit: AreaUnitKey, profile?: ElevationProfile | null) {
  const elevation = profile ?? await sampleElevationPath(area.points, true)
  const complete = elevation.available && elevation.samples.length === elevation.requestedSamples
  const report = {
    version: 1,
    exported_at: new Date().toISOString(),
    area: areaFeature(area),
    horizontal_method: 'WGS 84 ellipsoidal geodesics',
    preferred_area_unit: unit,
    area_display: Object.fromEntries(AREA_UNITS.map(({ key }) => [key, formatAreaIn(key, area.areaM2)])),
    vertices: area.points.map(({ lat, lng }, i) => ({
      number: i + 1,
      longitude: lng,
      latitude: lat,
      edge_to_next_m: measureDistanceM(area.points[i], area.points[(i + 1) % area.points.length]),
    })),
    elevation: {
      source: 'Mapzen Terrarium DEM (AWS Open Data)',
      coverage: 'Boundary',
      status: complete ? 'complete' : elevation.available ? 'partial' : 'unavailable',
      tile_zoom: elevation.tileZoom,
      requested_samples: elevation.requestedSamples,
      boundary_length_m: elevation.totalM,
      sample_spacing_m: elevation.requestedSamples > 1 ? elevation.totalM / (elevation.requestedSamples - 1) : null,
      summary: elevation.available ? {
        minimum_m: elevation.minM,
        maximum_m: elevation.maxM,
        average_m: elevation.avgM,
        ascent_m: complete ? elevation.gainM : null,
        descent_m: complete ? elevation.lossM : null,
      } : null,
      samples: elevation.samples.map(({ lat, lng, elevation, distanceM }) => ({
        longitude: lng, latitude: lat, elevation_m: elevation, along_boundary_m: distanceM,
      })),
    },
  }
  downloadMeasureFile(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }), `${measureFileStem(area.name)}-measurement.json`)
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
    const path = traceMeasurePath(area.points, true)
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
    ctx.closePath()
    ctx.fillStyle = '#ef444449'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.strokeStyle = '#b91c1c'
    ctx.lineWidth = 5
    ctx.stroke()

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
    const boundary = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(area.perimeterM)
    ctx.fillText(`Area ${formatAreaIn(unit, area.areaM2)}   ·   Boundary ${boundary} m`, 36, 90, width - 72)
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
