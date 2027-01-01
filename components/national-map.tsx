'use client'

import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'
import { localizeDigits } from '@/lib/i18n'
import { useMapLanguage } from '@/components/map/map-language'
import { Component, startTransition, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Waves, CalendarDays, MapPin, ArrowLeft, Zap, Building2, Activity, History,
  AlertTriangle, CloudRain, SunMedium, Navigation, Landmark, TreePine,
  Plus, Minus, RotateCcw, SlidersHorizontal, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X, Sun, Moon,
  Maximize, Minimize, Expand, Search, Check, Eraser, Clock3, Undo2, Layers as LayersIcon, Ruler, Copy, Link2, Mountain, Download, Save, Trash2, Info,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { snapsToMeasureStart, useMapLibreMeasure } from '@/components/map/maplibre-measure'
import { useSavedMeasurementLayer, SAVED_MEASUREMENT_MIN_ZOOM } from '@/components/map/saved-measurement-layer'
import { downloadMeasureArea, readSavedMeasureAreas, writeSavedMeasureAreas, type SavedMeasureArea } from '@/components/map/saved-measures'
import { historyTileAt, queryWaybackChanges, type WaybackAvailability } from '@/lib/wayback-history'
import { LANDSAT_HISTORY_YEARS, LANDSAT_MAX_NATIVE_ZOOM, LANDSAT_HISTORY_ATTRIBUTION, LANDSAT_HISTORY_DESCRIPTION, historicalImageryTileUrl, isLandsatHistoryYear } from '@/components/map/historical-imagery'
import { SavedAreaLibrary, type SavedAreaExportFormat } from '@/components/map/saved-area-library'
import { CoordinateCard } from '@/components/map/coordinate-card'
import { RegionPlacePicker } from '@/components/map/region-place-picker'
import { fetchWardBoundaries, pointInGeometry, resolveViewportWard, WARD_VIEWPORT_MIN_ZOOM, type WardBoundary } from '@/lib/viewport-geography'
import { formatMapPoint, readSavedMapPoints, writeSavedMapPoints, type MapPointDetails, type SavedMapPoint } from '@/components/map/saved-points'
import { COORDINATE_SEARCH_ZOOM, isCoordinateQuery, parseCoordinateQuery } from '@/lib/coordinate-search'
import { placeIntentHits } from '@/lib/place-search'
import { ARCGIS_NATIVE_MAX_ZOOM, arcgisRasterTemplate } from '@/lib/arcgis-raster'
import { AREA_UNITS, formatAreaIn, imperialAreaLine, metricAreaLine, type AreaUnitKey } from '@/lib/area-units'
import { sampleElevationPath, type ElevationProfile } from '@/lib/elevation'
import { isSimpleMeasureRing, measureDistanceM, measurePath, type MeasurePoint as Pt } from '@/lib/measure-geometry'
import { projects, projectProgressLabel, slugify } from '@/lib/data'
import { projectSite } from '@/lib/projects/coords'
import { forecastDayLabel, isNptDay, isDayBySun, shortClock } from '@/lib/time'
import { formatNpr, formatNprText, formatNum } from '@/lib/currency'
import { matchDistricts } from '@/lib/geo'
import { fetchBipadDistricts, fetchDistrictPolygons, fetchLocalDistricts, districtsFromPolygons, provinceBbox, normName, fetchLocalMunicipalities, canonDistrictKey, fetchProvinceShapes, type BipadDistrict, type LocalDistrict, type LocalMunicipality } from '@/lib/district-geo'
import { fetchProtectedAreas, type ProtectedArea } from '@/lib/protected-areas'
import { changedPanels, pushPanels, topPanel, PANEL_ORDER, type PanelKey, type PanelSignatures } from '@/lib/panel-stack'
import { fetchHydroProjects, hydroKind, HYDRO_KIND_COLOR, HYDRO_KIND_LABEL, type HydroProject, type HydroKind } from '@/lib/hydro'
import { fetchNepalQuakes, fetchCurrentWeather, fetchCurrentPm25, fetchHourlyTemps, fetchPm25Grid, NEPAL_PM25_GRID, type NepalQuake, type CurrentWeather } from '@/lib/meteo'
import { timeAgoLong } from '@/lib/time'
import { WeatherIcon } from '@/components/weather-icon'
import { skyKind } from '@/lib/condition'
import { hazardPinSvg } from '@/lib/hazard-svg'
import { loadHighway, mappedHighwayLengthM, prebuiltHighways, roadRefKey } from '@/lib/prebuilt-highways'
import { highwayRegister, highwayMetadata, highwayPresentation, highwayListTitle, matchesHighway, HIGHWAY_LIVE_SOURCE } from '@/lib/highway-register'
import { fetchDhmForecast } from '@/lib/dhm'
import { fetchBipadIncidents, fetchBipadRainStationsAll, fetchBipadRiverStationsAll, fetchBipadDistrictProfile, fetchBipadDistrictIds, fetchBipadQuakeRisk, fetchBipadRoadBlocks, fetchBipadPalikaCensus, fetchBipadDistrictVulnerability, fetchBipadHazards, fetchBipadIncidentDetail, fetchBipadLoss, fetchBipadIncidentPlace, type PalikaCensus } from '@/lib/bipad'
import type { BipadIncident, BipadStation, DistrictProfile, DistrictVulnerability, BipadQuakeRisk, BipadRoadBlock, BipadHazard, BipadIncidentDetail, BipadLoss, BipadIncidentPlace } from '@/lib/bipad'
import { DISTRICTS as PLACE_DISTRICTS, LOCAL_UNITS, PROVINCES as PLACE_PROVINCES } from '@/lib/geo-constants'
import { districtFacts } from '@/lib/district-facts'
import { districtPostalCode, palikaPostalCode } from '@/lib/postal-codes'
import { fetchNsoWardPopulation, nsoDistrictCode, nsoMunicipalityCode, nsoProvinceCodeForName } from '@/lib/nso-census'
import { palikaFact } from '@/lib/palika-facts'
import { useTheme } from '@/components/theme-provider'
import type { Atlas3DFeature } from '@/components/national-map-3d'
import type { CanvasSource, Map as MapLibreMap } from 'maplibre-gl'
import type { Map as LeafletMap } from 'leaflet'
import { chooseMapEngine, resolveMapPlace } from '@/components/map/map-engine'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MapLayerBar, type Layers } from '@/components/map/layers-panel'
import { AtlasOverview } from '@/components/map/atlas-overview'
import { capitalIcon, hydroIcon, hydroPinScale, incidentIcon, INCIDENT_PIN_SCALE, quakeIcon, riverIcon, RIVER_PIN_SCALE, skyIcon } from '@/components/map/atlas-pin-icons'
import { DATA_FOLDERS, dataColor, dataGradient, withDataVariant } from '@/components/map/data-maps'

const LeafletAtlas = dynamic(() => import('@/components/map/leaflet-atlas').then(m => m.LeafletAtlas), { ssr: false })

class AtlasEngineBoundary extends Component<{ children: ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFallback() }
  render() { return this.state.failed ? null : this.props.children }
}

const NationalMap3D = dynamic(() => import('@/components/national-map-3d').then(m => m.NationalMap3D), { ssr: false })
const LineChart = dynamic(() => import('@/components/charts').then(m => m.LineChart), { ssr: false })
const DataCatalogPanel = dynamic(() => import('@/components/map/data-catalog').then(m => m.DataCatalogPanel), { ssr: false })

const PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] as const

/** Local geojson uses numeric ids 1–7 ("Province No. 1/2" for Koshi/Madhesh): match by id, never by name. */
const PROVINCE_ID_TO_NAME: Record<number, string> = {
  1: 'Koshi', 2: 'Madhesh', 3: 'Bagmati', 4: 'Gandaki', 5: 'Lumbini', 6: 'Karnali', 7: 'Sudurpashchim',
}

const PROVINCE_NAME_TO_NUM: Record<string, number> = {
  Koshi: 1, Madhesh: 2, Bagmati: 3, Gandaki: 4, Lumbini: 5, Karnali: 6, Sudurpashchim: 7,
}

const STATUS_COLOR: Record<string, string> = {
  Completed: '#0d7c5f',
  'On track': '#16a34a',
  'At risk': '#d97706',
  Delayed: '#dc2626',
}

/** Flood status from the BIPAD `status` string ("ABOVE DANGER/WARNING LEVEL"). */
function riverLevel(s: BipadStation): 'danger' | 'warn' | 'ok' {
  const st = (s.status ?? '').toUpperCase()
  const above = st.includes('ABOVE')
  if (above && st.includes('DANGER')) return 'danger'
  if (above && st.includes('WARNING')) return 'warn'
  return 'ok'
}

const RIVER_LEVEL_COLOR: Record<'danger' | 'warn' | 'ok', string> = {
  danger: '#dc2626',
  warn: '#d97706',
  ok: '#16a34a',
}

const HYDRO_HEADER: Record<HydroKind, string> = {
  operation: 'linear-gradient(135deg, #22c55e 0%, #15803d 60%, #14532d 100%)',
  generation: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 60%, #1e3a8a 100%)',
  survey: 'linear-gradient(135deg, #f59e0b 0%, #b45309 60%, #92400e 100%)',
}

/** Municipality border by palika class. Borders only (no fill) so the map
 *  underneath stays visible. The 700-level shades hold against the pale
 *  basemap and the dark district outline without shouting. */
const MUNI_TYPE_COLOR: Record<string, string> = {
  Mahanagarpalika: '#6d28d9',
  Upamahanagarpalika: '#1d4ed8',
  Nagarpalika: '#0e7490',
  Gaunpalika: '#15803d',
}
/** Palikas of the ACTIVE district only. Same pattern as the province layer:
 *  one stable layer for the whole province, the active district picked out by a
 *  pure predicate (no per-district refetch or remount). A dark slate outline
 *  keeps the inner boundaries legible even when every palika shares one type
 *  colour (e.g. all-green rural districts). */
function muniStyle(f: any, activeKey: string | null, selected: string | null) {
  const on = activeKey != null && f?.properties?._dkey === activeKey
  // `fill: false` (not just fillOpacity:0) so an off-district palika has NO
  // painted area and cannot swallow clicks meant for the map beneath it.
  if (!on) return { opacity: 0, fillOpacity: 0, weight: 0, fill: false }
  const c = MUNI_TYPE_COLOR[f?.properties?._type] ?? '#0f766e'
  const picked = selected != null && f?.properties?._muni === selected
  // Nearly-transparent fill: keeps the interior clickable without tinting the
  // map, so the palika's land use stays readable underneath.
  return picked
    ? { color: '#0b4f3e', weight: 2.4, opacity: 1, fillColor: c, fillOpacity: 0.14, fill: true }
    : { color: c, weight: 1.25, opacity: 0.95, fillColor: c, fillOpacity: 0.06, fill: true }
}

/** Approximate polygon area in km² from lon/lat rings (ward shading only). */
function wardAreaKm2(geom: { type?: string; coordinates?: unknown } | null | undefined): number {
  if (!geom) return 0
  const polys: [number, number][][][] = geom.type === 'Polygon'
    ? [geom.coordinates as [number, number][][]]
    : geom.type === 'MultiPolygon' ? (geom.coordinates as [number, number][][][]) : []
  let total = 0
  for (const poly of polys) {
    if (!poly.length) continue
    const latScale = Math.cos((poly[0][0]?.[1] ?? 28) * Math.PI / 180)
    poly.forEach((ring, i) => {
      let sum = 0
      for (let j = 0; j < ring.length; j++) {
        const [x1, y1] = ring[j]
        const [x2, y2] = ring[(j + 1) % ring.length]
        sum += x1 * y2 - x2 * y1
      }
      total += (i === 0 ? 1 : -1) * (Math.abs(sum / 2) * 111.32 * latScale * 110.57)
    })
  }
  return total
}

/** Wards of the selected palika: outline only, no fill. The basemap places
 *  and roads underneath must stay readable, and the figures live in the
 *  ward card on click. The ward layer only ever covers the selected
 *  palika's own footprint, so handing hover to the wards inside it costs
 *  nothing outside: other palikas keep their own hover and click. */
function wardStyle(f: any, selected: number | null) {
  const picked = selected != null && f?.properties?._ward === selected
  if (picked) return { color: '#0b4f3e', weight: 2.4, opacity: 1, fillColor: '#0f9f79', fillOpacity: 0.02, fill: true }
  return { color: '#64748b', weight: 1.4, opacity: 1, fillColor: '#64748b', fillOpacity: 0.02, fill: true }
}

/** Wards carry no names, just numbers shown the same way place names are:
 *  a plain permanent label at each ward's centre, no special treatment.
 *  Leaflet allows one tooltip binding per layer, so hovering swaps the label
 *  for a detail tooltip (ward + figures, like palika tooltips) and leaving
 *  swaps the number back. */
function makeWardEach(onPick: (ward: number) => void) {
  return (f: any, l: any) => {
    const ward: number = f?.properties?._ward ?? 0
    const pop: number | null = f?.properties?._pop ?? null
    const area: number = f?.properties?._area ?? 0
    const detail = `Ward ${ward}${pop != null ? ` · ${pop.toLocaleString('en-US')} people` : ` · ${area.toFixed(1)} km²`}`
    const showNumber = () => {
      l.unbindTooltip()
      l.bindTooltip(String(ward), { permanent: true, direction: 'center', className: 'ward-num-label', opacity: 1 })
    }
    const showDetail = () => {
      l.unbindTooltip()
      l.bindTooltip(detail, { sticky: true, direction: 'top' })
      l.openTooltip()
    }
    showNumber()
    l.on('mouseover', showDetail)
    l.on('mouseout', showNumber)
    l.on('click', () => onPick(ward))
  }
}

/** Protected areas — a dark green rim with a bright translucent fill. The rim is
 *  what carries contrast on satellite imagery, where a mid-green fill over
 *  green forest camouflages itself. Core boundaries fill stronger than
 *  park-and-buffer footprints; a selected park gets the deepest rim. */
function parkStyle(f: any, activeKey: string | null, selectedPark: string | null) {
  const inActiveDistrict = activeKey != null && f?.properties?._dkey === activeKey
  const isSelected = selectedPark != null && f?.properties?._muni === selectedPark
  const core = f?.properties?.coverage !== 'park-and-buffer'
  if (isSelected) return { color: '#052e16', weight: 3.2, fillColor: '#4ade80', fillOpacity: 0.55, opacity: 1 }
  if (inActiveDistrict) return { color: '#14532d', weight: 2.8, fillColor: '#22c55e', fillOpacity: core ? 0.5 : 0.36, opacity: 1 }
  return { color: '#14532d', weight: 2.2, fillColor: '#22c55e', fillOpacity: core ? 0.42 : 0.26, opacity: 1 }
}

/** Hydropower marker: a water drop with a lightning bolt cut into it (hydro +
 *  power), sized by licensed capacity, coloured by licence kind. The bolt is the
 *  darker shade so it reads as a cut-out against the white drop. Colour is inline
 *  so it can never be lost to CSS load order or a stale bundle. */

const RAIN_HEAT_INTERVAL = 24
/** Readings past this are sensor faults, not weather (Nepal's 24 h records sit well under it). */
const RAIN_SANE_MM = 500
/** A gauge whose last reading is older than this is stale - kept out of a "now" heat map. */
const RAIN_FRESH_H = 48

/** A gauge's 24 h rainfall, or null when its reading is missing, implausible or stale. */
function rainReading(s: BipadStation): number | null {
  const avgs = Array.isArray(s.averages) ? s.averages : []
  const v = avgs.find(a => a?.interval === RAIN_HEAT_INTERVAL)?.value
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > RAIN_SANE_MM) return null
  const at = s.measuredOn ? Date.parse(s.measuredOn) : NaN
  if (Number.isNaN(at) || Date.now() - at > RAIN_FRESH_H * 3_600_000) return null
  return v
}

/** Drizzle → cloudburst. Colour climbs with the accumulation; alpha climbs with it too. */
const RAIN_RAMP: [number, [number, number, number]][] = [
  [0.2, [56, 189, 248]],
  [2, [34, 197, 94]],
  [6, [250, 204, 21]],
  [15, [249, 115, 22]],
  [30, [239, 68, 68]],
  [60, [190, 24, 93]],
]

/** The neutral band for a watched, rainless cell. Slate rather than near-white: the
 *  basemap is already pale, so a light grey wash would be invisible on it. */
const RAIN_NEUTRAL_RGB: [number, number, number] = [100, 116, 139]
/** Ground no gauge reaches at all: barely tinted, so a real hole stays distinguishable
 *  from "watched, and it did not rain". */
const RAIN_VEIL_A = 0.05
/** A watched-but-dry cell: a solid neutral cell, so the honeycomb reads across the dry
 *  half of the country without claiming rain there. */
const RAIN_DRY_A = 0.45
/** A gauge tints its cell out to the next gauge, but never past this reach, so we never
 *  paint rainfall over ground no gauge actually watches. Wide enough that the thin gauge
 *  network up in the high mountains still falls inside someone's cell. */
const RAIN_COVER_KM = 250
/** Field resolution: one sample per N screen px, smoothed up to full size afterwards.
 *  Small enough that the cell seams read as a honeycomb rather than a blur. */
const RAIN_SAMPLE_PX = 6
/** The canvas is oversized by this much on every side: panning inside the margin is free
 *  (Leaflet drags the pane), and a redraw only happens on zoom or past the margin. */
const RAIN_MARGIN_PX = 300
/** Spatial-bucket size for the nearest-gauge search. Kept small and fixed: sizing it to
 *  the gauge reach would put every gauge in the country in a sample's neighbourhood. */
const RAIN_BUCKET_PX = 48

function rainColor(mm: number): [number, number, number] {
  let c = RAIN_RAMP[0][1]
  for (const [at, rgb] of RAIN_RAMP) if (mm >= at) c = rgb
  return c
}

const RAIN_HEAT_GRADIENT =
  'linear-gradient(90deg, #38bdf8 0%, #22c55e 22%, #facc15 45%, #f97316 65%, #ef4444 82%, #be185d 100%)'

/** PM2.5 bands are the WHO 24 h air-quality guidelines and interim targets (15, 25, 35,
 *  50) with the guide value 5 at the clean end and the unhealthiest band on top. */
const PM25_RAMP: [number, [number, number, number]][] = [
  [5, [34, 197, 94]],
  [15, [250, 204, 21]],
  [25, [249, 115, 22]],
  [35, [239, 68, 68]],
  [50, [153, 27, 27]],
  [75, [126, 34, 206]],
]
/** A grid node owns its cell out to `coverKm`, so this reaches the half-diagonal of the
 *  ~0.4° sampling lattice - every point in Nepal still lands inside someone's cell. */
const PM25_COVER_KM = 45

function pm25Color(v: number): [number, number, number] {
  let c = PM25_RAMP[0][1]
  for (const [at, rgb] of PM25_RAMP) if (v >= at) c = rgb
  return c
}

const PM25_HEAT_GRADIENT =
  'linear-gradient(90deg, #22c55e 0%, #facc15 24%, #f97316 44%, #ef4444 62%, #991b1b 80%, #7e22ce 100%)'

const ROAD_STATUS: Record<string, { color: string; label: string }> = {
  CLOSED: { color: '#dc2626', label: 'Closed' },
  PARTIAL_OPEN: { color: '#f59e0b', label: 'Partially open' },
  OPEN: { color: '#16a34a', label: 'Reopened' },
}

/** Only live obstructions are mapped: DoR's `status` is the latest reported state, so
 *  reopened (OPEN) events are dropped rather than drawn as if the road were still shut. */
const roadBlocked = (r: BipadRoadBlock) => r.status === 'CLOSED' || r.status === 'PARTIAL_OPEN'
const roadClosed = (r: BipadRoadBlock) => r.status === 'CLOSED'

/** "NH03" and "NH3" are the same highway — group labels and the DoR log on this key. */

/** BIPAD's 24px line-art icons disappear at pin size, so incidents reuse the
 *  hydro/quake approach: a bold inline-SVG glyph on the hazard's own colour. */
function roadWhen(s?: string | null): string | null {
  if (!s) return null
  const d = new Date(s)
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000 || d.getFullYear() > 2100) return null
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** The shape the heat fields are clipped to: country, open province, or open district. */
type RainBoundary = { type?: string; features?: { properties?: { id?: number }; geometry?: unknown }[] } | null

type HeatSample = { id: number; lat: number; lon: number; v: number }
/** Colour for one field sample: `null` means no sample was within reach of that pixel. */
type HeatPaint = (v: number | null) => [number, number, number, number]

/** A nearest-sample wash on a coarse canvas field, shared by every heat layer: each field
 *  pixel takes the value of the nearest sample within `coverKm`, `paint` decides the RGBA,
 *  and the whole raster is clipped to the focused boundary. Extracted from the rain layer
 *  so a second indicator (PM2.5) gets the same pan/zoom/anchor behaviour for free. */
function HeatFieldLayer({
  map, paneName, samples, boundary, coverKm, paint,
  samplePx = RAIN_SAMPLE_PX, marginPx = RAIN_MARGIN_PX, bucketPx = RAIN_BUCKET_PX,
}: {
  map: MapLibreMap | null
  paneName: string
  samples: HeatSample[]
  boundary: RainBoundary
  coverKm: number
  paint: HeatPaint
  samplePx?: number
  marginPx?: number
  bucketPx?: number
}) {
  const points = useRef(samples)
  points.current = samples
  const edge = useRef(boundary)
  edge.current = boundary
  const paintRef = useRef(paint)
  paintRef.current = paint
  const drawRef = useRef<() => void>(() => {})
  const fieldRef = useRef<{ canvas: HTMLCanvasElement; img: ImageData; w: number; h: number } | null>(null)
  const clipRef = useRef<{ source: RainBoundary; path: Path2D; minX: number; minY: number; maxX: number; maxY: number } | null>(null)

  useEffect(() => {
    if (!map) return
    const canvas = document.createElement('canvas')
    let raf = 0
    let dirty = true

    /** Nepal's outline (the seven provinces joined) as a Path2D in scale-0 world pixels,
     *  plus its bounding box so sampling can skip everything outside the country.
     *  Leaflet projects the world linearly per zoom, so one build serves every zoom and
     *  the ~142k boundary vertices are never reprojected while panning or zooming. */
    const borderPath = (): { path: Path2D; minX: number; minY: number; maxX: number; maxY: number } | null => {
      const src = edge.current
      if (!src?.features?.length) return null
      if (clipRef.current?.source === src) return clipRef.current
      const path = new Path2D()
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const f of src.features) {
        const g = f.geometry as { type?: string; coordinates?: unknown } | undefined
        const polys =
          g?.type === 'Polygon' ? [g.coordinates as number[][][]]
            : g?.type === 'MultiPolygon' ? (g.coordinates as number[][][][])
              : []
        for (const poly of polys) {
          for (const ring of poly) {
            for (let i = 0; i < ring.length; i++) {
              const p = worldPixel(ring[i][0], ring[i][1], 0)
              if (i) path.lineTo(p.x, p.y)
              else path.moveTo(p.x, p.y)
              if (p.x < minX) minX = p.x
              if (p.x > maxX) maxX = p.x
              if (p.y < minY) minY = p.y
              if (p.y > maxY) maxY = p.y
            }
            path.closePath()
          }
        }
      }
      const built = { path, minX, minY, maxX, maxY }
      clipRef.current = { source: src, ...built }
      return built
    }

    drawRef.current = () => {
      if (!map.getLayer('atlas-region-fill') || map.isMoving() || !dirty) return
      dirty = false
      const size = map.getCanvas().getBoundingClientRect()
      const z = map.getZoom() + 1
      const m = marginPx
      const cw = Math.max(1, Math.round(size.width + m * 2))
      const ch = Math.max(1, Math.round(size.height + m * 2))
      const origin = { x: -m, y: -m }
      const topLeft = map.unproject([0, 0])
      const upperLeft = worldPixel(topLeft.lng, topLeft.lat, z)
      if (canvas.width !== cw) canvas.width = cw
      if (canvas.height !== ch) canvas.height = ch
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const scale = Math.pow(2, z)
      const pixelOrigin = upperLeft
      const bp = borderPath()
      // Nepal's outline in canvas px: outside it nothing is ever shown, so nothing is
      // sampled either (the canvas reaches a margin beyond the viewport, most of which is
      // India and Tibet).
      const cx0 = bp ? bp.minX * scale - (pixelOrigin.x + origin.x) : 0
      const cy0 = bp ? bp.minY * scale - (pixelOrigin.y + origin.y) : 0
      const cx1 = bp ? bp.maxX * scale - (pixelOrigin.x + origin.x) : cw
      const cy1 = bp ? bp.maxY * scale - (pixelOrigin.y + origin.y) : ch

      // Sample reach in screen px at this zoom (metres-per-pixel from the Web-Mercator scale).
      const metersPerPx = (156543.03392 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / Math.pow(2, z)
      const coverPx = (coverKm * 1000) / metersPerPx

      // Project the samples into canvas-local px, keeping only those a cell could reach.
      const cells: { x: number; y: number; v: number }[] = []
      for (const g of points.current) {
        const p = map.project([g.lon, g.lat])
        const x = p.x - origin.x
        const y = p.y - origin.y
        if (x < -coverPx || y < -coverPx || x > cw + coverPx || y > ch + coverPx) continue
        cells.push({ x, y, v: g.v })
      }

      const step = samplePx
      const w = Math.max(1, Math.ceil(cw / step))
      const h = Math.max(1, Math.ceil(ch / step))
      let field = fieldRef.current
      if (!field || field.w !== w || field.h !== h) {
        const fc = document.createElement('canvas')
        fc.width = w
        fc.height = h
        field = { canvas: fc, img: new ImageData(w, h), w, h }
        fieldRef.current = field
      }
      const { data } = field.img

      // Bucket the samples on a fixed, small cell so the common case tests a handful of
      // candidates instead of every sample in the country; the rare far-from-anyone sample
      // falls back to a full scan, which is what keeps remote valleys filled.
      const b = Math.max(step, Math.min(coverPx, bucketPx))
      const cols = Math.ceil(cw / b) + 1
      const rows = Math.ceil(ch / b) + 1
      const buckets: (number[] | undefined)[] = new Array(cols * rows)
      const clampX = (i: number) => Math.min(cols - 1, Math.max(0, i))
      const clampY = (i: number) => Math.min(rows - 1, Math.max(0, i))
      for (let i = 0; i < cells.length; i++) {
        const k = clampY(Math.floor(cells[i].y / b)) * cols + clampX(Math.floor(cells[i].x / b))
        if (buckets[k]) buckets[k]!.push(i)
        else buckets[k] = [i]
      }

      const cover2 = coverPx * coverPx
      data.fill(0) // transparent everywhere; only Nepal's box is sampled below
      const gx0 = Math.max(0, Math.floor(cx0 / step))
      const gx1 = Math.min(w, Math.ceil(cx1 / step) + 1)
      const gy0 = Math.max(0, Math.floor(cy0 / step))
      const gy1 = Math.min(h, Math.ceil(cy1 / step) + 1)
      for (let gy = gy0; gy < gy1; gy++) {
        const py = gy * step + step * 0.5
        const cy = clampY(Math.floor(py / b))
        for (let gx = gx0; gx < gx1; gx++) {
          const px = gx * step + step * 0.5
          const cx = clampX(Math.floor(px / b))
          let v = NaN
          let best = cover2
          for (let oy = -1; oy <= 1; oy++) {
            const ny = cy + oy
            if (ny < 0 || ny >= rows) continue
            for (let ox = -1; ox <= 1; ox++) {
              const nx = cx + ox
              if (nx < 0 || nx >= cols) continue
              const bucket = buckets[ny * cols + nx]
              if (!bucket) continue
              for (const i of bucket) {
                const c = cells[i]
                const dx = c.x - px
                const dy = c.y - py
                const d2 = dx * dx + dy * dy
                if (d2 < best) { best = d2; v = c.v }
              }
            }
          }
          if (Number.isNaN(v)) {
            // Nothing within a bucket's reach: find the truly nearest sample.
            for (const c of cells) {
              const dx = c.x - px
              const dy = c.y - py
              const d2 = dx * dx + dy * dy
              if (d2 < best) { best = d2; v = c.v }
            }
          }
          const o = (gy * w + gx) * 4
          const [R, G, B, A] = paintRef.current(Number.isNaN(v) ? null : v)
          data[o] = R
          data[o + 1] = G
          data[o + 2] = B
          data[o + 3] = Math.round(255 * Math.min(1, Math.max(0, A)))
        }
      }

      const fctx = field.canvas.getContext('2d')
      if (!fctx) return
      fctx.putImageData(field.img, 0, 0)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cw, ch)

      // Clip to Nepal: the scale-0 world path mapped into canvas px, then the field painted
      // in the same space, so the wash covers the country and stops dead at the border.
      ctx.save()
      if (bp) {
        ctx.setTransform(scale, 0, 0, scale, -(pixelOrigin.x + origin.x), -(pixelOrigin.y + origin.y))
        ctx.clip(bp.path)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(field.canvas, 0, 0, w, h, 0, 0, cw, ch)
      ctx.restore()
      const coordinates = [[-m, -m], [cw - m, -m], [cw - m, ch - m], [-m, ch - m]]
        .map(([x, y]) => map.unproject([x, y]).toArray()) as [[number, number], [number, number], [number, number], [number, number]]
      const source = map.getSource<CanvasSource>(paneName)
      if (source) {
        source.setCoordinates(coordinates)
        source.play()
        source.pause()
      } else {
        map.addSource(paneName, { type: 'canvas', canvas, animate: false, coordinates })
        map.addLayer({ id: paneName, type: 'raster', source: paneName, paint: { 'raster-fade-duration': 0 } }, 'atlas-region-fill')
      }
    }
    const schedule = () => {
      dirty = true
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawRef.current() })
    }
    const draw = drawRef.current
    drawRef.current = () => { dirty = true; draw() }
    map.on('moveend', schedule)
    map.on('resize', schedule)
    map.on('idle', draw)
    schedule()
    return () => {
      map.off('moveend', schedule)
      map.off('resize', schedule)
      map.off('idle', draw)
      if (raf) cancelAnimationFrame(raf)
      if (map.getLayer(paneName)) map.removeLayer(paneName)
      if (map.getSource(paneName)) map.removeSource(paneName)
      drawRef.current = () => {}
    }
  }, [map, paneName, coverKm, samplePx, marginPx, bucketPx])

  useEffect(() => { drawRef.current() }, [samples, boundary])

  return null
}

/** Rain-gauge 24 h totals on the shared heat field: honeycomb cells (nearest gauge wins),
 *  grey where a gauge reports dry, and a bare veil where no gauge reaches at all. */
function RainHeatLayer({ map, gauges, boundary }: { map: MapLibreMap; gauges: { id: number; lat: number; lon: number; mm: number }[]; boundary: RainBoundary }) {
  const samples = useMemo(() => gauges.map(g => ({ id: g.id, lat: g.lat, lon: g.lon, v: g.mm })), [gauges])
  const paint = useCallback<HeatPaint>((v) => {
    if (v == null) return [...RAIN_NEUTRAL_RGB, RAIN_VEIL_A]
    if (v <= 0) return [...RAIN_NEUTRAL_RGB, RAIN_DRY_A]
    const t = Math.min(1, Math.log1p(v) / Math.log1p(60))
    const [R, G, B] = rainColor(v)
    return [R, G, B, Math.min(1, RAIN_VEIL_A + 0.55 + 0.4 * t)]
  }, [])
  return (
    <HeatFieldLayer
      map={map}
      paneName="rainheat"
      samples={samples}
      boundary={boundary}
      coverKm={RAIN_COVER_KM}
      paint={paint}
    />
  )
}

/** Model PM2.5 on the shared heat field, sampled at CAMS' own ~0.4° grid spacing. */
function Pm25HeatLayer({ map, nodes, boundary }: { map: MapLibreMap; nodes: HeatSample[]; boundary: RainBoundary }) {
  const paint = useCallback<HeatPaint>((v) => {
    if (v == null) return [0, 0, 0, 0]
    const t = Math.min(1, v / 75)
    const [R, G, B] = pm25Color(v)
    return [R, G, B, 0.32 + 0.28 * t]
  }, [])
  return (
    <HeatFieldLayer
      map={map}
      paneName="pmheat"
      samples={nodes}
      boundary={boundary}
      coverKm={PM25_COVER_KM}
      paint={paint}
    />
  )
}

/** A rain gauge / river station usable on the map. */
function stationCoord(s: BipadStation): [number, number] | null {
  const c = s.point?.coordinates
  if (!Array.isArray(c) || c.length < 2) return null
  const [lon, lat] = c
  if (typeof lon !== 'number' || typeof lat !== 'number') return null
  return [lat, lon]
}

/** District · Province for a station, using the BIPAD district list we already
 *  load (its `id` is the same numeric code the station carries) + province ids. */
function stationArea(districts: BipadDistrict[], s: BipadStation): string {
  const d = s.district != null ? districts.find(x => x.id === s.district)?.name : undefined
  const p = s.province != null ? PROVINCE_ID_TO_NAME[s.province] : undefined
  const fallback = typeof s.description === 'string' ? s.description.split(',')[0]?.trim() : ''
  const parts = [d || (fallback && fallback !== '0' ? fallback : undefined), p].filter(Boolean) as string[]
  return parts.join(' · ')
}

type RainInterval = { value: number | null; status?: { danger?: boolean; warning?: boolean }; interval: number }

/** Rain gauges describe themselves as "District,Municipality,Station,id". */
function rainLocality(s: BipadStation): string {
  const parts = typeof s.description === 'string' ? s.description.split(',') : []
  const name = parts[2]?.trim()
  return name && name !== '0' ? name : ''
}

function populationAtRisk(s: BipadStation): { people: number; households: number } | null {
  const d = s.affectedDemography as { maleCount?: number; femaleCount?: number; householdCount?: number } | undefined
  if (!d || (d.maleCount == null && d.femaleCount == null && d.householdCount == null)) return null
  return { people: (d.maleCount ?? 0) + (d.femaleCount ?? 0), households: d.householdCount ?? 0 }
}

function nptShort(iso?: string): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  return new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kathmandu' })
}

// Nepali year 2083 BS ≈ 13 Apr 2026 – 14 Apr 2027 AD. Incident feed is scoped here.
const BS2083_START = Date.parse('2026-04-13T00:00:00+05:45')
const BS2083_END = Date.parse('2027-04-14T00:00:00+05:45')

function incidentDate(i: BipadIncident): number {
  const r = i as unknown as Record<string, unknown>
  for (const k of ['incidentOn', 'reportedOn', 'createdOn']) {
    const t = Date.parse(String(r[k] ?? ''))
    if (!Number.isNaN(t)) return t
  }
  return NaN
}

// Name variants between BIPAD, DataNepal and okfnepal spellings (mirrors lib/geo SPELL_FIX).
const NAME_ALIAS: Record<string, string> = {
  chitawan: 'chitwan',
  chitwan: 'chitawan',
  dhanusa: 'dhanusha',
  dhanusha: 'dhanusa',
  kabhrepalanchok: 'kavrepalanchok',
  kavrepalanchok: 'kabhrepalanchok',
  kavrepalanchowk: 'kavrepalanchok',
  makwanpur: 'makawanpur',
  makawanpur: 'makwanpur',
  nawalparasie: 'nawalparasieast',
  nawalparasieast: 'nawalparasie',
  nawalparasiw: 'nawalparasiwest',
  nawalparasiwest: 'nawalparasiw',
  rukume: 'rukumeast',
  rukumeast: 'rukume',
  rukumw: 'rukumwest',
  rukumwest: 'rukumw',
  sindhupalchok: 'sindhupalchowk',
  sindhupalchowk: 'sindhupalchok',
}

function hash01(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000
  return h / 1000
}

const NEPAL_BBOX: [[number, number], [number, number]] = [[26.2, 80.2], [30.4, 88.3]]

type BasemapKey = 'osm' | 'terrain' | 'topo' | 'satellite' | 'nepal'

const BASEMAPS: Record<BasemapKey, { name: string; url: string; attribution: string; bg: string; maxNativeZoom?: number }> = {
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    bg: 'linear-gradient(135deg, #f6f2e8 0%, #e9e2d2 35%, #dce7d6 70%, #efe9dc 100%)',
  },
  terrain: {
    name: 'Terrain',
    url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Style &copy; OpenTopoMap (CC-BY-SA)',
    bg: 'linear-gradient(135deg, #eef1e2 0%, #d9e3c4 40%, #e6d8c0 72%, #c8d8bc 100%)',
    maxNativeZoom: 17,
  },
  topo: {
    name: 'Topo',
    url: arcgisRasterTemplate('topo'),
    maxNativeZoom: ARCGIS_NATIVE_MAX_ZOOM,
    attribution: 'Tiles &copy; Esri',
    bg: 'linear-gradient(135deg, #e8f0d8 0%, #b8cfa0 40%, #d4b896 70%, #a8c8a0 100%)',
  },
  satellite: {
    name: 'Satellite',
    url: arcgisRasterTemplate('satellite'),
    attribution: 'Tiles &copy; Esri, Maxar',
    bg: 'linear-gradient(135deg, #1a2a1a 0%, #2a3a1a 30%, #1a2a30 60%, #0a1a0a 100%)',
    // Actual native coverage varies; zoom beyond the best local tile is overzoomed.
    maxNativeZoom: ARCGIS_NATIVE_MAX_ZOOM,
  },
  nepal: {
    name: 'Nepal only',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: 'Nepal boundaries · OCHA / Survey Department',
    bg: 'linear-gradient(135deg, #f3f5f7 0%, #e6edf0 55%, #dce7e3 100%)',
  },
}

const BASEMAP_KEYS: BasemapKey[] = ['satellite', 'osm', 'terrain', 'topo', 'nepal']

/** The same credits as JSX for the React attribution bar. The `attribution`
 *  strings above are HTML because Leaflet's control renders them as markup;
 *  React would print that HTML as literal text (`&copy; <a …>`), so the bar
 *  gets these real nodes with the © typed as the character itself. */
const CREDIT_JSX: Record<BasemapKey, ReactNode> = {
  osm: <>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors</>,
  terrain: <>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors, SRTM · Style © <a href="https://opentopomap.org/" target="_blank" rel="noreferrer">OpenTopoMap</a> (CC-BY-SA)</>,
  topo: <>Tiles © Esri</>,
  satellite: <>Tiles © Esri, Maxar</>,
  nepal: <>Nepal boundaries · OCHA / Survey Department</>,
}

/** Esri World Imagery Wayback: the satellite archive. Latest release of each
 *  year from config.maptiles.arcgis.com/waybackconfig.json (checked 2026-12-13,
 *  tiles answer keyless). December releases suit Nepal (post-monsoon, clear);
 *  2026 is the Nov release, newest in the archive. */
const WAYBACK_YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
const WAYBACK_RELEASES: Record<number, number> = {
  2014: 5844, 2015: 28163, 2016: 18966, 2017: 25521, 2018: 23448, 2019: 4756,
  2020: 29260, 2021: 26120, 2022: 45134, 2023: 56102, 2024: 16453, 2025: 13192, 2026: 3692,
}
const WAYBACK_DATES: Record<number, string> = {
  2014: '30 Dec 2014', 2015: '16 Dec 2015', 2016: '20 Dec 2016', 2017: '16 Nov 2017',
  2018: '14 Dec 2018', 2019: '12 Dec 2019', 2020: '16 Dec 2020', 2021: '21 Dec 2021',
  2022: '14 Dec 2022', 2023: '7 Dec 2023', 2024: '12 Dec 2024', 2025: '18 Dec 2025', 2026: '18 Nov 2026',
}
const waybackTileUrl = (year: number) => arcgisRasterTemplate('satellite', WAYBACK_RELEASES[year])
/** Esri tilemap change check: select[0] is the closest release with local
 *  changes at that tile (keyless JSON, CORS *). */
const waybackTilemapUrl = (release: number, level: number, row: number, col: number) =>
  `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tilemap/${release}/${level}/${row}/${col}`

/** Places offered before typing, in the search box. */
const POPULAR_PLACES = ['Kathmandu', 'Pokhara', 'Dharan', 'Biratnagar', 'Bharatpur', 'Birgunj', 'Butwal', 'Dhangadhi']

function BasemapPreview({ kind, className = '' }: { kind: BasemapKey; className?: string }) {
  const strokes: Record<BasemapKey, ReactElement> = {
    osm: <><path d="M0 23h64M32 0v46M0 9h64M0 37h64" stroke="#fff" strokeWidth="3.2"/><path d="M0 23h64M32 0v46" stroke="#e0d6bf" strokeWidth=".9"/><path d="M6 0v46M52 0v46" stroke="#f4d59a" strokeWidth="1.2"/></>,
    terrain: <><path d="M0 18Q16 10 30 16T64 12M0 27Q18 20 32 26T64 22M0 36Q18 30 34 35T64 31" stroke="#8a9a62" strokeWidth="1.3" fill="none"/><path d="M8 44Q22 36 36 42T64 39" stroke="#b08a5a" strokeWidth="1.6" fill="none"/></>,
    topo: <><path d="M0 20Q16 14 32 18T64 16M0 30Q20 24 40 28T64 26M8 40Q24 34 40 38" stroke="#4a7c40" strokeWidth="1.5" fill="none"/><path d="M12 8q8-6 16 0t16 0" stroke="#78986c" fill="none"/></>,
    satellite: <><path d="M0 11Q13 5 23 13T48 10T64 14M0 34Q14 28 25 36T50 32T64 37" stroke="#91a77a" strokeWidth="3" fill="none" opacity=".65"/><path d="M9 0v46M37 0v46" stroke="#6c7160" strokeWidth="1" opacity=".7"/></>,
    nepal: <path d="M8 22L18 14L29 18L41 21L56 26L52 33L38 31L26 28L12 27Z" fill="#159b78" fillOpacity=".35" stroke="#0f6e56" strokeWidth="1.6" strokeLinejoin="round"/>,
  }
  return <div className={`atlas-basemap-preview ${className}`} style={{ background: BASEMAPS[kind].bg }}><svg viewBox="0 0 64 46" preserveAspectRatio="none" aria-hidden="true">{strokes[kind]}</svg></div>
}

const COUNTRY_CAPITAL = { name: 'Kathmandu', lat: 27.7172, lng: 85.324 }
const PROVINCE_CAPITALS: Record<string, { name: string; lat: number; lng: number }> = {
  Koshi: { name: 'Biratnagar', lat: 26.455, lng: 87.270 },
  Madhesh: { name: 'Janakpurdham', lat: 26.7288, lng: 85.925 },
  Bagmati: { name: 'Hetauda', lat: 27.4284, lng: 85.0322 },
  Gandaki: { name: 'Pokhara', lat: 28.2096, lng: 83.9855 },
  Lumbini: { name: 'Deukhuri · Bhalubang', lat: 27.84112, lng: 82.76103 },
  Karnali: { name: 'Birendranagar', lat: 28.59669, lng: 81.61658 },
  Sudurpashchim: { name: 'Godawari', lat: 28.91, lng: 80.59 },
}

// A few district HQ names are older spellings or town names while the local
// boundary files use the current municipality name.
const HQ_LOCALITY_ALIASES: Record<string, string> = {
  ilam: 'illam', taplejung: 'phungling', diktel: 'rupakotmajhuwagadhi', dudhkunda: 'solududhakunda',
  pokhara: 'pokharalekhnath', jomsom: 'gharapjhong', kusma: 'kushma',
  dhunche: 'gosaikunda', jaleshwar: 'jaleswor', malangwa: 'malangawa',
  birganj: 'birgunj', salyan: 'sharada', dunai: 'thulibheri', simikot: 'simkot',
  manma: 'khandachakra', gamghadi: 'chhayanathrara', khalanga: 'bheri',
  tribhuwannagar: 'ghorahi', liwang: 'rolpa', nepalganj: 'nepalgunj',
  'dipayalsilgadhi': 'dipayalsilgadi', jayaprithvi: 'jayaprithivi',
  dasharathchand: 'dasharathchanda', darchula: 'mahakali', bhimeshwar: 'bhimeshwor',
  nilkantha: 'nilakantha', chautara: 'chautarasangachokgadhi', besisahar: 'besishahar',
  kapilvastu: 'kapilbastu', parasi: 'ramgram', rukumkot: 'sisne', martadi: 'badimalika',
}



/** Centre of a polygon's coordinate bbox — only used to pick the right palika
 *  census row when the boundary file's name differs from BIPAD's (e.g. the
 *  boundary still says "Pokhara Lekhnath" while BIPAD files "Pokhara"). */
type LatLngBounds = [[number, number], [number, number]]
type BoundaryPaint = { color?: string; weight?: number; fillColor?: string; fillOpacity?: number }

function worldPixel(lng: number, lat: number, zoom: number) {
  const size = 256 * 2 ** zoom
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat)) * Math.PI / 180
  return { x: size * (lng + 180) / 360, y: size * (0.5 - Math.asinh(Math.tan(clamped)) / (2 * Math.PI)) }
}

function featureBounds(feature: unknown): LatLngBounds | null {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
  const walk = (coordinates: unknown) => {
    if (!Array.isArray(coordinates)) return
    const [lng, lat] = coordinates
    if (typeof lng === 'number' && typeof lat === 'number') {
      west = Math.min(west, lng)
      east = Math.max(east, lng)
      south = Math.min(south, lat)
      north = Math.max(north, lat)
    } else for (const part of coordinates) walk(part)
  }
  walk((feature as { geometry?: { coordinates?: unknown } })?.geometry?.coordinates)
  return Number.isFinite(west) ? [[south, west], [north, east]] : null
}

function featureCenter(feature: unknown): [number, number] | null {
  const bounds = featureBounds(feature)
  return bounds ? [(bounds[0][1] + bounds[1][1]) / 2, (bounds[0][0] + bounds[1][0]) / 2] : null
}

function wardLabelCenter(feature: { geometry?: unknown }): [number, number] | null {
  const bounds = featureBounds(feature)
  if (!bounds) return null
  const [[south, west], [north, east]] = bounds
  // Check the middle first, then nearby points if a concave ward's center is outside it.
  const offsets = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9]
  for (const y of offsets) for (const x of offsets) {
    const lng = west + (east - west) * x
    const lat = south + (north - south) * y
    if (pointInGeometry(lng, lat, feature.geometry)) return [lng, lat]
  }
  return featureCenter(feature)
}

/** Census row for a palika: name match first, then the nearest BIPAD centroid
 *  (within the district's own palika list, so a rename cannot cross districts). */
function palikaRow(c: { byName: Record<string, PalikaCensus>; rows: PalikaCensus[] }, m: LocalMunicipality): PalikaCensus | null {
  const hit = c.byName[normName(m.name)]
  if (hit) return hit
  const ctr = featureCenter(m.feature)
  if (!ctr) return null
  let best: PalikaCensus | null = null
  let bestD = Infinity
  for (const r of c.rows) {
    if (!r.centroid) continue
    const d = (r.centroid[0] - ctr[0]) ** 2 + (r.centroid[1] - ctr[1]) ** 2
    if (d < bestD) { bestD = d; best = r }
  }
  return best
}

/** Published highway lengths and descriptions live in the Wikipedia lead
 *  ("a 174-kilometre-long highway connecting ..."); the DoR log's chainage is
 *  too erratic to total a length from. One summary fetch fills both. */
type HwWiki = { length: string | null; title: string; extract: string }
const hwWikiCache = new Map<string, HwWiki | null>()
async function wikiSummary(title: string): Promise<HwWiki | null> {
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
  if (!r.ok) return null
  const j = await r.json()
  const text = String(j?.extract ?? '')
  if (!text) return null
  const m = text.slice(0, 900).match(/([\d,]+(?:\.\d+)?)\s*[-–]?\s*kilometres?(?:\s+long|-\s*long)/i) ?? text.slice(0, 900).match(/([\d,]+(?:\.\d+)?)\s*km\s+long/i)
  return { length: m ? `${m[1]} km` : null, title: String(j?.title ?? title), extract: text }
}
async function fetchHighwayWiki(name: string): Promise<HwWiki | null> {
  const key = name.trim().toLowerCase()
  if (!key) return null
  if (hwWikiCache.has(key)) return hwWikiCache.get(key) ?? null
  let found: HwWiki | null = null
  try {
    found = await wikiSummary(name.trim())
    if (!found) {
      // OSM and log names drift from article titles ("Pushpalal Mid Hill
      // Highway" vs "Pushpalal Highway"): one search hit bridges the gap.
      const s = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(name.trim())}&srlimit=1&format=json&origin=*`)
      if (s.ok) {
        const sj = await s.json()
        const hit = String(sj?.query?.search?.[0]?.title ?? '')
        if (hit) found = await wikiSummary(hit)
      }
    }
  } catch { /* offline or no article: the card says not published */ }
  hwWikiCache.set(key, found)
  return found
}

function fmtDistance(m: number): string {
  if (m < 10) return `${Number(m.toFixed(2))} m`
  if (m < 1000) return `${Math.round(m)} m`
  return m < 10000 ? `${(m / 1000).toFixed(2)} km` : `${(m / 1000).toFixed(1)} km`
}

function fmtElevation(m: number): string {
  return `${Math.round(m).toLocaleString('en-US')} m`
}

/** Compact elevation profile chart for the measure panel. */
function ElevationSpark({ profile }: { profile: ElevationProfile }) {
  if (profile.samples.length < 2) return null
  const W = 208
  const H = 42
  const PAD = 5
  const span = Math.max(1, profile.maxM - profile.minM)
  const coords = profile.samples.map(sample => {
    const x = profile.totalM > 0 ? (sample.distanceM / profile.totalM) * W : 0
    const y = H - PAD - ((sample.elevation - profile.minM) / span) * (H - PAD * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const line = coords.join(' ')
  return (
    <svg className="block w-full h-[42px] mt-[4px] rounded-[6px] [background:linear-gradient(180deg,_rgba(180,83,9,.07),_rgba(180,83,9,0))]" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,${H} ${line} ${W},${H}`} fill="rgba(180,83,9,.13)" />
      <polyline points={line} fill="none" stroke="#b45309" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Clicking empty map (not a shape, pin, popup or control) steps one level out. */
function districtStyle(f: any, district: string | null) {
  const active = f?.properties?._district === district
  // Border-only: the active district reads from a thick outline so palika and
  // park borders inside stay fully visible. No fill on any district. The ACTIVE
  // district drops its fill hit-area too, so clicks inside it reach the palikas
  // underneath instead of being swallowed by this whole-district polygon.
  return {
    fillColor: 'transparent',
    fillOpacity: 0,
    fill: !active,
    color: active ? '#0b4f3e' : '#94a3b8',
    weight: active ? 2.2 : 1.1,
  }
}

type DhmStation = {
  id: number
  name: string
  latitude: number
  longitude: number
  condition?: string
  sunrise?: string
  sunset?: string
  days: { day: number; from_temperature: number | null; to_temperature: number | null; rain_probability: number; weather?: { name: string } }[]
}

export function NationalMap() {
  const { mapT, mapDisplay, locale, t } = useMapLanguage()
  const provinceText = (name: string) => locale === 'ne' ? provinceNameNe(name) ?? name : name
  const districtText = (name: string) => locale === 'ne' ? districtNameNe(name) ?? name : name
  const palikaText = (district: string, name: string) => locale === 'ne' ? palikaNameNe(district, name) ?? name : name
  const displayWard = (ward: number) => mapT('Ward') + ' ' + localizeDigits(ward, locale)
  const matchesPlace = (query: string, name: string, nepali?: string) => name.toLowerCase().includes(query) || Boolean(nepali?.normalize('NFC').includes(query.normalize('NFC')))
  const [engine, setEngine] = useState(() => typeof window === 'undefined' ? 'maplibre' : chooseMapEngine(window.location.search, () => document.createElement('canvas')))
  const [initialHighway] = useState(() => typeof window === 'undefined' ? undefined : highwayMetadata(new URLSearchParams(window.location.search).get('highway')))
  const [initialPlace] = useState(() => typeof window === 'undefined' ? null : resolveMapPlace(window.location.search))
  const [initialMapView] = useState(() => {
    if (typeof window === 'undefined') return null
    const params = new URLSearchParams(window.location.search)
    const latValue = params.get('lat')
    const lngValue = params.get('lng') ?? params.get('lon')
    if (!latValue || !lngValue) return null
    const lat = Number(latValue)
    const lng = Number(lngValue)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85.0511 || lat > 85.0511 || lng < -180 || lng > 180) return null
    const zoomValue = params.get('zoom')
    const requestedZoom = zoomValue === null || zoomValue.trim() === '' ? 11 : Number(zoomValue)
    const layer = params.get('layer')
    const mapMode = params.get('view') === '3d' ? '3d' : '2d'
    const pitch = Number(params.get('pitch'))
    const bearing = Number(params.get('bearing'))
    const requestedHistoryYear = Number(params.get('history'))
    const sharedHistoryYear = WAYBACK_YEARS.includes(requestedHistoryYear) || isLandsatHistoryYear(requestedHistoryYear) ? requestedHistoryYear : null
    return {
      center: { lat, lng },
      zoom: Number.isFinite(requestedZoom) ? Math.min(mapMode === '3d' ? 22 : 23, Math.max(0, requestedZoom)) : 11,
      quakeLayer: layer === 'earthquakes' ? 'all' : layer === 'quakes' || layer === 'quakesPast' ? layer : null,
      mapMode,
      pitch: Number.isFinite(pitch) ? Math.min(85, Math.max(0, pitch)) : 0,
      bearing: Number.isFinite(bearing) ? bearing % 360 : 0,
      basemap: sharedHistoryYear != null ? 'satellite' : BASEMAP_KEYS.find(key => key === params.get('basemap')) ?? 'satellite',
      historyYear: sharedHistoryYear,
    }
  })
  const [provinceGeo, setProvinceGeo] = useState<Record<string, unknown> | null>(null)
  const [districts, setDistricts] = useState<BipadDistrict[]>([])
  const [polyByName, setPolyByName] = useState<Record<string, Record<string, unknown>>>({})
  const [localDistricts, setLocalDistricts] = useState<LocalDistrict[]>([])
  const [hydro, setHydro] = useState<HydroProject[]>([])
  const [rainStations, setRainStations] = useState<BipadStation[]>([])
  const [pm25Nodes, setPm25Nodes] = useState<(number | null)[] | null>(null)
  const [pm25Loading, setPm25Loading] = useState(false)
  const pm25RequestStarted = useRef(false)
  // Data maps: active metric (null is off), picked from the Data inspector
  // drawer. The wash is mutually exclusive with rain/PM2.5, same as those
  // are with each other.
  const [dataMetricId, setDataMetricId] = useState<string | null>(null)
  const [dataYearByFolder, setDataYearByFolder] = useState<Record<string, string>>({})
  const [copiedPostal, setCopiedPostal] = useState<string | null>(null)
  const copyPostalCode = useCallback((code: string) => {
    void navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedPostal(code)
    window.setTimeout(() => setCopiedPostal(cur => (cur === code ? null : cur)), 1600)
  }, [])
  const [dataVariantByMetric, setDataVariantByMetric] = useState<Record<string, string>>({})
  const [yearMenuOpen, setYearMenuOpen] = useState(false)
  const yearForFolder = (folderId: string) => {
    const folder = DATA_FOLDERS.find(f => f.id === folderId)
    return dataYearByFolder[folderId] ?? folder?.years.at(-1) ?? ''
  }
  const [dataFolderOpen, setDataFolderOpen] = useState<Record<string, boolean>>({ 'women-safety': true })
  const [roadBlocks, setRoadBlocks] = useState<BipadRoadBlock[]>([])
  const [roadBlocksReady, setRoadBlocksReady] = useState(false)
  const highwayOptions = useMemo(() => {
    const groups = new Map<string, { ref: string; rows: BipadRoadBlock[] }>()
    for (const [key, route] of Object.entries(prebuiltHighways)) {
      if (route) groups.set(key, { ref: route.ref, rows: [] })
    }
    for (const row of roadBlocks) {
      if (!row.roadRefno) continue
      const key = roadRefKey(row.roadRefno)
      const group = groups.get(key) ?? { ref: row.roadRefno, rows: [] }
      group.rows.push(row)
      groups.set(key, group)
    }
    return [...groups.values()].map(group => {
      const names = new Map<string, number>()
      for (const row of group.rows) {
        if (row.title) names.set(row.title, (names.get(row.title) ?? 0) + 1)
      }
      const reportTitle = [...names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
      const mappedName = prebuiltHighways[roadRefKey(group.ref)]?.name
      return {
        ref: group.ref,
        name: highwayListTitle(group.ref, reportTitle, mappedName),
        reportTitle,
        mappedName,
        active: group.rows.filter(roadBlocked).length,
        events: group.rows.length,
      }
    }).sort((a, b) => b.active - a.active || a.ref.localeCompare(b.ref))
  }, [roadBlocks])
  const [roadSel, setRoadSel] = useState<BipadRoadBlock | null>(null)
  const [highwaySel, setHighwaySel] = useState<{ ref: string; name?: string; bounds?: [[number, number], [number, number]] } | null>(() => initialHighway ? { ref: initialHighway.ref, name: initialHighway.name ?? undefined } : null)
  useEffect(() => {
    if (!highwaySel || roadSel || (mapMode === '2d' && prebuiltHighways[roadRefKey(highwaySel.ref)])) return
    const key = roadRefKey(highwaySel.ref)
    const coordinates = highwaySel.bounds ?? roadBlocks.flatMap(report =>
      report.point && roadRefKey(report.roadRefno) === key ? [report.point.coordinates] : [],
    ).reduce<LatLngBounds | undefined>((box, [lng, lat]) => box ? [
      [Math.min(box[0][0], lat), Math.min(box[0][1], lng)],
      [Math.max(box[1][0], lat), Math.max(box[1][1], lng)],
    ] : [[lat, lng], [lat, lng]], undefined)
    mapInstance?.flyToBounds(coordinates ?? NEPAL_BBOX, { padding: [48, 48], maxZoom: coordinates ? 12 : 7.2, duration: 0.8 })
    if (!prebuiltHighways[key]) map3dRef.current?.fitBounds([[80.2, 26.2], [88.3, 30.4]], { padding: 40, maxZoom: 7.2, pitch: 0, bearing: 0, duration: 800 })
  }, [highwaySel?.ref, highwaySel?.name, highwaySel?.bounds, roadBlocks])
  const selectedHighwayReports = useMemo(() => roadBlocks
    .filter(report => roadRefKey(report.roadRefno) === roadRefKey(highwaySel?.ref))
    .sort((a, b) => Number(roadBlocked(b)) - Number(roadBlocked(a)) || (b.dateRoadblockStart ?? '').localeCompare(a.dateRoadblockStart ?? '')),
    [roadBlocks, highwaySel?.ref])
  const mappedRoadReports = useMemo(() => (highwaySel ? selectedHighwayReports : roadBlocks.filter(roadBlocked))
    .filter(report => report.point), [roadBlocks, highwaySel?.ref, selectedHighwayReports])
  const [mappedHighwayLength, setMappedHighwayLength] = useState<{key: string; metres: number | null} | null>(null)
  useEffect(() => {
    const key = roadRefKey(highwaySel?.ref), route = prebuiltHighways[key]
    setMappedHighwayLength(null)
    if (!route) return
    let cancelled = false
    void loadHighway(route.ref).then(feature => { if (!cancelled) setMappedHighwayLength({key, metres: mappedHighwayLengthM(feature)}) }).catch(() => { if (!cancelled) setMappedHighwayLength({key, metres:null}) })
    return () => { cancelled = true }
  }, [highwaySel?.ref])
  const [hwWiki, setHwWiki] = useState<{ key: string; data: HwWiki | null; loaded: boolean } | null>(null)
  useEffect(() => {
    const name = highwaySel?.name?.trim()
    const ref = highwaySel?.ref?.trim()
    if (!name && !ref) { setHwWiki(null); return }
    // Wikipedia titles are the road name ("Prithvi Highway"). A code-only
    // pick (dot click, overview row) has no OSM name, so borrow the log's own
    // most common route title for the ref and let the search fallback close
    // the gap. Keyed on ref, so the card finds it either way.
    let lookup = highwayMetadata(ref)?.name ?? name
    if (!lookup && ref) {
      const k = roadRefKey(ref)
      const rows = roadBlocks.filter(r => roadRefKey(r.roadRefno) === k)
      const activeRows = rows.filter(roadBlocked)
      const src = activeRows.length ? activeRows : rows
      const titles = new Map<string, number>()
      for (const r of src) if (r.title) titles.set(r.title, (titles.get(r.title) ?? 0) + 1)
      lookup = [...titles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]?.replace(/\s*\([^)]*\)\s*$/, '').trim()
    }
    const key = roadRefKey(ref) || (highwaySel?.name ?? lookup ?? '').trim().toLowerCase()
    if (!lookup) { setHwWiki({ key, data: null, loaded: true }); return }
    let dead = false
    setHwWiki({ key, data: null, loaded: false })
    void fetchHighwayWiki(lookup).then(data => { if (!dead) setHwWiki({ key, data, loaded: true }) })
    return () => { dead = true }
  }, [highwaySel?.ref, highwaySel?.name, roadBlocks])
  // Roads browser chain: blockage card, its highway card, all highways.
  const [roadsOverview, setRoadsOverview] = useState(false)
  const [roadsOverviewQuery, setRoadsOverviewQuery] = useState('')
  /** Site-photo lightbox over one blockage's DoR uploads. */
  const [sitePhoto, setSitePhoto] = useState<{ images: string[]; index: number; title: string; sub: string } | null>(null)
  useEffect(() => {
    if (!sitePhoto) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setSitePhoto(cur => cur && cur.images.length > 1 ? { ...cur, index: (cur.index + 1) % cur.images.length } : cur)
      if (event.key === 'ArrowLeft') setSitePhoto(cur => cur && cur.images.length > 1 ? { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length } : cur)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sitePhoto !== null])
  const [incidents, setIncidents] = useState<BipadIncident[]>([])
  const [incidentSel, setIncidentSel] = useState<BipadIncident | null>(null)
  const [incidentExtra, setIncidentExtra] = useState<{ id: number; detail: BipadIncidentDetail | null; loss: BipadLoss | null; place: BipadIncidentPlace | null; loading: boolean } | null>(null)
  const [hazards, setHazards] = useState<Record<number, BipadHazard>>({})
  const [quakeRisk, setQuakeRisk] = useState<Record<number, BipadQuakeRisk>>({})
  const [districtIds, setDistrictIds] = useState<Record<string, number> | null>(null)
  const [profiles, setProfiles] = useState<Record<number, DistrictProfile | null>>({})
  /** Census 2021 vulnerability aggregates (HDI, life expectancy, amenities),
   *  fetched on the same on-demand gate as the census profile and cached. */
  const [vulnProfiles, setVulnProfiles] = useState<Record<number, DistrictVulnerability | null>>({})
  const [palikaCensus, setPalikaCensus] = useState<Record<number, { year: string; rows: PalikaCensus[]; byName: Record<string, PalikaCensus> } | null>>({})
  // Ward level: boundaries of the selected palika (community ward layer,
  // sharded per district) plus NSO Census ward populations when published.
  const [wardSel, setWardSel] = useState<number | null>(null)
  const [wardRaw, setWardRaw] = useState<any[] | null>(null)
  const [wardPop, setWardPop] = useState<Record<number, number> | null | undefined>(null)
  const [riverStations, setRiverStations] = useState<BipadStation[]>([])
  const [quakes, setQuakes] = useState<NepalQuake[]>([])
  const [stations, setStations] = useState<DhmStation[]>([])
  const [province, setProvince] = useState<string | null>(initialPlace?.province ?? null)
  const [district, setDistrict] = useState<string | null>(initialPlace?.district ?? null)
  // True when a province was chosen on purpose (map click, label, menu,
  // search); zooming through a province keeps its overview card quiet.
  const [provincePicked, setProvincePicked] = useState(Boolean(initialPlace?.province && !initialPlace.district))
  const districtsRef = useRef(districts)
  districtsRef.current = districts
  const [stationSel, setStationSel] = useState<DhmStation | null>(null)
  const [hydroSel, setHydroSel] = useState<HydroProject | null>(null)
  const [riverSel, setRiverSel] = useState<BipadStation | null>(null)
  const [rainSel, setRainSel] = useState<BipadStation | null>(null)
  const [hydroKinds, setHydroKinds] = useState<HydroKind[]>(['operation', 'generation', 'survey'])
  const toggleHydroKind = (k: HydroKind) => setHydroKinds(cur =>
    cur.includes(k) ? (cur.length > 1 ? cur.filter(x => x !== k) : cur) : [...cur, k])
  const [stationWx, setStationWx] = useState<CurrentWeather | null>(null)
  const [stationPm, setStationPm] = useState<number | null>(null)
  const [stationHourly, setStationHourly] = useState<{ time: string; value: number }[]>([])
  const [stationLoading, setStationLoading] = useState(false)
  const [districtsReady, setDistrictsReady] = useState(false)
  const [districtsLive, setDistrictsLive] = useState(false)
  const liveRef = useRef(false)
  const [munis, setMunis] = useState<LocalMunicipality[]>([])
  const [viewportMunis, setViewportMunis] = useState<LocalMunicipality[]>([])
  const [displayParks, setDisplayParks] = useState<ProtectedArea[]>([])
  const [parksReady, setParksReady] = useState(false)
  const [munisLoading, setMunisLoading] = useState(false)
  const [mapMode, setMapMode] = useState<'2d' | '3d'>(engine === 'maplibre' && initialMapView?.mapMode === '3d' ? '3d' : '2d')
  // Weather and roads stay off on open; their data is prefetched like the rest.
  const [layers, setLayers] = useState<Layers>(() => ({ projects: false, hydro: false, quakes: initialMapView?.quakeLayer === 'quakes' || initialMapView?.quakeLayer === 'all', quakesPast: initialMapView?.quakeLayer === 'quakesPast' || initialMapView?.quakeLayer === 'all', weather: false, incidents: false, parks: false, roads: Boolean(initialHighway), rain: false, pm25: false, rivers: false, capitals: true }))
  const highwayFocusLayersRef = useRef<Layers | null>(null)
  useEffect(() => {
    if (mapMode === '2d' && highwaySel) {
      if (!highwayFocusLayersRef.current) {
        highwayFocusLayersRef.current = layers
        setProvince(null)
        setDistrict(null)
        setDistrictQuiet(false)
        setMuniSel(null)
        setWardSel(null)
        setPendingPalika(null)
        setPlacePin(null)
        setDataMetricId(null)
        setParkSel(null)
        setStationSel(null)
        setHydroSel(null)
        setRiverSel(null)
        setRainSel(null)
        setIncidentSel(null)
        setQuakeSel(null)
      }
      const focusLayers: Layers = {
        projects: false,
        hydro: false,
        quakes: false,
        quakesPast: false,
        weather: false,
        incidents: false,
        parks: false,
        roads: true,
        rain: false,
        pm25: false,
        rivers: false,
        capitals: false,
      }
      if (Object.keys(focusLayers).some(key => layers[key as keyof Layers] !== focusLayers[key as keyof Layers])) {
        setLayers(focusLayers)
      }
      return
    }
    if (highwayFocusLayersRef.current) {
      const previousLayers = highwayFocusLayersRef.current
      highwayFocusLayersRef.current = null
      setLayers(highwaySel || roadsOverview ? { ...previousLayers, roads: true } : previousLayers)
    }
  }, [mapMode, highwaySel?.ref, highwaySel?.name, roadsOverview, layers])
  const [parkSel, setParkSel] = useState<ProtectedArea | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const atlasPlaceHits = useMemo(() => searchFocused ? placeIntentHits(searchQuery).filter(hit => hit.map).slice(0, 4) : [], [searchQuery, searchFocused])
  const searchRef = useRef<HTMLInputElement | null>(null)
  // Places from OpenStreetMap (Nominatim), debounced — popular spots the
  // bundled indexes don't carry. Cleared when the search closes.
  type OsmPlace = { name: string; sub: string; lat: number; lon: number }
  const [osmPlaces, setOsmPlaces] = useState<OsmPlace[]>([])
  const [osmLoading, setOsmLoading] = useState(false)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const wrap = searchWrapRef.current
    const viewport = window.visualViewport
    if (!searchFocused || !wrap || !viewport) return
    const update = () => {
      const available = viewport.height + viewport.offsetTop - wrap.getBoundingClientRect().bottom - 12
      wrap.style.setProperty('--atlas-search-space', `${Math.max(72, available)}px`)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      wrap.style.removeProperty('--atlas-search-space')
    }
  }, [searchFocused])
  const searchActiveRef = useRef(0)
  const osmSeq = useRef(0)
  // A palika picked from search whose geometry is not loaded yet: resolved
  // to a highlight as soon as the district's palikas arrive.
  const [pendingPalika, setPendingPalika] = useState<string | null>(initialPlace?.palika ?? null)
  const [pendingWard, setPendingWard] = useState<{ district: string; palika: string; ward: number } | null>(null)
  // Pin dropped for a picked place (search result / OSM place).
  const [placePin, setPlacePin] = useState<{ lat: number; lng: number; label: string } | null>(null)
  const [coordinatePoint, setCoordinatePoint] = useState<MapPointDetails | null>(() => initialMapView && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('point') === '1' ? initialMapView.center : null)
  const [coordinateName, setCoordinateName] = useState('')
  const [coordinateStatus, setCoordinateStatus] = useState('')
  const [coordinateError, setCoordinateError] = useState('')
  const [coordinateElevation, setCoordinateElevation] = useState<number | null>(null)
  const [coordinateLoading, setCoordinateLoading] = useState(false)
  const [pointInspect, setPointInspect] = useState(false)
  const [savedPoints, setSavedPoints] = useState<SavedMapPoint[]>([])
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)
  // Smart measure tool (2D): an open path measures distance; clicking back on
  // the first vertex closes the loop and turns it into an area.
  const [measureMode, setMeasureMode] = useState<'off' | 'open' | 'closed'>('off')
  const [measurePoints, setMeasurePoints] = useState<Pt[]>([])
  const [measureCursor, setMeasureCursor] = useState<Pt | null>(null)
  // A finished line or closed area has no cursor preview.
  const [measureDone, setMeasureDone] = useState(false)
  const [measureInfoOpen, setMeasureInfoOpen] = useState(false)
  const [areaUnit, setAreaUnit] = useState<AreaUnitKey>('m2')
  const [elevationResult, setElevationResult] = useState<{ points: Pt[]; closed: boolean; profile: ElevationProfile } | null>(null)
  const [measureCopied, setMeasureCopied] = useState(false)
  const [savedMeasureAreas, setSavedMeasureAreas] = useState<SavedMeasureArea[]>([])
  const [savedAreaLibraryOpen, setSavedAreaLibraryOpen] = useState(false)
  const [saveAreaDialogOpen, setSaveAreaDialogOpen] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const exportMenuRef = useRef<HTMLDivElement>(null)
  const exportTriggerRef = useRef<HTMLButtonElement>(null)
  const [exportBusy, setExportBusy] = useState(false)
  const [exportError, setExportError] = useState<{ points: Pt[]; message: string } | null>(null)
  const [measureError, setMeasureError] = useState('')
  const pendingMeasureBounds = useRef<[[number, number], [number, number]] | null>(null)
  const [savedAreaSearch, setSavedAreaSearch] = useState('')
  const [savedAreaSort, setSavedAreaSort] = useState<'recent' | 'name' | 'largest'>('recent')
  const [editingSavedAreaId, setEditingSavedAreaId] = useState<string | null>(null)
  const [editingSavedAreaName, setEditingSavedAreaName] = useState('')
  const [confirmDeleteAreaId, setConfirmDeleteAreaId] = useState<string | null>(null)
  const [collectionError, setCollectionError] = useState('')
  const savedAreaSearchRef = useRef<HTMLInputElement>(null)
  const areaActionRef = useRef<HTMLButtonElement>(null)
  const [selectedSavedAreaId, setSelectedSavedAreaId] = useState<string | null>(null)
  const [measureAreaName, setMeasureAreaName] = useState('')
  const [measureSaveError, setMeasureSaveError] = useState(false)
  const copyTimer = useRef(0)
  const selectedSavedArea = savedMeasureAreas.find(area => area.id === selectedSavedAreaId)
  const stopMeasure = useCallback(() => {
    pendingMeasureBounds.current = null
    setSelectedSavedAreaId(null)
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    setExportMenuOpen(false)
    setMeasureError('')
    setMeasureMode('off')
    setMeasurePoints([])
    setMeasureCursor(null)
    setMeasureDone(false)
    setElevationResult(null)
  }, [])
  const undoMeasurePoint = useCallback(() => {
    if (!measurePoints.length) return
    setSelectedSavedAreaId(null)
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    setExportMenuOpen(false)
    setMeasureError('')
    if (measureMode === 'closed') setMeasureMode('open')
    else setMeasurePoints(prev => prev.slice(0, -1))
    setMeasureDone(false)
  }, [measureMode, measurePoints.length])
  const finishMeasure = useCallback(() => {
    if (measureMode === 'open' && measurePoints.length >= 2) {
      setMeasureDone(true)
      setMeasureCursor(null)
      setMeasureError('')
    }
  }, [measureMode, measurePoints.length])

  useEffect(() => {
    if (!exportMenuOpen) return
    const dismiss = (event: PointerEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) setExportMenuOpen(false)
    }
    window.addEventListener('pointerdown', dismiss)
    return () => window.removeEventListener('pointerdown', dismiss)
  }, [exportMenuOpen])
  const visibleSavedAreas = useMemo(() => {
    const query = savedAreaSearch.trim().toLocaleLowerCase()
    return savedMeasureAreas
      .filter(area => !query || area.name.toLocaleLowerCase().includes(query))
      .sort((a, b) => savedAreaSort === 'name'
        ? a.name.localeCompare(b.name)
        : savedAreaSort === 'largest'
          ? b.areaM2 - a.areaM2
          : b.createdAt.localeCompare(a.createdAt))
  }, [savedMeasureAreas, savedAreaSearch, savedAreaSort])

  useEffect(() => {
    setSavedMeasureAreas(readSavedMeasureAreas())
    setSavedPoints(readSavedMapPoints())
  }, [])

  useEffect(() => {
    if (!savedAreaLibraryOpen && !saveAreaDialogOpen) return
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = oldOverflow
    }
  }, [savedAreaLibraryOpen, saveAreaDialogOpen])

  // Nominatim (OpenStreetMap) place search for Nepal, debounced. This is the
  // public instance: keep it polite (800 ms debounce, ≥3 chars, small limit).
  useEffect(() => {
    const q = searchQuery.trim()
    const seq = ++osmSeq.current
    setOsmPlaces([]); setOsmLoading(false)
    if (q.length < 3 || !searchFocused || isCoordinateQuery(q) || atlasPlaceHits.length) return
    const abort = new AbortController()
    const t = window.setTimeout(async () => {
      setOsmLoading(true)
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=np&addressdetails=1&accept-language=en&q=${encodeURIComponent(q)}`
        const res = await fetch(url, { signal: abort.signal })
        if (!res.ok || osmSeq.current !== seq) { if (osmSeq.current === seq) setOsmLoading(false); return }
        const data = (await res.json()) as {
          name?: string; display_name?: string; lat: string; lon: string; type?: string; class?: string
          address?: Record<string, string | undefined>
        }[]
        if (osmSeq.current !== seq) return
        setOsmPlaces(data.map(r => {
          const a = r.address ?? {}
          const sub = [a.state, a.county].filter(Boolean).join(' · ') || r.type || ''
          return { name: r.name || (r.display_name ?? '').split(',')[0], sub, lat: Number(r.lat), lon: Number(r.lon) }
        }).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)))
        setOsmLoading(false)
      } catch { if (osmSeq.current === seq) { setOsmPlaces([]); setOsmLoading(false) } }
    }, 800)
    return () => { window.clearTimeout(t); abort.abort() }
  }, [searchQuery, searchFocused, atlasPlaceHits])

  // Search dropdown keyboard highlight (DOM-driven: arrow keys move
  // searchActiveRef and repaint .is-active on the existing result rows).
  useEffect(() => {
    searchActiveRef.current = 0
    const paint = () => {
      const rows = searchWrapRef.current?.querySelectorAll<HTMLElement>('button.atlas-search-row')
      rows?.forEach((r, i) => r.classList.toggle('is-active', i === searchActiveRef.current))
    }
    paint()
    const t = window.setTimeout(paint, 60)
    return () => window.clearTimeout(t)
  }, [searchQuery, searchFocused, osmPlaces])
  const [quakeSel, setQuakeSel] = useState<NepalQuake | null>(null)
  const [muniSel, setMuniSel] = useState<LocalMunicipality | null>(null)
  const router = useRouter()
  const [flatMap, setFlatMap] = useState<MapLibreMap | null>(null)
  const [leafletMap, setLeafletMap] = useState<LeafletMap | null>(null)
  const mapInstance = useMemo(() => leafletMap ? {
    getCenter: () => leafletMap.getCenter(), getZoom: () => leafletMap.getZoom(),
    getContainer: () => leafletMap.getContainer(), zoomIn: () => leafletMap.zoomIn(), zoomOut: () => leafletMap.zoomOut(),
    flyTo: ([lat, lng]: [number, number], zoom: number, options: { duration: number }) => leafletMap.flyTo([lat, lng], zoom, options),
    flyToBounds: (bounds: LatLngBounds, options: { padding: [number, number]; maxZoom?: number; duration: number }) => leafletMap.flyToBounds(bounds, options),
  } : flatMap ? {
    getCenter: () => flatMap.getCenter(),
    getZoom: () => flatMap.getZoom() + 1,
    getContainer: () => flatMap.getContainer(),
    zoomIn: () => flatMap.zoomIn(),
    zoomOut: () => flatMap.zoomOut(),
    flyTo: ([lat, lng]: [number, number], zoom: number, options: { duration: number }) =>
      flatMap.flyTo({ center: [lng, lat], zoom: zoom - 1, duration: options.duration * 1000 }),
    flyToBounds: ([[south, west], [north, east]]: LatLngBounds, options: { padding: [number, number]; maxZoom?: number; duration: number }) => {
      flatMap.fitBounds([[west, south], [east, north]], {
        padding: { top: options.padding[1], bottom: options.padding[1], left: options.padding[0], right: options.padding[0] },
        maxZoom: options.maxZoom == null ? undefined : options.maxZoom - 1,
        duration: options.duration * 1000,
      })
    },
  } : null, [flatMap, leafletMap])
  const [zoomLevel, setZoomLevel] = useState(initialMapView ? initialMapView.zoom + (engine === 'leaflet' && initialMapView.mapMode === '3d' ? 1 : 0) : 7)
  const [centerCoord, setCenterCoord] = useState<{ lat: number; lng: number }>(initialMapView?.center ?? { lat: 28.4, lng: 84.2 })
  const skipNextRegionFit = useRef(Boolean(initialMapView && !initialPlace))

  const handleGoBack = useCallback(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const fromUrl = params.get('from')
      if (fromUrl && fromUrl.startsWith('/')) {
        router.push(fromUrl)
        return
      }

      // Check if the user navigated from an internal relative link on our site
      const hasInternalReferrer =
        Boolean(document.referrer) &&
        (document.referrer.startsWith(window.location.origin) ||
          document.referrer.includes(window.location.host))

      if (hasInternalReferrer && window.history.length > 1) {
        router.back()
        return
      }
    }
    router.push('/')
  }, [router])
  const [basemap, setBasemap] = useState<BasemapKey>(initialMapView?.basemap ?? 'satellite')
  // Satellite history year (Esri Wayback). null = live satellite imagery.
  const [historyYear, setHistoryYear] = useState<number | null>(initialMapView?.historyYear ?? null)
  const [historyArchive, setHistoryArchive] = useState<'wayback' | 'landsat'>(() => initialMapView?.historyYear != null && isLandsatHistoryYear(initialMapView.historyYear) ? 'landsat' : 'wayback')
  // Timeline armed (slider shown) but still on live imagery until scrubbed.
  const [historyOpen, setHistoryOpen] = useState(Boolean(initialMapView?.historyYear))
  const historyRelease = historyYear != null ? WAYBACK_RELEASES[historyYear] ?? null : null
  const landsatYear = historyYear != null && isLandsatHistoryYear(historyYear) ? historyYear : null
  const activeHistoryYears: readonly number[] = historyArchive === 'landsat' ? LANDSAT_HISTORY_YEARS : WAYBACK_YEARS
  // Years that brought fresh imagery to the map centre (tilemap dots). null = unknown yet.
  const [historyAvail, setHistoryAvail] = useState<number[] | null>(null)
  const [historyDraftYear, setHistoryDraftYear] = useState<number | null>(null)
  const [historyStatus, setHistoryStatus] = useState<'checking' | 'ready' | 'partial'>('checking')
  const historyCacheRef = useRef(new Map<string, WaybackAvailability>())
  const historyTile = historyTileAt(centerCoord.lat, centerCoord.lng, zoomLevel)
  const historySliderYear = historyDraftYear ?? historyYear ?? activeHistoryYears[activeHistoryYears.length - 1]
  const historySliderIndex = Math.max(0, activeHistoryYears.indexOf(historySliderYear))
  const selectHistoryArchive = (archive: 'wayback' | 'landsat') => {
    const year = archive === 'landsat' ? LANDSAT_HISTORY_YEARS[LANDSAT_HISTORY_YEARS.length - 1] : WAYBACK_YEARS[0]
    setHistoryArchive(archive); setHistoryDraftYear(year); setHistoryYear(year)
  }
  const stepHistoryYear = (delta: number) => {
    const year = activeHistoryYears[Math.max(0, Math.min(activeHistoryYears.length - 1, historySliderIndex + delta))]
    setHistoryDraftYear(year); setHistoryYear(year)
  }
  // Scrubbing changes the thumb immediately; only settled requests change tiles.
  useEffect(() => {
    if (historyDraftYear == null || historyDraftYear === historyYear || !historyOpen) return
    const t = window.setTimeout(() => setHistoryYear(historyDraftYear), 200)
    return () => window.clearTimeout(t)
  }, [historyDraftYear, historyYear, historyOpen])
  // 2D is the default: Leaflet mounts instantly and the heavy MapLibre +
  // terrain stack loads only when someone actually tilts into 3D.
  const map3dRef = useRef<MapLibreMap | null>(null)
  const [map3d, setMap3d] = useState<MapLibreMap | null>(null)
  const activeMeasureMap = mapMode === '3d' ? map3d : flatMap
  // Zeroed whenever the view leaves 3D: 2D is always flat and north-up, so
  // re-entering 3D must open exactly like the 2D frame the user was just
  // looking at, never restore a stale rotation. Kept as a ref so the
  // NationalMap3D camera props stay stable across renders.
  const view3dRef = useRef({ pitch: initialMapView?.pitch ?? 0, bearing: initialMapView?.bearing ?? 0 })
  const attributionRef = useRef<HTMLDivElement>(null)
  const [mapLinkStatus, setMapLinkStatus] = useState('')

  useEffect(() => {
    const attribution = attributionRef.current
    const page = attribution?.parentElement
    if (!attribution || !page) return
    const update = () => page.style.setProperty('--atlas-attribution-height', `${attribution.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(attribution)
    return () => {
      observer.disconnect()
      page.style.removeProperty('--atlas-attribution-height')
    }
  }, [])

  useEffect(() => {
    if (!mapLinkStatus) return
    const timer = window.setTimeout(() => setMapLinkStatus(''), 3500)
    return () => window.clearTimeout(timer)
  }, [mapLinkStatus])

  const copyMapLink = async () => {
    const map = mapMode === '3d' ? map3dRef.current : flatMap
    if (!map && !leafletMap) return
    const { lat, lng } = leafletMap ? leafletMap.getCenter().wrap() : map!.getCenter().wrap()
    const url = new URL('/map', window.location.origin)
    url.searchParams.set('lat', Math.min(85.0511, Math.max(-85.0511, lat)).toFixed(6))
    url.searchParams.set('lng', lng.toFixed(6))
    url.searchParams.set('zoom', (leafletMap ? leafletMap.getZoom() : map!.getZoom() + (mapMode === '2d' ? 1 : 0)).toFixed(3))
    url.searchParams.set('basemap', basemap)
    if (basemap === 'satellite' && historyYear != null) url.searchParams.set('history', String(historyYear))
    if (mapMode === '3d' && map) {
      url.searchParams.set('view', '3d')
      url.searchParams.set('pitch', map.getPitch().toFixed(2))
      url.searchParams.set('bearing', map.getBearing().toFixed(2))
    }
    try {
      await navigator.clipboard.writeText(url.toString())
      setMapLinkStatus('Map link copied')
    } catch {
      setMapLinkStatus('Could not copy map link')
    }
  }

  // A picked blockage also travels: in 3D there is no RoadFocus (Leaflet-only),
  // so fly the MapLibre camera to the blockage point, zoomed in enough for the
  // highlighted alignment to read. Pitch and bearing stay as they are.
  useEffect(() => {
    if (!roadSel?.point) return
    const [lon, lat] = roadSel.point.coordinates
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    if (mapMode === '2d') {
      if (mapInstance) mapInstance.flyTo([lat, lon], Math.max(11, mapInstance.getZoom()), { duration: 0.65 })
      return
    }
    const m = map3dRef.current
    if (!m) return
    m.flyTo({ center: [lon, lat], zoom: Math.max(m.getZoom(), 11), duration: 1100 })
  }, [roadSel?.id, mapMode, mapInstance])

  // 2D/3D switch keeps the same spot, same zoom, same orientation: read the
  // live camera off whichever map is on screen (settled React state can lag
  // a gesture), and tell both region-fit helpers to stay put on the remount.
  // Leaflet cannot rotate, so a pitched/rotated 3D view first eases back to
  // north-up, THEN swaps; otherwise the flat map would visibly jump. The
  // saved pitch/bearing are zeroed with it, so nothing is ever restored
  // that the 2D frame did not show.
  const modeSwapTimerRef = useRef<number | null>(null)
  const switchMapMode = (mode: '2d' | '3d', opts?: { immediate?: boolean }) => {
    if (mode === mapMode || (engine === 'leaflet' && mode === '3d')) return
    // A swap is already easing in: let it land instead of stacking a second
    // transition on the same camera.
    if (modeSwapTimerRef.current != null) return
    if (mode === '2d') {
      const m3 = map3dRef.current
      if (m3) {
        view3dRef.current = { pitch: 0, bearing: 0 }
        const c = m3.getCenter()
        setCenterCoord({ lat: c.lat, lng: c.lng })
        setZoomLevel(m3.getZoom())
        const offNorth = Math.abs(m3.getPitch()) > 0.5 || Math.abs(m3.getBearing()) > 0.5
        // Drop the ref now, not at unmount: pick handlers run right after a
        // switch resolve their flyTo/fitBounds against map3dRef, and flying a
        // map that is about to be removed crashes inside MapLibre (reading
        // 'on' of undefined) when the removal lands mid-flight.
        map3dRef.current = null
        if (offNorth && !opts?.immediate) {
          try {
            m3.easeTo({ pitch: 0, bearing: 0, duration: 450 })
            modeSwapTimerRef.current = window.setTimeout(() => {
              modeSwapTimerRef.current = null
              skipNextRegionFit.current = true
              setMapMode('2d')
            }, 470)
            return
          } catch { /* dead map: fall through to the immediate swap */ }
        }
      }
    } else if (mapInstance) {
      const c = mapInstance.getCenter()
      setCenterCoord({ lat: c.lat, lng: c.lng })
      setZoomLevel(mapInstance.getZoom())
    }
    skipNextRegionFit.current = true
    setMapMode(mode)
  }

  // 2D is flat forever, so the gesture a 3D map would answer with a tilt
  // (ctrl-drag or right-drag) is the cue to hand over: switch to 3D with
  // the exact same camera, then ease a tilt in once the 3D map is ready,
  // so the drag the user started visibly lands instead of opening a flat
  // clone. A 6 px drag threshold keeps stray ctrl/right-clicks out.
  const tiltIntroRef = useRef(false)
  useEffect(() => {
    if (mapMode !== '2d' || !mapInstance || engine === 'leaflet') return
    const container = mapInstance.getContainer()
    let start: { x: number; y: number } | null = null
    const onMouseDown = (e: MouseEvent) => {
      if (e.ctrlKey || e.button === 2) {
        if (e.button === 2) e.preventDefault()
        start = { x: e.clientX, y: e.clientY }
      } else {
        start = null
      }
    }
    const onMove = (e: MouseEvent) => {
      if (!start) return
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return
      start = null
      tiltIntroRef.current = true
      switchMapMode('3d')
    }
    const onUp = () => { start = null }
    container.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      container.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapInstance, mapMode, engine])
  const autoZoomPending = useRef(false)
  const [districtQuiet, setDistrictQuiet] = useState(false)
  // Census blocks stay folded in the place cards: the card is a summary, the
  // full census lives on the place page. Keyed so the fold resets per place.
  const [censusOpenFor, setCensusOpenFor] = useState<string | null>(null)
  // The district/palika GeoJSON handlers are created when their layer mounts,
  // long before a zoom quietly selects a district, so the click handler reads
  // the quiet flag through a ref instead of a stale render closure.
  const districtQuietRef = useRef(false)
  useEffect(() => { districtQuietRef.current = districtQuiet }, [districtQuiet])
  // Side-panel stack (lib/panel-stack.ts): one floating panel at a time, the
  // most recently opened. Closing it reveals the panel underneath, so
  // district -> park -> hydro unwinds hydro, park, district. Each panel's
  // signature is its selected identity, base panels first, so simultaneous
  // opens (district + palika, highway + blockage) stack in the right order.
  const [panelStack, setPanelStack] = useState<string[]>([])
  const panelSeenRef = useRef<Partial<Record<keyof PanelSignatures, string | null>>>({})
  const panelSignatures: PanelSignatures = {
    // A quiet district (pre-selected by zoom/pan, card waiting for a click) is
    // not an opened panel: giving it a signature pushed it to the top of the
    // stack on zoom, burying the visible park/palika panel behind a district
    // card that renders nothing while quiet.
    district: district && !districtQuiet ? district : null,
    muni: muniSel ? `${muniSel.district}:${muniSel.name}` : null,
    park: parkSel?.name ?? null,
    incident: incidentSel ? String(incidentSel.id) : null,
    hydro: hydroSel?.name ?? null,
    river: riverSel ? String(riverSel.id) : null,
    rain: rainSel ? String(rainSel.id) : null,
    quake: quakeSel?.id ?? null,
    station: stationSel ? String(stationSel.id) : null,
    roadsOverview: roadsOverview && layers.roads ? 'open' : null,
    highway: highwaySel && layers.roads ? (highwaySel.ref || highwaySel.name || 'highway') : null,
    road: roadSel ? String(roadSel.id) : null,
    sitePhoto: sitePhoto ? `${sitePhoto.title}:${sitePhoto.index}` : null,
  }
  const panelTop = topPanel(panelStack, panelSignatures)

  // Panels still selected but covered by a newer one: they dock as chips at
  // the bottom of the map instead of vanishing. Most recently covered first.
  // Clicking a chip promotes that panel back to the top (the covered panel
  // docks in its place); closing the top panel reveals the next one with the
  // normal card animation.
  const dockedPanels = (() => {
    const active = (key: string) => key !== panelTop && panelSignatures[key as PanelKey] != null
    const stacked = [...panelStack.filter(active)].reverse()
    for (const key of PANEL_ORDER) if (active(key) && !stacked.includes(key)) stacked.push(key)
    return stacked as PanelKey[]
  })()
  const bringPanelToFront = (key: PanelKey) => {
    setPanelStack(current => [...current.filter(k => k !== key && panelSignatures[k as PanelKey] != null), key])
  }
  // Dock position: a slim strip directly under the visible card, same width.
  // Measured from the card's layout box (offsetTop/offsetHeight ignore the
  // entry-glide transform), re-measured when the card itself resizes, so
  // opening a fold inside a card pushes the dock down with it.
  const [panelDockTop, setPanelDockTop] = useState<number | null>(null)
  useEffect(() => {
    const update = () => {
      const card = document.querySelector<HTMLElement>('.atlas-page > .atlas-station')
      // Measure in place instead of blanking first: the incoming card is
      // already in the DOM when this runs, so the dock glides from the old
      // card's bottom to the new one's without a vanishing frame.
      setPanelDockTop(card ? card.offsetTop + card.offsetHeight + 8 : null)
    }
    update()
    const timer = window.setTimeout(update, 280)
    let ro: ResizeObserver | null = null
    const card = document.querySelector<HTMLElement>('.atlas-page > .atlas-station')
    if (card && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update)
      ro.observe(card)
    }
    return () => { window.clearTimeout(timer); ro?.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- .atlas-station is the single visible panel card; it remounts when panelTop or any selection changes
  }, [panelTop, district, muniSel, parkSel, incidentSel, hydroSel, riverSel, rainSel, quakeSel, stationSel, roadsOverview, highwaySel, roadSel])
  const panelChip = (key: PanelKey): { icon: ReactElement; label: string } => {
    switch (key) {
      case 'district': return { icon: <MapPin size={12} />, label: district ?? 'District' }
      case 'muni': return { icon: <Building2 size={12} />, label: muniSel?.name ?? 'Palika' }
      case 'park': return { icon: <TreePine size={12} />, label: parkSel?.name ?? 'Protected area' }
      case 'incident': return { icon: <AlertTriangle size={12} />, label: incidentSel?.title ?? 'Incident' }
      case 'hydro': return { icon: <Zap size={12} />, label: hydroSel?.name ?? 'Hydropower' }
      case 'river': return { icon: <Waves size={12} />, label: riverSel?.title ?? 'River station' }
      case 'rain': return { icon: <CloudRain size={12} />, label: rainSel?.title ?? 'Rain gauge' }
      case 'quake': return { icon: <Activity size={12} />, label: quakeSel ? `M ${quakeSel.mag.toFixed(1)} quake` : 'Earthquake' }
      case 'station': return { icon: <SunMedium size={12} />, label: stationSel?.name ?? 'Weather station' }
      case 'roadsOverview': return { icon: <Ruler size={12} />, label: 'Road blockages' }
      case 'highway': return { icon: <Navigation size={12} />, label: highwaySel?.name ?? highwaySel?.ref ?? 'Highway' }
      case 'road': return { icon: <Navigation size={12} />, label: roadSel?.roadRefno ?? roadSel?.title ?? 'Blockage' }
      case 'sitePhoto': return { icon: <History size={12} />, label: sitePhoto?.title ?? 'Site photos' }
    }
  }
  const [isBasemapMenuOpen, setIsBasemapMenuOpen] = useState(false)
  const [isLayersOpen, setIsLayersOpen] = useState(false)
  const [isInspectorOpen, setIsInspectorOpen] = useState(false)
  const [isLegendOpen, setIsLegendOpen] = useState(false)
  const [isRegionMenuOpen, setIsRegionMenuOpen] = useState(false)
  const regionMenuAnchorRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isRegionMenuOpen) return
    const dismiss = (event: PointerEvent) => {
      if (!regionMenuAnchorRef.current?.contains(event.target as Node)) setIsRegionMenuOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [isRegionMenuOpen])
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLegendExpanded, setIsLegendExpanded] = useState(() =>
    typeof window === 'undefined' ||
    !window.matchMedia('(max-width: 640px), (max-height: 480px) and (pointer: coarse)').matches)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsPosition, setGpsPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const { theme, toggle: toggleTheme } = useTheme()


  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.')
      return
    }
    // If we already have a position, clear it (toggle off)
    if (gpsPosition) {
      setGpsPosition(null)
      setGpsError(null)
      return
    }
    setGpsLoading(true)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords
        setGpsPosition({ lat, lng, accuracy })
        setGpsLoading(false)
        mapInstance?.flyTo([lat, lng], Math.max(13, zoomLevel), { duration: 1.2 })
        map3dRef.current?.flyTo({ center: [lng, lat], zoom: Math.max(13, zoomLevel), duration: 1200 })
      },
      (err) => {
        setGpsLoading(false)
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location access denied. Please allow location in browser settings.'
            : err.code === err.TIMEOUT
            ? 'Location request timed out.'
            : 'Could not determine your location.',
        )
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null
      const editing = target?.closest('input, textarea, [contenteditable]')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && measureMode !== 'off') {
        if (editing || !measurePoints.length || saveAreaDialogOpen || savedAreaLibraryOpen) return
        e.preventDefault()
        undoMeasurePoint()
        return
      }
      if (e.key === 'Enter' && measureMode === 'open' && measurePoints.length >= 2
        && !saveAreaDialogOpen && !savedAreaLibraryOpen && !editing && !target?.closest('button, a, select, [role="button"]')) {
        e.preventDefault()
        finishMeasure()
        return
      }
      if (e.key === 'Escape') {
        if (saveAreaDialogOpen) setSaveAreaDialogOpen(false)
        else if (confirmDeleteAreaId) {
          setConfirmDeleteAreaId(null)
          setCollectionError('')
          if (!savedAreaLibraryOpen) areaActionRef.current?.focus()
        }
        else if (savedAreaLibraryOpen) setSavedAreaLibraryOpen(false)
        else if (exportMenuOpen) { setExportMenuOpen(false); exportTriggerRef.current?.focus() }
        else if (sitePhoto) setSitePhoto(null)
        else if (searchFocused) { setSearchQuery(''); searchRef.current?.blur(); setSearchFocused(false) }
        else if (measureMode !== 'off') stopMeasure()
        else if (coordinatePoint || pointInspect) { setCoordinatePoint(null); setPointInspect(false); setSelectedPointId(null) }
        else if (historyOpen) { setHistoryOpen(false); setHistoryYear(null); setHistoryDraftYear(null); setHistoryArchive('wayback') }
        else if (placePin) setPlacePin(null)
        else if (isRegionMenuOpen) setIsRegionMenuOpen(false)
        else if (isInspectorOpen) setIsInspectorOpen(false)
        else if (isLegendOpen) setIsLegendOpen(false)
        else if (isLayersOpen) setIsLayersOpen(false)
        else if (yearMenuOpen) setYearMenuOpen(false)
        // Escape closes the top panel of the stack; the one below reopens.
        else if (panelTop === 'station') setStationSel(null)
        else if (panelTop === 'hydro') setHydroSel(null)
        else if (panelTop === 'river') setRiverSel(null)
        else if (panelTop === 'rain') setRainSel(null)
        else if (panelTop === 'quake') setQuakeSel(null)
        else if (panelTop === 'incident') setIncidentSel(null)
        else if (panelTop === 'road') setRoadSel(null)
        else if (panelTop === 'highway') setHighwaySel(null)
        else if (panelTop === 'roadsOverview') setRoadsOverview(false)
        else if (panelTop === 'park') setParkSel(null)
        else if (panelTop === 'muni') setMuniSel(null)
        else if (panelTop === 'district') { skipNextRegionFit.current = true; setDistrict(null); setDistrictQuiet(false) }
        else if (province) selectProvince(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [searchFocused, mapMode, measureMode, measurePoints.length, coordinatePoint, pointInspect, undoMeasurePoint, finishMeasure, stopMeasure, exportMenuOpen, saveAreaDialogOpen, savedAreaLibraryOpen, confirmDeleteAreaId, historyOpen, placePin, isRegionMenuOpen, isInspectorOpen, isLegendOpen, isLayersOpen, yearMenuOpen, stationSel, hydroSel, riverSel, rainSel, roadSel, highwaySel, roadsOverview, sitePhoto, incidentSel, quakeSel, parkSel, muniSel, district, province, panelTop])

  /** The pin only knows the slim list row; the card joins the full record, the
   *  linked loss row (casualties/damage) and the ward → palika → district names. */
  useEffect(() => {
    const i = incidentSel
    if (!i) { setIncidentExtra(null); return }
    let cancelled = false
    setIncidentExtra({ id: i.id, detail: null, loss: null, place: null, loading: true })
    ;(async () => {
      const detail = await fetchBipadIncidentDetail(i.id)
      const [loss, place] = await Promise.all([
        i.loss ? fetchBipadLoss(i.loss) : Promise.resolve(null),
        detail?.wards?.[0] ? fetchBipadIncidentPlace(detail.wards[0]) : Promise.resolve(null),
      ])
      if (!cancelled) setIncidentExtra({ id: i.id, detail, loss, place, loading: false })
    })()
    return () => { cancelled = true }
  }, [incidentSel])

  useEffect(() => {
    let cancelled = false
    fetchProvinceShapes()
      .then(d => { if (!cancelled && d.features.length) setProvinceGeo(d) })
      .catch(() => {})
    // District list first (tiny BIPAD payload, cached): pins, zoom and
    // filtering never wait on shapes. Shapes load lazily per province below.
    fetchBipadDistricts()
      .then(d => {
        if (cancelled) return
        if (d.length) {
          setDistricts(d)
          setDistrictsLive(true)
          liveRef.current = true
        }
        setDistrictsReady(true)
      })
      .catch(() => { if (!cancelled) setDistrictsReady(true) })
    fetchDistrictPolygons()
      .then(p => { if (!cancelled) setPolyByName(p.byName) })
      .catch(() => {})
    // Per-district seismic risk: 77 rows, one request, keyed by BIPAD district id.
    fetchBipadQuakeRisk().then(list => {
      if (!cancelled) setQuakeRisk(Object.fromEntries(list.map(r => [r.district, r])))
    }).catch(() => {})
    // Name → BIPAD id: district ids in this component can come from polygon files,
    // whose ids are synthetic, so the census/risk joins go through the name.
    fetchBipadDistrictIds().then(m => { if (!cancelled) setDistrictIds(m) }).catch(() => { if (!cancelled) setDistrictIds({}) })
    return () => { cancelled = true }
  }, [])

  // Indicator feeds (the 2D and 3D renderers both read this one state) load
  // only when their layer is switched on, like the PM2.5 grid below. No feed's
  // numbers exist before its indicator is active. Each is requested at most
  // once per session; toggle the layer off and on to retry a failed fetch.
  const startedFeeds = useRef<Record<string, boolean>>({})
  const startFeed = (key: string, task: () => Promise<void>) => {
    if (startedFeeds.current[key]) return
    startedFeeds.current[key] = true
    task().catch(() => { startedFeeds.current[key] = false })
  }
  useEffect(() => {
    if (layers.hydro) startFeed('hydro', async () => { setHydro(await fetchHydroProjects()) })
    if (layers.rain) startFeed('rain', async () => { setRainStations(await fetchBipadRainStationsAll()) })
    if (layers.rivers) startFeed('rivers', async () => { setRiverStations(await fetchBipadRiverStationsAll()) })
    // Department of Roads blockage log: ~405 events over ~6 months, one request.
    // The Data inspector can load this register for the highway picker without
    // turning every road overlay on first.
    if (layers.roads || isInspectorOpen) startFeed('roads', async () => {
      try {
        setRoadBlocks((await fetchBipadRoadBlocks()).results)
      } finally {
        setRoadBlocksReady(true)
      }
    })
    if (layers.quakes || layers.quakesPast) startFeed('quakes', async () => { setQuakes(await fetchNepalQuakes()) })
    if (layers.weather) startFeed('weather', async () => {
      const f = await fetchDhmForecast()
      setStations((f?.stations ?? []).map(s => ({
        id: s.id, name: s.name, latitude: s.latitude, longitude: s.longitude,
        condition: s.manual_forecast?.[0]?.weather?.name ?? undefined,
        sunrise: s.sunrise, sunset: s.sunset,
        days: (s.manual_forecast ?? []).map(d => ({
          day: d.day, from_temperature: d.from_temperature ?? null, to_temperature: d.to_temperature ?? null,
          rain_probability: d.rain_probability ?? 0, weather: d.weather ? { name: d.weather.name } : undefined,
        })),
      })))
    })
    if (layers.incidents) {
      startFeed('incidents', async () => { setIncidents((await fetchBipadIncidents(1000, 'id,title,point,hazard,incident_on,source,verified,loss')).results) })
      startFeed('hazards', async () => {
        setHazards(Object.fromEntries((await fetchBipadHazards()).results.map(x => [Number(x.id), x])))
      })
    }
  }, [layers.hydro, layers.rain, layers.rivers, layers.roads, layers.quakes, layers.quakesPast, layers.weather, layers.incidents, isInspectorOpen])

  useEffect(() => {
    if (layers.parks || isLayersOpen || isInspectorOpen || searchFocused || district) {
      startFeed('parks', async () => { setDisplayParks(await fetchProtectedAreas()); setParksReady(true) })
    }
  }, [layers.parks, isLayersOpen, isInspectorOpen, searchFocused, district])

  // Push newly opened panels onto the stack so the newest one shows on top.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- panelSignatures is rebuilt every render; the listed selections are its inputs
  useEffect(() => {
    const changed = changedPanels(panelSeenRef.current, panelSignatures)
    for (const key of PANEL_ORDER) panelSeenRef.current[key] = panelSignatures[key]
    if (changed.length) setPanelStack(current => pushPanels(current, changed))
  }, [district, muniSel, parkSel, incidentSel, hydroSel, riverSel, rainSel, quakeSel, stationSel, roadsOverview, highwaySel, roadSel, sitePhoto, layers.roads])

  // The regional PM2.5 model grid is optional; avoid its large multi-coordinate
  // request until the user turns that layer on. Keep a single in-flight request
  // even if the layer is toggled while the data is loading.
  useEffect(() => {
    if (!layers.pm25 || pm25RequestStarted.current || pm25Nodes !== null) return
    pm25RequestStarted.current = true
    setPm25Loading(true)
    fetchPm25Grid(NEPAL_PM25_GRID)
      .then(nodes => setPm25Nodes(nodes))
      .catch(() => { pm25RequestStarted.current = false })
      .finally(() => setPm25Loading(false))
  }, [layers.pm25, pm25Nodes])

  const provinceDistricts = useMemo(
    () => (province ? districts.filter(d => d.province === province) : []),
    [districts, province],
  )

  // Lazy shapes: only the opened province's file (~76–226KB), cached per
  // province: never the whole country, never twice.
  useEffect(() => {
    if (!province) {
      setLocalDistricts(current => current.length ? [] : current)
      return
    }
    let cancelled = false
    const num = PROVINCE_NAME_TO_NUM[province]
    // Clear the previous province's shapes immediately: never show stale districts.
    setLocalDistricts(current => current.length ? [] : current)
    fetchLocalDistricts(num)
      .then(local => {
        if (cancelled) return
        setLocalDistricts(local)
        // Polygon-derived rows only when the API never answered (and only
        // then, so a fallback can never pin one province over another).
        if (!liveRef.current) {
          setDistricts(districtsFromPolygons(local))
          setDistrictsReady(true)
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [province])

  // Municipalities of the OPENED PROVINCE (~140 features,
  // cached per province). Loaded once per province, not per district, so
  // switching districts is a pure style change with nothing to refetch.
  useEffect(() => {
    if (!province) {
      setMunis(current => current.length ? [] : current)
      setMunisLoading(false)
      return
    }
    let cancelled = false
    setMunis(current => current.length ? [] : current)
    setMunisLoading(true)
    fetchLocalMunicipalities(province)
      .then(allMunis => {
        if (cancelled) return
        setMunis(allMunis)
      })
      .catch(() => { if (!cancelled) setMunis([]) })
      .finally(() => { if (!cancelled) setMunisLoading(false) })
    return () => { cancelled = true }
  }, [province])

  const activeKey = useMemo(() => (district ? canonDistrictKey(district) : null), [district])
  const activeMunis = useMemo(() => (activeKey ? munis.filter(m => m.district === activeKey) : []), [munis, activeKey])

  // Resolve a palika picked from search once its geometry has loaded for the
  // district (MuniFocus then flies to it in 2D; the 3D map gets the same
  // bounds flight here, since MuniFocus only exists in the Leaflet tree).
  useEffect(() => {
    if (!pendingPalika) return
    const hit = activeMunis.find(m => normName(m.name) === normName(pendingPalika))
    if (hit) {
      setMuniSel(hit); setPendingPalika(null)
      try {
        const b = featureBounds(hit.feature)
        if (b) map3dRef.current?.fitBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]], { padding: 45, maxZoom: 13, pitch: 0, bearing: 0, duration: 800 })
      } catch { /* geometry unusable: the search fly-to already framed it */ }
    }
  }, [pendingPalika, activeMunis])
  const activeParks = useMemo(() => activeKey
    ? displayParks.filter(area => area.districts.some(name => canonDistrictKey(name) === activeKey))
    : [], [displayParks, activeKey])
  const muniByName = useMemo(() => new Map(munis.map(m => [m.name, m] as const)), [munis])

  // A palika belongs to one district: drop the pick when the district changes.
  useEffect(() => {
    setMuniSel(current => current && current.district === activeKey ? current : null)
  }, [district, province, activeKey])

  const districtId = district && districtIds ? districtIds[canonDistrictKey(district)] ?? null : null
  /** Census profile: the API files it per palika, so it is fetched once per district
   *  opened (11–22 rows) and cached in `profiles` for the rest of the session.
   *  Land area, headcount and literacy come from the bundled snapshot, so this
   *  request only fires when someone actually opens the census fold or the
   *  explorer drawer — it is not spent on every plain district click. */
  const districtCensusWanted = districtId != null
    && (isInspectorOpen || (district != null && censusOpenFor === `district:${district}`))
  useEffect(() => {
    if (!districtCensusWanted || districtId == null || profiles[districtId] !== undefined) return
    let cancelled = false
    fetchBipadDistrictProfile(districtId)
      .then(p => { if (!cancelled) setProfiles(cur => ({ ...cur, [districtId]: p })) })
      .catch(() => { if (!cancelled) setProfiles(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [districtCensusWanted, districtId, profiles])

  useEffect(() => {
    if (!districtCensusWanted || districtId == null || vulnProfiles[districtId] !== undefined) return
    let cancelled = false
    fetchBipadDistrictVulnerability(districtId)
      .then(v => { if (!cancelled) setVulnProfiles(cur => ({ ...cur, [districtId]: v })) })
      .catch(() => { if (!cancelled) setVulnProfiles(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [districtCensusWanted, districtId, vulnProfiles])

  /** Palika-level census, fetched only when a palika is opened (one extra request
   *  per district) and cached like the district profile. */
  useEffect(() => {
    if (!muniSel || districtId == null || palikaCensus[districtId] !== undefined) return
    let cancelled = false
    fetchBipadPalikaCensus(districtId)
      .then(c => { if (!cancelled) setPalikaCensus(cur => ({ ...cur, [districtId]: c })) })
      .catch(() => { if (!cancelled) setPalikaCensus(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [muniSel, districtId, palikaCensus])

  const muniFeatures = useMemo(
    () => ({
      type: 'FeatureCollection',
      features: activeMunis.map(m => ({
        ...(m.feature as object),
        properties: { ...((m.feature as { properties?: object }).properties ?? {}), _muni: m.name, _type: m.type, _dkey: m.district },
      })),
    }),
    [activeMunis],
  )

  /** Ward boundaries + NSO ward populations for the selected palika, loaded
   *  only when a palika is picked (one district shard, cached by the CDN). */
  useEffect(() => {
    setWardSel(null)
    setWardRaw(null)
    setWardPop(null)
    if (!muniSel) return
    let cancelled = false
    const dSlug = PLACE_DISTRICTS.find(d => canonDistrictKey(d.name) === muniSel.district)?.slug
    const pSlug = LOCAL_UNITS.find(u => canonDistrictKey(u.district) === muniSel.district && normName(u.name) === normName(muniSel.name))?.slug
    if (!dSlug || !pSlug) return
    fetchWardBoundaries(dSlug)
      .then(features => {
        if (!cancelled) setWardRaw(features.filter(f => f.properties?.palika === pSlug))
      })
      .catch(() => {})
    const pc = province ? nsoProvinceCodeForName(province) : null
    const dc = nsoDistrictCode(dSlug)
    const mc = nsoMunicipalityCode(dSlug, pSlug)
    if (pc != null && dc != null && mc != null) {
      setWardPop(undefined)
      fetchNsoWardPopulation({ province: pc, district: dc, municipality: mc })
        .then(v => { if (!cancelled) setWardPop(v) })
        .catch(() => { if (!cancelled) setWardPop(null) })
    }
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muniSel, province])

  const wardFC = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (wardRaw ?? []).map((f: any) => {
      const ward = Number(f?.properties?.ward)
      return {
        ...f,
        properties: {
          ...f.properties,
          _muni: `Ward ${ward}`,
          _ward: ward,
          _pop: wardPop?.[ward] ?? null,
          _area: wardAreaKm2(f.geometry),
        },
      }
    }),
  }), [wardRaw, wardPop])

  useEffect(() => {
    if (!pendingWard || !muniSel || canonDistrictKey(muniSel.district) !== pendingWard.district) return
    const slug = LOCAL_UNITS.find(u => canonDistrictKey(u.district) === pendingWard.district && normName(u.name) === normName(muniSel.name))?.slug
    if (slug !== pendingWard.palika) return
    const feature = wardFC.features.find(f => f.properties.palika === slug && f.properties._ward === pendingWard.ward)
    if (!feature) return
    const bounds = featureBounds(feature)
    if (!bounds) return
    if (mapInstance) {
      mapInstance.flyToBounds(bounds, { padding: [72, 72], maxZoom: 16, duration: .9 })
    } else if (map3dRef.current) {
      map3dRef.current.fitBounds([[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]], { padding: 55, maxZoom: 16, pitch: 0, bearing: 0, duration: 900 })
    } else return
    setWardSel(pendingWard.ward)
    setPendingWard(null)
  }, [pendingWard, muniSel, wardFC, mapInstance, mapMode])

  const localByName = useMemo(() => new Map(localDistricts.map(d => [normName(d.name), d] as const)), [localDistricts])

  const districtHeadquarters = useMemo(() => provinceDistricts.flatMap(d => {
    const hq = localByName.get(normName(d.name))?.hq
    if (!hq) return []
    const hqKey = normName(hq)
    const localityKey = HQ_LOCALITY_ALIASES[hqKey] ?? hqKey
    const candidates = munis.filter(m => normName(m.name) === localityKey)
    const districtKey = canonDistrictKey(d.name)
    const locality = candidates.find(m => canonDistrictKey(m.district) === districtKey) ?? (candidates.length === 1 ? candidates[0] : undefined)
    if (!locality) return []
    const center = featureCenter(locality.feature)
    return center ? [{ district: d.name, hq, lat: center[1], lng: center[0] }] : []
  }), [provinceDistricts, localByName, munis])

  const districtFeatures = useMemo(() => {
    const feats: Record<string, unknown>[] = []
    for (const d of provinceDistricts) {
      const key = normName(d.name)
      const local = localByName.get(key) ?? (NAME_ALIAS[key] ? localByName.get(NAME_ALIAS[key]) : undefined)
      if (local) {
        feats.push({ ...local.feature, properties: { ...((local.feature as { properties?: object }).properties ?? {}), _district: d.name } })
        continue
      }
      const feat = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      if (feat) feats.push({ ...(feat as object), properties: { ...((feat as { properties?: object }).properties ?? {}), _district: d.name } })
    }
    return { type: 'FeatureCollection', features: feats }
  }, [provinceDistricts, polyByName, localByName])

  const allDistrictFeatures3d = useMemo(() => ({
    type: 'FeatureCollection',
    features: districts.flatMap(d => {
      const key = normName(d.name)
      const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      return feature
        ? [{ ...(feature as object), properties: { ...((feature as { properties?: object }).properties ?? {}), _district: d.name } }]
        : []
    }),
  }), [districts, polyByName])

  const fit: [[number, number], [number, number]] | null = useMemo(() => {
    if (district) {
      const d = districts.find(x => x.name === district)
      if (d?.bbox) return [[d.bbox[1], d.bbox[0]], [d.bbox[3], d.bbox[2]]]
      if (d) return [[d.lat - 0.4, d.lon - 0.4], [d.lat + 0.4, d.lon + 0.4]]
      return null
    }
    if (province) return provinceBbox(provinceDistricts)
    return null
  }, [district, province, districts, provinceDistricts])

  // Our 30 projects → district centroid (+ deterministic jitter), province fallback.
  const projectPoints = useMemo(() => {
    const byNorm = new Map(districts.map(d => [normName(d.name), d] as const))
    for (const [a, b] of Object.entries(NAME_ALIAS)) {
      if (byNorm.has(a) && !byNorm.has(b)) byNorm.set(b, byNorm.get(a)!)
    }
    const provCentroid = new Map<string, { lat: number; lon: number }>()
    for (const p of PROVINCES) {
      const ds = districts.filter(d => d.province === p)
      if (ds.length) provCentroid.set(p, { lat: ds.reduce((a, d) => a + d.lat, 0) / ds.length, lon: ds.reduce((a, d) => a + d.lon, 0) / ds.length })
    }
    return projects.map(p => {
      // 1) Researched site (dam, airfield, temple: confidence labeled).
      const site = projectSite(p.name)
      if (site) {
        return {
          p, district: null as string | null, provinceLevel: false,
          exact: true, siteLabel: site.label, confident: site.confidence === 'high',
          lat: site.lat, lon: site.lon,
        }
      }
      // 2) District centroid → 3) province centroid → unpinned (national).
      const hits = matchDistricts(`${p.name} ${p.location}`)
      const d = hits.map(h => byNorm.get(normName(h))).find(Boolean)
      const fallback = provCentroid.get(p.province ?? '')
      const base = d ?? fallback
      if (!base || p.province === 'National') return { p, district: d?.name ?? null, provinceLevel: false, exact: false, siteLabel: '', confident: false, lat: null as number | null, lon: null as number | null }
      const j = hash01(p.name)
      const j2 = hash01(p.location + p.name)
      return { p, district: d?.name ?? null, provinceLevel: !d, exact: false, siteLabel: '', confident: false, lat: base.lat + (j - 0.5) * 0.22, lon: base.lon + (j2 - 0.5) * 0.22 }
    })
  }, [districts])

  // Resolve the live viewport center to the deepest boundary currently available.
  // This is deliberately separate from the user's selected filter: dragging the
  // map updates the location readout without unexpectedly changing layer scope.
  const viewportPlace = useMemo(() => {
    const { lat, lng } = centerCoord
    const geo = provinceGeo as { features?: { properties?: { id?: number }; geometry?: unknown }[] } | null
    const provinceFeature = geo?.features?.find(feature => pointInGeometry(lng, lat, feature.geometry))
    const provinceName = provinceFeature?.properties?.id != null
      ? PROVINCE_ID_TO_NAME[provinceFeature.properties.id]
      : null
    const district = provinceName && zoomLevel >= 9.5
      ? districts.find(d => {
          if (d.province !== provinceName) return false
          const key = normName(d.name)
          const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
          return pointInGeometry(lng, lat, (feature as { geometry?: unknown } | undefined)?.geometry)
        }) ?? null
      : null
    const palika = district && zoomLevel >= 11.5
      ? viewportMunis.find(m => m.district === canonDistrictKey(district.name) && pointInGeometry(lng, lat, (m.feature as { geometry?: unknown })?.geometry)) ?? null
      : null
    return { province: provinceName, district, palika }
  }, [centerCoord, zoomLevel, provinceGeo, districts, polyByName, viewportMunis])

  // Labels follow the camera even when the user pans into a province that is not
  // the currently selected filter. Reuse the open province data when possible;
  // otherwise fetch that province's municipality shapes only at local zoom.
  const showViewportMunicipalities = zoomLevel >= 11.5
  useEffect(() => {
    const visibleProvince = viewportPlace.province
    if (!visibleProvince || !showViewportMunicipalities) {
      setViewportMunis(current => current.length ? [] : current)
      return
    }
    const provinceDistrictKeys = new Set(districtsRef.current.filter(d => d.province === visibleProvince).map(d => canonDistrictKey(d.name)))
    const alreadyLoaded = munis.filter(m => provinceDistrictKeys.has(m.district))
    if (alreadyLoaded.length) {
      setViewportMunis(alreadyLoaded)
      return
    }
    let cancelled = false
    setViewportMunis([])
    fetchLocalMunicipalities(visibleProvince)
      .then(rows => { if (!cancelled) setViewportMunis(rows) })
      .catch(() => { if (!cancelled) setViewportMunis([]) })
    return () => { cancelled = true }
  }, [viewportPlace.province, showViewportMunicipalities, munis])

  // Resolve the ward at the camera centre, independently of clicked filters.
  const viewportWardDistrict = zoomLevel >= WARD_VIEWPORT_MIN_ZOOM && viewportPlace.district && viewportPlace.palika
    ? PLACE_DISTRICTS.find(d => canonDistrictKey(d.name) === canonDistrictKey(viewportPlace.district!.name))?.slug ?? null
    : null
  const viewportWardPalika = viewportWardDistrict && viewportPlace.palika
    ? LOCAL_UNITS.find(u => canonDistrictKey(u.district) === viewportPlace.palika!.district && normName(u.name) === normName(viewportPlace.palika!.name))?.slug ?? null
    : null
  const [viewportWardShard, setViewportWardShard] = useState<{ district: string; features: WardBoundary[] } | null>(null)
  useEffect(() => {
    if (!viewportWardDistrict) return
    let cancelled = false
    fetchWardBoundaries(viewportWardDistrict)
      .then(features => { if (!cancelled) setViewportWardShard({ district: viewportWardDistrict, features }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [viewportWardDistrict])
  const viewportWard = useMemo(() => resolveViewportWard(
    viewportWardShard, viewportWardDistrict, viewportWardPalika, centerCoord.lng, centerCoord.lat, zoomLevel,
  ), [viewportWardShard, viewportWardDistrict, viewportWardPalika, centerCoord, zoomLevel])

  // Resolve the exact selected point rather than the map centre, which can move independently.
  const coordinateDetails = useMemo<MapPointDetails | null>(() => {
    if (!coordinatePoint) return null
    const { lat, lng } = coordinatePoint
    const geo = provinceGeo as { features?: { properties?: { id?: number }; geometry?: unknown }[] } | null
    const region = geo?.features?.find(f => pointInGeometry(lng, lat, f.geometry))
    const p = region?.properties?.id != null ? PROVINCE_ID_TO_NAME[region.properties.id] : undefined
    const d = p ? districts.find(d => {
      if (d.province !== p) return false
      const key = normName(d.name)
      const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      return pointInGeometry(lng, lat, (feature as { geometry?: unknown } | undefined)?.geometry)
    }) : undefined
    const m = d ? [...munis, ...viewportMunis].find(unit => unit.district === canonDistrictKey(d.name) && pointInGeometry(lng, lat, (unit.feature as { geometry?: unknown }).geometry)) : undefined
    return { ...coordinatePoint, province: p ?? coordinatePoint.province, district: d?.name ?? coordinatePoint.district, place: m?.name ?? coordinatePoint.place, elevationM: coordinateElevation ?? coordinatePoint.elevationM ?? null }
  }, [coordinatePoint, coordinateElevation, provinceGeo, districts, polyByName, munis, viewportMunis])
  useEffect(() => {
    if (!coordinatePoint) return
    let cancelled = false
    setCoordinateElevation(null); setCoordinateLoading(true)
    void sampleElevationPath([coordinatePoint], false).then(profile => {
      if (!cancelled) setCoordinateElevation(profile.samples[0]?.elevation ?? null)
    }).catch(() => {}).finally(() => { if (!cancelled) setCoordinateLoading(false) })
    return () => { cancelled = true }
  }, [coordinatePoint])

  const scopedDistrict = useMemo(() => districts.find(d => d.name === district), [district, districts])
  const scopedProvinceDistricts = useMemo(() => province ? districts.filter(d => d.province === province) : [], [districts, province])
  const inScope = useCallback((lat: number | null, lon: number | null): boolean => {
    if (lat == null || lon == null) return false
    if (district) {
      const d = scopedDistrict
      if (!d?.bbox) return true
      return lon >= d.bbox[0] && lon <= d.bbox[2] && lat >= d.bbox[1] && lat <= d.bbox[3]
    }
    if (province) {
      return scopedProvinceDistricts.some(d => d.bbox && lon >= d.bbox[0] && lon <= d.bbox[2] && lat >= d.bbox[1] && lat <= d.bbox[3])
    }
    return true
  }, [district, scopedDistrict, province, scopedProvinceDistricts])

  const visibleProjects = useMemo(() => projectPoints.filter(x => x.lat != null && inScope(x.lat, x.lon)), [projectPoints, inScope])
  const nationalProjects = useMemo(() => projectPoints.filter(x => x.lat == null), [projectPoints])
  const visibleHydro = useMemo(() => hydro.filter(
    h =>
      hydroKinds.includes(hydroKind(h.licenseType)) &&
      inScope(h.lat, h.lng),
  ), [hydro, hydroKinds, inScope])
  const hydroTotals = useMemo(() => {
    const t: Record<HydroKind, { n: number; mw: number }> = {
      operation: { n: 0, mw: 0 },
      generation: { n: 0, mw: 0 },
      survey: { n: 0, mw: 0 },
    }
    for (const h of hydro) {
      const k = hydroKind(h.licenseType)
      t[k].n += 1
      t[k].mw += h.mw || 0
    }
    return t
  }, [hydro])

  const visibleRivers = useMemo(() => riverStations.filter(s => { const c = stationCoord(s); return c ? inScope(c[0], c[1]) : false }), [riverStations, inScope])
  // Heat inputs: in-scope rain gauges carrying a fresh, plausible 24 h reading. A clear
  // day keeps every mm at 0, so the field simply stays empty instead of drawing zeros.
  const rainHeat = useMemo(
    () =>
      rainStations.flatMap(s => {
        const c = stationCoord(s)
        if (!c || !inScope(c[0], c[1])) return []
        const mm = rainReading(s)
        return mm != null
          ? [{ id: s.id, lat: c[0], lon: c[1], mm, name: s.title, area: stationArea(districts, s) }]
          : []
      }),
    [rainStations, districts, province, district],
  )
  // The wash is limited to whatever the map is focused on: the whole country, the open
  // province, or the open district - never across the level above it.
  const rainClip = useMemo((): RainBoundary => {
    if (district) {
      const key = normName(district)
      const f = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      if (f) return { type: 'FeatureCollection', features: [f] }
    }
    if (province) {
      const geo = provinceGeo as { features?: { properties?: { id?: number } }[] } | null
      const f = geo?.features?.find(x => x.properties?.id != null && PROVINCE_ID_TO_NAME[x.properties.id] === province)
      if (f) return { type: 'FeatureCollection', features: [f] }
    }
    return provinceGeo as RainBoundary
  }, [district, province, provinceGeo, polyByName])

  // PM2.5 nodes: the model lattice carries no scope filter - the clip decides what shows,
  // and keeping every node means a focused district still fills to its edges.
  const pm25Heat = useMemo(
    () =>
      (pm25Nodes ?? []).flatMap((v, i) => {
        const p = NEPAL_PM25_GRID[i]
        return typeof v === 'number' && p ? [{ id: i, lat: p.lat, lon: p.lon, v }] : []
      }),
    [pm25Nodes],
  )

  // Every gauge carries its number - tiny at national zoom, legible as you zoom in.
  const visibleQuakes = useMemo(() => quakes.filter(q => inScope(q.coordinates[1], q.coordinates[0])), [quakes, inScope])
  const yearQuakes = useMemo(() => visibleQuakes.filter(q => q.time >= BS2083_START && q.time < BS2083_END), [visibleQuakes])
  const pastQuakes = useMemo(() => visibleQuakes.filter(q => !(q.time >= BS2083_START && q.time < BS2083_END)), [visibleQuakes])
  const visibleStations = useMemo(() => stations.filter(s => inScope(s.latitude, s.longitude)), [stations, inScope])
  const visibleIncidents = useMemo(() => incidents.filter(i => {
    if (!i.point || !inScope(i.point.coordinates[1], i.point.coordinates[0])) return false
    const t = incidentDate(i)
    return !Number.isNaN(t) && t >= BS2083_START && t < BS2083_END
  }), [incidents, inScope])

  // Station drawer data — current + PM2.5 + 24h curve for the tapped station.
  useEffect(() => {
    if (!stationSel) return
    let cancelled = false
    setStationLoading(true)
    setStationWx(null)
    setStationPm(null)
    setStationHourly([])
    const at = { lat: stationSel.latitude, lon: stationSel.longitude }
    Promise.all([fetchCurrentWeather(at), fetchCurrentPm25(at), fetchHourlyTemps(at)])
      .then(([w, pm, h]) => {
        if (cancelled) return
        setStationWx(w)
        setStationPm(pm)
        setStationHourly(h)
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setStationLoading(false) })
    return () => { cancelled = true }
  }, [stationSel])

  const selectProvince = (p: string | null) => {
    setPendingWard(null)
    setProvince(p)
    setProvincePicked(p != null)
    setDistrict(null)
    setDistrictQuiet(false)
  }

  // Place cards hand off to the full place pages. Slugs live in the bundled
  // hierarchy; boundary files spell a few names differently ("Pokhara Lekhnath"
  // vs "Pokhara"), so district keys and palika names are canonicalised first.
  const districtSlugOf = (name: string | null | undefined) => {
    if (!name) return null
    const key = canonDistrictKey(name)
    return PLACE_DISTRICTS.find(d => canonDistrictKey(d.name) === key)?.slug ?? null
  }
  const palikaSlugOf = (districtName: string | null | undefined, palikaName: string) => {
    if (!districtName) return null
    const key = canonDistrictKey(districtName)
    return LOCAL_UNITS.find(u => canonDistrictKey(u.district) === key && normName(u.name) === normName(palikaName))?.slug ?? null
  }
  const provinceSlugOf = (name: string | null | undefined) =>
    PLACE_PROVINCES.find(p => p.name === name)?.slug ?? null

  /** Palika / city picked from search ("Dharan", "Pokhara"…): open its
   *  district, fly to the palika centroid, and highlight it once the
   *  district geometry arrives. */
  const handleSelectPalika = (unit: (typeof LOCAL_UNITS)[number]) => {
    const d = districts.find(x => canonDistrictKey(x.name) === canonDistrictKey(unit.district))
    const fact = palikaFact(unit.name)
    // The bundled unit names its province/district too, so the pick works even
    // before the live district list has loaded.
    selectProvince(d?.province ?? unit.province)
    setDistrict(d?.name ?? unit.district)
    setDistrictQuiet(false)
    skipNextRegionFit.current = true
    setPendingPalika(unit.name)
    if (fact?.lat != null && fact?.lon != null) {
      mapInstance?.flyTo([fact.lat, fact.lon], 12, { duration: 1 })
      map3dRef.current?.flyTo({ center: [fact.lon, fact.lat], zoom: 12, duration: 1000 })
      setPlacePin({ lat: fact.lat, lng: fact.lon, label: unit.name })
    }
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectWardFromPicker = (unit: (typeof LOCAL_UNITS)[number], ward: number) => {
    const key = canonDistrictKey(unit.district)
    if (!muniSel || canonDistrictKey(muniSel.district) !== key || normName(muniSel.name) !== normName(unit.name)) {
      handleSelectPalika(unit)
    }
    setPendingWard({ district: key, palika: unit.slug, ward })
    setIsRegionMenuOpen(false)
  }

  /** OpenStreetMap place picked from search: fly there and drop a pin. */
  const handleSelectOsmPlace = (p: { name: string; lat: number; lon: number }) => {
    mapInstance?.flyTo([p.lat, p.lon], 13, { duration: 1 })
    map3dRef.current?.flyTo({ center: [p.lon, p.lat], zoom: 13, duration: 1000 })
    setPlacePin({ lat: p.lat, lng: p.lon, label: p.name })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  // ── Measure tool ──
  // One smart tool: clicking places vertices. When the path is left open it is
  // a distance line; clicking the first vertex again closes it into an area.
  const openCoordinate = (point: MapPointDetails, saved?: SavedMapPoint, targetZoom?: number) => {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 85.0511) return
    const lng = Math.abs(point.lng) <= 180 ? point.lng : ((point.lng + 180) % 360 + 360) % 360 - 180
    const next = { ...point, lng }
    if (measureMode !== 'off') stopMeasure()
    switchMapMode('2d', { immediate: true })
    const zoom = targetZoom ?? Math.min(19, Math.max(COORDINATE_SEARCH_ZOOM, zoomLevel))
    setCenterCoord({ lat: next.lat, lng }); setZoomLevel(zoom)
    setCoordinatePoint(next); setCoordinateName(saved?.name ?? ''); setSelectedPointId(saved?.id ?? null)
    setCoordinateStatus(''); setCoordinateError(''); setPlacePin(null)
    setSearchQuery(''); setSearchFocused(false); searchRef.current?.blur()
    mapInstance?.flyTo([next.lat, lng], zoom, { duration: 0.7 })
  }
  const closeCoordinate = () => { setCoordinatePoint(null); setPointInspect(false); setSelectedPointId(null); setCoordinateName(''); setCoordinateError(''); setCoordinateStatus('') }
  const saveCoordinate = () => {
    if (!coordinateDetails) return
    const existing = savedPoints.find(point => point.id === selectedPointId)
    const name = coordinateName.trim().slice(0, 80) || coordinateDetails.place || coordinateDetails.district || formatMapPoint(coordinateDetails)
    const record: SavedMapPoint = { ...coordinateDetails, id: existing?.id ?? (globalThis.crypto?.randomUUID?.() ?? 'point-' + Date.now() + '-' + Math.random().toString(36).slice(2)), name, createdAt: existing?.createdAt ?? new Date().toISOString() }
    const next = [record, ...savedPoints.filter(point => point.id !== record.id)]
    if (!writeSavedMapPoints(next)) { setCoordinateError('Could not save to this browser.'); return }
    setSavedPoints(next); setSelectedPointId(record.id); setCoordinateName(name); setCoordinateStatus('Saved in your map collection'); setCoordinateError('')
  }
  const shareCoordinate = async () => {
    if (!coordinatePoint) return
    const url = new URL('/map', window.location.origin)
    url.searchParams.set('lat', String(coordinatePoint.lat)); url.searchParams.set('lng', String(coordinatePoint.lng))
    url.searchParams.set('zoom', String(COORDINATE_SEARCH_ZOOM)); url.searchParams.set('point', '1'); url.searchParams.set('basemap', basemap)
    try { await navigator.clipboard.writeText(url.toString()); setCoordinateStatus('Location link copied'); setCoordinateError('') }
    catch { setCoordinateError('Could not copy the location link. Try copying coordinates instead.') }
  }
  const renameCoordinate = (id: string, name: string) => {
    const nextName = name.trim().slice(0, 80)
    if (!nextName) return false
    const next = savedPoints.map(p => p.id === id ? { ...p, name: nextName } : p)
    if (!writeSavedMapPoints(next)) { setCollectionError('Could not rename this saved point.'); return false }
    setSavedPoints(next); if (selectedPointId === id) setCoordinateName(nextName); setCollectionError(''); return true
  }
  const deleteCoordinate = (id: string) => {
    const next = savedPoints.filter(p => p.id !== id)
    if (!writeSavedMapPoints(next)) { setCollectionError('Could not remove this saved point.'); return false }
    setSavedPoints(next); if (selectedPointId === id) setSelectedPointId(null); setCollectionError(''); return true
  }
  const startMeasure = () => {
    closeCoordinate()
    setPointInspect(false)
    setSelectedSavedAreaId(null)
    setMeasureMode('open')
    setMeasurePoints([])
    setMeasureCursor(null)
    setMeasureDone(false)
  }
  const clearMeasure = () => {
    setSelectedSavedAreaId(null)
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    setExportMenuOpen(false)
    setMeasureError('')
    setMeasurePoints([]); setMeasureCursor(null); setMeasureDone(false)
    setMeasureMode('open')
    setElevationResult(null)
  }
  const simpleMeasureArea = useMemo(() => isSimpleMeasureRing(measurePoints), [measurePoints])
  const measurePixelDistance = (a: Pt, b: Pt) => leafletMap
    ? leafletMap.latLngToContainerPoint(a).distanceTo(leafletMap.latLngToContainerPoint(b))
    : activeMeasureMap ? activeMeasureMap.project(a).dist(activeMeasureMap.project(b)) : Infinity
  const measureSnaps = (points: Pt[], cursor: Pt) => {
    if (activeMeasureMap) return snapsToMeasureStart(activeMeasureMap, points, cursor)
    if (!leafletMap || points.length < 3) return false
    let radius = 10
    for (let i = 1; i < points.length; i++) radius = Math.min(radius, measurePixelDistance(points[0], points[i]) / 2)
    return measurePixelDistance(points[0], cursor) <= radius
  }
  const addMeasurePoint = (p: Pt) => {
    const prev = measurePoints
    if (measureMode !== 'open' || measureDone || (!activeMeasureMap && !leafletMap)) return
    if (measureSnaps(prev, p)) {
      if (!simpleMeasureArea) {
        setMeasureError('An area needs a boundary that encloses space without crossing itself. Undo or add a point to adjust the path.')
        return
      }
      setMeasureMode('closed')
      setMeasureDone(true)
      setMeasureCursor(null)
      setMeasureError('')
      return
    }
    if (prev.length && measurePixelDistance(prev[prev.length - 1], p) < 0.75) return
    setMeasurePoints(current => [...current, { lat: p.lat, lng: p.lng }])
    setMeasureDone(false)
    setMeasureError('')
  }

  const measureActive = measureMode !== 'off'
  const measureClosed = measureMode === 'closed'
  const measureExportable = measureClosed || (measureDone && measurePoints.length >= 2)
  const measureSnapClose = measureMode === 'open' && !measureDone && simpleMeasureArea && measureCursor
    && measureSnaps(measurePoints, measureCursor)
  const shapeClosed = measureClosed || measureSnapClose
  const placedDistance = useMemo(() => measurePath(measurePoints).lengthM, [measurePoints])
  const lastPoint = measurePoints[measurePoints.length - 1]
  const measureDistance = placedDistance + (!shapeClosed && !measureDone && measureCursor && lastPoint ? measureDistanceM(lastPoint, measureCursor) : 0)
  const measuredPolygon = useMemo(() => measurePath(measurePoints, true), [measurePoints])
  const measureAreaM2 = Math.abs(measuredPolygon.signedAreaM2)
  const measurePerimeter = measuredPolygon.lengthM
  const areaReadout = shapeClosed && measurePoints.length >= 3 ? formatAreaIn(areaUnit, measureAreaM2) : null

  const matchingProfile = elevationResult?.points === measurePoints && elevationResult.closed === measureClosed
    ? elevationResult.profile : null
  const elevation = matchingProfile?.available ? matchingProfile : null
  const partialElevation = !!elevation && elevation.samples.length < elevation.requestedSamples
  const elevationLoading = measureActive && measurePoints.length >= 2 && !matchingProfile
  useEffect(() => {
    if (!measureActive || measurePoints.length < 2) return
    let cancelled = false
    const t = window.setTimeout(async () => {
      const profile = await sampleElevationPath(measurePoints, measureClosed)
      if (!cancelled) setElevationResult({ points: measurePoints, closed: measureClosed, profile })
    }, 400)
    return () => { cancelled = true; window.clearTimeout(t) }
  }, [measureActive, measureClosed, measurePoints])

  const copyMeasure = async () => {
    if (measurePoints.length < 2) return
    const lines: string[] = []
    if (measureClosed) {
      lines.push('Measurement: area')
      lines.push(`Area: ${formatAreaIn(areaUnit, measureAreaM2)}`)
      lines.push(`Boundary: ${localizeDigits(fmtDistance(measurePerimeter), locale)}`)
      lines.push(`Metric: ${metricAreaLine(measureAreaM2)}`)
      lines.push(`Imperial: ${imperialAreaLine(measureAreaM2)}`)
      lines.push(`Ropani-Aana-Paisa: ${formatAreaIn('ropani', measureAreaM2)}`)
      lines.push(`Bigha-Kattha-Dhur: ${formatAreaIn('bigha', measureAreaM2)}`)
      if (elevation) lines.push(`Boundary elevation${partialElevation ? ' (partial)' : ''}: min ${fmtElevation(elevation.minM)}, max ${fmtElevation(elevation.maxM)}, avg ${fmtElevation(elevation.avgM)}`)
    } else {
      lines.push('Measurement: distance')
      lines.push(`Distance: ${fmtDistance(placedDistance)}`)
      if (elevation && partialElevation) lines.push(`Elevation (partial): min ${fmtElevation(elevation.minM)}, max ${fmtElevation(elevation.maxM)}`)
      else if (elevation) lines.push(`Elevation: start ${fmtElevation(elevation.startM)}, end ${fmtElevation(elevation.endM)}, ascent +${fmtElevation(elevation.gainM)}, descent -${fmtElevation(elevation.lossM)}`)
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setMeasureCopied(true)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setMeasureCopied(false), 1500)
    } catch { /* clipboard blocked: nothing to report */ }
  }
  const buildSavedArea = (name: string): SavedMeasureArea => ({
    kind: measureClosed ? 'area' : 'line',
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    createdAt: new Date().toISOString(),
    areaM2: measureClosed ? measureAreaM2 : 0,
    perimeterM: measureClosed ? measurePerimeter : placedDistance,
    unit: areaUnit,
    points: measurePoints.map(point => ({ lat: point.lat, lng: point.lng })),
  })
  const saveMeasureArea = () => {
    if (!measureExportable) return
    const name = measureAreaName.trim() || `Measured ${measureClosed ? 'area' : 'line'} ${savedMeasureAreas.length + 1}`
    const area = buildSavedArea(name)
    const nextAreas = [area, ...savedMeasureAreas]
    if (!writeSavedMeasureAreas(nextAreas)) {
      setMeasureSaveError(true)
      return
    }
    setSavedMeasureAreas(nextAreas)
    setSelectedSavedAreaId(area.id)
    setMeasureSaveError(false)
    setMeasureAreaName('')
    setSaveAreaDialogOpen(false)
    window.requestAnimationFrame(() => areaActionRef.current?.focus())
  }
  const openSavedMeasureArea = (area: SavedMeasureArea, focus = true) => {
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    setExportMenuOpen(false)
    setMeasureError('')
    setSelectedSavedAreaId(area.id)
    setMeasureMode(area.kind === 'line' ? 'open' : 'closed')
    setMeasurePoints(area.points)
    setMeasureCursor(null)
    setMeasureDone(true)
    setAreaUnit(AREA_UNITS.find(unit => unit.key === area.unit)?.key ?? 'm2')
    setMeasureAreaName(area.name)
    setElevationResult(null)
    const south = Math.min(...area.points.map(point => point.lat))
    const north = Math.max(...area.points.map(point => point.lat))
    const west = Math.min(...area.points.map(point => point.lng))
    const east = Math.max(...area.points.map(point => point.lng))
    const bounds: [[number, number], [number, number]] = [[west, south], [east, north]]
    if (!focus) return
    if (mapMode === '3d' && map3dRef.current) {
      const m = map3dRef.current
      // The saved shape stays in terrain view; zoom to it without flattening.
      m.fitBounds(bounds, { padding: 72, maxZoom: 19, pitch: m.getPitch(), bearing: m.getBearing(), duration: 900 })
    } else if (mapMode === '2d' && mapInstance) {
      mapInstance.flyToBounds([[south, west], [north, east]], { padding: [72, 72], maxZoom: 19, duration: 0.9 })
    } else {
      pendingMeasureBounds.current = bounds
    }
  }
  const exportCurrentArea = async (format: 'geojson' | 'report' | 'image') => {
    if (!measureExportable || exportBusy) return
    const draft = buildSavedArea(selectedSavedArea?.name ?? (measureClosed ? 'Measured area' : 'Measured line'))
    const area = selectedSavedArea ? { ...draft, id: selectedSavedArea.id, createdAt: selectedSavedArea.createdAt } : draft
    setExportMenuOpen(false)
    exportTriggerRef.current?.focus()
    setExportError(null)
    setExportBusy(true)
    try {
      if (format === 'geojson') {
        downloadMeasureArea(area)
      } else {
        const { downloadMeasureReport, downloadMeasureImage } = await import('@/components/map/measure-export')
        if (format === 'report') await downloadMeasureReport(area, areaUnit, matchingProfile)
        else await downloadMeasureImage(area, areaUnit, activeMeasureMap)
      }
    } catch {
      setExportError({
        points: measurePoints,
        message: format === 'image' ? 'Could not create the map image. Check that the basemap has loaded and try again.' : 'Could not download the measurement. Try again.',
      })
    } finally {
      setExportBusy(false)
    }
  }
  // Export the requested saved record, not whichever measurement is open.
  const exportSavedArea = async (area: SavedMeasureArea, format: SavedAreaExportFormat) => {
    if (format === 'geojson') { downloadMeasureArea(area); return }
    const unit = AREA_UNITS.find(item => item.key === area.unit)?.key ?? 'm2'
    const { downloadMeasureReport, downloadMeasureImage } = await import('@/components/map/measure-export')
    if (format === 'report') await downloadMeasureReport(area, unit)
    else await downloadMeasureImage(area, unit, mapMode === '3d' ? map3dRef.current : flatMap)
  }
  const bulkDeleteCollection = (areaIds: string[], pointIds: string[]) => {
    const areaSet = new Set(areaIds), pointSet = new Set(pointIds)
    const nextAreas = savedMeasureAreas.filter(area => !areaSet.has(area.id))
    const nextPoints = savedPoints.filter(point => !pointSet.has(point.id))
    const areasChanged = nextAreas.length !== savedMeasureAreas.length
    const pointsChanged = nextPoints.length !== savedPoints.length
    if (areasChanged && !writeSavedMeasureAreas(nextAreas)) {
      setCollectionError('Could not delete selected measurements from browser storage.')
      return false
    }
    if (pointsChanged && !writeSavedMapPoints(nextPoints)) {
      // Keep the two local keys consistent if the second write fails.
      const restored = !areasChanged || writeSavedMeasureAreas(savedMeasureAreas)
      if (!restored) {
        setSavedMeasureAreas(nextAreas)
        if (selectedSavedAreaId && areaSet.has(selectedSavedAreaId)) stopMeasure()
      }
      setCollectionError(restored ? 'Could not delete selected locations. No items were removed.' : 'Some measurements were removed, but locations could not be deleted. Please retry.')
      return false
    }
    if (areasChanged) setSavedMeasureAreas(nextAreas)
    if (pointsChanged) setSavedPoints(nextPoints)
    if (selectedSavedAreaId && areaSet.has(selectedSavedAreaId)) stopMeasure()
    if (selectedPointId && pointSet.has(selectedPointId)) closeCoordinate()
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    return true
  }
  const removeSavedMeasureArea = (id: string) => {
    const nextAreas = savedMeasureAreas.filter(area => area.id !== id)
    if (!writeSavedMeasureAreas(nextAreas)) {
      setCollectionError('Could not delete this area from browser storage.')
      return
    }
    setSavedMeasureAreas(nextAreas)
    if (selectedSavedAreaId === id) setSelectedSavedAreaId(null)
    setConfirmDeleteAreaId(null)
    setCollectionError('')
    if (!savedAreaLibraryOpen) window.requestAnimationFrame(() => areaActionRef.current?.focus())
  }
  const saveRenamedMeasureArea = (id: string) => {
    const name = editingSavedAreaName.trim()
    if (!name) return
    const nextAreas = savedMeasureAreas.map(area => area.id === id ? { ...area, name } : area)
    if (!writeSavedMeasureAreas(nextAreas)) {
      setCollectionError('Could not rename this area in browser storage.')
      return
    }
    setSavedMeasureAreas(nextAreas)
    setCollectionError('')
    setEditingSavedAreaId(null)
    setEditingSavedAreaName('')
  }
  const requestAreaDeletion = (id: string) => {
    setEditingSavedAreaId(null)
    setCollectionError('')
    setConfirmDeleteAreaId(id)
  }
  const clearSavedAreaSearch = () => {
    setSavedAreaSearch('')
    savedAreaSearchRef.current?.focus()
  }
  const openSavedAreaLibrary = () => {
    setConfirmDeleteAreaId(null)
    setEditingSavedAreaId(null)
    setCollectionError('')
    setSavedAreaLibraryOpen(true)
  }
  const renderDeleteConfirmation = (area: SavedMeasureArea) => (
    <div className="atlas-saved-area-confirm" role="group" aria-label={`Delete ${area.name}?`}>
      <span>{mapT("Delete saved")} {area.kind === 'line' ? 'line' : 'area'}?</span>
      <button type="button" onClick={() => removeSavedMeasureArea(area.id)}>{mapT("Delete")}</button>
      <button type="button" autoFocus onClick={() => {
        setConfirmDeleteAreaId(null)
        setCollectionError('')
        if (!savedAreaLibraryOpen) areaActionRef.current?.focus()
      }}>{mapT("Keep")}</button>
    </div>
  )
  const anyLayerOn = (['hydro', 'projects', 'quakes', 'quakesPast', 'incidents', 'rain', 'pm25', 'rivers', 'weather', 'roads', 'parks'] as const).some(k => layers[k])

  // Satellite history toggle (top-bar toolbar): opening only arms the
  // timeline and stays on live imagery (already the latest). The pictures
  // switch only when the user drags the slider. Closing returns to live.
  const toggleHistory = () => {
    if (historyOpen) { setHistoryOpen(false); setHistoryYear(null); setHistoryDraftYear(null); setHistoryArchive('wayback') }
    else { setBasemap('satellite'); setHistoryOpen(true); setHistoryDraftYear(null) }
  }

  // Local change lookup is optional metadata, not a prerequisite for imagery.
  // Cache by exact map tile; cancel requests when the viewport leaves that tile.
  useEffect(() => {
    if (!historyOpen || basemap !== 'satellite' || historyArchive !== 'wayback') return
    const [level, x, y] = historyTile.split('/').map(Number)
    const cached = historyCacheRef.current.get(historyTile)
    if (cached) {
      setHistoryAvail(cached.years); setHistoryStatus('ready')
      return
    }
    const controller = new AbortController()
    setHistoryAvail(null); setHistoryStatus('checking')
    const t = window.setTimeout(async () => {
      const result = await queryWaybackChanges(WAYBACK_YEARS, year => waybackTilemapUrl(WAYBACK_RELEASES[year], level, y, x), controller.signal)
      if (controller.signal.aborted) return
      setHistoryAvail(result.years)
      setHistoryStatus(result.checked === WAYBACK_YEARS.length ? 'ready' : 'partial')
      if (result.checked === WAYBACK_YEARS.length) {
        const cache = historyCacheRef.current
        cache.set(historyTile, result)
        if (cache.size > 48) cache.delete(cache.keys().next().value!)
      }
    }, 260)
    return () => { window.clearTimeout(t); controller.abort() }
  }, [historyOpen, basemap, historyTile, historyArchive])

  const handleMapMove = useCallback((lat: number, lng: number, z: number) => {
    setCenterCoord(prev => {
      if (Math.abs(prev.lat - lat) < 0.0001 && Math.abs(prev.lng - lng) < 0.0001) return prev
      return { lat, lng }
    })
    setZoomLevel(prev => (prev === z ? prev : z))
  }, [])

  const handleMapZoom = useCallback((lat: number, lng: number, z: number) => {
    if (highwaySel) return
    if (z < 7.2) {
      if (province || district) {
        skipNextRegionFit.current = true
        setProvince(null)
        setProvincePicked(false)
        setDistrict(null)
        setDistrictQuiet(false)
      }
      return
    }
    if (z < 8) return

    const geo = provinceGeo as { features?: { properties?: { id?: number }; geometry?: unknown }[] } | null
    const provinceFeature = geo?.features?.find(feature => {
      const id = feature.properties?.id
      return typeof id === 'number' && pointInGeometry(lng, lat, feature.geometry)
    })
    const provinceName = provinceFeature?.properties?.id != null
      ? PROVINCE_ID_TO_NAME[provinceFeature.properties.id]
      : undefined

    if (!provinceName) return

    let districtName: string | null = null
    if (z >= 10) {
      districtName = districts.find(d => {
        if (d.province !== provinceName) return false
        const key = normName(d.name)
        const geometry = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
        return pointInGeometry(lng, lat, (geometry as { geometry?: unknown } | undefined)?.geometry)
      })?.name ?? null
    }

    if (province !== provinceName || district !== districtName) {
      skipNextRegionFit.current = true
      if (province !== provinceName) setProvincePicked(false)
      setProvince(provinceName)
      setDistrict(districtName)
      // Zoom only drills the map down; the place card waits for a click.
      setDistrictQuiet(districtName != null)
      setMuniSel(null)
    }
  }, [provinceGeo, province, district, districts, polyByName, highwaySel])

  const handleEmptyClick = (point: Pt) => {
    // Bare-map clicks and explicit point inspection share the search/save card.
    if (measureMode !== 'off') return
    openCoordinate(point)
  }

  const counts = {
    projects: visibleProjects.length,
    hydro: visibleHydro.length,
    quakes: yearQuakes.length,
    quakesPast: pastQuakes.length,
    weather: visibleStations.length,
    incidents: visibleIncidents.length,
    roadblocks: roadBlocks.filter(r => r.point && roadBlocked(r)).length,
    roadClosed: roadBlocks.filter(r => r.point && roadClosed(r)).length,
    roadPartial: roadBlocks.filter(r => r.point && r.status === 'PARTIAL_OPEN').length,
    rain: rainHeat.filter(g => g.mm > 0).length,
    pm25: pm25Heat.filter(p => p.v > 25).length,
    rivers: visibleRivers.length,
    capitals: (!province || province === 'Bagmati' ? 1 : 0)
      + Object.keys(PROVINCE_CAPITALS).filter(p => !province || p === province).length
      + districtHeadquarters.length,
  }

  // Rain and PM2.5 are both whole-country washes, so only one can be on at a time:
  // switching either on switches the other off rather than stacking two quantities.
  const toggle = (k: keyof Layers) => {
    // Roads are the one indicator the 3D renderer fully supports (lines,
    // blockage dots, name/ref labels), so it stays put. Every other
    // indicator (heat washes, quakes, hydro, projects...) still opens in 2D.
    if (k !== 'roads') switchMapMode('2d')
    if ((k === 'rain' && !layers.rain) || (k === 'pm25' && !layers.pm25)) setDataMetricId(null)
    setLayers(l => {
      if (k === 'rain') return { ...l, rain: !l.rain, pm25: l.rain ? l.pm25 : false }
      if (k === 'pm25') return { ...l, pm25: !l.pm25, rain: l.pm25 ? l.rain : false }
      return { ...l, [k]: !l[k] }
    })
  }

  /** Picking a data metric shades every district and clears the weather washes.
   *  Clicking the active metric again turns the shade off. NSO files are
   *  imported on first pick; wait for that before shading. */
  const dataPickSeq = useRef(0)
  const clearDataMetric = () => {
    dataPickSeq.current += 1
    setDataMetricId(null)
    setYearMenuOpen(false)
    setDataFolderOpen({ 'women-safety': true })
  }
  const pickDataMetric = (id: string) => {
    setYearMenuOpen(false)
    if (dataMetricId === id) {
      clearDataMetric()
      return
    }
    const metric = DATA_FOLDERS.flatMap(f => f.metrics).find(m => m.id === id)
    if (!metric) return
    const folder = DATA_FOLDERS.find(f => f.metrics.includes(metric))
    if (folder) {
      // Lift the active category to the top and show only its open folder next
      // time the drawer opens, so the current shade is the first thing seen.
      setDataFolderOpen({ [folder.id]: true })
      if (metric.years?.length) {
        const current = dataYearByFolder[folder.id] ?? folder.years.at(-1) ?? ''
        if (!metric.years.includes(current)) {
          const fallback = metric.years.at(-1) ?? current
          setDataYearByFolder(cur => ({ ...cur, [folder.id]: fallback }))
        }
      }
    }
    const seq = ++dataPickSeq.current
    switchMapMode('2d')
    if (dataMetricId == null) setBasemap('nepal')
    setLayers(l => ({ ...l, rain: false, pm25: false }))
    const resolved = withDataVariant(metric, dataVariantByMetric[metric.id] ?? metric.defaultVariant)
    void (resolved.load?.() ?? Promise.resolve())
      .then(() => { if (dataPickSeq.current === seq) setDataMetricId(id) })
      .catch(() => { if (dataPickSeq.current === seq) setDataMetricId(null) })
  }
  const pickDataVariant = (metricId: string, variantId: string) => {
    const metric = DATA_FOLDERS.flatMap(f => f.metrics).find(m => m.id === metricId)
    const variant = metric?.variants?.find(v => v.id === variantId)
    if (!metric || !variant) return
    const current = dataVariantByMetric[metricId] ?? metric.defaultVariant ?? metric.variants?.[0]?.id
    if (current === variantId) return
    const seq = ++dataPickSeq.current
    void (variant.load?.() ?? Promise.resolve())
      .then(() => {
        if (dataPickSeq.current !== seq) return
        setDataVariantByMetric(cur => ({ ...cur, [metricId]: variantId }))
      })
      .catch(() => {})
  }
  const dataMetricBase = DATA_FOLDERS.flatMap(f => f.metrics).find(m => m.id === dataMetricId) ?? null
  const dataFolder = dataMetricBase ? DATA_FOLDERS.find(f => f.metrics.includes(dataMetricBase)) ?? null : null
  const activeVariantId = dataMetricBase?.variants?.length
    ? (dataVariantByMetric[dataMetricBase.id] ?? dataMetricBase.defaultVariant ?? dataMetricBase.variants[0].id)
    : null
  const dataMetric = useMemo(
    () => (dataMetricBase ? withDataVariant(dataMetricBase, activeVariantId) : null),
    [dataMetricBase, activeVariantId],
  )
  const dataFolderYear = dataFolder ? yearForFolder(dataFolder.id) : ''
  const dataMetricYear = dataMetric
    ? (dataMetric.years?.length
        ? (dataMetric.years.includes(dataFolderYear) ? dataFolderYear : dataMetric.years.at(-1) ?? '')
        : dataFolderYear)
    : ''
  const [dataQuery, setDataQuery] = useState('')
  /** Min/max across the level the metric shades, with place names so the scale bar jumps directly to them. */
  const dataRange = useMemo(() => {
    if (!dataMetric) return null
    const names: string[] = dataMetric.level === 'province'
      ? ((provinceGeo as { features?: { properties?: { id?: number } }[] } | null)?.features ?? [])
          .flatMap(f => (f.properties?.id != null ? [PROVINCE_ID_TO_NAME[f.properties.id]] : []))
          .filter(Boolean)
      : allDistrictFeatures3d.features.flatMap((f: any) =>
          f?.properties?._district ? [f.properties._district as string] : [])
    const entries = names.flatMap(name => {
      const v = dataMetric.valueFor(name, dataMetricYear)
      return v != null && Number.isFinite(v) ? [{ name, v }] : []
    })
    if (!entries.length) return null
    let lo = entries[0]
    let hi = entries[0]
    for (const e of entries) {
      if (e.v < lo.v) lo = e
      if (e.v > hi.v) hi = e
    }
    return { lo: lo.v, hi: hi.v, loName: lo.name, hiName: hi.name }
  }, [dataMetric, dataMetricYear, allDistrictFeatures3d, provinceGeo])

  /** A heat wash is up: outlines go quiet so hovering cannot restyle over the field. */
  const washOn = layers.rain || layers.pm25 || dataMetric != null

  const handleSelectProject = (pt: (typeof projectPoints)[0]) => {
    if (!layers.projects) setLayers(l => ({ ...l, projects: true }))
    if (pt.lat != null && pt.lon != null) {
      mapInstance?.flyTo([pt.lat, pt.lon], 12, { duration: 1.2 })
      map3dRef.current?.flyTo({ center: [pt.lon, pt.lat], zoom: 12, duration: 1200 })
    }
    if (pt.district) {
      const d = districts.find(x => x.name.toLowerCase() === pt.district?.toLowerCase())
      if (d) {
        selectProvince(d.province)
        setDistrict(d.name)
      }
    } else if (pt.p.province && pt.p.province !== 'National') {
      selectProvince(pt.p.province)
    }
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectHydro = (h: HydroProject) => {
    if (!layers.hydro) setLayers(l => ({ ...l, hydro: true }))
    setHydroSel(h)
    mapInstance?.flyTo([h.lat, h.lng], 13, { duration: 1.2 })
    map3dRef.current?.flyTo({ center: [h.lng, h.lat], zoom: 13, duration: 1200 })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectPark = (p: ProtectedArea) => {
    if (!layers.parks) setLayers(l => ({ ...l, parks: true }))
    setParkSel(p)
    try {
      const b = featureBounds(p.feature)
      if (b) mapInstance?.flyToBounds(b, { padding: [40, 40], maxZoom: 13, duration: 1.2 })
      if (b) map3dRef.current?.fitBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]], { padding: 60, maxZoom: 13, duration: 1200 })
    } catch {}
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectDistrict = (d: BipadDistrict) => {
    selectProvince(d.province)
    setDistrict(d.name)
    setDistrictQuiet(false)
    const bounds: [[number, number], [number, number]] = d.bbox
      ? [[d.bbox[1], d.bbox[0]], [d.bbox[3], d.bbox[2]]]
      : [[d.lat - 0.4, d.lon - 0.4], [d.lat + 0.4, d.lon + 0.4]]
    if (mapInstance || map3dRef.current) {
      if (province !== d.province || district !== d.name) skipNextRegionFit.current = true
    }
    if (mapInstance) mapInstance.flyToBounds(bounds, { padding: [45, 45], maxZoom: 10, duration: 0.9 })
    else map3dRef.current?.fitBounds([[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]], { padding: 70, maxZoom: 12, pitch: 0, bearing: 0, duration: 850 })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectProvince = (p: string) => {
    const bounds = provinceBbox(districts.filter(d => d.province === p))
    if (bounds && (mapInstance || map3dRef.current)) {
      if (province !== p || district != null) skipNextRegionFit.current = true
      if (mapInstance) mapInstance.flyToBounds(bounds, { padding: [60, 60], maxZoom: 10, duration: 0.85 })
      else map3dRef.current?.fitBounds([[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]], { padding: 70, maxZoom: 12, pitch: 0, bearing: 0, duration: 850 })
    }
    selectProvince(p)
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }
  const resetRegionOverview = () => {
    selectProvince(null)
    if (mapInstance) mapInstance.flyToBounds(NEPAL_BBOX, { padding: [50, 50], duration: 0.85 })
    else map3dRef.current?.fitBounds([[80.2, 26.2], [88.3, 30.4]], { padding: 70, pitch: 0, bearing: 0, duration: 850 })
  }

  const openAtlasPlaceHit = (href: string) => {
    const target = resolveMapPlace(href.split('?')[1] ?? '')
    closeCoordinate()
    if (!target) { selectProvince(null); mapInstance?.flyToBounds(NEPAL_BBOX, {padding:[50,50],duration:0.8}); setSearchQuery(''); setSearchFocused(false); searchRef.current?.blur(); return }
    const local = target.palika ? LOCAL_UNITS.find(u => u.name === target.palika && u.district === target.district) : undefined
    if (local) { handleSelectPalika(local); return }
    if (target.district) {
      const d = districts.find(d => canonDistrictKey(d.name) === canonDistrictKey(target.district!))
      if (d) { handleSelectDistrict(d); return }
      selectProvince(target.province); setDistrict(target.district); setDistrictQuiet(false)
    } else if (target.province) selectProvince(target.province)
    setSearchQuery(''); setSearchFocused(false); searchRef.current?.blur()
  }

  /** A click always opens the place card, even when zoom quietly pre-selected it. */
  const pickDistrict = (name: string) => {
    setDistrict(cur => (cur === name && !districtQuietRef.current ? null : name))
    setDistrictQuiet(false)
  }

  const asAtlasFeatures = (value: any, kind: string, selectedName?: string | null): Atlas3DFeature[] =>
    (value?.features ?? []).map((feature: any, index: number) => {
      const props = feature.properties ?? {}
      const provinceName = PROVINCE_ID_TO_NAME[Number(props.id)]
      const name = props._muni ?? props._district ?? props.name ?? props.NAME_1 ?? props.DISTRICT ?? props.district ?? provinceName ?? ''
      return {
        type: 'Feature', id: `${kind}-${index}`, geometry: feature.geometry ?? null,
        properties: { ...props, kind, itemId: String(name), selected: selectedName != null && name === selectedName, color: selectedName != null && name === selectedName ? '#0f9f79' : kind === 'province' ? '#159b78' : kind === 'park' ? '#15803d' : '#64748b' },
      }
    })

  const atlasAdminLabels = useMemo<Atlas3DFeature[]>(() => {
    if (muniSel && wardFC.features.length > 0) {
      return wardFC.features.flatMap((f, index) => {
        const center = wardLabelCenter(f)
        if (!center) return []
        return [{
          type: 'Feature' as const, id: `ward-label-${index}`,
          geometry: { type: 'Point' as const, coordinates: center },
          properties: { kind: 'ward', itemId: String(f.properties._ward), label: String(f.properties._ward), selected: wardSel === f.properties._ward },
        }]
      })
    }
    if (mapMode === '2d' && activeMunis.length) return activeMunis.flatMap((m, index) => {
      const center = featureCenter(m.feature)
      return center ? [{
        type: 'Feature' as const, id: `palika-label-${index}`, geometry: { type: 'Point', coordinates: center },
        properties: { kind: 'palika', itemId: m.name, selected: muniSel?.name === m.name },
      }] : []
    })
    if (zoomLevel < 7.5) {
      const geo = provinceGeo as { features?: Record<string, unknown>[] } | null
      return (geo?.features ?? []).flatMap((feature, index) => {
        const props = feature.properties as { id?: number } | undefined
        const name = props?.id != null ? PROVINCE_ID_TO_NAME[props.id] : undefined
        const center = featureCenter(feature)
        if (!name || !center) return []
        return [{
          type: 'Feature' as const, id: `province-label-${index}`,
          geometry: { type: 'Point', coordinates: center },
          properties: { kind: 'province', itemId: name, selected: viewportPlace.province === name },
        }]
      })
    }
    if (!viewportPlace.province) return []
    if (zoomLevel < 11.5 || !viewportPlace.district) {
      return districts.filter(d => d.province === viewportPlace.province).map(d => ({
        type: 'Feature' as const, id: `district-label-${d.id}`,
        geometry: { type: 'Point' as const, coordinates: [d.lon, d.lat] as [number, number] },
        properties: { kind: 'district', itemId: d.name, selected: district === d.name },
      }))
    }
    return viewportMunis.filter(m => m.district === canonDistrictKey(viewportPlace.district!.name)).flatMap((m, index) => {
      const center = featureCenter(m.feature)
      if (!center) return []
      return [{
        type: 'Feature' as const, id: `palika-label-${index}`,
        geometry: { type: 'Point' as const, coordinates: center },
        properties: { kind: 'palika', itemId: m.name, selected: muniSel?.name === m.name },
      }]
    })
  }, [mapMode, zoomLevel, provinceGeo, viewportPlace, districts, district, viewportMunis, activeMunis, muniSel, wardFC, wardSel])

  const selectedDistrictBoundary = useMemo(() => district
    ? allDistrictFeatures3d.features.find(feature => (feature.properties as { _district?: string } | undefined)?._district === district)
    : undefined, [allDistrictFeatures3d, district])
  const atlasBoundaries = useMemo<Atlas3DFeature[]>(() => mapMode === '3d' ? [
    ...asAtlasFeatures(provinceGeo, 'province', province),
    ...asAtlasFeatures(selectedDistrictBoundary ? { features: [selectedDistrictBoundary] } : null, 'district', district),
    ...asAtlasFeatures(muniFeatures, 'palika', muniSel?.name),
    ...(muniSel && wardFC.features.length ? asAtlasFeatures(wardFC as any, 'ward', wardSel != null ? `Ward ${wardSel}` : null) : []),
    ...(layers.parks ? asAtlasFeatures({ features: displayParks.filter(area => area.coverage !== 'location').map(area => area.feature) }, 'park', parkSel?.name)
      .map(feature => {
        const core = feature.properties.coverage !== 'park-and-buffer'
        return {
          ...feature,
          properties: {
            ...feature.properties,
            color: feature.properties.selected ? '#052e16' : '#14532d',
            weight: feature.properties.selected ? 3.2 : 2.2,
            fillColor: feature.properties.selected ? '#4ade80' : '#22c55e',
            fillOpacity: feature.properties.selected ? 0.55 : core ? 0.42 : 0.26,
          },
        }
      }) : []),
  ] : [], [mapMode, provinceGeo, province, selectedDistrictBoundary, district, muniFeatures, muniSel?.name, muniSel, wardFC, wardSel, displayParks, layers.parks, parkSel?.name])

  const atlasPoints = useMemo<Atlas3DFeature[]>(() => {
  const atlasPoints: Atlas3DFeature[] = []
  const addPoint = (
    kind: string, id: string | number, name: string, lat: number, lng: number, color: string, size = 5,
    extra?: { intensity?: number; icon?: string; pinScale?: number },
  ) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    atlasPoints.push({
      type: 'Feature', id: `${kind}-${id}`, geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        kind, itemId: String(id), label: name, color, size,
        ...(extra?.intensity === undefined ? {} : { intensity: extra.intensity }),
        ...(extra?.icon ? { icon: extra.icon, pinScale: extra.pinScale ?? 1 } : {}),
      },
    })
  }
  if (layers.parks) for (const area of displayParks) {
    if (area.feature.geometry.type !== 'Point') continue
    const [lng, lat] = area.feature.geometry.coordinates
    addPoint('park', area.name, `${area.name} · approximate location`, lat, lng, '#15803d', 7)
  }
  if (layers.projects) for (const x of visibleProjects) addPoint('project', x.p.name, `${x.p.name} · ${x.p.status} · ${projectProgressLabel(x.p)}`, x.lat as number, x.lon as number, STATUS_COLOR[x.p.status] ?? '#0d7c5f', 5.5)
  if (layers.hydro) for (const h of visibleHydro) addPoint('hydro', h.name, `${h.name} · ${h.mw} MW · ${h.licenseType}`, h.lat, h.lng, HYDRO_KIND_COLOR[hydroKind(h.licenseType)], Math.min(9, 4 + Math.log2(Math.max(1, h.mw))), { icon: hydroIcon(hydroKind(h.licenseType)), pinScale: hydroPinScale(h.mw) * (hydroSel?.name === h.name ? 1.25 : 1) })
  if (layers.quakes) for (const q of yearQuakes) {
    const qc = q.mag >= 4.5 ? '#dc2626' : '#f59e0b'
    addPoint('quake', q.id, `M${q.mag.toFixed(1)} · ${q.place}`, q.coordinates[1], q.coordinates[0], qc, 4 + Math.min(5, q.mag), { icon: quakeIcon(qc, q.mag >= 4.5 ? 'big' : null), pinScale: quakeSel?.id === q.id ? 1.25 : 1 })
  }
  if (layers.quakesPast) for (const q of pastQuakes) {
    const qc = q.mag >= 4.5 ? '#dc2626' : '#b45309'
    addPoint('quake', q.id, `Past · M${q.mag.toFixed(1)} · ${q.place}`, q.coordinates[1], q.coordinates[0], qc, 4 + Math.min(4, q.mag), { icon: quakeIcon(qc, 'past'), pinScale: quakeSel?.id === q.id ? 1.25 : 1 })
  }
  if (layers.weather) for (const s of visibleStations) addPoint('weather', s.id, `${s.name}${s.condition ? ` · ${s.condition}` : ''}`, s.latitude, s.longitude, '#2563eb', 5, { icon: skyIcon(skyKind(s.condition), !isNptDay()), pinScale: stationSel?.id === s.id ? 1.25 : 1 })
  if (layers.incidents) for (const i of visibleIncidents) if (i.point) addPoint('incident', i.id, `${i.title}${i.hazard != null ? ` · ${hazards[i.hazard]?.title ?? 'Incident'}` : ''}`, i.point.coordinates[1], i.point.coordinates[0], '#7c3aed', 6, { icon: incidentIcon(i.hazard, i.hazard != null ? hazards[i.hazard]?.color : null), pinScale: INCIDENT_PIN_SCALE * (incidentSel?.id === i.id ? 1.25 : 1) })
  if (layers.roads) for (const r of mappedRoadReports) addPoint('road', r.id, `${r.roadRefno ?? 'Road'} · ${ROAD_STATUS[r.status ?? '']?.label ?? 'Blocked'} · ${r.location ?? r.title}`, r.point!.coordinates[1], r.point!.coordinates[0], ROAD_STATUS[r.status ?? '']?.color ?? '#dc2626', roadClosed(r) ? 7 : 5)
  if (layers.roads && roadSel?.point) addPoint('road-selected', roadSel.id, roadSel.location || roadSel.title, roadSel.point.coordinates[1], roadSel.point.coordinates[0], '#2563eb', 9)
  if (layers.rain) for (const g of rainHeat) { const rgb = rainColor(g.mm); addPoint('rain', g.id, `${g.name} · ${g.mm.toFixed(1)} mm / 24 h`, g.lat, g.lon, `rgb(${rgb.join(',')})`, 5 + Math.min(3, g.mm / 15), { intensity: Math.min(1, Math.max(0.08, g.mm / 100)) }) }
  if (layers.pm25) for (const p of pm25Heat) { const rgb = pm25Color(p.v); if (inScope(p.lat, p.lon)) addPoint('pm25', p.id, `Model PM2.5 · ${p.v.toFixed(1)} µg/m³`, p.lat, p.lon, `rgb(${rgb.join(',')})`, 4 + Math.min(4, p.v / 25), { intensity: Math.min(1, Math.max(0.08, p.v / 100)) }) }
  if (layers.rivers) for (const s of visibleRivers) { const c = stationCoord(s); if (c) addPoint('river', s.id, `${s.title} · ${s.status ?? 'River station'}`, c[0], c[1], RIVER_LEVEL_COLOR[riverLevel(s)], 6, { icon: riverIcon(riverLevel(s)), pinScale: RIVER_PIN_SCALE * (riverSel?.id === s.id ? 1.25 : 1) }) }
  if (layers.capitals) {
    if (!province || province === 'Bagmati') addPoint('capital', 'national', 'Kathmandu · National capital', COUNTRY_CAPITAL.lat, COUNTRY_CAPITAL.lng, '#475569', 8, { icon: capitalIcon('country') })
    for (const [p, c] of Object.entries(PROVINCE_CAPITALS).filter(([p]) => !province || province === p)) addPoint('capital', `province-${p}`, `${p} capital · ${c.name}`, c.lat, c.lng, '#475569', 7, { icon: capitalIcon('province') })
    for (const hq of districtHeadquarters) addPoint('capital', `district-${hq.district}`, `${hq.district} district HQ · ${hq.hq}`, hq.lat, hq.lng, '#64748b', 5, { icon: capitalIcon('district') })
  }
  if (mapMode === '2d' && coordinatePoint) addPoint('place-pin', 'coordinate', formatMapPoint(coordinatePoint), coordinatePoint.lat, coordinatePoint.lng, '#d97706', 8, { icon: 'place' })
  if (mapMode === '2d' && placePin) addPoint('place-pin', 'place', placePin.label, placePin.lat, placePin.lng, '#d97706', 7, { icon: 'place' })
  if (mapMode === '2d' && gpsPosition && !highwaySel) addPoint('gps', 'current', 'Your location', gpsPosition.lat, gpsPosition.lng, '#2563eb', 8, { icon: 'gps' })
  return atlasPoints
  }, [mapMode, layers, displayParks, projectPoints, inScope, hydro, hydroKinds, quakes, stations, incidents, hazards, roadBlocks, mappedRoadReports, roadSel, rainHeat, pm25Heat, riverStations, province, districtHeadquarters, placePin, coordinatePoint, gpsPosition, highwaySel, hydroSel, quakeSel, stationSel, incidentSel, riverSel])

  /** Open a blockage without losing its highway: the highway card stays
   *  underneath (synthesised from the ref when the pick came from a dot), so
   *  Back and Escape return to it instead of a bare map. */
  const openRoadBlock = (r: BipadRoadBlock) => {
    setRoadSel(r)
    setRoadsOverview(false)
    if (r.roadRefno && roadRefKey(r.roadRefno) !== roadRefKey(highwaySel?.ref)) setHighwaySel({ ref: r.roadRefno })
  }

  const selectAtlasFeature = (kind: string, id: string) => {
    if (kind === 'saved-measurement') {
      const area = savedMeasureAreas.find(item => item.id === id)
      if (area) { closeCoordinate(); openSavedMeasureArea(area, false) }
      return
    }
    if (kind === 'place-pin' || kind === 'gps' || kind === 'pm25') return
    if (kind === 'data-district') {
      const selected = districts.find(item => item.name === id)
      if (selected) selectProvince(selected.province)
      pickDistrict(id)
      return
    }
    if (kind === 'province') {
      handleSelectProvince(id)
      return
    }
    if (kind === 'district') {
      if (mapMode === '2d') {
        if (district === id) pickDistrict(id)
        else {
          const entry = districts.find(item => item.name === id)
          if (entry && entry.province !== province) selectProvince(entry.province)
          pickDistrict(id)
        }
        return
      }
      const selectedDistrict = districts.find(item => item.name === id)
      if (selectedDistrict) {
        handleSelectDistrict(selectedDistrict)
      }
      return
    }
    if (kind === 'palika') {
      const m = [...viewportMunis, ...munis].find(item => normName(item.name) === normName(id))
      if (m) {
        const parentDistrict = districts.find(item => canonDistrictKey(item.name) === m.district)
        if (parentDistrict && district !== parentDistrict.name) handleSelectDistrict(parentDistrict)
        setMuniSel(m)
        try {
          const b = featureBounds(m.feature)
          if (b) {
            map3dRef.current?.fitBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]], { padding: 45, maxZoom: 13, pitch: 0, bearing: 0, duration: 800 })
          }
        } catch {}
      }
      return
    }
    if (kind === 'ward') {
      const n = Number(String(id).replace(/\D/g, ''))
      if (!Number.isFinite(n) || n <= 0) return
      const same = wardSel === n
      setWardSel(same ? null : n)
      // Like a district click: selecting a ward frames it on the map.
      if (!same) {
        const wf = wardFC.features.find(f => f.properties._ward === n)
        const b = wf ? featureBounds(wf) : null
        if (b) {
          mapInstance?.flyToBounds(b, { padding: [72, 72], maxZoom: 16, duration: 0.9 })
          map3dRef.current?.fitBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]], { padding: 55, maxZoom: 16, pitch: 0, bearing: 0, duration: 900 })
        }
      }
      return
    }
    // Roads work in both renderers: a blockage dot or a highway label opens
    // its card right here, no mode switch. Everything else below is 2D-only.
    if (kind === 'highway') {
      const [ref, name] = id.split('|')
      if (ref || name) { setHighwaySel({ ref: ref || '', name: name || undefined }); setRoadSel(null); setRoadsOverview(false) }
      return
    }
    if (kind === 'road') { const r = roadBlocks.find(x => String(x.id) === id); if (r) openRoadBlock(r); return }
    // The 3D indicator interactions are still being tuned; open their details
    // in the fully supported 2D view for now.
    switchMapMode('2d')
    if (kind === 'park') { const p = displayParks.find(x => x.name === id); if (p) setParkSel(p); return }
    if (kind === 'project') { const x = projectPoints.find(x => x.p.name === id); if (x) handleSelectProject(x); return }
    if (kind === 'hydro') { const h = hydro.find(x => x.name === id); if (h) handleSelectHydro(h); return }
    if (kind === 'quake') { const q = [...quakes, ...yearQuakes, ...pastQuakes].find(x => String(x.id) === id); if (q) setQuakeSel(q); return }
    if (kind === 'weather') { const s = stations.find(x => String(x.id) === id); if (s) setStationSel(s); return }
    if (kind === 'incident') { const i = incidents.find(x => String(x.id) === id); if (i) setIncidentSel(i); return }
    if (kind === 'rain') { const g = rainStations.find(x => String(x.id) === id); if (g) setRainSel(g); return }
    if (kind === 'river') { const s = riverStations.find(x => String(x.id) === id); if (s) setRiverSel(s); return }
    if (kind === 'capital' && id.startsWith('district-')) {
      const selectedDistrict = districts.find(item => item.name === id.replace(/^district-/, ''))
      if (selectedDistrict) {
        handleSelectDistrict(selectedDistrict)
      }
    }
  }

  const viewportLabel = (viewportWard != null ? displayWard(viewportWard) : null)
    ?? (viewportPlace.palika ? palikaText(viewportPlace.palika.district, viewportPlace.palika.name) : null)
    ?? (viewportPlace.district ? districtText(viewportPlace.district.name) : null)
    ?? (viewportPlace.province ? provinceText(viewportPlace.province) : null)
    ?? mapT('Nepal (All)')
  // Breadcrumb: province › district › palika. A district and its namesake palika
  // (Bhaktapur) collapse into one crumb instead of repeating. Capped by CSS so a
  // long name cannot stretch the top bar.
  const crumbs = [viewportPlace.province ? provinceText(viewportPlace.province) : null, viewportPlace.district ? districtText(viewportPlace.district.name) : null, viewportPlace.palika ? palikaText(viewportPlace.palika.district, viewportPlace.palika.name) : null, viewportWard != null ? displayWard(viewportWard) : null]
    .filter((part): part is string => Boolean(part))
    .filter((part, index, list) => part !== list[index - 1])
  const viewportCrumbs = crumbs.length ? crumbs : [viewportLabel]

  const flatBoundaries = useMemo<Atlas3DFeature[]>(() => {
    if (mapMode !== '2d') return []
    const decorate = (items: Atlas3DFeature[], style: (feature: Atlas3DFeature) => BoundaryPaint) => items.map(feature => {
      const { color, weight, fillColor, fillOpacity } = style(feature)
      return { ...feature, properties: { ...feature.properties, color: color ?? '#64748b', weight: weight ?? 1, ...(fillColor ? { fillColor } : {}), ...(fillOpacity != null ? { fillOpacity } : {}) } }
    })
    const provinces = decorate(asAtlasFeatures(provinceGeo, 'province', province), feature => ({
      color: feature.properties.selected ? '#0b4f3e' : '#94a3b8', weight: feature.properties.selected ? 2.2 : 1.1,
    }))
    const regions = decorate(asAtlasFeatures(districtFeatures, 'district', district), feature => districtStyle(feature, district))
    const palikas = decorate(asAtlasFeatures(muniFeatures, 'palika', muniSel?.name), feature => muniStyle(feature, activeKey, muniSel?.name ?? null))
    const wards = muniSel
      ? decorate(asAtlasFeatures(wardFC, 'ward').map(feature => ({ ...feature, properties: { ...feature.properties, itemId: String(feature.properties._ward) } })), feature => wardStyle(feature, wardSel))
      : []
    const protectedAreas = layers.parks ? decorate(asAtlasFeatures({ features: displayParks
      .filter(area => area.coverage !== 'location')
      .map(area => ({
        ...area.feature,
        properties: { _muni: area.name, _type: area.type, _dkey: activeParks.includes(area) ? activeKey : null },
      })) }, 'park', parkSel?.name), feature => parkStyle(feature, activeKey, parkSel?.name ?? null)) : []
    const yearSuffix = dataFolder && dataFolder.years.length > 1 ? ` (${dataFolder.fy ? 'FY ' : ''}${dataMetricYear})` : ''
    const data = dataMetric && dataRange
      ? decorate(asAtlasFeatures(dataMetric.level === 'province' ? provinceGeo : allDistrictFeatures3d, dataMetric.level === 'province' ? 'province' : 'data-district').map(feature => ({
          ...feature,
          id: `data-${feature.id}`,
          properties: { ...feature.properties, label: `${feature.properties.itemId} · ${dataMetric.label}${yearSuffix}` },
        })), feature => {
          const name = String(feature.properties.itemId)
          const value = dataMetric.valueFor(name, dataMetricYear)
          const picked = name === (dataMetric.level === 'province' ? province : district)
          const fillColor = value != null ? dataColor(dataMetric, value, dataRange.lo, dataRange.hi) : '#94a3b8'
          const formatted = value != null ? dataMetric.format(value) : 'Not published'
          feature.properties = {
            ...feature.properties,
            isDataWash: true,
            tooltipTitle: name,
            tooltipValue: formatted,
            tooltipColor: fillColor,
            label: `${name}: ${formatted}`,
          }
          return { fillColor, fillOpacity: value != null ? (picked ? 0.84 : 0.72) : 0.25, color: picked ? '#0b4f3e' : 'rgba(255,255,255,0.9)', weight: picked ? 2.4 : 1 }
        })
      : []
    // Protected areas draw last when their layer is on, above districts,
    // palikas, wards and any active data wash: the layer owns the top.
    return [...provinces, ...(!highwaySel ? [...regions, ...palikas, ...wards, ...data, ...protectedAreas] : [])]
  }, [mapMode, provinceGeo, province, district, districtFeatures, muniFeatures, muniSel, activeKey, wardFC, wardSel, layers.parks, displayParks, activeParks, parkSel, dataMetric, dataFolder, dataRange, allDistrictFeatures3d, dataMetricYear, highwaySel])

  useMapLibreMeasure(activeMeasureMap, measureActive, measureClosed, measurePoints, measureDone,
    addMeasurePoint, finishMeasure, setMeasureCursor, (a, b) => fmtDistance(measureDistanceM(a, b)), areaReadout)
  useSavedMeasurementLayer(activeMeasureMap, savedMeasureAreas, measureActive ? selectedSavedAreaId : null, zoomLevel >= SAVED_MEASUREMENT_MIN_ZOOM)

  useEffect(() => {
    if (!flatMap || mapMode !== '2d') return
    const onZoomEnd = (event: { originalEvent?: Event }) => {
      if (!event.originalEvent && !autoZoomPending.current) return
      autoZoomPending.current = false
      const center = flatMap.getCenter()
      startTransition(() => handleMapZoom(center.lat, center.lng, flatMap.getZoom() + 1))
    }
    flatMap.on('zoomend', onZoomEnd)
    return () => { flatMap.off('zoomend', onZoomEnd) }
  }, [flatMap, mapMode, handleMapZoom])

  useEffect(() => {
    if (!mapInstance || !muniSel) return
    const bounds = featureBounds(muniSel.feature)
    if (bounds) mapInstance.flyToBounds(bounds, { padding: [40, 40], maxZoom: 17, duration: 1 })
  }, [mapInstance, muniSel])

  const fallbackToLeaflet = () => {
    if (engine === 'leaflet') return
    const current = mapMode === '3d' ? map3dRef.current : flatMap
    if (current) {
      try {
        const c = current.getCenter(); setCenterCoord({ lat: c.lat, lng: c.lng }); setZoomLevel(current.getZoom() + 1)
        skipNextRegionFit.current = Boolean(fit)
      } catch { /* use latest settled camera */ }
    }
    if (modeSwapTimerRef.current != null) { window.clearTimeout(modeSwapTimerRef.current); modeSwapTimerRef.current = null }
    tiltIntroRef.current = false; map3dRef.current = null; setFlatMap(null); setMapMode('2d'); setEngine('leaflet')
  }
  const fallbackTile = BASEMAPS[basemap]
  return (
    <>
      <div className="atlas-map">
        {engine === 'leaflet' ? <LeafletAtlas
          center={centerCoord} zoom={zoomLevel} bounds={fit} skipNextFit={skipNextRegionFit}
          tileUrl={basemap === 'nepal' ? null : basemap === 'satellite' && landsatYear != null ? historicalImageryTileUrl(landsatYear) : basemap === 'satellite' && historyRelease != null && historyYear != null ? waybackTileUrl(historyYear) : fallbackTile.url}
          maxNativeZoom={basemap === 'satellite' && landsatYear != null ? LANDSAT_MAX_NATIVE_ZOOM : fallbackTile.maxNativeZoom ?? 19}
          background={fallbackTile.bg} boundaries={flatBoundaries} adminLabels={atlasAdminLabels} points={atlasPoints}
          roadsVisible={layers.roads} selectedRoadRef={highwaySel?.ref || roadSel?.roadRefno || null}
          savedMeasurements={savedMeasureAreas} selectedSavedMeasurementId={measureActive ? selectedSavedAreaId : null} inspecting={pointInspect} measuring={measureActive} measurePoints={measurePoints} measureClosed={Boolean(shapeClosed)} measureDone={measureDone}
          measureCursor={measureCursor} measureLabel={areaReadout} onMeasurePoint={addMeasurePoint} onMeasureFinish={finishMeasure} onMeasureCursor={setMeasureCursor}
          onSelect={selectAtlasFeature} onEmptyClick={handleEmptyClick}
          onMove={(lat, lng, zoom) => startTransition(() => handleMapMove(lat, lng, zoom))}
          onZoom={(lat, lng, zoom, userGesture) => { if (userGesture || autoZoomPending.current) { autoZoomPending.current = false; startTransition(() => handleMapZoom(lat, lng, zoom)) } }}
          onReady={map => {
            setLeafletMap(map)
            if (!map) return
            if (pendingMeasureBounds.current) { const [[w,s],[e,n]] = pendingMeasureBounds.current; map.fitBounds([[s,w],[n,e]], {padding:[72,72], maxZoom:19}); pendingMeasureBounds.current = null }
            else if (!initialMapView && !initialPlace && !skipNextRegionFit.current && !province && !district && !flatMap && zoomLevel === 7) map.fitBounds(NEPAL_BBOX, { padding: [60,60], animate: false })
          }}
        /> : <AtlasEngineBoundary onFallback={fallbackToLeaflet}><NationalMap3D
          key={mapMode}
          flat={mapMode === '2d'}
          basemap={basemap}
          dataVizMode={mapMode === '2d' && basemap === 'nepal'}
          historyRelease={basemap === 'satellite' ? historyRelease : null}
          landsatYear={basemap === 'satellite' ? landsatYear : null}
          center={centerCoord}
          zoom={mapMode === '2d' ? zoomLevel - 1 : zoomLevel}
          initialPitch={mapMode === '3d' ? view3dRef.current.pitch : 0}
          initialBearing={mapMode === '3d' ? view3dRef.current.bearing : 0}
          bounds={fit}
          skipNextFit={skipNextRegionFit}
          boundaries={mapMode === '2d' ? flatBoundaries : atlasBoundaries}
          adminLabels={atlasAdminLabels}
          points={atlasPoints}
          roadsVisible={layers.roads}
          selectedRoadRef={highwaySel?.ref || roadSel?.roadRefno || null}
          selectedRoadName={highwaySel?.name ?? null}
          focusHighway={!roadSel}
          inspecting={pointInspect}
          measuring={measureActive && !measureDone}
          onSelect={selectAtlasFeature}
          onEmptyClick={handleEmptyClick}
          onMove={(lat, lng, zoom) => {
            startTransition(() => handleMapMove(lat, lng, mapMode === '2d' ? zoom + 1 : zoom))
          }}
          onReady={map => {
            if (mapMode === '2d') {
              setFlatMap(map)
              if (map && pendingMeasureBounds.current) {
                map.fitBounds(pendingMeasureBounds.current, { padding: 72, maxZoom: 18, duration: 0 })
                pendingMeasureBounds.current = null
              } else if (map && !initialMapView && !skipNextRegionFit.current && !province && !district) {
                map.fitBounds([[80.2, 26.2], [88.3, 30.4]], { padding: 60, duration: 0 })
              }
              return
            }
            map3dRef.current = map
            setMap3d(map)
            if (map && pendingMeasureBounds.current) {
              map.fitBounds(pendingMeasureBounds.current, { padding: 72, maxZoom: 19, duration: 0 })
              pendingMeasureBounds.current = null
            }
            if (tiltIntroRef.current && map) {
              tiltIntroRef.current = false
              const tilt = () => { try { map.easeTo({ pitch: 55, duration: 800 }) } catch {} }
              if (map.loaded()) tilt()
              else map.once('load', tilt)
            }
          }}
          onFallback={fallbackToLeaflet}
        /></AtlasEngineBoundary>}
        {mapMode === '2d' && flatMap && layers.rain && <RainHeatLayer map={flatMap} gauges={rainHeat} boundary={rainClip} />}
        {mapMode === '2d' && flatMap && layers.pm25 && <Pm25HeatLayer map={flatMap} nodes={pm25Heat} boundary={rainClip} />}
      </div>

      {/* Top Floating Control Bar */}
      <header className="atlas-topbar">
        {/* Left: Back Link & Region Selector */}
        <div className="atlas-map-nav">
          <button
            type="button"
            onClick={handleGoBack}
            className="atlas-topbar-pill atlas-map-back text-accent"
            style={{ fontSize: 'var(--type-precise-0p74rem)', fontWeight: 700, padding: '5px 10px', height: 34, background: 'var(--bg-elevated)', cursor: 'pointer', border: '1px solid var(--border-light)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title={mapT("Go back or return to home")}
            aria-label={mapT("Back")}
          >
            <ArrowLeft size={14} /> <span>{mapT("Back")}</span>
          </button>

          <div className="atlas-view-switch" role="group" aria-label={mapT("Map dimension")}>
            <button type="button" onClick={() => switchMapMode('2d')} aria-pressed={mapMode === '2d'} title={mapT("Flat 2D map, fastest to load")}>2D</button>
            <button type="button" onClick={() => switchMapMode('3d')} disabled={engine === 'leaflet'} aria-pressed={mapMode === '3d'} title={engine === 'leaflet' ? mapT("3D requires WebGL2") : mapT("3D terrain. In 2D, ctrl-drag or right-drag also switches.")}>3D</button>
          </div>

          <div ref={regionMenuAnchorRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsRegionMenuOpen(o => !o)}
              className="atlas-topbar-pill atlas-region-trigger text-ink"
              style={{
                fontSize: 'var(--type-label)',
                fontWeight: 600,
                cursor: 'pointer',
                border: viewportPlace.province ? '1.5px solid var(--accent)' : '1px solid var(--border-light)',
                padding: '5px 11px',
                height: 34,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
              title={t({ en: '{place}. Click to select Province or District.', ne: '{place}। प्रदेश वा जिल्ला छान्न थिच्नुहोस्।' }, { place: viewportLabel })}
              aria-label={t({ en: 'Current map location: {place}. Open place selector.', ne: 'नक्साको हालको स्थान: {place}। स्थान छनोट खोल्नुहोस्।' }, { place: viewportCrumbs.join(' › ') })}
              aria-expanded={isRegionMenuOpen}
              aria-controls="atlas-region-menu"
            >
              <MapPin size={13} className={viewportPlace.province ? 'text-accent' : 'text-tertiary'} />
              <span className="atlas-current-place">
                <span className="flex min-w-0 overflow-hidden text-text whitespace-nowrap">
                  {viewportCrumbs.slice(0, -1).map((part, index) => (
                    <span key={`${index}-${part}`} className="atlas-crumb is-parent">{part} ›</span>
                  ))}
                  <span className="atlas-crumb is-leaf">{viewportCrumbs[viewportCrumbs.length - 1]}</span>
                </span>
              </span>
              <ChevronDown size={13} className="text-tertiary" />
            </button>

            {isRegionMenuOpen && (
              <RegionPlacePicker
                current={{ province: viewportPlace.province ?? null, district: viewportPlace.district?.name ?? null, palika: viewportPlace.palika?.name ?? null, ward: viewportWard ?? null }}
                onProvince={handleSelectProvince}
                onDistrict={def => {
                  const d = districts.find(x => canonDistrictKey(x.name) === canonDistrictKey(def.name))
                  if (d) handleSelectDistrict(d)
                  else { selectProvince(def.province); setDistrict(def.name); setDistrictQuiet(false) }
                }}
                onPalika={handleSelectPalika}
                onWard={handleSelectWardFromPicker}
                onReset={() => { resetRegionOverview(); setIsRegionMenuOpen(false) }}
                onClose={() => setIsRegionMenuOpen(false)}
              />
            )}
          </div>

          {viewportPlace.province && (
            <button
              onClick={() => selectProvince(null)}
              className="atlas-topbar-pill atlas-region-reset text-tertiary"
              style={{ fontSize: 'var(--type-precise-0p68rem)', fontWeight: 600, padding: '5px 8px', height: 34, cursor: 'pointer' }}
              title={mapT("Reset view to whole country")}
            >
              ✕
            </button>
          )}
        </div>

        {/* Center: Search Bar */}
        <div className="atlas-search-wrap" ref={searchWrapRef}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false)
          }}
          onMouseDown={event => {
            if (event.target instanceof Element && event.target.closest('.atlas-search-row')) event.preventDefault()
          }}>
          <div className={`atlas-search-box${searchFocused ? ' is-focused' : ''}`}>
            <Search size={14} className={searchFocused ? 'text-accent' : 'text-tertiary'} style={{ flexShrink: 0 }} />
            <input
              ref={searchRef}
              type="text"
              enterKeyHint="search"
              aria-label={mapT("Search the map")}
              placeholder={mapT("Places or coordinates")}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  const rows = searchWrapRef.current?.querySelectorAll<HTMLElement>('button.atlas-search-row')
                  if (!rows?.length) return
                  e.preventDefault()
                  const dir = e.key === 'ArrowDown' ? 1 : -1
                  searchActiveRef.current = (searchActiveRef.current + dir + rows.length) % rows.length
                  rows.forEach((r, i) => r.classList.toggle('is-active', i === searchActiveRef.current))
                  rows[searchActiveRef.current]?.scrollIntoView({ block: 'nearest' })
                } else if (e.key === 'Enter') {
                  const coordinates = parseCoordinateQuery(searchQuery)
                  if (coordinates) { e.preventDefault(); openCoordinate(coordinates, undefined, COORDINATE_SEARCH_ZOOM); return }
                  if (isCoordinateQuery(searchQuery)) { e.preventDefault(); return }
                  // The highlighted row wins; otherwise fall back to the chain below.
                  const activeBtn = searchWrapRef.current?.querySelectorAll<HTMLButtonElement>('button.atlas-search-row')[searchActiveRef.current]
                  if (activeBtn) {
                    e.preventDefault()
                    activeBtn.click()
                    return
                  }
                  e.preventDefault()
                  const q = searchQuery.trim().toLowerCase()
                  const pMatch = projectPoints.find(pt => pt.p.name.toLowerCase().includes(q) || (pt.p.category && pt.p.category.toLowerCase().includes(q)))
                  if (pMatch) { handleSelectProject(pMatch); return }
                  const hMatch = hydro.find(h => h.name.toLowerCase().includes(q) || (h.river && h.river.toLowerCase().includes(q)))
                  if (hMatch) { handleSelectHydro(hMatch); return }
                  const dMatch = districts.find(d => matchesPlace(q, d.name, districtNameNe(d.name)))
                  if (dMatch) { handleSelectDistrict(dMatch); return }
                  const pkMatch = displayParks.find(p => p.name.toLowerCase().includes(q))
                  if (pkMatch) { handleSelectPark(pkMatch); return }
                  const prMatch = PROVINCES.find(p => matchesPlace(q, p, provinceNameNe(p)))
                  if (prMatch) { handleSelectProvince(prMatch); return }
                  const paMatch = LOCAL_UNITS.find(u => matchesPlace(q, u.name, palikaNameNe(u.district, u.name)))
                  if (paMatch) { handleSelectPalika(paMatch); return }
                  if (osmPlaces[0]) { handleSelectOsmPlace(osmPlaces[0]); return }
                } else if (e.key === 'Escape') {
                  setSearchQuery('')
                  setSearchFocused(false)
                  searchRef.current?.blur()
                }
              }}
              className="atlas-search-input"
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); searchRef.current?.focus() }} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 0, lineHeight: 1, fontSize: 'var(--type-support)', flexShrink: 0 }} aria-label={mapT("Clear search")}>✕</button>
            )}
          </div>
          {/* Focused and empty: one-tap popular places (bundled, instant). */}
          {searchFocused && searchQuery.trim().length === 0 && (
            <div className="atlas-search-results">
              <div className="flex items-center gap-2 border-b border-border-light px-3 py-2 text-xs text-text-secondary"><MapPin size={14} className="shrink-0 text-accent"/><span>{mapT("Search a place name or enter latitude, longitude.")}</span></div>
              <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Popular places")}</div>
              {POPULAR_PLACES
                .map(name => LOCAL_UNITS.find(u => u.name === name))
                .filter((u): u is (typeof LOCAL_UNITS)[number] => Boolean(u))
                .map(u => (
                  <button
                    key={`pop-${u.slug}-${u.district}`}
                    onClick={() => handleSelectPalika(u)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={12} className="text-accent" /><span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)' }}>{palikaText(u.district, u.name)}</span></div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{districtText(u.district)}</span>
                  </button>
                ))}
            </div>
          )}
          {searchFocused && searchQuery.trim().length >= 1 && (() => {
            const coords = parseCoordinateQuery(searchQuery)
            if (coords) return <div className="atlas-search-results"><button type="button" className="atlas-search-row flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left" onClick={() => openCoordinate(coords, undefined, COORDINATE_SEARCH_ZOOM)}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-light text-accent"><MapPin size={18}/></span><span className="min-w-0 flex-1"><strong className="block text-sm">{mapT("Go to coordinates")}</strong><small className="block break-words text-xs text-text-secondary">{formatMapPoint(coords)}</small></span><ChevronRight size={14} className="text-tertiary"/></button></div>
            if (isCoordinateQuery(searchQuery)) return <div className="atlas-search-results p-3" role="status"><strong className="block text-sm text-text">{mapT("Check the coordinates")}</strong><p className="mb-0 mt-1 text-xs leading-relaxed text-text-secondary">{mapT("Enter latitude then longitude in decimal degrees, for example 27.7172, 85.3240. Latitude must be between −85.0511 and 85.0511, longitude between −180 and 180.")}</p></div>
            if (atlasPlaceHits.length) return <div className="atlas-search-results"><div className="px-3 pb-1 pt-2 text-type-caption font-bold uppercase tracking-wider text-text-tertiary">{mapT("Places on the map")}</div>{atlasPlaceHits.map(hit => <button type="button" key={hit.id} className="atlas-search-row flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left" onClick={() => openAtlasPlaceHit(hit.href)}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-light text-accent"><MapPin size={18}/></span><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{locale === 'ne' ? hit.labelNe ?? hit.label : hit.label}</strong><small className="block break-words text-xs text-text-secondary">{locale === 'ne' ? hit.subNe ?? hit.sub : hit.sub}</small></span><ChevronRight size={14} className="text-tertiary"/></button>)}</div>
            const q = searchQuery.trim().toLowerCase()
            const projMatches = projectPoints.filter(pt =>
              pt.p.name.toLowerCase().includes(q) ||
              (pt.p.category && pt.p.category.toLowerCase().includes(q)) ||
              (pt.p.location && pt.p.location.toLowerCase().includes(q)) ||
              (pt.siteLabel && pt.siteLabel.toLowerCase().includes(q))
            ).slice(0, 5)
            const hydroMatches = hydro.filter(h =>
              h.name.toLowerCase().includes(q) ||
              (h.river && h.river.toLowerCase().includes(q)) ||
              (h.promoter && h.promoter.toLowerCase().includes(q)) ||
              (h.district && h.district.toLowerCase().includes(q))
            ).slice(0, 4)
            const distMatches = districts.filter(d =>
              matchesPlace(q, d.name, districtNameNe(d.name)) || matchesPlace(q, d.province, provinceNameNe(d.province))
            ).slice(0, 5)
            const parkMatches = displayParks.filter(p =>
              p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q)
            ).slice(0, 4)
            const provMatches = PROVINCES.filter(p => matchesPlace(q, p, provinceNameNe(p))).slice(0, 3)
            // Cities and towns (Dharan, Pokhara, Biratnagar…) from the bundled
            // palika list — instant, no network.
            const palikaMatches = LOCAL_UNITS.filter(u => matchesPlace(q, u.name, palikaNameNe(u.district, u.name))).slice(0, 4)
            // OpenStreetMap hits that duplicate a bundled place only add noise.
            const bundledNames = new Set([...palikaMatches.map(u => normName(u.name)), ...distMatches.map(d => normName(d.name))])
            const osmShown = osmPlaces.filter(p => !bundledNames.has(normName(p.name)))

            const totalMatches = projMatches.length + hydroMatches.length + distMatches.length + parkMatches.length + provMatches.length + palikaMatches.length + osmShown.length

            if (totalMatches === 0) {
              return (
                <div className="atlas-search-results atlas-search-empty">
                  <span style={{ fontSize: 'var(--type-label)', color: 'var(--text-tertiary)' }}>{osmLoading ? mapT("Searching OpenStreetMap…") : <>{mapT("No matching places or map features for &ldquo;")}{searchQuery}{mapT("&rdquo;. Try a district, local unit, project name, or latitude and longitude.")}</>}</span>
                </div>
              )
            }

            return (
              <div className="atlas-search-results">
                {projMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Projects")}</div>}
                {projMatches.map(pt => (
                  <button
                    key={`sproj-${pt.p.name}`}
                    onClick={() => handleSelectProject(pt)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <Building2 size={13} style={{ color: STATUS_COLOR[pt.p.status] ?? 'var(--accent)', flexShrink: 0 }} />
                      <span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pt.p.name}</span>
                    </div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', flexShrink: 0 }}>{projectProgressLabel(pt.p)}</span>
                  </button>
                ))}

                {hydroMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Hydropower")}</div>}
                {hydroMatches.map(h => (
                  <button
                    key={`shydro-${h.name}-${h.licNo}`}
                    onClick={() => handleSelectHydro(h)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <Zap size={13} style={{ color: HYDRO_KIND_COLOR[hydroKind(h.licenseType)], flexShrink: 0 }} />
                      <span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
                    </div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', flexShrink: 0 }}>{h.mw} MW</span>
                  </button>
                ))}

                {distMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("District")}</div>}
                {distMatches.map(d => (
                  <button
                    key={`sd-${d.id}`}
                    onClick={() => handleSelectDistrict(d)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={12} className="text-tertiary" /><span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)' }}>{districtText(d.name)}</span></div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{provinceText(d.province)}</span>
                  </button>
                ))}

                {palikaMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("City / Palika")}</div>}
                {palikaMatches.map(u => (
                  <button
                    key={`spal-${u.slug}-${u.district}`}
                    onClick={() => handleSelectPalika(u)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Building2 size={12} className="text-tertiary" /><span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)' }}>{palikaText(u.district, u.name)}</span></div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{districtText(u.district)}</span>
                  </button>
                ))}

                {provMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Province")}</div>}
                {provMatches.map(p => (
                  <button
                    key={`sp-${p}`}
                    onClick={() => handleSelectProvince(p)}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <MapPin size={12} className="text-accent" />
                    <span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)' }}>{provinceText(p)} {mapT("Province")}</span>
                  </button>
                ))}

                {parkMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Protected Area")}</div>}
                {parkMatches.map(p => (
                  <button
                    type="button"
                    key={`sk-${p.name}`}
                    onClick={() => handleSelectPark(p)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><TreePine size={12} style={{ color: '#0f766e' }} /><span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)' }}>{p.name}</span></div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{p.type}</span>
                  </button>
                ))}

                {osmShown.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">{mapT("Places · OpenStreetMap")}</div>}
                {osmShown.map((p, i) => (
                  <button
                    key={`sosm-${i}-${p.lat}-${p.lon}`}
                    onClick={() => handleSelectOsmPlace(p)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}><MapPin size={12} style={{ color: '#dc2626', flexShrink: 0 }} /><span style={{ fontSize: 'var(--type-label)', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span></div>
                    <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)', flexShrink: 0 }}>{p.sub}</span>
                  </button>
                ))}
                {osmLoading && <div className="[padding:.4rem_.7rem] text-type-caption text-text-tertiary [border-top:1px_solid_var(--border-light)]">{mapT("Searching OpenStreetMap…")}</div>}
              </div>
            )
          })()}
        </div>

        {/* Toolbar: icons only. Layers live in a panel dropping from it. */}
        <MapLayerBar
          layers={layers}
          counts={counts}
          parkCount={displayParks.length}
          anyLayerOn={anyLayerOn}
          isLayersOpen={isLayersOpen}
          onToggleLayers={() => setIsLayersOpen(o => !o)}
          onToggleLayer={toggle}
          hydroKinds={hydroKinds}
          onHydroAll={() => setHydroKinds(['operation', 'generation', 'survey'])}
          onToggleHydroKind={toggleHydroKind}
          historyOpen={historyOpen}
          historyYear={historyYear}
          onToggleHistory={toggleHistory}
          measureMode={measureMode === 'closed' ? 'area' : measureMode === 'open' ? 'distance' : 'off'}
          onMeasureToggle={() => {
            if (measureMode === 'off') startMeasure()
            else stopMeasure()
          }}
          onInspectToggle={() => { if (pointInspect) setPointInspect(false); else { if (measureMode !== 'off') stopMeasure(); switchMapMode('2d', { immediate: true }); setPointInspect(true) } }}
          inspecting={pointInspect}
          onOpenSavedAreas={openSavedAreaLibrary}
        />

        {/* Right: Actions */}
        <div className="atlas-map-actions">
          <button
            onClick={() => setIsInspectorOpen(o => !o)}
            className={`atlas-topbar-pill ${isInspectorOpen ? 'text-accent' : 'text-ink'}`}
            style={{
              fontSize: 'var(--type-label)',
              fontWeight: 600,
              cursor: 'pointer',
              border: isInspectorOpen ? '1.5px solid var(--accent)' : '1px solid var(--border-light)',
              height: 34,
              padding: '5px 11px',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
            title={dataMetric ? `Data maps · shading: ${dataMetric.label}` : 'Data maps: census, economy, agriculture and safety'}
          >
            <SlidersHorizontal size={14} className={isInspectorOpen ? 'text-accent' : 'text-secondary'} />
            {dataMetric ? (
              <>
                <span className="atlas-data-topbar-short">{mapT("Data · on")}</span>
                <span className="atlas-data-topbar-long">{mapT("Data ·")} {mapDisplay(dataMetric.label)}</span>
              </>
            ) : mapT('Data')}
          </button>

          {/* Active data year, outside the drawer: flip years without reopening Data */}
          {dataMetric && dataFolder && (
            <div className="atlas-year-shortcut" style={{ position: 'relative' }}>
              <button type="button" onClick={() => setYearMenuOpen(o => !o)}
                className="atlas-topbar-pill text-accent"
                aria-expanded={yearMenuOpen} aria-haspopup="menu"
                aria-label={`Data year ${dataFolder.fy ? `FY ${dataMetricYear}` : dataMetricYear}, click to change year`}
                title={`Data year: ${mapDisplay(dataFolder.title)} ${dataFolder.fy ? `FY ${dataMetricYear}` : dataMetricYear}`}
                style={{ fontSize: 'var(--type-precise-0p68rem)', fontWeight: 800, cursor: 'pointer', border: '1.5px solid var(--accent)', height: 34, padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg-elevated)' }}>
                {dataFolder.fy ? `FY ${dataMetricYear}` : dataMetricYear}
                <ChevronDown size={12} style={{ transform: yearMenuOpen ? 'rotate(180deg)' : undefined, transition: 'transform .15s ease' }} />
              </button>
              {yearMenuOpen && (
                <div role="menu" aria-label={mapT("Data year")}
                  style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 930, minWidth: 148, padding: '.4rem', borderRadius: 12, background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)' }}>
                  <p style={{ margin: '0 .35rem .35rem', fontSize: 'var(--type-micro)', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">
                    {mapT("Year ·")} {mapDisplay(dataFolder.title)}
                  </p>
                  {(dataMetric?.years ?? dataFolder.years).map(y => {
                    const activeYear = dataMetricYear === y
                    return (
                      <button key={y} type="button" role="menuitemradio" aria-checked={activeYear}
                        onClick={() => { setDataYearByFolder(cur => ({ ...cur, [dataFolder.id]: y })); setYearMenuOpen(false) }}
                        style={{ display: 'flex', alignItems: 'center', gap: 7, width: '100%', padding: '.42rem .5rem', borderRadius: 8, border: 'none', background: activeYear ? 'var(--bg-sunken)' : 'transparent', cursor: 'pointer', textAlign: 'left', fontSize: 'var(--type-label)', fontWeight: activeYear ? 800 : 600, color: 'var(--text)' }}>
                        <span style={{ width: 14, flexShrink: 0 }}>{activeYear && <Check size={13} className="text-accent" />}</span>
                        {dataFolder.fy ? `FY ${y}` : y}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <button
            onClick={toggleTheme}
            className="atlas-topbar-pill atlas-desktop-action text-ink"
            style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', cursor: 'pointer' }}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={mapT("Toggle theme")}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="atlas-topbar-pill atlas-desktop-action text-ink"
            style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', cursor: 'pointer' }}
            title={isFullscreen ? 'Exit full screen' : 'Full screen map'}
            aria-label={mapT("Toggle full screen")}
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </header>

      {stationSel && panelTop === 'station' && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>{mapT("DHM STATION")}</p>
              <strong style={{ fontSize: 'var(--type-copy)' }}>{stationSel.name}</strong>
              <p className="muted" style={{ margin: '.1rem 0 0', fontSize: 'var(--type-caption)' }}>
                {stationSel.latitude.toFixed(2)}°N, {stationSel.longitude.toFixed(2)}°E
              </p>
            </div>
            <button onClick={() => setStationSel(null)} aria-label={mapT("Close station")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
          </div>
          {stationLoading ? (
            <p className="muted" style={{ fontSize: 'var(--type-label)', margin: '.7rem 0 0' }}>{mapT("Reading live sensors…")}</p>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.7rem', marginTop: '.6rem' }}>
                <WeatherIcon kind={skyKind(stationSel.condition)} size={54} night={!isNptDay()} />
                <div>
                  <strong style={{ fontSize: 'var(--type-heading)', letterSpacing: '-.04em', lineHeight: 1, display: 'block' }}>
                    {stationWx?.temperature_2m != null ? `${stationWx.temperature_2m.toFixed(1)}°C` : '-'}
                  </strong>
                  <span style={{ fontSize: 'var(--type-caption)' }} className="text-secondary">
                    {stationSel.condition ?? ''}{stationPm != null ? ` · PM2.5 ${stationPm.toFixed(1)}` : ''}
                  </span>
                </div>
              </div>
              {stationSel.sunrise && stationSel.sunset && (
                <p style={{ margin: '.45rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
                  ↑ {shortClock(stationSel.sunrise)} · ↓ {shortClock(stationSel.sunset)}
                </p>
              )}
              {stationHourly.length > 1 && (
                <div style={{ marginTop: '.5rem' }}>
                  <LineChart
                    data={stationHourly.filter((_, i) => i % 2 === 0).map(h => ({ year: h.time, value: h.value }))}
                    color="var(--primary)"
                    height={90}
                    formatValue={v => `${v.toFixed(1)}°C`}
                    title={mapT("Last 24 hours")}
                  />
                </div>
              )}
              {stationSel.days.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: '.4rem' }}>
                  {[...stationSel.days].sort((a, b) => (a.day ?? 0) - (b.day ?? 0)).slice(0, 3).map(d => (
                    <div key={d.day} className="signal" style={{ padding: '.5rem 0' }}>
                      <WeatherIcon kind={skyKind(d.weather?.name)} size={30} night={!isNptDay()} />
                      <div>
                        <strong>{d.from_temperature ?? '-'}° / {d.to_temperature ?? '-'}°</strong>
                        <p>{forecastDayLabel(d.day, undefined)} · {d.weather?.name ?? ''} · {d.rain_probability}{mapT("% rain")}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href={`/environment/${slugify(stationSel.name)}`}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.35rem',
                  marginTop: '.7rem', padding: '.55rem', borderRadius: 9,
                  fontSize: 'var(--type-label)', fontWeight: 800, background: 'var(--primary)', color: '#fff',
                }}
              >
                {mapT("View full details →")}
              </Link>
            </>
          )}
        </div>
      )}

      {hydroSel && panelTop === 'hydro' && (
        <div className="atlas-float atlas-station" style={{ overflow: 'hidden', padding: 0 }}>
          <div style={{ background: HYDRO_HEADER[hydroKind(hydroSel.licenseType)], color: '#fff', padding: '.9rem 1rem 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <p className="eyebrow" style={{ margin: 0, color: 'rgba(255,255,255,.85)' }}>{mapT("HYDROPOWER · LICENCE REGISTER")}</p>
              <button onClick={() => setHydroSel(null)} aria-label={mapT("Close plant")} style={{ fontSize: 'var(--type-support)', fontWeight: 700, color: '#fff', opacity: .8 }}>✕</button>
            </div>
            <strong style={{ fontSize: 'var(--type-body)', display: 'block', marginTop: '.2rem', lineHeight: 1.25 }}>{hydroSel.name}</strong>
            <span style={{ display: 'inline-block', marginTop: '.35rem', fontSize: 'var(--type-caption)', fontWeight: 700, letterSpacing: '.06em', padding: '.15rem .45rem', borderRadius: 99, background: 'rgba(255,255,255,.2)' }}>
              {hydroKind(hydroSel.licenseType) === 'operation' ? '● OPERATIONAL' : `○ ${HYDRO_KIND_LABEL[hydroKind(hydroSel.licenseType)].toUpperCase()}`}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', marginTop: '.5rem' }}>
              <strong style={{ fontSize: 'var(--type-heading-lg)', letterSpacing: '-.04em', lineHeight: 1 }}>{hydroSel.mw}</strong>
              <span style={{ fontSize: 'var(--type-label)', opacity: .85 }}>{mapT("MW licensed")}</span>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,.22)', marginTop: '.6rem', position: 'relative' }}>
              <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, Math.max(4, (hydroSel.mw / 900) * 100))}%`, borderRadius: 99, background: 'linear-gradient(90deg, #67e8f9, #fff)' }} />
            </div>
            <p style={{ fontSize: 'var(--type-caption)', margin: '.35rem 0 0', opacity: .7 }}>{mapT("Scale vs the 900 MW class (Arun-3)")}</p>
          </div>
          <div style={{ padding: '.8rem 1rem .9rem', display: 'flex', flexDirection: 'column', gap: '.45rem', fontSize: 'var(--type-label)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <MapPin size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> {hydroSel.district}{hydroSel.municipality ? ` · ${hydroSel.municipality}` : ''}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <Waves size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> {hydroSel.river} {mapT("river")}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <CalendarDays size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> {mapT("Licence")} {hydroSel.issueDate} {mapT("· valid to")} {hydroSel.validity}
            </span>
            {hydroSel.promoter && (
              <span style={{ fontSize: 'var(--type-caption)' }} className="text-tertiary">{mapT("Promoter:")} {hydroSel.promoter}</span>
            )}
            <span style={{ fontSize: 'var(--type-caption)' }} className="text-tertiary">
              {hydroSel.lat.toFixed(3)}°N, {hydroSel.lng.toFixed(3)}°E · Lic {hydroSel.licNo}
            </span>
          </div>
        </div>
      )}

      {riverSel && panelTop === 'river' && (() => {
        const lvl = riverLevel(riverSel)
        const cur = riverSel.waterLevel
        const dang = riverSel.dangerLevel
        const warn = riverSel.warningLevel
        const risk = populationAtRisk(riverSel)
        const area = stationArea(districts, riverSel)
        const pct = cur != null && dang != null && dang > 0 ? Math.min(100, Math.max(0, (cur / dang) * 100)) : null
        const warnPct = warn != null && dang != null && dang > 0 ? Math.min(100, (warn / dang) * 100) : null
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{mapT("RIVER STATION · BIPAD / HYDROLOGY")}</p>
                <strong style={{ fontSize: 'var(--type-body)', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{riverSel.title}</strong>
                {area && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', marginTop: '.25rem', fontSize: 'var(--type-caption)' }} className="text-secondary">
                    <MapPin size={12} /> {area}{riverSel.elevation != null ? ` · ${riverSel.elevation} m` : ''}
                  </span>
                )}
              </div>
              <button onClick={() => setRiverSel(null)} aria-label={mapT("Close station")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
              <strong style={{ fontSize: 'var(--type-heading)', letterSpacing: '-.04em', lineHeight: 1, color: RIVER_LEVEL_COLOR[lvl] }}>
                {cur != null ? cur.toFixed(2) : '-'}
              </strong>
              <span style={{ fontSize: 'var(--type-label)' }} className="text-secondary">{mapT("m water level")}</span>
              <span style={{ marginLeft: 'auto', fontSize: 'var(--type-caption)', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.2rem .45rem', borderRadius: 99, color: '#fff', background: RIVER_LEVEL_COLOR[lvl] }}>
                {lvl === 'danger' ? mapT("Danger") : lvl === 'warn' ? mapT("Warning") : 'Normal'}
              </span>
            </div>
            {pct != null && (
              <div className="level-gauge" title={`Current ${cur} m · Warning ${warn ?? '-'} m · Danger ${dang} m`}>
                <span className="fill" style={{ width: `${pct}%`, background: RIVER_LEVEL_COLOR[lvl] }} />
                {warnPct != null && <span className="mark" style={{ left: `${warnPct}%` }} />}
                <span className="mark danger" style={{ left: '100%' }} />
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.4rem', marginTop: '.6rem' }}>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("Warning")}</span>
                <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem' }}>{warn != null ? `${warn} m` : '-'}</strong>
              </div>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("Danger")}</span>
                <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem', color: 'var(--danger)' }}>{dang != null ? `${dang} m` : '-'}</strong>
              </div>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("Trend")}</span>
                <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem' }}>{riverSel.steady ? riverSel.steady.toLowerCase() : '-'}</strong>
              </div>
            </div>
            <p style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
              <strong>{riverSel.status ?? 'No reading'}</strong>{riverSel.basin ? ` · ${riverSel.basin} basin` : ''}
            </p>
            {risk && (
              <p style={{ margin: '.35rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
                {mapT("Downstream reach:")} <strong>{risk.people.toLocaleString()}</strong> {mapT("people ·")} {risk.households.toLocaleString()} {mapT("households")}
              </p>
            )}
            {typeof riverSel.description === 'string' && riverSel.description.trim() !== '' && riverSel.description !== '0' && (
              <p style={{ margin: '.35rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">{riverSel.description}</p>
            )}
            <p style={{ margin: '.4rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">
              {riverSel.waterLevelOn ? `Reading ${nptShort(riverSel.waterLevelOn)} NPT · ` : ''}
              {typeof riverSel.dataSource === 'string' && riverSel.dataSource ? `${riverSel.dataSource} · ` : ''}
              <a href="https://bipadportal.gov.np" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>BIPAD →</a>
            </p>
          </div>
        )
      })()}

      {rainSel && panelTop === 'rain' && (() => {
        const avgs = (Array.isArray(rainSel.averages) ? rainSel.averages : []) as RainInterval[]
        const at = (iv: number) => avgs.find(a => a.interval === iv)
        const seeded = avgs.filter(a => a.value != null)
        const peak = seeded.reduce<RainInterval | null>((m, a) => (m == null || (a.value ?? 0) > (m.value ?? 0) ? a : m), null)
        const head = at(24)?.value ?? peak?.value ?? null
        const headIv = at(24)?.value != null ? 24 : peak?.interval
        const tone = peak?.status?.danger ? '#dc2626' : peak?.status?.warning ? '#d97706' : '#0ea5e9'
        const anyDanger = avgs.some(a => a.status?.danger)
        const risk = populationAtRisk(rainSel)
        const area = stationArea(districts, rainSel)
        const locality = rainLocality(rainSel)
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{mapT("RAIN GAUGE · BIPAD / HYDROLOGY")}</p>
                <strong style={{ fontSize: 'var(--type-body)', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{rainSel.title}{locality && locality.toLowerCase() !== rainSel.title.toLowerCase() ? ` · ${locality}` : ''}</strong>
                {area && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', marginTop: '.25rem', fontSize: 'var(--type-caption)' }} className="text-secondary">
                    <MapPin size={12} /> {area}{rainSel.elevation != null ? ` · ${rainSel.elevation} m` : ''}
                  </span>
                )}
              </div>
              <button onClick={() => setRainSel(null)} aria-label={mapT("Close gauge")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
              <strong style={{ fontSize: 'var(--type-heading)', letterSpacing: '-.04em', lineHeight: 1, color: tone }}>
                {head != null ? head.toFixed(1) : '-'}
              </strong>
              <span style={{ fontSize: 'var(--type-label)' }} className="text-secondary">mm{headIv ? ` / ${headIv}h` : ''}</span>
              {anyDanger && (
                <span style={{ marginLeft: 'auto', fontSize: 'var(--type-caption)', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.2rem .45rem', borderRadius: 99, color: '#fff', background: '#dc2626' }}>{mapT("Danger")}</span>
              )}
            </div>
            {seeded.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '.3rem', marginTop: '.6rem' }}>
                {[1, 3, 6, 12, 24].map(iv => {
                  const a = at(iv)
                  const danger = !!a?.status?.danger
                  return (
                    <div key={iv} style={{ padding: '.45rem .25rem', textAlign: 'center' }} className="bg-sunken rounded-[8px]">
                      <span style={{ fontSize: 'var(--type-micro)', fontWeight: 700 }} className="text-tertiary">{iv}h</span>
                      <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem', color: danger ? 'var(--danger)' : undefined }}>
                        {a?.value != null ? a.value.toFixed(1) : '-'}
                      </strong>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">{mapT("No rainfall recorded by this gauge yet.")}</p>
            )}
            <p style={{ margin: '.6rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
              <strong>{rainSel.status ?? 'No live reading'}</strong>{rainSel.basin ? ` · ${rainSel.basin} basin` : ''}
            </p>
            {risk && (
              <p style={{ margin: '.35rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
                {mapT("Catchment reach:")} <strong>{risk.people.toLocaleString()}</strong> {mapT("people ·")} {risk.households.toLocaleString()} {mapT("households")}
              </p>
            )}
            <p style={{ margin: '.4rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">
              {rainSel.measuredOn ? `Reading ${nptShort(rainSel.measuredOn)} NPT · ` : ''}
              {typeof rainSel.dataSource === 'string' && rainSel.dataSource ? `${rainSel.dataSource} · ` : ''}
              <a href="https://bipadportal.gov.np" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>BIPAD →</a>
            </p>
          </div>
        )
      })()}

      {quakeSel && panelTop === 'quake' && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>{mapT("TREMOR · USGS")} {quakeSel.time >= BS2083_START ? 'BS 2083' : 'ARCHIVE'}</p>
              <strong style={{ fontSize: 'var(--type-body)', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{quakeSel.place.replace(/, Nepal$/, '')}</strong>
            </div>
            <button onClick={() => setQuakeSel(null)} aria-label={mapT("Close tremor")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
            <strong style={{ fontSize: 'var(--type-heading-lg)', letterSpacing: '-.04em', lineHeight: 1, color: quakeSel.mag >= 4.5 ? 'var(--danger)' : 'var(--warning)' }}>
              M{quakeSel.mag.toFixed(1)}
            </strong>
            <span style={{ fontSize: 'var(--type-label)' }} className="text-secondary">{mapT("magnitude")}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem', marginTop: '.6rem' }}>
            <div style={{ padding: '.5rem .6rem' }} className="bg-sunken rounded-[8px]">
              <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("When")}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem' }}>
                {timeAgoLong(quakeSel.time)}
                <span style={{ display: 'block', fontSize: 'var(--type-caption)', color: 'var(--text-secondary)', fontWeight: 500, marginTop: '.16rem' }}>
                  {new Date(quakeSel.time).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kathmandu' })} NPT
                </span>
              </strong>
            </div>
            <div style={{ padding: '.5rem .6rem' }} className="bg-sunken rounded-[8px]">
              <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("Depth")}</span>
              <strong style={{ display: 'block', fontSize: 'var(--type-label)', marginTop: '.1rem' }}>{quakeSel.depthKm != null ? `${Math.round(quakeSel.depthKm)} km` : '-'}</strong>
            </div>
          </div>
          <p style={{ margin: '.55rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
            {quakeSel.coordinates[1].toFixed(3)}°N, {quakeSel.coordinates[0].toFixed(3)}°E ·{' '}
            <a href={quakeSel.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>{mapT("USGS event page →")}</a>
          </p>
        </div>
      )}

      {muniSel && panelTop === 'muni' && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div style={{ minWidth: 0 }}>
              <p className="eyebrow" style={{ margin: 0 }}>
                {canonDistrictKey(district ?? '') === muniSel.district ? (district?.toUpperCase() ?? '') + ' · PALIKA' : 'PALIKA'}
              </p>
              <strong style={{ fontSize: 'var(--type-lead)', display: 'block', marginTop: '.15rem', lineHeight: 1.25 }}>{muniSel.name} {muniSel.type}</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.35rem', marginTop: '.4rem' }}>
                {palikaFact(muniSel.name)?.areaSqKm != null && (
                  <span className="bg-sunken" style={{ padding: '.2rem .45rem', borderRadius: 6, fontSize: 'var(--type-caption)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {palikaFact(muniSel.name)?.areaSqKm?.toLocaleString('en-US')} km²
                  </span>
                )}
                {(() => {
                  const pc = palikaPostalCode(district ?? muniSel.district, muniSel.name)
                  if (!pc) return null
                  const copied = copiedPostal === pc.code
                  const tip = pc.isDistrictFallback
                    ? `Legacy district post office code (click to copy)`
                    : `${pc.office} legacy post office (click to copy)`
                  return (
                    <button
                      type="button"
                      onClick={() => copyPostalCode(pc.code)}
                      title={tip}
                      className="bg-sunken"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '.2rem .45rem', borderRadius: 6, border: 0, cursor: 'pointer', fontSize: 'var(--type-caption)', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: copied ? 'var(--accent)' : 'var(--text)' }}
                    >
                      <span>{pc.isDistrictFallback ? mapT("Legacy district post") : mapT("Legacy postal")} {pc.code}</span>
                      {copied ? <Check size={11} aria-hidden /> : <Copy size={11} className="text-tertiary" aria-hidden />}
                    </button>
                  )
                })()}
                {activeMunis.length > 0 && (
                  <span className="bg-sunken text-secondary" style={{ padding: '.2rem .45rem', borderRadius: 6, fontSize: 'var(--type-caption)', fontWeight: 600 }}>
                    {activeMunis.length} in {district}
                  </span>
                )}
                {wardFC.features.length > 0 && (
                  <span className="bg-sunken text-secondary" style={{ padding: '.2rem .45rem', borderRadius: 6, fontSize: 'var(--type-caption)', fontWeight: 600 }}>
                    {wardFC.features.length} {mapT("wards")}
                  </span>
                )}
              </div>
            </div>
            <button onClick={() => setMuniSel(null)} aria-label={mapT("Close palika")}
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-tertiary hover:bg-sunken">
              <X size={15} />
            </button>
          </div>
          {wardFC.features.length > 0 && (() => {
            const wards = [...new Set<number>(wardFC.features.map(f => f.properties._ward))].sort((a, b) => a - b)
            const selected = wardFC.features.find(f => f.properties._ward === wardSel)
            const pop = selected?.properties._pop as number | null | undefined
            const area = selected?.properties._area as number | undefined
            const totalPop = wards.every(ward => wardPop?.[ward] != null)
              ? wards.reduce((sum, ward) => sum + (wardPop?.[ward] ?? 0), 0)
              : 0
            const share = pop != null && totalPop > 0 ? pop / totalPop : null
            return (
              <section className="mt-3 rounded-xl border border-border-light bg-sunken p-2.5" aria-label={mapT("Ward details")}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="atlas-ward-select" className="text-xs font-bold text-text">{mapT("Ward details")}</label>
                  <select
                    id="atlas-ward-select"
                    value={wardSel ?? ''}
                    onChange={event => {
                      if (event.target.value) selectAtlasFeature('ward', event.target.value)
                      else setWardSel(null)
                    }}
                    className="min-h-8 max-w-full rounded-lg border border-border-light bg-background px-2 text-xs font-semibold text-text"
                  >
                    <option value="">{mapT("Select a ward")}</option>
                    {wards.map(ward => <option key={ward} value={ward}>{mapT("Ward")} {ward}</option>)}
                  </select>
                </div>
                {selected && (
                  <>
                    <dl className="mt-2 grid grid-cols-2 gap-1.5" aria-live="polite">
                      <div className="min-w-0 rounded-lg bg-background px-2 py-2">
                        <dt className="text-xs text-text-secondary">{mapT("Population")}</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-text">{pop?.toLocaleString('en-US') ?? (wardPop === undefined ? 'Loading…' : 'Unavailable')}</dd>
                      </div>
                      <div className="min-w-0 rounded-lg bg-background px-2 py-2">
                        <dt className="text-xs text-text-secondary">{mapT("Estimated area")}</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-text">{area != null && area > 0 ? formatAreaIn('km2', area * 1_000_000) : 'Unavailable'}</dd>
                      </div>
                      {share != null && (
                        <div className="col-span-2 flex flex-wrap justify-between gap-x-2 rounded-lg bg-background px-2 py-1.5 text-xs">
                          <dt className="text-text-secondary">{mapT("Share of palika population")}</dt>
                          <dd className="font-semibold tabular-nums text-text">{share.toLocaleString('en-US', { style: 'percent', maximumFractionDigits: 1 })}</dd>
                        </div>
                      )}
                    </dl>
                    <p className="mt-2 text-xs leading-snug text-text-secondary">
                      {pop != null && 'Population from NSO Census 2021. '}{mapT("Area estimated from Lalitgis community ward boundaries (community data, not legal boundary records).")}
                    </p>
                  </>
                )}
              </section>
            )
          })()}
          {(() => {
            const key = `palika:${district ?? ''}:${muniSel.name}`
            const open = censusOpenFor === key
            const c = districtId != null ? palikaCensus[districtId] : undefined
            const row = c ? palikaRow(c, muniSel) : null
            const dist = districtFacts(muniSel.district)?.population ?? (districtId != null ? profiles[districtId]?.population ?? 0 : 0)
            const share = row && dist > 0 ? (row.population / dist) * 100 : null
            const femaleShare = row && row.population > 0 ? (row.female / row.population) * 100 : null
            const districtSlug = districtSlugOf(muniSel.district)
            const palikaSlug = palikaSlugOf(muniSel.district, muniSel.name)
            return (
              <>
                {districtId != null && (
                  <>
                    <button
                      onClick={() => setCensusOpenFor(open ? null : key)}
                      aria-expanded={open}
                      style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginTop: '.7rem', padding: '.45rem .1rem', border: 0, borderTop: '1px solid var(--border-light)', background: 'transparent', cursor: 'pointer', fontSize: 'var(--type-caption)', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}
                    >
                      <span>{mapT("Census profile")}{row ? ` · ${row.censusYear}` : ''}</span>
                      <span>{open ? '▲' : '▼'}</span>
                    </button>
                    {open && (c === undefined
                      ? <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.2rem 0 0' }}>{mapT("Loading palika census…")}</p>
                      : (!row
                        ? <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.2rem 0 0' }}>{mapT("No census row matched this palika.")}</p>
                        : (
                          <div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem' }}>
                              {[
                                ['Population', row.population.toLocaleString('en-US'), '#2563eb'],
                                ['Households', row.households.toLocaleString('en-US'), '#0891b2'],
                                ['Literate · 5+', row.literacy != null ? `${row.literacy.toFixed(0)}%` : 'N/A', '#16a34a'],
                                ['Share of district', share != null ? `${share.toFixed(1)}%` : 'N/A', '#7c3aed'],
                              ].map(([label, val, c2]) => (
                                <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                                  <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                                  <strong style={{ display: 'block', fontSize: 'var(--type-copy)', marginTop: '.05rem', color: c2 as string }}>{val}</strong>
                                </div>
                              ))}
                            </div>
                            {femaleShare != null && (
                              <div style={{ marginTop: '.6rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', fontWeight: 700 }} className="text-tertiary">
                                  <span>{mapT("Male")} {row.male.toLocaleString('en-US')}</span>
                                  <span>{mapT("Female")} {row.female.toLocaleString('en-US')}</span>
                                </div>
                                <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', marginTop: '.25rem' }}>
                                  <span style={{ width: `${100 - femaleShare}%`, background: '#2563eb' }} />
                                  <span style={{ width: `${femaleShare}%`, background: '#db2777' }} />
                                </div>
                              </div>
                            )}
                            <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.55rem 0 0' }}>
                              {mapT("Census")} {row.censusYear} {mapT("counts as filed for this palika (NDRRMA/BIPAD)")}{share == null ? '' : ', with the share computed here from the district total'}.
                            </p>
                          </div>
                        )))}
                  </>
                )}
                {districtSlug && (
                  <Link
                    href={palikaSlug ? `/districts/${districtSlug}/${palikaSlug}` : `/districts/${districtSlug}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '.7rem', padding: '.5rem .7rem', borderRadius: 9, background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 'var(--type-label)', fontWeight: 800, textDecoration: 'none' }}
                  >
                    {mapT("Open")} {palikaSlug ? 'palika' : 'district'} {mapT("page")} <span aria-hidden>→</span>
                  </Link>
                )}
              </>
            )
          })()}
        </div>
      )}

      {/* Park / Protected Area info panel */}
      {parkSel && panelTop === 'park' && (
        <div className="atlas-float atlas-station" style={{ overflow: 'hidden', padding: 0 }}>
          <div style={{ background: 'linear-gradient(135deg, #064e3b 0%, #065f46 50%, #0f766e 100%)', color: '#fff', padding: '.9rem 1rem 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <p className="eyebrow" style={{ margin: 0, color: 'rgba(255,255,255,.8)' }}>{mapT("PROTECTED AREA · NEPAL")}</p>
              <button onClick={() => setParkSel(null)} aria-label={mapT("Close park")} style={{ fontSize: 'var(--type-support)', fontWeight: 700, color: '#fff', opacity: .8 }}>✕</button>
            </div>
            <strong style={{ fontSize: 'var(--type-body)', display: 'block', marginTop: '.2rem', lineHeight: 1.25 }}>{parkSel.name}</strong>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: 'var(--type-caption)', fontWeight: 700, letterSpacing: '.06em', padding: '.15rem .45rem', borderRadius: 99, background: 'rgba(255,255,255,.2)' }}>
              <TreePine size={10} /> {parkSel.type.toUpperCase()}
            </span>
          </div>
          <div style={{ padding: '.8rem 1rem .9rem', display: 'flex', flexDirection: 'column', gap: '.45rem', fontSize: 'var(--type-label)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <MapPin size={14} style={{ color: '#0f766e', flexShrink: 0 }} />
              {parkSel.districts.join(', ')}
            </span>
            {parkSel.areaKm2 != null && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
                <Ruler size={14} style={{ color: '#0f766e', flexShrink: 0 }} />
                <span>
                  <strong style={{ color: 'var(--text)' }}>
                    {parkSel.areaKm2 >= 100 ? Math.round(parkSel.areaKm2).toLocaleString('en-US') : parkSel.areaKm2.toFixed(1)} km²
                  </strong>
                  {parkSel.coverage === 'park-and-buffer' ? ' mapped including buffer zone' : ' mapped area'}
                </span>
              </span>
            )}
            {parkSel.establishedYear != null && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
                <CalendarDays size={14} style={{ color: '#0f766e', flexShrink: 0 }} />
                <span>
                  {mapT("Established")} <strong style={{ color: 'var(--text)' }}>{parkSel.establishedYear}</strong>
                  {parkSel.establishedNote ? ` (${parkSel.establishedNote})` : ''}
                </span>
              </span>
            )}
            <p style={{ margin: 0, fontSize: 'var(--type-caption)' }} className="text-secondary">
              {parkSel.coverage === 'location' ? 'Approximate location. The updated boundary is unavailable in the map data.'
                : parkSel.coverage === 'historical' ? 'Historical park and buffer zone footprint, before Chhayanath was established.'
                : parkSel.coverage === 'park-and-buffer' ? 'The mapped footprint includes the protected area and its buffer zone.'
                : 'The overlay shows the conservation area or reserve boundary.'}
            </p>
            {parkSel.coverage !== 'location' && (
              <a href="https://github.com/stepps00/Protected-Areas-Data-Nepal" target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">{mapT("Boundary data · CC BY 4.0")}</a>
            )}
            <a href="https://dnpwc.gov.np" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', marginTop: '.3rem', fontSize: 'var(--type-caption)', fontWeight: 700, color: '#0f766e' }}>{mapT("DNPWC Nepal →")}</a>
          </div>
        </div>
      )}

      {/* Incident card: slim list row + full record + linked loss + ward/palika/district */}
      {incidentSel && layers.incidents && panelTop === 'incident' && (() => {
        const i = incidentSel
        const hz = i.hazard != null ? hazards[i.hazard] : undefined
        const kind = hz?.title ?? hz?.titleEn ?? 'Incident'
        const t = incidentDate(i)
        const when = Number.isNaN(t) ? null : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' })
        const extra = incidentExtra?.id === i.id ? incidentExtra : null
        const det = extra?.detail
        const loss = extra?.loss
        const place = extra?.place
        const raw = i as unknown as Record<string, unknown>
        const source = (typeof det?.source === 'string' ? det.source : null) ?? (typeof raw.source === 'string' ? raw.source : typeof raw.dataSource === 'string' ? raw.dataSource : null)
        const coords = i.point ? `${i.point.coordinates[1].toFixed(3)}°N, ${i.point.coordinates[0].toFixed(3)}°E` : null
        const local = place
          ? [[place.municipality, place.municipalityType].filter(Boolean).join(' ') + (place.ward ? `-${place.ward}` : ''), place.district].filter(Boolean).join(', ')
          : ''
        const rows: [string, string][] = [
          ['Date', when ?? 'not given'],
          ['Location', local || coords || 'N/A'],
          ['Source', source ? source.replace(/_/g, ' ') : 'not given'],
          ['Verified', i.verified ? 'yes' : 'not verified'],
        ]
        const n = (v?: number | null) => typeof v === 'number' ? v.toLocaleString('en-US') : 'N/A'
        const impact: [string, string][] = loss ? [
          ['Deaths', n(loss.peopleDeathCount)],
          ['Missing', n(loss.peopleMissingCount)],
          ['Injured', n(loss.peopleInjuredCount)],
          ['Families', n(loss.familyAffectedCount)],
        ] : []
        const detailRows: [string, string][] = []
        if (loss) {
          if (loss.peopleAffectedCount) detailRows.push(['People affected', n(loss.peopleAffectedCount)])
          if (loss.familyRelocatedCount) detailRows.push(['Relocated', n(loss.familyRelocatedCount)])
          if (loss.familyEvacuatedCount) detailRows.push(['Evacuated', n(loss.familyEvacuatedCount)])
          if (loss.infrastructureDestroyedHouseCount) detailRows.push(['Houses destroyed', n(loss.infrastructureDestroyedHouseCount)])
          if (loss.infrastructureAffectedHouseCount) detailRows.push(['Houses damaged', n(loss.infrastructureAffectedHouseCount)])
          if (loss.livestockDestroyedCount) detailRows.push(['Livestock lost', n(loss.livestockDestroyedCount)])
          detailRows.push(['Estimated loss', typeof loss.estimatedLoss === 'number' ? formatNpr(loss.estimatedLoss) : 'not filed'])
        }
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{mapT("INCIDENT · BIPAD")}</p>
                <strong style={{ fontSize: 'var(--type-copy)', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{i.title}</strong>
                {det?.titleNe && (
                  <p lang="ne" className="text-secondary" style={{ margin: '.15rem 0 0', fontSize: 'var(--type-caption)', lineHeight: 1.45 }}>{det.titleNe}</p>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: 'var(--type-caption)', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.15rem .45rem', borderRadius: 99, background: `${hz?.color ?? '#7c3aed'}1f`, color: hz?.color ?? '#7c3aed' }}>
                  <span style={{ display: 'inline-flex', lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: hazardPinSvg(i.hazard, hz?.color, 14) }} />
                  {kind}
                </span>
              </div>
              <button onClick={() => setIncidentSel(null)} aria-label={mapT("Close incident")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: '.28rem', fontSize: 'var(--type-caption)' }}>
              {rows.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 62, flexShrink: 0 }} className="text-tertiary">{k}</span>
                  <span style={{ flex: 1 }}>{v}</span>
                </div>
              ))}
              {coords && local && (
                <div style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 62, flexShrink: 0 }} className="text-tertiary">{mapT("Coords")}</span>
                  <span style={{ flex: 1 }}>{coords}</span>
                </div>
              )}
            </div>
            {impact.length > 0 && (
              <>
                <p className="eyebrow" style={{ margin: '.7rem 0 .3rem', fontSize: 'var(--type-micro)' }}>{mapT("LOSS · LINKED BIPAD RECORD")}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                  {impact.map(([k, v]) => (
                    <div key={k} className="bg-sunken" style={{ borderRadius: 6, padding: '.35rem .2rem', textAlign: 'center' }}>
                      <strong style={{ display: 'block', fontSize: 'var(--type-support)', lineHeight: 1.2, color: k === 'Deaths' && Number(v.replace(/,/g, '')) > 0 ? '#b91c1c' : undefined }}>{v}</strong>
                      <span className="text-tertiary" style={{ display: 'block', fontSize: 'var(--type-micro)', fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', marginTop: 1 }}>{k}</span>
                    </div>
                  ))}
                </div>
                {detailRows.length > 0 && (
                  <div style={{ marginTop: '.4rem', display: 'flex', flexDirection: 'column', gap: '.24rem', fontSize: 'var(--type-caption)' }}>
                    {detailRows.map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                        <span style={{ width: 96, flexShrink: 0 }} className="text-tertiary">{k}</span>
                        <span style={{ flex: 1 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {extra?.loading && (
              <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.55rem 0 0' }}>{mapT("Loading the linked BIPAD loss record…")}</p>
            )}
            {extra && !extra.loading && !loss && (
              <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.55rem 0 0' }}>
                {mapT("No loss record is linked to this incident; casualties and damage may not have been filed yet.")}
              </p>
            )}
            {det?.cause && (
              <p style={{ margin: '.55rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
                <strong>{mapT("Cause:")}</strong> {det.cause}
              </p>
            )}
            {det?.description && (
              <p style={{ margin: '.3rem 0 0', fontSize: 'var(--type-caption)' }} className="text-secondary">
                <strong>{mapT("Details:")}</strong> {det.description}
              </p>
            )}
            {det?.verificationMessage && (
              <p style={{ margin: '.3rem 0 0', fontSize: 'var(--type-caption)' }} className="text-tertiary">
                <strong>{mapT("Verification note:")}</strong> {det.verificationMessage}
              </p>
            )}
            <p className="muted" style={{ fontSize: 'var(--type-micro)', margin: '.55rem 0 0' }}>
              {mapT("Incident and loss figures are as filed on BIPAD (NDRRMA); zeros are filed zeros, not missing values. Relief payouts are a separate, sparse dataset.")}
            </p>
          </div>
        )
      })()}

      {/* Highway card: opened by clicking an NHxx label on the road layer */}
      {highwaySel && layers.roads && !roadSel && panelTop === 'highway' && (() => {
        const hw = highwaySel.ref
        const key = roadRefKey(hw)
        const rows = selectedHighwayReports
        const active = rows.filter(roadBlocked)
        const closed = active.filter(roadClosed).length
        const partial = active.length - closed
        const routeNames = new Map<string, number>()
        for (const r of rows) if (r.title) routeNames.set(r.title, (routeNames.get(r.title) ?? 0) + 1)
        const routeTitle = [...routeNames.entries()].sort((a,b) => b[1]-a[1])[0]?.[0]
        const identity = highwayPresentation(hw, routeTitle, highwaySel.name ?? prebuiltHighways[key]?.name)
        const name = identity.title
        const routeText = identity.route
        const hit = [...new Set(rows.map(r => r.district).filter((x): x is number => typeof x === 'number'))]
          .map(id => districts.find(d => d.id === id)?.name).filter((x): x is string => Boolean(x))
        const wikiKey = key || (highwaySel.name ?? '').toLowerCase()
        const wiki = hwWiki && hwWiki.key === wikiKey ? hwWiki : null
        const estimatedLength = mappedHighwayLength?.key === key ? mappedHighwayLength.metres : null
        const estimate = wiki?.loaded === true && !wiki.data?.length && estimatedLength != null
        const lengthText = wiki?.data?.length ?? (estimate ? '≈ ' + fmtDistance(estimatedLength!) : wiki?.loaded ? 'Not published' : '…')
        const wikiExtract = wiki?.data?.extract ? wiki.data.extract.replace(/\s+/g, ' ').trim() : null
        const wikiBlurb = wikiExtract ? (wikiExtract.length > 420 ? `${wikiExtract.slice(0, wikiExtract.lastIndexOf(' ', 420))}…` : wikiExtract) : null
        const causes = new Map<string, number>()
        for (const r of active) if (r.closureReason) causes.set(r.closureReason, (causes.get(r.closureReason) ?? 0) + 1)
        const cause = [...causes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
        const starts = active.map(r => r.dateRoadblockStart ?? '').filter(s => /^\d{4}-\d{2}-\d{2}/.test(s) && Number(s.slice(0, 4)) < 2100).sort()
        const latest = roadWhen(starts[starts.length - 1])
        const list = rows
        return (
          <div className="atlas-float atlas-station" aria-label={mapT("Highway details")}>
            <div className="flex items-center justify-between gap-3">
              <button onClick={() => { setRoadSel(null); setHighwaySel(null); setRoadsOverview(true); setLayers(prev => prev.roads ? prev : {...prev, roads: true}); setPanelStack(prev => pushPanels(prev, ['roadsOverview'])) }}
                className="inline-flex items-center gap-1 text-type-caption font-semibold text-accent">
                <ArrowLeft size={12} /> {mapT("All highways")}
              </button>
              <button onClick={() => setHighwaySel(null)} aria-label={mapT("Close highway")}
                className="flex size-7 items-center justify-center rounded-full text-tertiary hover:bg-sunken hover:text-ink"><X size={15} /></button>
            </div>
            <div className="mt-2 flex items-start gap-2.5">
              <span className="shrink-0 rounded-md border border-line-light bg-sunken px-2 py-1 text-xs font-bold text-accent">{hw}</span>
              <h2 className="m-0 text-base font-semibold leading-snug tracking-tight">{name}</h2>
            </div>
            <p className={`my-2 text-type-caption font-medium ${closed ? 'text-red-600' : partial ? 'text-amber-600' : 'text-secondary'}`}>
              {active.length ? `${closed} closed · ${partial} partially open` : roadBlocksReady ? 'No active blockage reported in available log' : 'Checking the road report log'}
            </p>
            <dl className="my-3 grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-sunken p-3">
              <div><dt className="text-type-caption text-tertiary">{estimate ? 'Mapped length (estimate)' : 'Total length'}</dt><dd title={estimate ? 'Geodesic sum of available OpenStreetMap line segments; may exclude unmapped sections' : undefined} className="m-0 mt-0.5 text-sm font-semibold">{lengthText}</dd></div>
              <div><dt className="text-type-caption text-tertiary">{mapT("Reports in log")}</dt><dd className="m-0 mt-0.5 text-sm font-semibold">{rows.length}<span className="ml-1 text-type-caption font-normal text-secondary">· {active.length} {mapT("active")}</span></dd></div>
            </dl>
            {routeText && routeText !== name && <p className="my-2 text-type-caption leading-relaxed text-secondary"><span className="font-semibold">{mapT("Route:")} </span>{routeText}</p>}
            {identity.metadata && <p className="my-2 text-type-caption text-tertiary">{identity.name ? 'Highway identity: ' : 'No distinct name verified in this register. '}<a className="text-accent" href={identity.metadata.sourceUrl} target="_blank" rel="noreferrer">{mapT("Department of Roads")}</a>{routeTitle && <> · <a className="text-accent" href={HIGHWAY_LIVE_SOURCE} target="_blank" rel="noreferrer">{mapT("Reported route")}</a></>}</p>}
            <section className="border-t border-line-light py-3" aria-label={mapT("Highway reports")}>
              <h3 className="mb-1.5 mt-0 text-xs font-semibold">{mapT("Road reports")}</h3>
              {!roadBlocksReady ? <p className="text-xs text-secondary">{mapT("Loading road reports…")}</p>
                : !list.length ? <p className="my-1 text-type-caption text-secondary">{mapT("No reports in the available BIPAD log.")}</p>
                : <div className="max-h-48 overflow-y-auto">
                  {list.map(report => {
                    const status = ROAD_STATUS[report.status ?? '']
                    return (
                      <button key={report.id} onClick={() => openRoadBlock(report)}
                        title={report.closureReason || report.location || report.title}
                        className="flex w-full items-center gap-2 rounded-md px-1.5 py-2 text-left text-type-caption transition-colors hover:bg-sunken">
                        <span className={`size-1.5 shrink-0 rounded-full ${roadClosed(report) ? 'bg-red-500' : roadBlocked(report) ? 'bg-amber-500' : 'bg-green-600'}`} />
                        <span className="min-w-0 flex-1 truncate">{report.location || report.title}</span>
                        <span className="shrink-0 text-type-caption text-secondary">{status?.label ?? 'Unknown'}</span>
                        <ChevronRight size={11} className="shrink-0 text-tertiary" />
                      </button>
                    )
                  })}
                </div>}
            </section>
            <dl className="m-0 grid grid-cols-[5rem_1fr] gap-x-2 gap-y-2 border-t border-line-light py-3 text-type-caption">
              {([
                ['Log districts', hit.length ? hit.join(', ') : 'Not given'],
                ['Latest block', latest ?? 'Not given'],
                ['Main cause', cause ?? 'Not recorded'],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} className="contents"><dt className="text-tertiary">{label}</dt><dd className="m-0 leading-relaxed">{value}</dd></div>
              ))}
            </dl>
            {wikiBlurb && wiki?.data && (
              <details className="border-t border-line-light py-2 text-type-caption">
                <summary className="cursor-pointer font-medium">{mapT("About this highway")}</summary>
                <p className="my-2 leading-relaxed text-secondary">{wikiBlurb}</p>
                <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(wiki.data.title)}`} target="_blank" rel="noreferrer" className="font-medium text-accent">{mapT("Wikipedia ↗")}</a>
              </details>
            )}
            <p className="mb-0 mt-1 border-t border-line-light pt-2 text-type-caption leading-relaxed text-tertiary">
              {mapT("Road reports from BIPAD. Report status may change. Districts reflect reported locations. Length from Wikipedia where available.")}
            </p>
          </div>
        )
      })()}

      {/* Road blockage card: Department of Roads log carried by BIPAD */}
      {roadSel && panelTop === 'road' && (() => {
        const r = roadSel
        const st = ROAD_STATUS[r.status ?? ''] ?? ROAD_STATUS.CLOSED
        const shut = roadClosed(r)
        const started = roadWhen(r.dateRoadblockStart)
        const ended = roadWhen(r.dateRoadblockEnd)
        const eta = roadWhen(r.dateRoadblockEndEstimated)
        const rows: [string, string][] = [
          ['Location', r.location ?? 'N/A'],
          ['Division', r.division ?? 'N/A'],
          ['Chainage', r.chainage ?? 'N/A'],
          ['Blocked since', started ?? 'date not given'],
          ['Reopen ETA', r.repairEta || eta || 'not given'],
        ]
        if (ended) rows.push(['Reopened (reported)', ended])
        if (r.actualRepairTime && !shut) rows.push(['Actual repair', r.actualRepairTime])
        if (r.contactPerson) rows.push(['Roads contact', r.contactPerson])
        return (
          <div className="atlas-float atlas-station" aria-label={mapT("Road blockage details")}>
            <div className="flex items-center justify-between gap-2">
              <button onClick={() => { setRoadSel(null); if (!highwaySel) setRoadsOverview(true) }}
                className="inline-flex items-center gap-1 text-type-caption font-semibold text-accent">
                <ArrowLeft size={12} /> {highwaySel ? `${r.roadRefno ?? 'Highway'} details` : mapT("All highways")}
              </button>
              <button onClick={() => setRoadSel(null)} aria-label={mapT("Close road block")}
                className="flex size-7 items-center justify-center rounded-full text-tertiary hover:bg-sunken"><X size={15} /></button>
            </div>
            <div className="mt-2 flex items-start gap-2">
              <span className="shrink-0 rounded-md border border-line-light bg-sunken px-2 py-1 text-xs font-bold text-accent">{r.roadRefno ?? 'Road'}</span>
              <h2 className="m-0 text-base font-semibold leading-snug">{r.location || r.title}</h2>
            </div>
            {r.location && r.title !== r.location && <p className="my-2 text-type-caption text-secondary">{r.title}</p>}
            <div className="my-3 rounded-lg bg-sunken p-3">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className={shut ? 'text-red-600' : roadBlocked(r) ? 'text-amber-600' : 'text-green-600'}>{st.label}</span>
                {r.point && <span className="text-type-caption font-medium text-accent">{mapT("Selected on map")}</span>}
              </div>
              <p className="mb-0 mt-1.5 text-xs leading-relaxed">{r.closureReason || 'Cause not recorded'}</p>
            </div>
            <dl className="m-0 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2 border-t border-line-light py-3 text-type-caption">
              {rows.map(([label, value]) => (
                <div key={label} className="contents"><dt className="text-tertiary">{label}</dt><dd className="m-0 break-words leading-relaxed">{value}</dd></div>
              ))}
            </dl>
            {(r.effortsBeingMade || r.remarks) && (
              <section className="space-y-3 border-t border-line-light py-3 text-type-caption">
                {r.effortsBeingMade && <div><h3 className="m-0 text-type-caption font-semibold">{mapT("Work underway")}</h3><p className="mb-0 mt-1 leading-relaxed text-secondary">{r.effortsBeingMade}</p></div>}
                {r.remarks && r.remarks.toLowerCase() !== (r.division ?? '').toLowerCase() && <div><h3 className="m-0 text-type-caption font-semibold">{mapT("Report notes")}</h3><p className="mb-0 mt-1 leading-relaxed text-secondary">{r.remarks}</p></div>}
              </section>
            )}
            {!!r.images?.length && (
              <section className="border-t border-line-light py-3">
                <h3 className="mb-2 mt-0 text-xs font-semibold">{mapT("Site photos")} <span className="font-normal text-tertiary">({r.images.length})</span></h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {r.images.map((url, index) => (
                    <button key={`${url}-${index}`} type="button"
                      onClick={() => setSitePhoto({ images: r.images!, index, title: r.title, sub: `${r.roadRefno ?? 'Road block'} · ${r.location ?? ''}` })}
                      aria-label={`View site photo ${index + 1} of ${r.images!.length}`}
                      className="aspect-[4/3] cursor-zoom-in overflow-hidden rounded-md bg-sunken">
                      <img src={url} alt={`${r.title} site photo ${index + 1}`} loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              </section>
            )}
            <p className="mb-0 mt-1 border-t border-line-light pt-2 text-type-caption leading-relaxed text-tertiary">
              {mapT("Department of Roads report via BIPAD. Status and reopening estimates reflect the available report.")}
            </p>
          </div>
        )
      })()}

      {/* All highways overview: every ref in the DoR log with its live block
          count. Reached from a highway or blockage card; a row opens that
          highway's card. */}
      {roadsOverview && layers.roads && !roadSel && !highwaySel && panelTop === 'roadsOverview' && (() => {
        const groups = new Map<string, { ref: string; rows: BipadRoadBlock[] }>()
        for (const highway of highwayRegister) groups.set(roadRefKey(highway.ref), { ref: highway.ref, rows: [] })
        for (const r of roadBlocks) {
          if (!r.roadRefno) continue
          const k = roadRefKey(r.roadRefno)
          const g = groups.get(k) ?? { ref: r.roadRefno, rows: [] }
          g.rows.push(r)
          groups.set(k, g)
        }
        const q = roadsOverviewQuery.trim().toLowerCase()
        const entries = [...groups.values()].map(g => {
          const titles = new Map<string, number>()
          for (const r of g.rows) if (r.title) titles.set(r.title, (titles.get(r.title) ?? 0) + 1)
          const reportedRoute = [...titles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
          const title = highwayListTitle(g.ref, reportedRoute, prebuiltHighways[roadRefKey(g.ref)]?.name)
          const live = g.rows.filter(roadBlocked)
          return { ref: g.ref, title, reportedRoute, reports: g.rows.length, live: live.length, closed: live.filter(roadClosed).length, photos: g.rows.filter(r => r.images?.length).length }
        }).filter(e => matchesHighway(q, e.ref, e.reportedRoute, prebuiltHighways[roadRefKey(e.ref)]?.name))
          .sort((a, b) => b.live - a.live || b.closed - a.closed || a.ref.localeCompare(b.ref))
        const totalLive = roadBlocks.filter(roadBlocked).length
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{mapT("ALL HIGHWAYS")}</p>
                <strong style={{ fontSize: 'var(--type-copy)', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{groups.size} {mapT("highways ·")} {totalLive} {mapT("live blocks")}</strong>
                <span className="muted" style={{ fontSize: 'var(--type-caption)' }}>{mapT("DoR register (80 NH codes) and BIPAD's available blockage log. Pick a highway for details.")}</span>
              </div>
              <button onClick={() => setRoadsOverview(false)} aria-label={mapT("Close all highways")} style={{ fontSize: 'var(--type-support)', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <input value={roadsOverviewQuery} onChange={e => setRoadsOverviewQuery(e.target.value)} placeholder={mapT("Filter by code or name, e.g. NH17")}
              aria-label={mapT("Filter highways")}
              style={{ width: '100%', boxSizing: 'border-box', marginTop: '.55rem', padding: '.4rem .5rem', fontSize: 'var(--type-caption)', fontWeight: 600, color: 'var(--text)', background: 'var(--bg-sunken, #f5f5f4)', border: '1px solid var(--border-light, #e7e5e4)', borderRadius: 8, outline: 'none' }} />
            <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '46vh', overflowY: 'auto', paddingRight: 2 }}>
              {!roadBlocks.length && <p className="muted" style={{ fontSize: 'var(--type-caption)' }}>{mapT("Loading blockage log…")}</p>}
              {entries.length === 0 && <p className="muted" style={{ fontSize: 'var(--type-caption)' }}>{mapT("No highway matches “")}{roadsOverviewQuery}”.</p>}
              {entries.map(e => {
                const dot = e.closed ? '#dc2626' : e.live ? '#f59e0b' : '#94a3b8'
                return (
                  <button key={e.ref} onClick={() => { setHighwaySel({ ref: e.ref }); setRoadsOverview(false) }}
                    title={`Open ${e.ref}: ${e.title}`}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', textAlign: 'left', padding: '4px 2px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 'var(--type-caption)', color: 'var(--text)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: 99, background: dot, flexShrink: 0 }} />
                    <span style={{ fontWeight: 800, flexShrink: 0 }}>{e.ref}</span>
                    <span className="min-w-0 flex-1 truncate text-secondary" title={e.title}><strong className="font-semibold text-ink">{e.title}</strong></span>
                    <span style={{ fontSize: 'var(--type-micro)', color: dot, fontWeight: 800, flexShrink: 0 }}>{e.live ? `${e.live} live${e.closed ? ` · ${e.closed} closed` : ''}` : !roadBlocksReady ? 'Checking log' : e.reports ? mapT("No active report") : mapT("No reports")}</span>
                  </button>
                )
              })}
            </div>
            <p className="muted" style={{ fontSize: 'var(--type-micro)', margin: '.45rem 0 0' }}>
              {mapT("Names and codes: Department of Roads. No active report means no live closure in the available log, not a guarantee the road is open.")}
            </p>
          </div>
        )
      })()}

      {/* Site photo modal: DoR uploads for the picked blockage, big and browsable. */}
      {sitePhoto && panelTop === 'sitePhoto' && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`Site photos for ${sitePhoto.title}`} onClick={() => setSitePhoto(null)}>
          <div className="gallery-lightbox-shell" onClick={event => event.stopPropagation()}>
            <header className="gallery-lightbox-header">
              <div>
                <span className="gallery-lightbox-kicker">{mapT("SITE PHOTOS ·")} {sitePhoto.sub}</span>
                <strong>{sitePhoto.title}</strong>
              </div>
              <div className="gallery-lightbox-controls">
                <span className="gallery-lightbox-count">{sitePhoto.index + 1} <span>/</span> {sitePhoto.images.length}</span>
                <button type="button" className="gallery-control" onClick={() => setSitePhoto(null)} aria-label={mapT("Close site photos")}><X size={19} /></button>
              </div>
            </header>
            <div className="gallery-stage">
              <img src={sitePhoto.images[sitePhoto.index]} alt={`${sitePhoto.title} site photo ${sitePhoto.index + 1}`} referrerPolicy="no-referrer" />
              {sitePhoto.images.length > 1 && <>
                <button type="button" className="gallery-arrow previous" aria-label={mapT("Previous photo")}
                  onClick={() => setSitePhoto(cur => cur ? { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length } : cur)}><ChevronLeft size={22} /></button>
                <button type="button" className="gallery-arrow next" aria-label={mapT("Next photo")}
                  onClick={() => setSitePhoto(cur => cur ? { ...cur, index: (cur.index + 1) % cur.images.length } : cur)}><ChevronRight size={22} /></button>
              </>}
            </div>
            <div className="gallery-photo-meta">
              <p>{sitePhoto.title}</p>
              <span>{sitePhoto.sub} {mapT("· DoR site photo via BIPAD")}</span>
              <a href={sitePhoto.images[sitePhoto.index]} target="_blank" rel="noreferrer">{mapT("Open original")} <Expand size={11} /></a>
            </div>
            {sitePhoto.images.length > 1 && <div className="gallery-filmstrip" aria-label={mapT("Choose a photo")}>
              {sitePhoto.images.map((u, i) => <button type="button" key={`${u}-${i}`} onClick={() => setSitePhoto(cur => cur ? { ...cur, index: i } : cur)} aria-label={`Show photo ${i + 1}`} aria-current={i === sitePhoto.index}>
                <img src={u} alt="" referrerPolicy="no-referrer" />
              </button>)}
            </div>}
            <footer className="gallery-lightbox-footer"><span>{mapT("Use arrow keys to browse · Esc to close")}</span><span>{sitePhoto.index + 1} of {sitePhoto.images.length} {mapT("photos")}</span></footer>
          </div>
        </div>
      )}

      {district && !districtQuiet && !muniSel && !stationSel && !hydroSel && !quakeSel && !riverSel && !rainSel && !roadSel && !highwaySel && !roadsOverview && panelTop === 'district' && (() => {
        const d = districts.find(x => x.name === district)
        if (!d) return null
        // Land area + census basics come from the bundled snapshot: they never
        // change between censuses, so the card shows them before any API call.
        const facts = districtFacts(d.name)
        const hq = localByName.get(normName(d.name))?.hq
        const inBox = d.bbox
        const nProj = projectPoints.filter(x => x.district === d.name).length
        const nHydro = inBox ? hydro.filter(h => h.lng >= inBox[0] && h.lng <= inBox[2] && h.lat >= inBox[1] && h.lat <= inBox[3]).length : 0
        const nQuake = inBox ? quakes.filter(q => q.coordinates[0] >= inBox[0] && q.coordinates[0] <= inBox[2] && q.coordinates[1] >= inBox[1] && q.coordinates[1] <= inBox[3]).length : 0
        const nInc = inBox ? incidents.filter(i => i.point && i.point.coordinates[0] >= inBox[0] && i.point.coordinates[0] <= inBox[2] && i.point.coordinates[1] >= inBox[1] && i.point.coordinates[1] <= inBox[3]).length : 0
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div style={{ minWidth: 0 }}>
                <p className="eyebrow" style={{ margin: 0 }}>{d.province.toUpperCase()} {mapT("PROVINCE")}</p>
                <strong style={{ fontSize: 'var(--type-lead)', display: 'block', marginTop: '.15rem', lineHeight: 1.25 }}>{d.name}</strong>
                <p className="muted" style={{ margin: '.15rem 0 0', fontSize: 'var(--type-caption)' }}>
                  {hq ? `HQ ${hq} · ` : ''}{d.lat.toFixed(2)}°N, {d.lon.toFixed(2)}°E
                  {munisLoading
                    ? ' · loading palikas…'
                    : `${activeMunis.length > 0 ? ` · ${activeMunis.length} palikas` : ''}${activeParks.length > 0 ? ` · ${activeParks.length} protected` : ''}`}
                </p>
              </div>
              <button onClick={() => { skipNextRegionFit.current = true; setDistrict(null); setDistrictQuiet(false) }} aria-label={mapT("Close district")}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-tertiary hover:bg-sunken">
                <X size={15} />
              </button>
            </div>
            {/* Headline snapshot tiles: land area, people, literacy, postal code */}
            {(() => {
              const postal = districtPostalCode(d.name)
              const hasAny = facts && (facts.areaSqKm != null || facts.literacy != null || facts.population != null)
              if (!hasAny && !postal) return null
              const copied = postal != null && copiedPostal === postal
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '.38rem', marginTop: '.6rem' }}>
                  {facts?.areaSqKm != null && (
                    <div className="bg-sunken rounded-[9px]" style={{ padding: '.42rem .55rem' }} title={mapT("Land area, OCHA COD boundary")}>
                      <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700, display: 'block' }} className="text-tertiary">{mapT("Area")}</span>
                      <strong style={{ fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums', display: 'block', marginTop: 1 }}>{facts.areaSqKm.toLocaleString('en-US')} <span style={{ fontSize: 'var(--type-caption)', fontWeight: 600 }} className="text-tertiary">km²</span></strong>
                    </div>
                  )}
                  {facts?.population != null && (
                    <div className="bg-sunken rounded-[9px]" style={{ padding: '.42rem .55rem' }} title={`${facts.population.toLocaleString('en-US')} people${facts.censusYear ? `, Census ${facts.censusYear}` : ''}`}>
                      <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700, display: 'block' }} className="text-tertiary">{mapT("Pop.")}</span>
                      <strong style={{ fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums', display: 'block', marginTop: 1 }}>{formatNum(facts.population)}</strong>
                    </div>
                  )}
                  {facts?.literacy != null && (
                    <div className="bg-sunken rounded-[9px]" style={{ padding: '.42rem .55rem' }} title={`Literate share of the 5+ population${facts.censusYear ? `, Census ${facts.censusYear}` : ''}`}>
                      <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700, display: 'block' }} className="text-tertiary">{mapT("Literacy")}</span>
                      <strong style={{ fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums', display: 'block', marginTop: 1 }}>{facts.literacy.toFixed(0)}%</strong>
                    </div>
                  )}
                  {postal && (
                    <button
                      type="button"
                      onClick={() => copyPostalCode(postal)}
                      title={`Click to copy ${d.name} legacy postal code`}
                      className="bg-sunken rounded-[9px]"
                      style={{ padding: '.42rem .55rem', border: 0, cursor: 'pointer', textAlign: 'left', width: '100%' }}
                    >
                      <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }} className="text-tertiary">
                        <span>{copied ? mapT("Copied") : mapT("Legacy postal")}</span>
                        {copied ? <Check size={10} style={{ color: 'var(--accent)' }} aria-hidden /> : <Copy size={10} aria-hidden />}
                      </span>
                      <strong style={{ fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums', display: 'block', marginTop: 1, color: copied ? 'var(--accent)' : 'var(--text)' }}>{postal}</strong>
                    </button>
                  )}
                </div>
              )
            })()}
            {/* Secondary layer counts — balanced row, only when something is in scope */}
            {Boolean(nProj || nHydro || nQuake || nInc) && (
              <div style={{ display: 'flex', justifyContent: 'space-around', gap: '.4rem', marginTop: '.45rem', padding: '.38rem .5rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
                {nProj > 0 && <div style={{ textAlign: 'center', minWidth: 0 }} title={`Projects: ${nProj}`}><strong style={{ color: '#0d7c5f', fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums' }}>{nProj}</strong><span style={{ display: 'block', marginTop: 1, fontSize: 'var(--type-micro)', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("projects")}</span></div>}
                {nHydro > 0 && <div style={{ textAlign: 'center', minWidth: 0 }} title={`Hydro plants: ${nHydro}`}><strong style={{ color: '#16a34a', fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums' }}>{nHydro}</strong><span style={{ display: 'block', marginTop: 1, fontSize: 'var(--type-micro)', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("hydro")}</span></div>}
                {nQuake > 0 && <div style={{ textAlign: 'center', minWidth: 0 }} title={`Quakes: ${nQuake}`}><strong style={{ color: '#f59e0b', fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums' }}>{nQuake}</strong><span style={{ display: 'block', marginTop: 1, fontSize: 'var(--type-micro)', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("quakes")}</span></div>}
                {nInc > 0 && <div style={{ textAlign: 'center', minWidth: 0 }} title={`Incidents: ${nInc}`}><strong style={{ color: '#7c3aed', fontSize: 'var(--type-support)', fontVariantNumeric: 'tabular-nums' }}>{nInc}</strong><span style={{ display: 'block', marginTop: 1, fontSize: 'var(--type-micro)', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{mapT("incidents")}</span></div>}
              </div>
            )}
            {(() => {
              const prof = districtId != null ? profiles[districtId] : undefined
              const risk = districtId != null ? quakeRisk[districtId] : undefined
              // Headline totals are the official NSO district figures; the BIPAD
              // palika sum (prof) excludes the institutional population.
              const dfacts = districtFacts(d.name)
              const key = `district:${d.name}`
              const open = censusOpenFor === key
              const peak = prof ? Math.max(1, ...prof.ageBands.map(b => Math.max(b.male, b.female))) : 1
              const vuln = districtId != null ? vulnProfiles[districtId] : undefined
              // Headline ratios read straight off the pyramid bands: who works,
              // who is minded, and the sex balance. No extra request.
              const ageLine = (() => {
                if (!prof || !prof.ageBands.length) return null
                const starts = prof.ageBands.map(b => parseInt(b.band, 10))
                const total = prof.ageBands.reduce((s, b) => s + b.male + b.female, 0)
                const inRange = (lo: number, hi: number) => prof.ageBands.reduce((s, b, i) => (starts[i] >= lo && starts[i] < hi ? s + b.male + b.female : s), 0)
                const child = inRange(0, 15)
                const working = inRange(15, 65)
                const elderly = inRange(65, 999)
                if (!total || !working) return null
                const pct = (n: number) => `${Math.round((n / total) * 100)}%`
                const sexRatio = prof.male > 0 ? Math.round((prof.female / prof.male) * 100) : null
                return `${sexRatio != null ? `Sex ratio ${sexRatio} women per 100 men · ` : ''}Working-age (15–64) ${pct(working)} · Children (0–14) ${pct(child)} · 65+ ${pct(elderly)} · Dependency ${Math.round(((child + elderly) / working) * 100)} per 100 working-age`
              })()
              // The toggle always shows; the profile fetch only fires once the
              // fold is opened (or the inspector), so a plain district click
              // spends no calls. "Loading…" appears only inside the open fold,
              // while that fetch is in flight — never on the plain card.
              return (
                <>
                  <button
                    onClick={() => setCensusOpenFor(open ? null : key)}
                    aria-expanded={open}
                    style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginTop: '.8rem', padding: '.45rem .1rem', border: 0, borderTop: '1px solid var(--border-light)', background: 'transparent', cursor: 'pointer', fontSize: 'var(--type-caption)', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}
                  >
                    <span>{mapT("Census profile")}{prof?.censusYear ? ` · ${prof.censusYear}` : ''}</span>
                    <span>{open ? '▲' : '▼'}</span>
                  </button>
                  {open && (prof === undefined
                    ? <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.35rem 0 0' }}>{mapT("Loading district profile…")}</p>
                    : (prof == null && !risk
                      ? <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.35rem 0 0' }}>{mapT("No NDRRMA profile matched this district.")}</p>
                      : (
                    <div style={{ marginTop: '.5rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem' }}>
                        {[
                          ['Population', dfacts?.population != null ? dfacts.population.toLocaleString('en-US') : 'N/A', '#2563eb'],
                          ['Households', dfacts?.households != null ? dfacts.households.toLocaleString('en-US') : 'N/A', '#0891b2'],
                          ['Literate · 5+', dfacts?.literacy != null ? `${dfacts.literacy.toFixed(0)}%` : 'N/A', '#16a34a'],
                          ['Seismic risk', risk ? `${risk.riskScore.toFixed(1)} · #${risk.rank}` : 'N/A', '#dc2626'],
                        ].map(([label, val, c]) => (
                          <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                            <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                            <strong style={{ display: 'block', fontSize: 'var(--type-copy)', marginTop: '.05rem', color: c as string, fontVariantNumeric: 'tabular-nums' }}>{val}</strong>
                          </div>
                        ))}
                      </div>
                      {prof && prof.ageBands.length > 0 && (
                        <div style={{ marginTop: '.6rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--type-micro)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                            <span>{mapT("‹ Male")}</span><span>{mapT("Age band")}</span><span>{mapT("Female ›")}</span>
                          </div>
                          <div style={{ marginTop: '.25rem', display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {prof.ageBands.map(b => (
                              <div key={b.band} style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontSize: 'var(--type-micro)' }}>
                                <span style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                                  <span style={{ width: `${(b.male / peak) * 100}%`, height: 6, background: '#2563eb', borderRadius: '3px 0 0 3px', minWidth: b.male > 0 ? 1 : 0 }} />
                                </span>
                                <span className="text-tertiary" style={{ width: 34, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{b.band}</span>
                                <span style={{ flex: 1 }}>
                                  <span style={{ width: `${(b.female / peak) * 100}%`, height: 6, display: 'block', background: '#db2777', borderRadius: '0 3px 3px 0', minWidth: b.female > 0 ? 1 : 0 }} />
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {ageLine && (
                        <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.55rem 0 0', lineHeight: 1.5 }}>{ageLine}</p>
                      )}
                      {vuln === undefined && prof && (
                        <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.6rem 0 0' }}>{mapT("Loading Census 2021 HDI and amenities…")}</p>
                      )}
                      {vuln && (
                        <div style={{ marginTop: '.7rem' }}>
                          <div style={{ fontSize: 'var(--type-micro)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                            {mapT("More from Census")} {vuln.censusYear} · BIPAD
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem', marginTop: '.3rem' }}>
                            {[
                              ['HDI (prov.)', vuln.hdi != null ? vuln.hdi.toFixed(3) : 'N/A', '#0d7c5f'],
                              ['Life exp. (prov.)', vuln.lifeExpectancy != null ? `${vuln.lifeExpectancy.toFixed(1)} yrs` : 'N/A', '#2563eb'],
                              ['Income per person (prov.)', vuln.percapita != null ? formatNpr(Math.round(vuln.percapita)) : 'N/A', '#b45309'],
                              ['Internet households', vuln.internetPct != null ? `${Math.round(vuln.internetPct)}%` : 'N/A', '#0891b2'],
                              ['Tap water', vuln.tapWaterPct != null ? `${Math.round(vuln.tapWaterPct)}%` : 'N/A', '#0284c7'],
                              ['Flush toilet', vuln.flushToiletPct != null ? `${Math.round(vuln.flushToiletPct)}%` : 'N/A', '#059669'],
                            ].map(([label, val, c]) => (
                              <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                                <span style={{ fontSize: 'var(--type-micro)', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                                <strong style={{ display: 'block', fontSize: 'var(--type-copy)', marginTop: '.05rem', color: c as string }}>{val}</strong>
                              </div>
                            ))}
                          </div>
                          <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.45rem 0 0' }}>
                            HDI, life expectancy and income are province-level values (NHDR 2020, 2019 figures) repeated on BIPAD&apos;s palika rows, not district measurements. Amenity shares are district aggregates of {vuln.units} {mapT("palika rows, computed here. Income is per person per year.")}
                          </p>
                        </div>
                      )}
                      <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.55rem 0 0' }}>
                        Headline figures are the official NSO district totals. The age pyramid sums {prof ? `${prof.units} palika rows and excludes the institutional population  ` : ''}
                        {mapT("Seismic risk score is NDRRMA&apos;s own per-district ranking.")}
                      </p>
                    </div>
                      )))}
                </>
              )
            })()}
            {districtSlugOf(d.name) && (
              <Link
                href={`/districts/${districtSlugOf(d.name)}`}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '.7rem', padding: '.5rem .7rem', borderRadius: 9, background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 'var(--type-label)', fontWeight: 800, textDecoration: 'none' }}
              >
                {mapT("Open district page")} <span aria-hidden>→</span>
              </Link>
            )}
            <p className="muted" style={{ fontSize: 'var(--type-caption)', margin: '.6rem 0 0' }}>{mapT("Projects in scope are listed in the right panel.")}</p>
          </div>
        )
      })()}

      {/* Bottom-left: Legend + Scale Bar */}
      <div className="atlas-bottom-left">
        <div className="atlas-legend-dock">
          <AtlasOverview />
          <button type="button" className="legend-header" aria-expanded={isLegendExpanded} onClick={() => setIsLegendExpanded(v => !v)}>
            <span className="text-xs font-semibold text-text-secondary">{mapT("Legend")}</span>
            <span style={{ fontSize: 'var(--type-caption)', color: 'var(--text-tertiary)' }}>{isLegendExpanded ? '▲' : '▼'}</span>
          </button>
          {isLegendExpanded && (
            <div className="legend-items">
              {([
                { key: 'projects', color: '#0d7c5f', label: 'Projects' },
                { key: 'hydro', color: '#16a34a', label: 'Hydropower' },
                { key: 'rain', color: '#0ea5e9', label: 'Rain 24 h' },
                { key: 'pm25', color: '#7e22ce', label: 'Air PM2.5' },
                { key: 'rivers', color: '#dc2626', label: 'River Level' },
                { key: 'quakes', color: '#f59e0b', label: 'Earthquake' },
                { key: 'quakesPast', color: '#b45309', label: 'Historic EQ' },
                { key: 'incidents', color: '#7c3aed', label: 'Incidents' },
                { key: 'weather', color: '#2563eb', label: 'Weather Stn' },
                { key: 'roads', color: '#b45309', label: 'Roads' },
                { key: 'parks', color: '#14532d', label: 'Protected Areas' },
              ] as { key: keyof Layers; color: string; label: string }[]).map(({ key, color, label }, i) => (
                <button key={`${key}-${i}`} onClick={() => toggle(key)} className="atlas-legend-dot"
                  style={{ opacity: layers[key] ? 1 : 0.45, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: 'var(--type-caption)' }}
                  title={`${label} - click to ${layers[key] ? 'hide' : 'show'}`}>
                  <span style={{ width: key === 'rain' || key === 'pm25' ? 22 : 8, height: 8, borderRadius: key === 'roads' ? 2 : key === 'rain' ? 99 : '50%', background: key === 'rain' ? RAIN_HEAT_GRADIENT : key === 'pm25' ? PM25_HEAT_GRADIENT : color, flexShrink: 0 }} />
                  {label}
                </button>
              ))}
              {layers.hydro && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1, paddingLeft: '1.05rem', width: '100%' }}>
                  {(['operation', 'generation', 'survey'] as const).map(k => (
                    <button key={k} onClick={() => toggleHydroKind(k)} className="atlas-legend-dot"
                      aria-pressed={hydroKinds.includes(k)}
                      style={{ opacity: hydroKinds.includes(k) ? 1 : 0.45, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: 'var(--type-caption)', textAlign: 'left' }}
                      title={`${HYDRO_KIND_LABEL[k]} hydro, click to ${hydroKinds.includes(k) ? 'hide' : 'show'}`}>
                      <span style={{ width: 7, height: 7, borderRadius: 2, background: HYDRO_KIND_COLOR[k], flexShrink: 0 }} />
                      {HYDRO_KIND_LABEL[k]}
                    </button>
                  ))}
                </div>
              )}
              {layers.roads && (
                <span className="atlas-hq-legend-item" style={{ gap: 6 }} title={mapT("Department of Roads blockage events carried by BIPAD. Only closed and partially open roads are drawn; reopened events are left off.")}>
                  <span style={{ display: 'inline-flex', gap: 3 }}>
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: '#dc2626' }} />
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: '#f59e0b' }} />
                  </span>
                  {counts.roadClosed} {mapT("closed ·")} {counts.roadPartial} {mapT("partial")}
                </span>
              )}
              {[
                { level: 'country', label: 'National capital' },
                { level: 'province', label: 'Province capital' },
                { level: 'district', label: 'District HQ locality' },
              ].map(({ level, label }) => (
                <span key={level} className="atlas-hq-legend-item">
                  <span className={`atlas-hq-legend-dot atlas-hq-${level}`} />{label}
                </span>
              ))}
            </div>
          )}
          {/* Scale bar — always visible at bottom of legend */}
          {(() => {
            const metersPerPx = 156543.03392 * Math.cos(centerCoord.lat * Math.PI / 180) / Math.pow(2, zoomLevel)
            // Largest nice value that fits ~110px, so the bar never balloons zoomed far out.
            const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000].reverse()
              .find(n => n <= 110 * metersPerPx) ?? 1
            const widthPx = Math.max(24, Math.round(nice / metersPerPx))
            const scaleLabel = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`
            // Active heat wash scale on the same row as the distance scale
            // bar, with true current lo/hi and a direction hint.
            const wash = dataMetric && dataRange
              ? {
                  label: `${dataMetric.label}${dataFolder && dataFolder.years.length > 1 ? ` · ${dataFolder.fy ? 'FY ' : ''}${dataMetricYear}` : ''}`,
                  grad: dataGradient(dataMetric),
                  lo: dataMetric.format(dataRange.lo),
                  hi: dataMetric.format(dataRange.hi),
                  loName: dataRange.loName,
                  hiName: dataRange.hiName,
                  loKind: dataMetric.level === 'province' ? 'province' : 'data-district',
                  hint: dataMetric.polarity === 'good' ? mapT("higher is better") : dataMetric.polarity === 'bad' ? mapT("lower is better") : '',
                  title: 'Snapshot statistic shaded from the Data drawer. Click Min or Max to jump to that place.',
                }
              : layers.rain && rainHeat.length
                ? { label: 'Rain 24 h', grad: RAIN_HEAT_GRADIENT, lo: '0 mm', hi: `${Math.max(...rainHeat.map(g => g.mm)).toFixed(1)} mm`, loName: undefined, hiName: undefined, loKind: undefined, hint: '', title: 'Rain-gauge heat field: daily accumulation, gauges reading in the last 48 h. Grey tick means dry.' }
                : layers.pm25 && pm25Heat.length
                  ? { label: 'Air PM2.5', grad: PM25_HEAT_GRADIENT, lo: `${Math.min(...pm25Heat.map(p => p.v)).toFixed(0)} µg/m³`, hi: `${Math.max(...pm25Heat.map(p => p.v)).toFixed(0)} µg/m³`, loName: undefined, hiName: undefined, loKind: undefined, hint: 'lower is better', title: 'CAMS model PM2.5 on its native ~0.4° grid. Regional picture only, valleys not resolved.' }
                  : null
            return (
              <div style={{ marginTop: '.5rem', paddingTop: '.45rem', borderTop: '1px solid var(--border-light)', display: 'flex', alignItems: 'flex-end', gap: '.8rem' }}>
                {wash && (
                  <div title={wash.title} style={{ flex: 1, minWidth: 'min(220px, 52vw)', display: 'grid', gap: 3 }}>
                    <span style={{ fontSize: 'var(--type-caption)', fontWeight: 800, color: 'var(--text)', letterSpacing: '.03em', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {wash.label}{wash.hint ? <span className="text-tertiary" style={{ fontWeight: 600 }}> · {wash.hint}</span> : null}
                    </span>
                    <div style={{ width: '100%', height: 6, borderRadius: 99, background: wash.grad }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, fontSize: 'var(--type-micro)', color: 'var(--text-secondary)', fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                      {wash.loName && wash.loKind ? (
                        <button type="button" className="atlas-scale-jump" onClick={() => selectAtlasFeature(wash.loKind, wash.loName)} title={`Jump to lowest: ${wash.loName} (${wash.lo})`}>
                          <span className="text-tertiary" style={{ fontWeight: 600 }}>{mapT("Min")} </span>{wash.lo}
                        </button>
                      ) : (
                        <span style={{ whiteSpace: 'nowrap' }}><span className="text-tertiary" style={{ fontWeight: 600 }}>{mapT("Min")} </span>{wash.lo}</span>
                      )}
                      {wash.hiName && wash.loKind ? (
                        <button type="button" className="atlas-scale-jump" style={{ textAlign: 'right' }} onClick={() => selectAtlasFeature(wash.loKind, wash.hiName)} title={`Jump to highest: ${wash.hiName} (${wash.hi})`}>
                          <span className="text-tertiary" style={{ fontWeight: 600 }}>{mapT("Max")} </span>{wash.hi}
                        </button>
                      ) : (
                        <span style={{ whiteSpace: 'nowrap', textAlign: 'right' }}><span className="text-tertiary" style={{ fontWeight: 600 }}>{mapT("Max")} </span>{wash.hi}</span>
                      )}
                    </div>
                  </div>
                )}
                <div style={{ display: 'grid', gap: 3, flexShrink: 0, marginLeft: wash ? undefined : 'auto' }}>
                  <span style={{ fontSize: 'var(--type-caption)', fontWeight: 800, color: 'var(--text)', letterSpacing: '.03em', lineHeight: 1 }}>{scaleLabel}</span>
                  <div
                    title={`Scale bar · ${scaleLabel}`}
                    style={{
                      width: widthPx,
                      height: 5,
                      border: '1px solid var(--text-tertiary)',
                      borderRadius: 2,
                      background: 'repeating-linear-gradient(90deg, var(--text) 0, var(--text) 25%, var(--bg-elevated) 25%, var(--bg-elevated) 50%)',
                    }}
                  />
                </div>
              </div>
            )
          })()}
        </div>
      </div>

      {/* Bottom Right Controls: Basemap Toggle + Zoom Stack + GPS */}
      <div className="atlas-bottom-controls">
        {/* Map title & coords badge */}
        <div className="atlas-title-badge">
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <strong style={{ fontSize: 'var(--type-label)', color: 'var(--text)', lineHeight: 1.2 }}>Nepal, plotted.</strong>
            <span style={{ fontSize: 'var(--type-micro)', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#16a34a', flexShrink: 0 }} />
              {centerCoord.lat.toFixed(3)}°N · {centerCoord.lng.toFixed(3)}°E
            </span>
          </div>
        </div>

        {/* Basemap toggle + Zoom row */}
        <div className="atlas-navigation-row">
          <div className="relative">
            <button className="atlas-basemap-trigger" type="button" onClick={() => setIsBasemapMenuOpen(open => !open)} aria-expanded={isBasemapMenuOpen} aria-haspopup="dialog" aria-label={mapT("Basemap") + ": " + mapDisplay(BASEMAPS[basemap].name)}>
              <BasemapPreview kind={basemap} className="atlas-basemap-trigger-preview" />
              <span className="atlas-basemap-trigger-copy"><span>{mapT("Map style")}</span><strong>{mapDisplay(BASEMAPS[basemap].name)}</strong></span>
              <LayersIcon size={15} aria-hidden="true" />
            </button>
            {isBasemapMenuOpen && <div className="atlas-basemap-menu" role="dialog" aria-label={mapT("Choose map style")}>
              <div className="atlas-basemap-menu-heading"><span>{mapT("Map style")}</span><button type="button" onClick={() => setIsBasemapMenuOpen(false)} aria-label={mapT("Close map style menu")}><X size={15} /></button></div>
              <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[7px]">{BASEMAP_KEYS.map(key => <button key={key} type="button" className={`atlas-basemap-option${basemap === key ? ' is-selected' : ''}`} aria-pressed={basemap === key} onClick={() => { setBasemap(key); if (key !== 'satellite') { setHistoryYear(null); setHistoryOpen(false) }; setIsBasemapMenuOpen(false) }}>
                <BasemapPreview kind={key} />
                <span>{mapDisplay(BASEMAPS[key].name)}</span>
                {basemap === key && <Check size={14} aria-hidden="true" />}
              </button>)}</div>
            </div>}
          </div>

          {/* Zoom stack + GPS button */}
          <div className="atlas-zoom-pill">
            <button onClick={() => { autoZoomPending.current = true; window.setTimeout(() => { autoZoomPending.current = false }, 1500); mapInstance?.zoomIn(); map3dRef.current?.zoomIn() }} className="atlas-zoom-btn" title={mapT("Zoom In (+)")} aria-label={mapT("Zoom in")}><Plus size={16} /></button>
            <div className="atlas-zoom-badge">Z{zoomLevel}</div>
            <button onClick={() => { autoZoomPending.current = true; window.setTimeout(() => { autoZoomPending.current = false }, 1500); mapInstance?.zoomOut(); map3dRef.current?.zoomOut() }} className="atlas-zoom-btn" title={mapT("Zoom Out (−)")} aria-label={mapT("Zoom out")}><Minus size={16} /></button>
            <button onClick={() => { selectProvince(null); mapInstance?.flyToBounds(NEPAL_BBOX, { padding: [40, 40], duration: 0.8 }); map3dRef.current?.fitBounds([[80.2, 26.2], [88.3, 30.4]], { padding: 40, duration: 800 }) }} className="atlas-zoom-btn atlas-desktop-action" title={mapT("Reset view")} aria-label={mapT("Fit Nepal")} style={{ borderTop: '1px solid var(--border-light)' }}><RotateCcw size={14} /></button>
            <button
              onClick={locateMe}
              className={`atlas-zoom-btn${gpsPosition ? ' gps-active' : ''}`}
              title={gpsLoading ? 'Locating…' : gpsPosition ? 'Clear location' : 'Show my location'}
              aria-label={mapT("My location")}
              style={{ borderTop: '1px solid var(--border-light)', color: gpsLoading ? '#d97706' : gpsPosition ? '#2563eb' : 'var(--text)' }}
            >
              {gpsLoading ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.9s linear infinite' }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
              ) : (
                <Navigation size={14} style={{ color: gpsPosition ? '#2563eb' : 'var(--text)' }} />
              )}
            </button>
            <button type="button" onClick={copyMapLink} className="atlas-zoom-btn atlas-desktop-action border-t! border-border-light!" title={mapT("Copy link to this map view")} aria-label={mapT("Copy map link")}>
              <Link2 size={15} />
            </button>
          </div>

        </div>

        <div role="status" className={mapLinkStatus ? 'atlas-float pointer-events-none! absolute right-0 top-0 -translate-y-[calc(100%+8px)] whitespace-nowrap px-2.5 py-1.5 text-xs' : 'sr-only'}>
          {mapLinkStatus}
        </div>

        {/* GPS error snackbar */}
        {gpsError && (
          <div
            style={{
              background: 'rgba(220,38,38,.95)',
              color: '#fff',
              borderRadius: 10,
              padding: '.45rem .7rem',
              fontSize: 'var(--type-caption)',
              fontWeight: 600,
              maxWidth: 230,
              lineHeight: 1.4,
              boxShadow: '0 4px 12px rgba(220,38,38,.3)',
              animation: 'inspectorIn .22s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <span style={{ flexShrink: 0 }}>📍</span>
              <span>{gpsError}</span>
              <button onClick={() => setGpsError(null)} style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', fontWeight: 800, marginLeft: 4, flexShrink: 0 }}>✕</button>
            </div>
          </div>
        )}

        {/* GPS active indicator */}
        {gpsPosition && !gpsError && (
          <div
            style={{
              background: 'rgba(37,99,235,.92)',
              backdropFilter: 'blur(10px)',
              color: '#fff',
              borderRadius: 10,
              padding: '.4rem .7rem',
              fontSize: 'var(--type-caption)',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 3px 12px rgba(37,99,235,.35)',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', animation: 'gpsPulse 1.8s ease-out infinite' }} />
            <span>
              {gpsPosition.lat.toFixed(4)}°N, {gpsPosition.lng.toFixed(4)}°E
              <span style={{ opacity: .75, marginLeft: 4 }}>±{Math.round(gpsPosition.accuracy)}m</span>
            </span>
            <button onClick={() => { setGpsPosition(null); setGpsError(null) }} style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', opacity: .75, fontWeight: 700, marginLeft: 2, padding: 0 }}>✕</button>
          </div>
        )}
      </div>

      {/* Measure controls: side panel (right) while measuring */}
      {measureActive && (
        <section className="atlas-measure-panel" aria-label={mapT("Measure tools")}>
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1">
              <span className="inline-flex items-center gap-[6px] text-type-label font-extrabold text-text"><Ruler size={14} /> {mapT("Measure")}</span>
              <button type="button" className="atlas-measure-panel-close" title={mapT("Measurement information")} aria-label={mapT("Measurement information")} aria-expanded={measureInfoOpen} aria-controls="atlas-measure-method" onClick={() => setMeasureInfoOpen(open => !open)}><Info size={14} /></button>
            </div>
            <div className="inline-flex items-center gap-[2px]">
              {measureExportable && (
                <div ref={exportMenuRef} className="relative">
                  <button ref={exportTriggerRef} type="button" onClick={() => { if (!exportBusy) setExportMenuOpen(open => !open) }} className="atlas-measure-panel-close" title={mapT("Export area")} aria-label={mapT("Export area")} aria-expanded={exportMenuOpen} aria-disabled={exportBusy} aria-controls={exportMenuOpen ? 'atlas-measure-export-options' : undefined}><Download size={13} /></button>
                  {exportMenuOpen && !exportBusy && (
                    <div id="atlas-measure-export-options" className="atlas-measure-export-menu" role="group" aria-label={mapT("Export formats")}>
                      <button type="button" onClick={() => void exportCurrentArea('geojson')}>{measureClosed ? mapT("GeoJSON polygon") : mapT("GeoJSON line")}</button>
                      <button type="button" onClick={() => void exportCurrentArea('report')}>{mapT("Measurement and elevation (JSON)")}</button>
                      <button type="button" disabled={engine === 'leaflet'} title={engine === 'leaflet' ? mapT("PNG export requires MapLibre") : undefined} onClick={() => void exportCurrentArea('image')}>{measureClosed ? mapT("Area map (PNG)") : mapT("Line map (PNG)")}{engine === 'leaflet' ? mapT(" (requires WebGL2)") : ''}</button>
                    </div>
                  )}
                </div>
              )}
              <button type="button" onClick={stopMeasure} className="atlas-measure-panel-close" title={mapT("Stop measuring (Esc)")} aria-label={mapT("Stop measuring")}><X size={14} /></button>
            </div>
          </div>
          <div className="flex items-center gap-[5px] mt-[.5rem] text-type-micro font-extrabold tracking-[.06em] uppercase text-text-tertiary">
            <span className={`atlas-measure-kind-dot${shapeClosed ? ' is-area' : ''}`} aria-hidden />
            {measureMode === 'closed'
              ? mapT("Enclosed area")
              : shapeClosed
                ? mapT("Click to close this area")
                : measureDone
                  ? mapT("Open path · finished")
                  : measurePoints.length ? mapT("Open path") : mapT("Distance or area")}
          </div>
          {selectedSavedArea && (
            <div className="atlas-measure-saved-head" role="status">
              <strong>{selectedSavedArea.name}</strong>
              <span className="shrink-0 text-xs text-text-secondary">{mapT("Saved")}</span>
            </div>
          )}
          <div className="flex items-start gap-1.5">
            <div className="atlas-measure-panel-readout min-w-0" aria-live="polite">
              {shapeClosed
                ? (measurePoints.length >= 3 ? localizeDigits(formatAreaIn(areaUnit, measureAreaM2), locale) : localizeDigits('0 m²', locale))
                : (measurePoints.length === 0 ? mapT("Click the map to start") : localizeDigits(fmtDistance(measureDistance), locale))}
            </div>
            {measurePoints.length >= 2 && (
              <button type="button" onClick={copyMeasure} className={`atlas-measure-panel-close shrink-0${measureCopied ? ' is-copied' : ''}`} title={measureCopied ? mapT("Copied") : mapT("Copy measurement summary")} aria-label={measureCopied ? mapT("Measurement summary copied") : mapT("Copy measurement summary")}>
                {measureCopied ? <Check size={13} /> : <Copy size={13} />}
              </button>
            )}
          </div>
          {measureInfoOpen && <div id="atlas-measure-method" className="mt-1 rounded-lg border border-border-light bg-sunken px-2 py-1.5 text-xs leading-relaxed text-text-secondary" role="region" aria-label={mapT("Measurement method")}>{mapT("Distances and areas use WGS84 horizontal geodesic measurements. Elevation is estimated separately from the terrain data; it is not included in surface-distance or area calculations.")}</div>}
          {shapeClosed && measurePoints.length >= 3 && <div className="atlas-measure-panel-sub">{mapDisplay(AREA_UNITS.find(unit => unit.key === areaUnit)?.name ?? areaUnit)}</div>}
          {shapeClosed && measurePoints.length >= 3 && (
            <div className="atlas-measure-panel-sub">{mapT("Boundary")} {localizeDigits(fmtDistance(measurePerimeter), locale)}</div>
          )}
          {measureExportable && exportBusy && <div className="atlas-measure-panel-sub" role="status">{mapT("Preparing download…")}</div>}
          {measureExportable && exportError?.points === measurePoints && <div className="atlas-measure-panel-hint" role="alert">{mapDisplay(exportError.message)}</div>}
          {!shapeClosed && measurePoints.length > 0 && (
            <div className="atlas-measure-panel-sub">{locale === 'ne' ? localizeDigits(measurePoints.length, locale) + ' बिन्दु राखिए' : measurePoints.length + ' point' + (measurePoints.length === 1 ? '' : 's') + ' placed'}</div>
          )}
          <div className={`atlas-measure-panel-hint${measureDone || shapeClosed ? ' is-idle' : ''}`}>
            {measureMode === 'closed'
              ? mapT("Closed. Undo reopens the shape, Clear starts again.")
              : shapeClosed
                ? mapT("Click the first point to close the loop into an area.")
                : measureDone
                  ? mapT("Finished. Save the line, undo to edit it, or clear to start again.")
                  : measurePoints.length === 0
                    ? mapT("Place points to measure a line or area.")
                    : measurePoints.length < 3
                      ? mapT("Double-click or press Enter to finish a line.")
                      : mapT("Click the first point to close the area. Double-click or press Enter to finish a line.")}
          </div>
          {measurePoints.length === 0 && savedMeasureAreas.length > 0 && (
            <section className="mt-3 border-t border-border-light pt-2" aria-label={mapT("Recently saved measurements")}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-text">{mapT("Saved measurements")}</h3>
                <button type="button" className="text-xs font-semibold text-accent hover:underline" onClick={openSavedAreaLibrary}>{mapT("View all")}</button>
              </div>
              <ul className="mt-1 grid gap-1">
                {[...savedMeasureAreas].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map(area => (
                  <li key={area.id}>
                    <button type="button" className="flex min-h-9 w-full items-center gap-2 rounded-lg border border-border-light px-2 text-left text-xs hover:bg-sunken" onClick={() => openSavedMeasureArea(area)}>
                      <MapPin size={13} className="shrink-0 text-accent" aria-hidden />
                      <span className="min-w-0 flex-1 truncate font-semibold" title={area.name}>{area.name}</span>
                      <span className="shrink-0 text-text-secondary">{area.kind === 'line' ? fmtDistance(area.perimeterM) : formatAreaIn(area.unit as AreaUnitKey, area.areaM2)}</span>
                      <ChevronRight size={13} className="shrink-0 text-text-secondary" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {measureError && <div className="atlas-measure-panel-hint" role="alert">{mapDisplay(measureError)}</div>}
          {shapeClosed && measurePoints.length >= 3 && (
            <>
              <div className="atlas-measure-units" role="group" aria-label={mapT("Area unit")}>
                {AREA_UNITS.map(u => (
                  <button key={u.key} type="button" aria-pressed={areaUnit === u.key} className={areaUnit === u.key ? 'is-on' : ''} onClick={() => setAreaUnit(u.key)} title={mapDisplay(u.name)}>{mapDisplay(u.chip)}</button>
                ))}
              </div>
              <div className="atlas-measure-conv" aria-label={mapT("Area in other units")}>
                <div><span>{mapT("Metric")}</span><b>{metricAreaLine(measureAreaM2)}</b></div>
                <div><span>{mapT("Imperial")}</span><b>{imperialAreaLine(measureAreaM2)}</b></div>
                <div><span>{mapT("Hills")}</span><b>{formatAreaIn('ropani', measureAreaM2)}</b></div>
                <div><span>{mapT("Terai")}</span><b>{formatAreaIn('bigha', measureAreaM2)}</b></div>
              </div>
            </>
          )}
          {elevation && (!shapeClosed || measureClosed) && (
            <div className="mt-[.55rem] pt-[.5rem] [border-top:1px_dashed_var(--border-light)]">
              <div className="atlas-measure-elev-head">
                <span><Mountain size={12} /> {measureClosed ? mapT("Boundary elevation") : mapT("Elevation")}</span>
                {partialElevation && <em>{mapT("partial data")}</em>}
              </div>
              {!partialElevation && <ElevationSpark profile={elevation} />}
              <div className="atlas-measure-elev-stats">
                {(measureClosed || partialElevation) ? (
                  <>
                    <span>{mapT("Min")} <b>{fmtElevation(elevation.minM)}</b></span>
                    <span>{mapT("Max")} <b>{fmtElevation(elevation.maxM)}</b></span>
                    <span>{mapT("Avg")} <b>{fmtElevation(elevation.avgM)}</b></span>
                  </>
                ) : (
                  <>
                    <span>{mapT("Start")} <b>{fmtElevation(elevation.startM)}</b></span>
                    <span>{mapT("End")} <b>{fmtElevation(elevation.endM)}</b></span>
                    <span>{mapT("Ascent")} <b>+{fmtElevation(elevation.gainM)}</b></span>
                    <span>{mapT("Descent")} <b>-{fmtElevation(elevation.lossM)}</b></span>
                  </>
                )}
              </div>
            </div>
          )}
          {elevationLoading && !elevation && <div className="atlas-measure-elev-note"><Mountain size={12} /> {mapT("Reading elevation…")}</div>}
          {matchingProfile && !matchingProfile.available && <div className="atlas-measure-elev-note"><Mountain size={12} /> {mapT("Elevation unavailable")}</div>}
          {measurePoints.length > 0 && (
            <div className="flex flex-wrap gap-[6px] mt-[.6rem]">
              <button type="button" onClick={undoMeasurePoint} className="atlas-measure-action" title={measureClosed ? mapT("Reopen area (Ctrl+Z)") : mapT("Undo last point (Ctrl+Z)")}><Undo2 size={13} /> {mapT("Undo")}</button>
              <button type="button" onClick={clearMeasure} className="atlas-measure-action" title={mapT("Clear all points")}><Eraser size={13} /> {mapT("Clear")}</button>
              {!measureClosed && !measureDone && measurePoints.length >= 2 && (
                <button type="button" onClick={finishMeasure} className="atlas-measure-action"><Check size={13} /> {mapT("Done")}</button>
              )}

              {measureExportable && !selectedSavedArea && (
                <button ref={areaActionRef} type="button" className="atlas-measure-action is-save" title={mapT("Save measurement")} aria-label={mapT("Save measurement")}
                  onClick={() => {
                    if (!measureClosed) finishMeasure()
                    setMeasureSaveError(false)
                    setMeasureAreaName(`Measured ${measureClosed ? 'area' : 'line'} ${savedMeasureAreas.length + 1}`)
                    setSaveAreaDialogOpen(true)
                  }}>
                  <Save size={13} /> {mapT("Save")}
                </button>
              )}
              {measureExportable && selectedSavedArea && (
                <button
                  ref={areaActionRef}
                  type="button"
                  className="atlas-measure-action is-danger"
                  aria-label={`Delete ${selectedSavedArea.name}`}
                  aria-expanded={confirmDeleteAreaId === selectedSavedArea.id && !savedAreaLibraryOpen}
                  onClick={() => requestAreaDeletion(selectedSavedArea.id)}
                >
                  <Trash2 size={13} /> {mapT("Delete")}
                </button>
              )}
            </div>
          )}
          {!savedAreaLibraryOpen && selectedSavedArea && selectedSavedArea.id === confirmDeleteAreaId && (
            <div className="mt-2">
              {renderDeleteConfirmation(selectedSavedArea)}
              {collectionError && <div className="atlas-measure-save-status is-error mt-1" role="alert">{mapDisplay(collectionError)}</div>}
            </div>
          )}
        </section>
      )}

      {pointInspect && !coordinatePoint && <div role="status" className="pointer-events-none fixed bottom-16 left-1/2 z-[670] -translate-x-1/2 rounded-full border border-border-light bg-elevated px-3 py-2 text-xs font-semibold text-text shadow-[var(--shadow-lg)]">{mapT("Click anywhere on the map to inspect its coordinates")}</div>}
      {coordinateDetails && <CoordinateCard point={coordinateDetails} name={coordinateName} onNameChange={setCoordinateName} onSave={saveCoordinate} onShare={shareCoordinate} onClose={closeCoordinate} onOpenCollection={openSavedAreaLibrary} saved={Boolean(selectedPointId)} status={coordinateStatus} error={coordinateError} loading={coordinateLoading} />}
      {savedAreaLibraryOpen && (
        <SavedAreaLibrary
          areas={savedMeasureAreas} visibleAreas={visibleSavedAreas}
          points={savedPoints} selectedPointId={selectedPointId}
          onOpenPoint={point => { setSavedAreaLibraryOpen(false); openCoordinate(point, point, COORDINATE_SEARCH_ZOOM) }} onRenamePoint={renameCoordinate} onDeletePoint={deleteCoordinate} onBulkDelete={bulkDeleteCollection}
          search={savedAreaSearch} searchRef={savedAreaSearchRef} sort={savedAreaSort}
          selectedId={selectedSavedAreaId} editingId={editingSavedAreaId} editingName={editingSavedAreaName}
          deletingId={confirmDeleteAreaId} error={collectionError}
          onClose={() => setSavedAreaLibraryOpen(false)}
          onSearch={setSavedAreaSearch} onClearSearch={clearSavedAreaSearch} onSort={setSavedAreaSort}
          onOpen={area => { closeCoordinate(); openSavedMeasureArea(area); setSavedAreaLibraryOpen(false) }}
          onStartRename={area => { setCollectionError(''); setEditingSavedAreaId(area.id); setEditingSavedAreaName(area.name) }}
          onRenameChange={setEditingSavedAreaName} onSaveRename={saveRenamedMeasureArea}
          onCancelRename={() => { setEditingSavedAreaId(null); setCollectionError('') }}
          onRequestDelete={requestAreaDeletion} renderDeleteConfirmation={renderDeleteConfirmation}
          formatDistance={fmtDistance}
          onExportArea={exportSavedArea} canExportAreaImage={engine === 'maplibre'}
        />
      )}

      {saveAreaDialogOpen && (
        <div className="atlas-saved-library-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSaveAreaDialogOpen(false) }}>
          <section className="atlas-saved-library atlas-save-area-dialog" role="dialog" aria-modal="true" aria-labelledby="atlas-save-area-title">
            <header className="atlas-saved-library-head">
              <div>
                <p className="eyebrow">{mapT("KEEP THIS MEASUREMENT")}</p>
                <h2 id="atlas-save-area-title">{t({ en: 'Save {kind}', ne: '{kind} सङ्ग्रह गर्नुहोस्' }, { kind: measureClosed ? locale === 'ne' ? mapT('Area') : 'area' : locale === 'ne' ? mapT('Line') : 'line' })}</h2>
                <p>{t({ en: 'Give this {kind} a name so you can find it later.', ne: 'यस {kind}लाई पछि भेट्न सजिलो हुने नाम दिनुहोस्।' }, { kind: measureClosed ? locale === 'ne' ? mapT('Area') : 'area' : locale === 'ne' ? mapT('Line') : 'line' })}</p>
              </div>
              <button type="button" className="atlas-saved-library-close" onClick={() => setSaveAreaDialogOpen(false)} aria-label={mapT("Close save area dialog")}><X size={17} /></button>
            </header>
            <form className="atlas-save-area-form" onSubmit={event => { event.preventDefault(); saveMeasureArea() }}>
              <label htmlFor="atlas-measure-area-name">{measureClosed ? mapT("Area") : mapT("Line")} {mapT("name")}</label>
              <input
                id="atlas-measure-area-name"
                autoFocus
                value={measureAreaName}
                onChange={event => setMeasureAreaName(event.target.value)}
                placeholder={`Measured ${measureClosed ? 'area' : 'line'} ${savedMeasureAreas.length + 1}`}
                maxLength={80}
              />
              {measureSaveError && <span className="atlas-measure-save-status is-error" role="alert">{mapT("Browser storage is unavailable. Export this measurement to keep it.")}</span>}
              <div className="flex justify-end gap-[.45rem] mt-[.35rem]">
                <button type="button" className="atlas-measure-action" onClick={() => setSaveAreaDialogOpen(false)}>{mapT("Cancel")}</button>
                <button type="submit" className="atlas-measure-action is-save"><Save size={14} /> {t({ en: 'Save {kind}', ne: '{kind} सङ्ग्रह गर्नुहोस्' }, { kind: measureClosed ? locale === 'ne' ? mapT('Area') : 'area' : locale === 'ne' ? mapT('Line') : 'line' })}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Satellite history timeline: opens quiet on live imagery, switches only
          when dragged. Dots exist only for years with fresh imagery here, and
          a spot with no dotted year at all shows no timeline. */}
      {basemap === 'satellite' && historyOpen && (
        <div className="atlas-history-bar" role="group" aria-label={mapT("Satellite image year")}>
          <span className="inline-flex flex-col leading-tight shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-text"><Clock3 size={13} /> {mapT("History")}</span>
            <select value={historyArchive} onChange={e => selectHistoryArchive(e.target.value as 'wayback' | 'landsat')} aria-label={mapT("History archive")} title={mapT("Choose Wayback or earlier Landsat regional composites")} className="max-w-[115px] rounded border border-border-light bg-elevated px-1 py-0.5 text-type-caption font-semibold text-text">
              <option value="wayback">{mapT("Wayback 2014–26")}</option><option value="landsat">{mapT("Landsat 1988–2000")}</option>
            </select>
            <span className="text-type-micro text-text-tertiary" role="status" title={mapT("Dots indicate local changes between releases, not photo acquisition dates.")}>{historyArchive === 'landsat' ? mapT('Regional composite • ~30 m') : historyStatus === 'checking' ? mapT("Checking changes...") : historyStatus === 'partial' ? mapT("Some checks unavailable") : historyAvail?.length ? historyAvail.length + ' local changes' : mapT("No changes detected")}</span>
          </span>
          <button type="button" className="atlas-history-live" aria-label={mapT("Previous imagery year")} disabled={historySliderIndex <= 0} onClick={() => stepHistoryYear(-1)}><ChevronLeft size={13} /></button>
          <span className="atlas-history-end">{localizeDigits(activeHistoryYears[0], locale)}</span>
          <div className="atlas-history-track">
            <input
              type="range"
              min={0}
              max={activeHistoryYears.length - 1}
              step={1}
              value={historySliderIndex}
              aria-valuetext={String(historySliderYear)}
              onChange={e => setHistoryDraftYear(activeHistoryYears[Number(e.target.value)])}
              onPointerUp={() => { if (historyDraftYear != null) setHistoryYear(historyDraftYear) }}
              aria-label={mapT("Imagery year")}
            />
            <div className="absolute left-[9px] right-[9px] bottom-[-4px] h-[5px] pointer-events-none" aria-hidden="true">
              {(historyArchive === 'landsat' ? activeHistoryYears : historyAvail ?? []).map(year => {
                const p = activeHistoryYears.indexOf(year) / Math.max(1, activeHistoryYears.length - 1) * 100
                return <span key={year} className="absolute w-[5px] h-[5px] rounded-[50%] bg-[#92400e] [transform:translateX(-50%)]" style={{ left: `${p}%` }} />
              })}
            </div>
          </div>
          <span className="atlas-history-end">{activeHistoryYears[activeHistoryYears.length - 1]}</span>
          <button type="button" className="atlas-history-live" aria-label={mapT("Next imagery year")} disabled={historySliderIndex >= activeHistoryYears.length - 1} onClick={() => stepHistoryYear(1)}><ChevronRight size={13} /></button>
          <span className="flex flex-col items-center leading-[1.15] shrink-0">
            <span className="text-type-body font-extrabold text-text tabular-nums min-w-[4ch] text-center" aria-live="polite">{historySliderYear}</span>
            <span className="text-type-micro font-semibold text-text-tertiary whitespace-nowrap" title={historyArchive === 'landsat' ? LANDSAT_HISTORY_DESCRIPTION : 'Archive release date, not necessarily the photo capture date'}>{historyDraftYear != null && historyDraftYear !== historyYear ? 'Loading release...' : historyYear == null ? 'live imagery' : landsatYear != null ? 'annual composite' : WAYBACK_DATES[historyYear]}</span>
          </span>
          <button type="button" className="atlas-history-live" onClick={() => { setHistoryYear(null); setHistoryDraftYear(null); setHistoryArchive('wayback') }} title={mapT("Back to live satellite imagery")}>{mapT("Live")}</button>
        </div>
      )}

      {/* Docked panels: the covered ones park here until brought back */}
      {dockedPanels.length > 0 && panelDockTop != null && (
        <div className="atlas-panel-dock" role="group" aria-label={mapT("Other open panels")} style={{ top: panelDockTop }}>
          {dockedPanels.map(key => {
            const { icon, label } = panelChip(key)
            return (
              <button key={key} type="button" onClick={() => bringPanelToFront(key)}
                title={`Bring back: ${label}`}
                aria-label={`Show the ${label} panel again`}>
                {icon}
                <span>{mapDisplay(label)}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Attribution bar */}
      <div className="atlas-attribution" ref={attributionRef}>
        {engine === 'leaflet' && <strong title={mapT("Using a lightweight 2D map; 3D, heat shading and PNG export require WebGL2")}>{mapT("Leaflet compatibility mode ·")} </strong>}
        {basemap === 'satellite' && historyYear != null
          ? landsatYear != null ? <>{LANDSAT_HISTORY_ATTRIBUTION} {mapT("· annual composite")} {landsatYear}</> : <>Tiles © Esri, Maxar · World Imagery Wayback {historyYear}</>
          : CREDIT_JSX[basemap]}
        {mapMode === '3d' && basemap === 'nepal' && <> · {CREDIT_JSX.osm}</>}
        {mapMode === '3d' ? ' · Terrain: Mapzen / SRTM (USGS), AWS Open Data' : ''}
        {layers.roads && <> · Roads via <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>{basemap !== 'osm' && basemap !== 'terrain' && !(mapMode === '3d' && basemap === 'nepal') && <> · {CREDIT_JSX.osm}</>}</>}
        {' · Drishti v2 · BIPAD · DHM · USGS'}
      </div>

      {/* Slide-over Inspector: data maps first, open district profile below */}
      {isInspectorOpen && (() => {
        const href = district
          ? (districtSlugOf(district) ? `/districts/${districtSlugOf(district)}` : null)
          : province
            ? (provinceSlugOf(province) ? `/provinces/${provinceSlugOf(province)}` : null)
            : null
        return (
        <aside className="atlas-inspector" aria-label={mapT("Data maps")}>
          <div className="flex items-start gap-[.6rem] [padding:.85rem_.95rem_.8rem] [border-bottom:1px_solid_var(--border-light)]">
            <span className="grid place-items-center w-[30px] h-[30px] rounded-[9px] bg-accent-light text-accent shrink-0" aria-hidden><SlidersHorizontal size={15} /></span>
            <div className="flex-1 min-w-0 grid gap-[2px]">
              <strong className="text-type-copy font-extrabold tracking-[-.01em] leading-[1.2] text-text">{mapT("Data maps")}</strong>
              <p className="m-0 flex items-center gap-[4px] text-type-caption font-semibold text-text-secondary leading-[1.3]">
                <MapPin size={11} aria-hidden />
                {district ? locale === 'ne' ? districtText(district) + ' ' + mapT('District') : `${district} district` : province ? locale === 'ne' ? provinceText(province) + ' ' + mapT('Province') : `${province} province` : locale === 'ne' ? mapT('Nepal (All)') : 'Nepal overview'}
              </p>
              {href && (
                <Link href={href} className="atlas-inspector-open">
                  {locale === 'ne' ? (district ? mapT('District') : mapT('Province')) + ' ' + mapT('page') + ' ' + mapT('Open') + ' →' : 'Open ' + (district ? 'district' : 'province') + ' page →'}
                </Link>
              )}
            </div>
            <button
              onClick={() => setIsInspectorOpen(false)}
              aria-label={mapT("Close data maps")}
              className="atlas-inspector-close"
            >
              <X size={16} aria-hidden />
            </button>
          </div>

          <div className="atlas-inspector-body">
            <DataCatalogPanel
              folders={DATA_FOLDERS}
              dataMetric={dataMetricBase}
              dataMetricId={dataMetricId}
              activeVariantId={activeVariantId}
              dataRange={dataRange}
              dataQuery={dataQuery}
              onQueryChange={setDataQuery}
              folderOpen={dataFolderOpen}
              onToggleFolder={id => {
                const activeFolderId = dataFolder?.id ?? null
                setDataFolderOpen(cur => ({ ...cur, [id]: !(cur[id] ?? (id === activeFolderId)) }))
              }}
              yearForFolder={yearForFolder}
              onSetYear={(id, y) => setDataYearByFolder(cur => ({ ...cur, [id]: y }))}
              onPickMetric={id => { pickDataMetric(id); setIsInspectorOpen(false) }}
              onPickVariant={pickDataVariant}
              onClear={clearDataMetric}
              highways={highwayOptions}
              highwaysLoading={!roadBlocksReady}
              selectedHighwayRef={highwaySel?.ref ?? null}
              onPickHighway={option => {
                if (mapMode === '3d') setLayers(current => current.roads ? current : { ...current, roads: true })
                setHighwaySel({ ref: option.ref, name: option.name ?? undefined })
                setRoadSel(null)
                setRoadsOverview(false)
                setDataMetricId(null)
                setIsInspectorOpen(false)
              }}
              protectedAreas={displayParks}
              protectedLoading={!parksReady}
              parksOn={layers.parks}
              selectedParkName={parkSel?.name ?? null}
              onToggleParks={() => toggle('parks')}
              onPickProtected={option => {
                const area = displayParks.find(p => p.name === option.name)
                if (!area) return
                handleSelectPark(area)
                setIsInspectorOpen(false)
              }}
            />
            {district && (() => {
              const prof = districtId != null ? profiles[districtId] : undefined
              const risk = districtId != null ? quakeRisk[districtId] : undefined
              const dfacts = districtFacts(district)
              if (!prof && !risk && !dfacts) return null
              return (
                <section className="[border-top:1px_solid_var(--border-light)] pt-[.85rem] grid gap-[.5rem]">
                  <p className="m-0 text-type-caption font-extrabold tracking-[.06em] uppercase text-text-secondary">
                    {mapT("District profile")}{dfacts?.censusYear ? ` · census ${dfacts.censusYear}` : ''}
                  </p>
                  <div className="grid">
                    {[
                      ['Population', dfacts?.population != null ? dfacts.population.toLocaleString('en-US') : 'N/A'],
                      ['Households', dfacts?.households != null ? dfacts.households.toLocaleString('en-US') : 'N/A'],
                      ['Literate (5+)', dfacts?.literacy != null ? `${dfacts.literacy.toFixed(0)}%` : 'N/A'],
                      ['Seismic risk score', risk ? `${risk.riskScore.toFixed(1)} (national rank ${risk.rank})` : 'N/A'],
                    ].map(([label, val]) => (
                      <div key={label} className="atlas-inspector-stat">
                        <span>{label}</span>
                        <strong>{val}</strong>
                      </div>
                    ))}
                  </div>
                  <p className="m-0 text-type-caption leading-[1.55] text-text-secondary">
                    {mapT("Official NSO Census 2021 district totals (including the institutional population). NDRRMA seismic ranking.")}
                  </p>
                </section>
              )
            })()}
          </div>
        </aside>
        )
      })()}
    </>
  )
}
