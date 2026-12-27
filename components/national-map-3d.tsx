'use client'

import { useEffect, useRef, useState } from 'react'
import { loadHighway, prebuiltHighways, roadRefKey } from '@/lib/prebuilt-highways'
import { ChevronDown, PersonStanding, RotateCcw, Send } from 'lucide-react'
import { syncAtlasPinImages } from './map/atlas-pin-icons'
import { enableTrackpadZoom } from './map/trackpad-zoom'
import type { ErrorEvent, Map as MapLibreMap, MapLayerMouseEvent, MapMouseEvent, GeoJSONSource, Marker, Popup } from 'maplibre-gl'

type Geometry = { type: string; coordinates: any }
type FeatureCollection = { type: 'FeatureCollection'; features: Atlas3DFeature[] }

export type Atlas3DFeature = {
  type: 'Feature'
  id?: string | number
  geometry: Geometry | null
  properties: Record<string, string | number | boolean | null>
}

type Props = {
  flat?: boolean
  measuring?: boolean
  onEmptyClick?: () => void
  basemap: 'osm' | 'terrain' | 'topo' | 'satellite' | 'nepal'
  /** Esri Wayback release number when satellite history is on (satellite only). */
  historyRelease?: number | null
  center: { lat: number; lng: number }
  zoom: number
  /** Camera tilt/orientation at mount, carried over from the last 3D session
   *  so a 2D round trip returns to the exact same view. Defaults flat/north. */
  initialPitch?: number
  initialBearing?: number
  bounds: [[number, number], [number, number]] | null
  /** Shared with the 2D FitHelper: when set, the next bounds change must not
   *  move the camera (a pick handler is already flying it somewhere). */
  skipNextFit?: { current: boolean }
  boundaries: Atlas3DFeature[]
  adminLabels: Atlas3DFeature[]
  points: Atlas3DFeature[]
  roadsVisible: boolean
  /** Highway currently open in the card (label click or blockage dot): its
   *  segments highlight and the rest of the roads dim. Ref wins, name is the
   *  fallback for ref-less named roads. */
  selectedRoadRef?: string | null
  selectedRoadName?: string | null
  focusHighway?: boolean
  /** Clean Nepal-only choropleth canvas: hides the raster basemap so data washes pop. */
  dataVizMode?: boolean
  onSelect: (kind: string, id: string) => void
  onMove: (lat: number, lng: number, zoom: number) => void
  onReady: (map: MapLibreMap | null) => void
  onFallback: () => void
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'

/** Label ink that survives the basemap underneath, like Google Maps: white type
 *  with a dark edge over imagery, dark type with a white edge over paper maps. */
function labelInk(basemap: Props['basemap']) {
  if (basemap === 'satellite' || basemap === 'terrain') {
    return { text: '#ffffff', halo: 'rgba(9, 20, 33, .78)', haloWidth: 1.7, haloBlur: 0.4, selected: '#8df2cd' }
  }
  if (basemap === 'nepal') {
    const isDark = typeof document !== 'undefined' && (
      document.documentElement.getAttribute('data-theme') === 'dark' ||
      (document.documentElement.getAttribute('data-theme') !== 'light' && (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false))
    )
    return isDark
      ? { text: '#f8fafc', halo: 'rgba(15, 23, 32, .94)', haloWidth: 2.8, haloBlur: 0.15, selected: '#6ee7b7' }
      : { text: '#0f172a', halo: 'rgba(255, 255, 255, .96)', haloWidth: 2.8, haloBlur: 0.15, selected: '#0b4f3e' }
  }
  return { text: '#3c4a57', halo: 'rgba(255, 255, 255, .92)', haloWidth: 1.8, haloBlur: 0.25, selected: '#0a6b52' }
}

/** Ref spellings OSM tiles and the DoR log disagree on: "NH03", "NH3", "NH 3". */
function roadRefVariants(ref: string): string[] {
  const out = new Set<string>()
  for (const part of ref.split(';')) {
    const raw = part.trim()
    if (!raw) continue
    out.add(raw)
    out.add(raw.replace(/\s+/g, ''))
    const m = raw.replace(/\s+/g, '').match(/^NH0*(\d+)$/i)
    if (m) { out.add(`NH${m[1]}`); out.add(`NH${m[1].padStart(2, '0')}`) }
  }
  return [...out]
}

/** Highlight the selected highway and dim every other road. The bright layer
 *  rides on transportation_name (where ref lives, same trick as the 2D
 *  OsmRoads highlight); the base casing/lines dim by opacity case. */
const activeGeometry = new WeakMap<GeoJSONSource, string>()

function applyRoadSelection(map: MapLibreMap, ref: string | null | undefined, name: string | null | undefined, roadsVisible: boolean, shouldFit: () => boolean) {
  const parts: unknown[] = []
  for (const v of roadRefVariants(ref ?? '')) {
    parts.push(['>=', ['index-of', v, ['coalesce', ['get', 'ref'], '']], 0])
  }
  if (name) {
    parts.push(['==', ['coalesce', ['get', 'name'], ''], name])
    parts.push(['==', ['coalesce', ['get', 'name_en'], ''], name])
  }
  const match = parts.length ? ['any', ...parts] : null
  const clone = () => JSON.parse(JSON.stringify(match)) as unknown
  try {
    const source = map.getSource('atlas-highway-file') as GeoJSONSource | undefined
    const route = roadsVisible ? prebuiltHighways[roadRefKey(ref)] : undefined
    if (source && activeGeometry.get(source) !== route?.ref) {
      map.setLayoutProperty('atlas-highway-line', 'visibility', 'none')
      activeGeometry.delete(source)
      if (route) {
        activeGeometry.set(source, route.ref)
        void loadHighway(route.ref).then(feature => {
          if (activeGeometry.get(source) !== route.ref || map.getSource('atlas-highway-file') !== source) return
          source.setData(feature)
          map.setLayoutProperty('atlas-highway-line', 'visibility', 'visible')
          for (const id of ['atlas-road-selected', 'atlas-road-selected-glow']) map.setLayoutProperty(id, 'visibility', 'none')
          let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
          for (const line of feature.geometry.coordinates) for (const [lng, lat] of line) {
            west = Math.min(west, lng)
            east = Math.max(east, lng)
            south = Math.min(south, lat)
            north = Math.max(north, lat)
          }
          if (shouldFit()) map.fitBounds([[west, south], [east, north]], { padding: 48, maxZoom: 12, duration: 650, pitch: map.getPitch(), bearing: map.getBearing() })
        }).catch(() => { if (activeGeometry.get(source) === route.ref) activeGeometry.delete(source) })
      }
    }
    const fileVisible = route && map.getLayer('atlas-highway-line') && map.getLayoutProperty('atlas-highway-line', 'visibility') === 'visible'
    for (const id of ['atlas-road-selected', 'atlas-road-selected-glow']) {
      if (!map.getLayer(id)) continue
      map.setFilter(id, (match ?? ['==', ['get', 'class'], '__none__']) as never)
      map.setLayoutProperty(id, 'visibility', roadsVisible && match && !fileVisible ? 'visible' : 'none')
    }
    if (map.getLayer('atlas-road-lines')) map.setPaintProperty('atlas-road-lines', 'line-opacity', match ? ['case', clone() as never, 0.98, 0.15] : 0.98)
    if (map.getLayer('atlas-road-casing')) map.setPaintProperty('atlas-road-casing', 'line-opacity', match ? ['case', clone() as never, 0.9, 0.28] : 0.88)
    if (map.getLayer('atlas-road-labels')) map.setPaintProperty('atlas-road-labels', 'text-opacity', match ? ['case', clone() as never, 1, 0.35] : 1)
  } catch { /* style mid-swap: the effect re-runs on the next selection change */ }
}

// MapLibre v6 needs a real WebGL2 context — test one offscreen canvas first so a
// blocked GPU shows the guidance panel instead of a broken map.
function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

function rasterTiles(basemap: Props['basemap'], historyRelease?: number | null): { tiles: string[]; attribution: string; maxzoom: number } {
  if (basemap === 'satellite') {
    if (historyRelease != null) return {
      // World Imagery Wayback archive tile for one release (see national-map.tsx).
      tiles: [`https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${historyRelease}/{z}/{y}/{x}`],
      attribution: 'Tiles &copy; Esri, Maxar · World Imagery Wayback', maxzoom: 19,
    }
    return {
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      // Use z18 imagery as the highest native level and overzoom it beyond that.
      attribution: 'Tiles &copy; Esri, Maxar', maxzoom: 18,
    }
  }
  if (basemap === 'topo') return {
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'],
    attribution: 'Tiles &copy; Esri', maxzoom: 19,
  }
  if (basemap === 'terrain') return {
    tiles: ['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'.replace('{s}', 'a')],
    attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Style &copy; OpenTopoMap (CC-BY-SA)', maxzoom: 17,
  }
  return {
    tiles: ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxzoom: 19,
  }
}

/** Web Mercator tile coordinates for a lng/lat at a whole zoom. */
function mercTileXY(lng: number, lat: number, z: number): [number, number] {
  const n = 2 ** z
  const latRad = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180
  return [
    Math.floor((lng + 180) / 360 * n),
    Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n),
  ]
}

function offsetLngLat(lng: number, lat: number, bearing: number, distanceMeters: number): [number, number] {
  const angle = bearing * Math.PI / 180
  const latOffset = Math.cos(angle) * distanceMeters / 111_320
  const lonOffset = Math.sin(angle) * distanceMeters / (111_320 * Math.max(0.15, Math.cos(lat * Math.PI / 180)))
  return [lng + lonOffset, lat + latOffset]
}

/** Dial value for a bearing that may have been spun past ±360: 0–359, looped. */
const normBearing = (bearing: number) => ((Math.round(bearing) % 360) + 360) % 360
/** Same, but 360 stays 360 so the slider's right end means "all the way round". */
const dialBearing = (bearing: number) => (bearing === 360 ? 360 : normBearing(bearing))

// Two-tone compass dial: red north needle, slate south needle, tick ring.
// The needle rotates opposite to the camera bearing, the casing stays fixed.
function CompassDial({ size, bearing }: { size: number; bearing: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      role="presentation"
      aria-hidden="true"
      style={{ transform: `rotate(${-normBearing(bearing)}deg)`, filter: 'drop-shadow(0 1px 1.5px rgba(15, 23, 42, .35))' }}
    >
      <circle r="10.4" fill="none" stroke="currentColor" strokeOpacity=".42" strokeWidth="1.2" />
      <circle r="8.1" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth=".8" />
      {[0, 90, 180, 270].map(angle => (
        <rect key={angle} x="-.65" y="-11" width="1.3" height="2.8" rx=".65" fill="currentColor" opacity=".62" transform={`rotate(${angle})`} />
      ))}
      <polygon points="0,-8.7 1.9,0 0,-1.5 -1.9,0" fill="#ef4444" />
      <polygon points="0,8.7 1.9,0 0,1.5 -1.9,0" fill="#94a3b8" />
      <circle r="1.35" fill="#fff" stroke="rgba(15,23,42,.4)" strokeWidth=".55" />
    </svg>
  )
}

export function NationalMap3D({ flat = false, measuring = false, onEmptyClick, basemap, historyRelease, center, zoom, initialPitch = 0, initialBearing = 0, bounds, skipNextFit, boundaries, adminLabels, points, roadsVisible, selectedRoadRef, selectedRoadName, focusHighway = true, dataVizMode = false, onSelect, onMove, onReady, onFallback }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [initError, setInitError] = useState<'webgl2' | 'load' | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [camera, setCamera] = useState({ pitch: initialPitch, bearing: initialBearing })
  // Unwrapped mirror of what the dial shows. Kept in a ref so a slider write and
  // the map's echo of it can never compare against a stale React value.
  const bearingRef = useRef(initialBearing)
  const pitchRef = useRef(initialPitch)
  // Bounds seen at mount count as already framed: the centre/zoom props
  // position the camera on mount, so fitBounds only answers a bounds CHANGE
  // after that (picking a province/district while this map lives).
  const lastBoundsKeyRef = useRef<string | null>(
    bounds ? `${bounds[0][0]},${bounds[0][1]},${bounds[1][0]},${bounds[1][1]}` : null,
  )
  const [cameraView, setCameraView] = useState<'free' | 'ground' | 'drone'>('free')
  const [gestureHint, setGestureHint] = useState(false)
  const [gestureMode, setGestureMode] = useState<'idle' | 'orbit' | 'tilt'>('idle')
  const [anchor, setAnchor] = useState<{ lng: number; lat: number } | null>(null)
  const anchorRef = useRef<{ lng: number; lat: number } | null>(null)
  const anchorMarkerRef = useRef<Marker | null>(null)
  const hoverPopupRef = useRef<Popup | null>(null)
  const onSelectRef = useRef(onSelect)
  const onMoveRef = useRef(onMove)
  const measuringRef = useRef(measuring)
  const emptyClickRef = useRef(onEmptyClick)
  measuringRef.current = measuring
  emptyClickRef.current = onEmptyClick
  onSelectRef.current = onSelect
  onMoveRef.current = onMove
  const boundariesRef = useRef(boundaries)
  const adminLabelsRef = useRef(adminLabels)
  const pointsRef = useRef(points)
  const basemapRef = useRef(basemap)
  const historyReleaseRef = useRef(historyRelease)
  const roadsRef = useRef(roadsVisible)
  const focusHighwayRef = useRef(focusHighway)
  focusHighwayRef.current = focusHighway
  const dataVizModeRef = useRef(dataVizMode)
  dataVizModeRef.current = dataVizMode
  const selRoadRef = useRef(selectedRoadRef)
  const selRoadNameRef = useRef(selectedRoadName)
  selRoadRef.current = selectedRoadRef
  selRoadNameRef.current = selectedRoadName
  boundariesRef.current = boundaries
  adminLabelsRef.current = adminLabels
  pointsRef.current = points
  basemapRef.current = basemap
  historyReleaseRef.current = historyRelease
  roadsRef.current = roadsVisible

  useEffect(() => {
    if (!hasWebGL2()) {
      setInitError('webgl2')
      setLoading(false)
      return
    }
    let alive = true
    let cleanup: (() => void) | undefined
    let cameraFrame: number | null = null
    void import('maplibre-gl').then(maplibregl => {
      if (!alive || !containerRef.current) return
      maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())
      // Spin the tile worker pool up now instead of paying worker startup on the
      // first tile that arrives. Cheapest part of the 2026-12-14 research pass.
      maplibregl.prewarm()
      const map = new maplibregl.Map({
        container: containerRef.current,
        // Glyphs were missing entirely, so no text layer could ever draw.
        // OpenFreeMap hosts Noto Sans under this URL pattern.
        style: { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: {}, layers: [] },
        center: [center.lng, center.lat],
        zoom,
        pitch: initialPitch,
        bearing: initialBearing,
        minZoom: 0,
        maxZoom: 22,
        maxPitch: flat ? 0 : 85,
        // Linear drag rotation: bearing follows horizontal travel only. MapLibre's
        // `circular` movement switches to pointer-angle math once the drag is ~100px
        // off the centre line, which reverses the spin mid-gesture. Pitch coupling
        // stays on: vertical travel in the same drag tilts, like Google Earth.
        dragRotate: flat ? false : { around: 'center', movement: 'linear' },
        pitchWithRotate: !flat,
        touchPitch: !flat,
        attributionControl: false,
        renderWorldCopies: false,
        // Tiles are immutable content served with a day of Cache-Control. Skip
        // the revalidation request on reload and let the cached copy stand.
        refreshExpiredTiles: false,
        // Keep more zoom levels in the in-memory tile cache, so zooming back out
        // and then in again to where you were costs nothing instead of refetching.
        maxTileCacheZoomLevels: 8,
        pixelRatio: flat ? Math.min(window.devicePixelRatio || 1, 1.5) : undefined,
        canvasContextAttributes: { antialias: !flat },
        fadeDuration: 0,
      })
      mapRef.current = map
      const removeTrackpadZoom = flat ? enableTrackpadZoom(map) : undefined
      if (flat) map.touchZoomRotate.disableRotation()
      onReady(map)

      const installLayers = () => {
        if (!alive || !map.isStyleLoaded()) return
        if (!flat) map.setProjection({ type: 'globe' })
        if (!flat) map.setSky({
          'sky-color': '#78bdf4',
          'sky-horizon-blend': 0.34,
          'horizon-color': '#d7eaff',
          'horizon-fog-blend': 0.72,
          'fog-color': '#d7eaff',
          'fog-ground-blend': 0.28,
          'atmosphere-blend': 1,
        })
        // Level of detail budget: at pitch the horizon tiles are a few pixels
        // tall, so cap how many distinct zoom levels are drawn at once and how
        // far the tile count can balloon over the flat-view count. Fewer tiles
        // to fetch and build on the first tilt, and the horizon still reads.
        if (!flat) map.setSourceTileLodParams(7, 3)
        if (!flat && !map.getSource('atlas-dem')) {
          // 2D/3D merged: DEM exists but terrain casts no relief until the user tilts.
          // No terrain set and no DEM tiles while flat — cheaper and Google-Maps-like.
          // maxzoom 13: relief past that is sub-pixel at any usable pitch, and each
          // deeper level quadruples the tiles fetched on a city zoom. Overzoom
          // above 13 still carries the shape.
          map.addSource('atlas-dem', { type: 'raster-dem', tiles: [DEM], tileSize: 256, encoding: 'terrarium', maxzoom: 13, attribution: 'Terrain tiles by Mapzen, hosted by AWS Open Data' })
          map.addLayer({ id: 'atlas-hillshade', type: 'hillshade', source: 'atlas-dem', layout: { visibility: 'none' }, paint: { 'hillshade-exaggeration': 0.28, 'hillshade-shadow-color': '#263447', 'hillshade-highlight-color': '#fff8e8', 'hillshade-illumination-direction': 320 } })
        }
        const raster = rasterTiles(basemapRef.current, historyReleaseRef.current)
        if (!map.getSource('atlas-base')) {
          map.addSource('atlas-base', { type: 'raster', tiles: raster.tiles, tileSize: 256, maxzoom: raster.maxzoom, attribution: raster.attribution })
          map.addLayer({ id: 'atlas-base-layer', type: 'raster', source: 'atlas-base', layout: { visibility: dataVizModeRef.current ? 'none' : 'visible' } }, flat ? undefined : 'atlas-hillshade')
        }
        if (!map.getSource('atlas-boundaries')) map.addSource('atlas-boundaries', { type: 'geojson', data: { type: 'FeatureCollection', features: boundariesRef.current as never[] }, promoteId: 'id' })
        if (!map.getSource('atlas-admin-labels')) map.addSource('atlas-admin-labels', { type: 'geojson', data: { type: 'FeatureCollection', features: adminLabelsRef.current as never[] } })
        const splitPoints = (kind?: 'rain' | 'pm25') => pointsRef.current.filter(feature => {
          const featureKind = feature.properties.kind
          return kind ? featureKind === kind : featureKind !== 'rain' && featureKind !== 'pm25'
        })
        if (!map.getSource('atlas-points')) map.addSource('atlas-points', { type: 'geojson', data: { type: 'FeatureCollection', features: splitPoints() as never[] }, promoteId: 'id', cluster: !flat, clusterRadius: 42, clusterMaxZoom: 11 })
        if (!map.getSource('atlas-rain-heat')) map.addSource('atlas-rain-heat', { type: 'geojson', data: { type: 'FeatureCollection', features: splitPoints('rain') as never[] } })
        if (!map.getSource('atlas-pm25-heat')) map.addSource('atlas-pm25-heat', { type: 'geojson', data: { type: 'FeatureCollection', features: splitPoints('pm25') as never[] } })
        if (!map.getLayer('atlas-region-fill')) map.addLayer({ id: 'atlas-region-fill', type: 'fill', source: 'atlas-boundaries', ...(flat ? {} : { filter: ['any', ['==', ['get', 'kind'], 'province'], ['==', ['get', 'kind'], 'park']] }), paint: { 'fill-color': ['coalesce', ['get', 'fillColor'], ['get', 'color'], '#1c9b78'], 'fill-opacity': ['coalesce', ['get', 'fillOpacity'], flat ? 0.005 : 0.09] } })
        if (!map.getLayer('atlas-region-line')) map.addLayer({ id: 'atlas-region-line', type: 'line', source: 'atlas-boundaries', paint: { 'line-color': ['coalesce', ['get', 'color'], '#0f766e'], 'line-width': ['coalesce', ['get', 'weight'], ['case', ['==', ['get', 'selected'], true], 3, ['==', ['get', 'kind'], 'district'], 0.9, 1.1]], 'line-opacity': ['case', ['==', ['get', 'kind'], 'district'], 0.72, 0.9] } })
        // `sparse` (experimental, MapLibre 6.17+) slices the nearest existing
        // ancestor when a tile 404s, so a missing tile never leaves a hole at
        // the edge of the pyramid.
        if (!map.getSource('atlas-road-tiles')) map.addSource('atlas-road-tiles', { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: 'OpenFreeMap · © OpenStreetMap contributors', sparse: true })
        if (!map.getLayer('atlas-road-casing')) map.addLayer({ id: 'atlas-road-casing', type: 'line', source: 'atlas-road-tiles', 'source-layer': 'transportation', minzoom: 5, layout: { visibility: roadsRef.current ? 'visible' : 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1, 8, 2.2, 12, 4, 16, 7], 'line-opacity': 0.88 } })
        if (!map.getLayer('atlas-road-lines')) map.addLayer({ id: 'atlas-road-lines', type: 'line', source: 'atlas-road-tiles', 'source-layer': 'transportation', minzoom: 5, layout: { visibility: roadsRef.current ? 'visible' : 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#dc2626', 'primary', '#ea580c', ['secondary', 'tertiary'], '#ca8a04', '#475569'], 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.8, 8, 1.5, 12, 2.8, 16, 5], 'line-opacity': 0.98 } })
        // Road names ride along the line, like the 2D ref chips: the
        // transportation_name layer carries name/ref, so labels cost no extra
        // data. Major classes only; minor streets would drown the view.
        if (!map.getLayer('atlas-road-labels')) {
          const roadInk = labelInk(basemapRef.current)
          map.addLayer({ id: 'atlas-road-labels', type: 'symbol', source: 'atlas-road-tiles', 'source-layer': 'transportation_name', minzoom: flat ? 7 : 11, filter: ['any', ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false], ['has', 'ref']], layout: { visibility: roadsRef.current ? 'visible' : 'none', 'symbol-placement': 'line-center', 'text-rotation-alignment': 'map', 'text-field': flat ? ['coalesce', ['get', 'ref'], ['get', 'name_en'], ['get', 'name'], ''] : ['coalesce', ['get', 'name_en'], ['get', 'name'], ['get', 'ref'], ''], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 14, 12] }, paint: { 'text-color': roadInk.text, 'text-halo-color': roadInk.halo, 'text-halo-width': 1.4, 'text-halo-blur': 0.3 } })
        }
        // Selected-highway highlight, painted over the base roads when a
        // highway card is open (see applyRoadSelection): a soft wide glow
        // under a solid amber core reads at a glance, even on satellite.
        if (!map.getLayer('atlas-road-selected-glow')) map.addLayer({ id: 'atlas-road-selected-glow', type: 'line', source: 'atlas-road-tiles', 'source-layer': 'transportation_name', layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f59e0b', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 7, 8, 10, 12, 15, 16, 22], 'line-opacity': 0.32, 'line-blur': 2 } })
        if (!map.getLayer('atlas-road-selected')) map.addLayer({ id: 'atlas-road-selected', type: 'line', source: 'atlas-road-tiles', 'source-layer': 'transportation_name', layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f59e0b', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 2.5, 8, 4, 12, 6.5, 16, 10], 'line-opacity': 1 } })
        if (!flat && !map.getLayer('atlas-rain-heat-layer')) map.addLayer({ id: 'atlas-rain-heat-layer', type: 'heatmap', source: 'atlas-rain-heat', maxzoom: 14, paint: { 'heatmap-weight': ['coalesce', ['get', 'intensity'], 0.1], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 4, 0.65, 10, 1.4], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 4, 18, 8, 32, 12, 46], 'heatmap-opacity': 0.72, 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(56,189,248,0)', 0.2, '#38bdf8', 0.4, '#22c55e', 0.58, '#facc15', 0.75, '#f97316', 1, '#dc2626'] } })
        if (!flat && !map.getLayer('atlas-pm25-heat-layer')) map.addLayer({ id: 'atlas-pm25-heat-layer', type: 'heatmap', source: 'atlas-pm25-heat', maxzoom: 14, paint: { 'heatmap-weight': ['coalesce', ['get', 'intensity'], 0.1], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 4, 0.7, 10, 1.5], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 4, 20, 8, 34, 12, 48], 'heatmap-opacity': 0.76, 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(34,197,94,0)', 0.2, '#22c55e', 0.4, '#facc15', 0.58, '#f97316', 0.75, '#ef4444', 1, '#7e22ce'] } })
        if (!map.getLayer('atlas-rain-point-markers')) map.addLayer({ id: 'atlas-rain-point-markers', type: 'circle', source: 'atlas-rain-heat', paint: { 'circle-color': ['coalesce', ['get', 'color'], '#38bdf8'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.5, 10, 4.5, 14, 6], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1, 'circle-opacity': 0.94 } })
        if (!map.getLayer('atlas-pm25-point-markers')) map.addLayer({ id: 'atlas-pm25-point-markers', type: 'circle', source: 'atlas-pm25-heat', paint: { 'circle-color': ['coalesce', ['get', 'color'], '#22c55e'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.5, 10, 4.5, 14, 6], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1, 'circle-opacity': 0.94 } })
        if (!map.getLayer('atlas-clusters')) map.addLayer({ id: 'atlas-clusters', type: 'circle', source: 'atlas-points', filter: ['has', 'point_count'], paint: { 'circle-color': '#0d7c5f', 'circle-opacity': 0.9, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-radius': ['step', ['get', 'point_count'], 15, 20, 19, 100, 23, 500, 28] } })
        if (!map.getLayer('atlas-cluster-count')) map.addLayer({ id: 'atlas-cluster-count', type: 'symbol', source: 'atlas-points', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } })
        if (!map.getSource('atlas-selected-block')) map.addSource('atlas-selected-block', { type: 'geojson', data: { type: 'FeatureCollection', features: pointsRef.current.filter(f => f.properties.kind === 'road-selected') as never[] } })
        if (!map.getLayer('atlas-selected-block-ring')) map.addLayer({ id: 'atlas-selected-block-ring', type: 'circle', source: 'atlas-selected-block', paint: { 'circle-radius': 14, 'circle-color': '#2563eb', 'circle-opacity': 0.18, 'circle-stroke-width': 3, 'circle-stroke-color': '#2563eb' } })
        if (!map.getLayer('atlas-selected-block-dot')) map.addLayer({ id: 'atlas-selected-block-dot', type: 'circle', source: 'atlas-selected-block', paint: { 'circle-radius': 6, 'circle-color': '#2563eb', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' } })
        if (!map.getLayer('atlas-points-layer')) map.addLayer({ id: 'atlas-points-layer', type: 'circle', source: 'atlas-points', filter: ['all', ['!', ['has', 'point_count']], ['!', ['has', 'icon']]], paint: { 'circle-color': ['coalesce', ['get', 'color'], '#2563eb'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['coalesce', ['get', 'size'], 4], 12, ['+', ['coalesce', ['get', 'size'], 4], 2]], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5, 'circle-opacity': 0.94 } })
        // Custom pin art (hydro, weather, quake, hazard, river, headquarters,
        // place, GPS) rides on a symbol layer over the same source. Images are
        // rasterised on demand from the old Leaflet SVG art, so MapLibre keeps
        // them on the GPU instead of building DOM markers per feature.
        if (!map.getLayer('atlas-pins-layer')) map.addLayer({
          id: 'atlas-pins-layer', type: 'symbol', source: 'atlas-points',
          filter: ['all', ['!', ['has', 'point_count']], ['has', 'icon']],
          layout: {
            'icon-image': ['get', 'icon'],
            'icon-size': ['coalesce', ['get', 'pinScale'], 1],
            'icon-anchor': 'center',
            'icon-allow-overlap': true,
            'icon-ignore-placement': false,
          },
        })
        syncAtlasPinImages(map, pointsRef.current)
        // Keep roads legible above translucent heat layers, with station dots and
        // the rest of the selectable feature markers rendered over the roads.
        if (map.getLayer('atlas-road-casing') && map.getLayer('atlas-rain-point-markers')) map.moveLayer('atlas-road-casing', 'atlas-rain-point-markers')
        if (map.getLayer('atlas-road-lines') && map.getLayer('atlas-rain-point-markers')) map.moveLayer('atlas-road-lines', 'atlas-rain-point-markers')
        const ink = labelInk(basemapRef.current)
        if (!map.getLayer('atlas-labels')) map.addLayer({ id: 'atlas-labels', type: 'symbol', source: 'atlas-points', filter: ['!', ['has', 'point_count']], minzoom: 9, layout: { 'text-field': ['coalesce', ['get', 'label'], ''], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 10, 13, 11.5], 'text-offset': ['case', ['has', 'icon'], ['literal', [0, 1.9]], ['literal', [0, 1.1]]], 'text-anchor': 'top', 'text-allow-overlap': false, 'text-padding': 8, 'text-letter-spacing': 0.01 }, paint: { 'text-color': ink.text, 'text-halo-color': ink.halo, 'text-halo-width': ink.haloWidth, 'text-halo-blur': ink.haloBlur } })
        if (!map.getLayer('atlas-admin-labels')) map.addLayer({ id: 'atlas-admin-labels', type: 'symbol', source: 'atlas-admin-labels', minzoom: 6, filter: ['!=', ['get', 'kind'], 'ward'], layout: { 'text-field': ['coalesce', ['get', 'label'], ['get', 'itemId']], 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 9.5, 9, 11, 13, 12.5], 'text-font': ['Noto Sans Regular'], 'text-anchor': 'center', 'text-allow-overlap': false, 'text-ignore-placement': false, 'text-padding': 9, 'text-letter-spacing': 0.04, 'symbol-sort-key': ['case', ['==', ['get', 'selected'], true], 0, 1] }, paint: { 'text-color': ['case', ['==', ['get', 'selected'], true], ink.selected, ink.text], 'text-halo-color': ink.halo, 'text-halo-width': ink.haloWidth, 'text-halo-blur': ink.haloBlur } })
        // Ward numbers have their own symbol layer so place names and road labels
        // cannot suppress them through the shared label collision rules.
        if (!map.getLayer('atlas-ward-labels')) map.addLayer({
          id: 'atlas-ward-labels', type: 'symbol', source: 'atlas-admin-labels',
          filter: ['==', ['get', 'kind'], 'ward'],
          layout: { 'text-field': ['coalesce', ['get', 'label'], ['get', 'itemId']], 'text-font': ['Noto Sans Regular'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 14, 14],
            'text-allow-overlap': true, 'text-ignore-placement': true, 'text-padding': 0 },
          paint: { 'text-color': ['case', ['boolean', ['get', 'selected'], false], ink.selected, ink.text], 'text-halo-color': ink.halo, 'text-halo-width': 2 },
        })
        map.on('mouseenter', 'atlas-ward-labels', () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', 'atlas-ward-labels', () => { map.getCanvas().style.cursor = '' })
        // The casing/lines were moved up over the heat markers earlier, which
        // left them painting over the road labels. Labels go back on top.
        if (map.getLayer('atlas-road-labels') && map.getLayer('atlas-labels')) map.moveLayer('atlas-road-labels', 'atlas-labels')
        if (map.getLayer('atlas-road-selected-glow') && map.getLayer('atlas-road-labels')) map.moveLayer('atlas-road-selected-glow', 'atlas-road-labels')
        if (map.getLayer('atlas-road-selected') && map.getLayer('atlas-road-labels')) map.moveLayer('atlas-road-selected', 'atlas-road-labels')
        if (!map.getSource('atlas-highway-file')) map.addSource('atlas-highway-file', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, tolerance: 0 })
        if (!map.getLayer('atlas-highway-line')) map.addLayer({
          id: 'atlas-highway-line', type: 'line', source: 'atlas-highway-file',
          layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#f59e0b', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 3, 12, 6.5, 16, 10] },
        }, 'atlas-road-labels')
        // Keep report markers above every road highlight, with the selected
        // blockage ring and dot above the other markers.
        for (const id of [
          'atlas-rain-point-markers', 'atlas-pm25-point-markers',
          'atlas-clusters', 'atlas-cluster-count', 'atlas-points-layer', 'atlas-pins-layer',
          'atlas-selected-block-ring', 'atlas-selected-block-dot',
          'atlas-labels', 'atlas-admin-labels', 'atlas-ward-labels',
        ]) {
          if (map.getLayer(id)) map.moveLayer(id)
        }
        applyRoadSelection(map, selRoadRef.current, selRoadNameRef.current, roadsRef.current, () => focusHighwayRef.current)
        map.on('click', 'atlas-clusters', event => {
          if (flat || measuringRef.current || event.defaultPrevented) return
          const cluster = event.features?.[0]
          const clusterId = Number(cluster?.properties?.cluster_id)
          const source = map.getSource('atlas-points') as GeoJSONSource
          source.getClusterExpansionZoom(clusterId).then(nextZoom => {
            // The map may be gone by the time the cluster zoom resolves
            // (mode switch); easing a removed map throws inside MapLibre.
            if (!alive) return
            const coords = (cluster?.geometry as { coordinates?: [number, number] } | undefined)?.coordinates
            if (coords) map.easeTo({ center: coords, zoom: nextZoom, duration: 450 })
          }).catch(() => {})
        })
        const handlePointClick = (event: MapLayerMouseEvent) => {
          if (flat || measuringRef.current || event.defaultPrevented) return
          const f = event.features?.[0]
          const kind = String(f?.properties?.kind ?? '')
          const id = String(f?.properties?.itemId ?? '')
          if (kind === 'capital' && id.startsWith('district-')) event.preventDefault()
          if (kind && id) onSelectRef.current(kind, id)
          const label = String(f?.properties?.label ?? '')
          if (label) new maplibregl.Popup({ closeButton: true, closeOnClick: true, maxWidth: '260px' }).setLngLat(event.lngLat).setText(label).addTo(map)
        }
        map.on('click', 'atlas-points-layer', handlePointClick)
        map.on('click', 'atlas-pins-layer', handlePointClick)
        const selectIndicator = (event: MapLayerMouseEvent) => {
          if (flat || measuringRef.current || event.defaultPrevented) return
          event.preventDefault()
          const feature = event.features?.[0]
          const kind = String(feature?.properties?.kind ?? '')
          const id = String(feature?.properties?.itemId ?? '')
          if (kind && id) onSelectRef.current(kind, id)
          const label = String(feature?.properties?.label ?? '')
          if (label) new maplibregl.Popup({ closeButton: true, closeOnClick: true, maxWidth: '260px' }).setLngLat(event.lngLat).setText(label).addTo(map)
        }
        map.on('click', 'atlas-rain-point-markers', selectIndicator)
        map.on('click', 'atlas-pm25-point-markers', selectIndicator)
        map.on('click', 'atlas-region-line', (event: MapLayerMouseEvent) => {
          if (flat) return
          event.preventDefault()
          const feature = event.features?.[0]
          const kind = String(feature?.properties?.kind ?? '')
          const id = String(feature?.properties?.itemId ?? '')
          if (kind && id) onSelectRef.current(kind, id)
        })
        map.on('click', 'atlas-admin-labels', (event: MapLayerMouseEvent) => {
          if (flat || measuringRef.current || event.defaultPrevented) return
          event.preventDefault()
          const feature = event.features?.[0]
          const kind = String(feature?.properties?.kind ?? '')
          const id = String(feature?.properties?.itemId ?? '')
          if (kind && id) onSelectRef.current(kind, id)
        })
        map.on('mouseenter', 'atlas-admin-labels', () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', 'atlas-admin-labels', () => { map.getCanvas().style.cursor = '' })
        if (flat) {
          const hideHoverTooltip = () => {
            hoverPopupRef.current?.remove()
            map.getCanvas().style.cursor = ''
          }
          map.on('mousemove', 'atlas-region-fill', (event: MapLayerMouseEvent) => {
            if (measuringRef.current) { hideHoverTooltip(); return }
            const hit = (event.features ?? []).find(feature => feature.properties?.isDataWash)
            if (!hit) { hideHoverTooltip(); return }
            const title = String(hit.properties?.tooltipTitle ?? hit.properties?.label ?? '')
            const value = hit.properties?.tooltipValue != null ? String(hit.properties.tooltipValue) : ''
            const swatch = hit.properties?.tooltipColor ? String(hit.properties.tooltipColor) : ''
            if (!title) { hideHoverTooltip(); return }
            const body = document.createElement('div')
            body.className = 'atlas-data-tooltip-body'
            if (swatch) {
              const dot = document.createElement('span')
              dot.className = 'atlas-data-tooltip-swatch'
              dot.style.background = swatch
              body.appendChild(dot)
            }
            const copy = document.createElement('div')
            copy.className = 'atlas-data-tooltip-copy'
            const titleEl = document.createElement('span')
            titleEl.className = 'atlas-data-tooltip-title'
            titleEl.textContent = title
            copy.appendChild(titleEl)
            if (value) {
              const valueEl = document.createElement('strong')
              valueEl.className = 'atlas-data-tooltip-value'
              valueEl.textContent = value
              copy.appendChild(valueEl)
            }
            body.appendChild(copy)
            if (!hoverPopupRef.current) {
              hoverPopupRef.current = new maplibregl.Popup({
                closeButton: false,
                closeOnClick: false,
                offset: 14,
                maxWidth: '280px',
                className: 'atlas-data-tooltip',
              })
            }
            hoverPopupRef.current.setLngLat(event.lngLat).setDOMContent(body).addTo(map)
            map.getCanvas().style.cursor = 'pointer'
          })
          map.on('mouseleave', 'atlas-region-fill', hideHoverTooltip)
          map.on('dragstart', hideHoverTooltip)
        }
        // Any road label opens the highway card: ref when the road carries a
        // code (NH03), name-only otherwise. The parent highlights the picked
        // road and dims the rest.
        map.on('click', 'atlas-road-labels', (event: MapLayerMouseEvent) => {
          if (flat || measuringRef.current || event.defaultPrevented) return
          event.preventDefault()
          const f = event.features?.[0]
          const ref = String(f?.properties?.ref ?? '')
          const name = String(f?.properties?.name_en ?? f?.properties?.name ?? '')
          if (ref || name) onSelectRef.current('highway', `${ref}|${name}`)
        })
        map.on('mouseenter', 'atlas-road-labels', () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', 'atlas-road-labels', () => { map.getCanvas().style.cursor = '' })
        for (const layerId of ['atlas-points-layer', 'atlas-pins-layer']) {
          map.on('mouseenter', layerId, () => { map.getCanvas().style.cursor = 'pointer' })
          map.on('mouseleave', layerId, () => { map.getCanvas().style.cursor = '' })
        }
        for (const layerId of ['atlas-rain-point-markers', 'atlas-pm25-point-markers']) {
          map.on('mouseenter', layerId, () => { map.getCanvas().style.cursor = 'pointer' })
          map.on('mouseleave', layerId, () => { map.getCanvas().style.cursor = '' })
        }
        applyTiltedTerrain()
        map.resize()
      }
      const onStyle = () => installLayers()
      map.on('style.load', onStyle)
      // Tilt is the 2D↔3D switch: flat (pitch 0) means no terrain — the globe
      // stays cartographic like Google Maps; any meaningful tilt brings the
      // elevation surface and relief shading in.
      const applyTiltedTerrain = () => {
        const tilted = map.getPitch() >= 15
        if (tilted && !map.getTerrain()) map.setTerrain({ source: 'atlas-dem', exaggeration: 1.25 })
        if (!tilted && map.getTerrain()) map.setTerrain(null)
        if (map.getLayer('atlas-hillshade')) map.setLayoutProperty('atlas-hillshade', 'visibility', tilted ? 'visible' : 'none')
      }
      map.on('pitch', applyTiltedTerrain)
      const handleAnchorClick = (event: MapMouseEvent) => {
        if (event.defaultPrevented) return
        if (flat) {
          if (measuringRef.current) return
          const pickLayers = ['atlas-points-layer', 'atlas-pins-layer', 'atlas-selected-block-dot', 'atlas-rain-point-markers', 'atlas-pm25-point-markers', 'atlas-ward-labels', 'atlas-admin-labels', 'atlas-road-labels', 'atlas-region-fill']
          const hits = map.queryRenderedFeatures(event.point, { layers: pickLayers.filter(id => map.getLayer(id)) })
          let picked = pickLayers.map(id => hits.find(feature => feature.layer.id === id)).find(Boolean)
          // Parks layer priority: a park under the cursor wins over the
          // district, palika, ward or data wash beneath it. Markers above
          // the parks still pick first, as before.
          const parkHit = hits.find(feature => feature.layer.id === 'atlas-region-fill' && feature.properties?.kind === 'park')
          if (parkHit && picked?.layer.id === 'atlas-region-fill') picked = parkHit
          if (!picked) { emptyClickRef.current?.(); return }
          const { kind, itemId, label, ref, name, name_en: englishName } = picked.properties ?? {}
          if (picked.layer.id === 'atlas-road-labels') {
            if (ref || name || englishName) onSelectRef.current('highway', `${ref ?? ''}|${englishName ?? name ?? ''}`)
          } else if (kind && itemId) {
            onSelectRef.current(kind === 'road-selected' ? 'road' : kind, itemId)
            if ((kind === 'capital' || kind === 'pm25' || kind === 'gps' || kind === 'place-pin') && label) {
              new maplibregl.Popup({ maxWidth: '260px' }).setLngLat(event.lngLat).setText(label).addTo(map)
            }
          }
          return
        }
        const target = event.originalEvent.target
        if (target instanceof HTMLElement && target.closest('.maplibregl-marker')) return
        // Protected areas are selectable areas, not orbit anchors: a click
        // inside one opens its card instead of tilting around that point.
        if (!measuringRef.current && map.getLayer('atlas-region-fill')) {
          const parkHit = map.queryRenderedFeatures(event.point, { layers: ['atlas-region-fill'] })
            .find(feature => feature.properties?.kind === 'park')
          const parkId = parkHit ? String(parkHit.properties?.itemId ?? '') : ''
          if (parkId) {
            onSelectRef.current('park', parkId)
            return
          }
        }
        // Any map surface can be pinned, including a place marker or cluster.
        const nextAnchor = { lng: event.lngLat.lng, lat: event.lngLat.lat }
        anchorRef.current = nextAnchor
        setCameraView('free')
        setAnchor(nextAnchor)
        anchorMarkerRef.current?.remove()
        anchorMarkerRef.current = new maplibregl.Marker({ color: '#f59e0b', scale: 0.85, pitchAlignment: 'viewport' })
          .setLngLat([nextAnchor.lng, nextAnchor.lat])
          .setPopup(new maplibregl.Popup({ offset: 22, closeButton: false }).setText('Orbit anchor'))
          .addTo(map)
        map.easeTo({ center: [nextAnchor.lng, nextAnchor.lat], zoom: Math.min(18, Math.max(15, map.getZoom() + 1)), pitch: Math.max(70, map.getPitch()), duration: 700 })
      }
      map.on('click', handleAnchorClick)
      const canvas = map.getCanvas()
      // Google-Earth-style gestures: right-drag / Ctrl-drag orbit (native
      // dragRotate), Shift+drag tilts (drag down = toward the horizon), two-finger
      // pinch-rotate + tilt. Shift-drag is intercepted on the container's capture
      // phase so pan and box zoom never start under the synthetic drag.
      map.boxZoom.disable()
      let shiftDrag: { y: number; pitch: number } | null = null
      const onGestureDown = (event: MouseEvent) => {
        if (flat) return
        if (event.shiftKey && event.button === 0) {
          if (map.isMoving()) return
          event.stopPropagation()
          event.preventDefault()
          shiftDrag = { y: event.clientY, pitch: map.getPitch() }
          canvas.style.cursor = 'ns-resize'
          setGestureMode('tilt')
          setGestureHint(false)
          return
        }
        // Right-drag / Ctrl-drag go to native dragRotate; only light the reticle up.
        if (event.button === 2 || event.ctrlKey) setGestureMode('orbit')
      }
      const onShiftMove = (event: MouseEvent) => {
        if (!shiftDrag) return
        event.preventDefault()
        // Vertical drag distance → pitch: 0.3°/pixel keeps a full 85° sweep comfortable.
        const delta = (event.clientY - shiftDrag.y) * 0.3
        map.jumpTo({ pitch: Math.min(85, Math.max(0, shiftDrag.pitch + delta)) })
      }
      const onGestureUp = () => {
        if (flat) return
        if (shiftDrag) {
          shiftDrag = null
          canvas.style.cursor = ''
        }
        setGestureMode('idle')
      }
      containerRef.current?.addEventListener('mousedown', onGestureDown, true)
      window.addEventListener('mousemove', onShiftMove)
      window.addEventListener('mouseup', onGestureUp)
      // One-time gesture hint chip, dismissed on the first orbit or tilt gesture.
      const dismissHint = () => setGestureHint(false)
      map.once('rotatestart', dismissHint)
      map.once('pitchstart', dismissHint)
      setGestureHint(!flat)
      const hintTimer = window.setTimeout(dismissHint, 9000)
      const handleMove = () => {
        const c = map.getCenter()
        onMoveRef.current(c.lat, c.lng, map.getZoom())
      }
      map.on('moveend', handleMove)
      // MapLibre reports bearing wrapped to ±180 and keeps the camera's own
      // unwrapped value internal. Carry the spin forward from what the UI already
      // shows, so 179 → -175 reads as 185 and the dial never snaps back.
      const syncCamera = () => {
        const pitch = Math.round(map.getPitch())
        let bearing = Math.round(map.getBearing())
        while (Math.abs(bearing - bearingRef.current) > 180) {
          bearing += bearing > bearingRef.current ? -360 : 360
        }
        // A frame can land between a slider write and the render it caused; if the
        // two already agree, leave the UI alone instead of echoing it back.
        if (bearing === bearingRef.current && pitch === pitchRef.current) return
        bearingRef.current = bearing
        pitchRef.current = pitch
        setCamera({ pitch, bearing })
      }
      map.on('moveend', syncCamera)
      // Compass and sliders follow drags live, not just on moveend.
      const syncCameraLive = () => {
        if (cameraFrame !== null) return
        cameraFrame = window.requestAnimationFrame(() => {
          cameraFrame = null
          if (!alive) return
          syncCamera()
        })
      }
      map.on('rotate', syncCameraLive)
      map.on('pitch', syncCameraLive)
      // Retina only: draw the moving frame at 1x and restore the full backing
      // store the moment the gesture ends. A slightly soft frame mid-drag beats
      // a dropped one, and it costs one canvas resize per gesture. Desktop at
      // DPR 1 never enters this path.
      const fullPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      // `setPixelRatio` resizes the canvas, which moves the camera and fires
      // movestart/moveend synchronously. Calling it from those handlers without
      // a guard re-enters until the stack dies, so ignore any move events our
      // own ratio write causes.
      let activePixelRatio = fullPixelRatio
      let ratioWrite = false
      let lastRatioWrite = 0
      const applyPixelRatio = (ratio: number) => {
        if (ratioWrite || activePixelRatio === ratio) return
        activePixelRatio = ratio
        lastRatioWrite = performance.now()
        ratioWrite = true
        map.setPixelRatio(ratio)
        ratioWrite = false
      }
      const dropPixelRatio = () => {
        // A move event we caused by resizing must not start the cycle again.
        if (ratioWrite || activePixelRatio === 1) return
        if (performance.now() - lastRatioWrite < 400) return
        applyPixelRatio(1)
      }
      const restorePixelRatio = () => {
        if (ratioWrite) return
        applyPixelRatio(fullPixelRatio)
      }
      if (!flat && fullPixelRatio >= 2) {
        map.on('movestart', dropPixelRatio)
        map.on('moveend', restorePixelRatio)
      }
      // Predict where the view is going and warm those tiles into the HTTP cache
      // once the map has settled, so zooming in finds most tiles already local.
      // This is the "never wait at the new zoom" half of the Google Earth feel
      // that MapLibre has no built-in option for.
      //   - next zoom level over the visible viewport, not just the centre
      //   - the ring of current-zoom tiles around the viewport, for pans
      // Both hosts already send 24h Cache-Control, so the browser's own HTTP
      // cache persists these across visits; a second CacheStorage copy would
      // just double the bytes. Budget: 24 images per burst, 240 per session,
      // deduped per session, cancelled on any gesture, skipped on save-data or
      // 2G connections, and never past the raster source's real maxzoom.
      const imagePrefetched = new Set<string>()
      let imageTimer: number | null = null
      const PREFETCH_PER_BURST = 24
      const PREFETCH_PER_SESSION = 240
      const prefetchImageryTiles = () => {
        if (!alive) return
        if (imagePrefetched.size >= PREFETCH_PER_SESSION) return
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
        if (connection?.saveData) return
        if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType)) return
        const raster = rasterTiles(basemapRef.current, historyReleaseRef.current)
        const template = raster.tiles[0]
        if (raster.tiles.length !== 1) return
        const maxZ = raster.maxzoom
        const bounds = map.getBounds()
        const currentZ = Math.floor(map.getZoom())
        let burst = 0
        const warm = (z: number, west: number, south: number, east: number, north: number, cap: number) => {
          if (z < 1 || z > maxZ || burst >= PREFETCH_PER_BURST) return
          const limited = Math.min(cap, PREFETCH_PER_BURST - burst, PREFETCH_PER_SESSION - imagePrefetched.size)
          if (limited <= 0) return
          const [x0, y0] = mercTileXY(west, north, z)
          const [x1, y1] = mercTileXY(east, south, z)
          const n = 2 ** z
          let fetched = 0
          for (let x = x0; x <= x1 && fetched < limited; x++) {
            if (x < 0 || x >= n) continue
            for (let y = y0; y <= y1 && fetched < limited; y++) {
              if (y < 0 || y >= n) continue
              const key = `${template}|${z}/${x}/${y}`
              if (imagePrefetched.has(key)) continue
              imagePrefetched.add(key)
              fetched++
              burst++
              const img = new Image()
              img.decoding = 'async'
              img.onerror = () => { imagePrefetched.delete(key) }
              img.src = template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))
            }
          }
        }
        const w = bounds.getWest(), e = bounds.getEast(), s = bounds.getSouth(), n = bounds.getNorth()
        // Next zoom level: the viewport shrinks by half, so two thirds of it is
        // covered by the child tiles of the current view's central band.
        warm(Math.min(maxZ, currentZ + 1), w, s, e, n, 16)
        // Pan ring: the current viewport padded by a quarter on each side.
        const padX = (e - w) * 0.25
        const padY = (n - s) * 0.25
        warm(Math.min(maxZ, currentZ), w - padX, s - padY, e + padX, n + padY, 8)
      }
      const scheduleImageryPrefetch = () => {
        if (imageTimer !== null) window.clearTimeout(imageTimer)
        imageTimer = window.setTimeout(() => { imageTimer = null; prefetchImageryTiles() }, 700)
      }
      const cancelImageryPrefetch = () => {
        if (imageTimer !== null) { window.clearTimeout(imageTimer); imageTimer = null }
      }
      if (!flat) map.on('idle', scheduleImageryPrefetch)
      map.on('movestart', cancelImageryPrefetch)
      map.on('zoomstart', cancelImageryPrefetch)
      // Terrain cold-starts: the terrarium host answers in roughly a second per
      // tile from Nepal, and a tilt builds meshes from whatever has arrived, so
      // the first tilt shows flat ground while it waits. Warm a 3x3 block at the
      // current zoom once the map has been settled for a few seconds, so the
      // first tilt renders relief from cache. Nine tiles is about 450 KB; skip
      // it on save-data and 2G, and cap the session at 60.
      const demPrefetched = new Set<string>()
      let demTimer: number | null = null
      const prefetchDemTiles = () => {
        if (!alive) return
        if (demPrefetched.size >= 60) return
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
        if (connection?.saveData) return
        if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType)) return
        const z = Math.min(13, Math.max(1, Math.floor(map.getZoom()) + 1))
        const center = map.getCenter()
        const [cx, cy] = mercTileXY(center.lng, center.lat, z)
        const n = 2 ** z
        let fetched = 0
        for (let x = cx - 1; x <= cx + 1 && fetched < 9; x++) {
          if (x < 0 || x >= n) continue
          for (let y = cy - 1; y <= cy + 1 && fetched < 9; y++) {
            if (y < 0 || y >= n) continue
            const key = `${DEM}|${z}/${x}/${y}`
            if (demPrefetched.has(key)) continue
            demPrefetched.add(key)
            fetched++
            const img = new Image()
            img.onerror = () => { demPrefetched.delete(key) }
            img.src = DEM
              .replace('{z}', String(z))
              .replace('{x}', String(x))
              .replace('{y}', String(y))
          }
        }
      }
      const scheduleDemPrefetch = () => {
        if (demTimer !== null) window.clearTimeout(demTimer)
        demTimer = window.setTimeout(() => { demTimer = null; prefetchDemTiles() }, 3000)
      }
      if (!flat) map.on('idle', scheduleDemPrefetch)
      map.on('pitchstart', prefetchDemTiles)
      // Dev-only measurement: one console line per zoom with how long the painted
      // frame took, how many tiles the gesture pulled and how many were served
      // from cache. "Feels fast" is not data. Silent in production builds.
      const TILE_HOST = /(arcgisonline|openfreemap|elevation-tiles-prod|opentopomap|tile\.openstreetmap)\./
      const isTileRequest = (entry: PerformanceResourceTiming) =>
        TILE_HOST.test(entry.name) && /\.(png|jpe?g|webp|pbf)(\?|$)/.test(entry.name)
      let zoomStartAt = 0
      let zoomFrom = 0
      const markZoomStart = () => {
        zoomStartAt = performance.now()
        zoomFrom = map.getZoom()
      }
      const reportZoom = () => {
        if (!zoomStartAt) return
        const started = zoomStartAt
        const from = zoomFrom
        zoomStartAt = 0
        const elapsed = Math.round(performance.now() - started)
        const tiles = (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
          .filter(entry => entry.startTime >= started && isTileRequest(entry))
        const bytes = tiles.reduce((sum, entry) => sum + (entry.transferSize || 0), 0)
        const cached = tiles.filter(entry => entry.transferSize === 0 && entry.decodedBodySize > 0).length
        console.info(`[atlas] z${from.toFixed(1)} -> z${map.getZoom().toFixed(1)} painted in ${elapsed} ms | ${tiles.length} tiles | ${Math.round(bytes / 1024)} KB | ${cached} from cache`)
      }
      if (process.env.NODE_ENV !== 'production') {
        map.on('zoomstart', markZoomStart)
        map.on('idle', reportZoom)
        ;(window as unknown as Record<string, unknown>).__atlasPerf = () => {
          const entries = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(isTileRequest)
          const bytes = entries.reduce((sum, entry) => sum + (entry.transferSize || 0), 0)
          const cached = entries.filter(entry => entry.transferSize === 0 && entry.decodedBodySize > 0).length
          return {
            tileRequests: entries.length,
            fromCache: cached,
            networkBytes: bytes,
            kilobytes: Math.round(bytes / 1024),
            prefetchedThisSession: imagePrefetched.size,
          }
        }
      }
      map.scrollZoom.setWheelZoomRate(1 / 420)
      map.on('error', (event: ErrorEvent) => {
        console.warn('3D map resource error:', event.error.message)
      })
      const finishLoading = () => setLoading(false)
      map.once('idle', finishLoading)
      const loadingTimeout = window.setTimeout(finishLoading, 7000)
      cleanup = () => {
        removeTrackpadZoom?.()
        window.clearTimeout(loadingTimeout)
        window.clearTimeout(hintTimer)
        if (imageTimer !== null) window.clearTimeout(imageTimer)
        if (demTimer !== null) window.clearTimeout(demTimer)
        if (cameraFrame !== null) window.cancelAnimationFrame(cameraFrame)
        anchorMarkerRef.current?.remove(); anchorMarkerRef.current = null
        hoverPopupRef.current?.remove(); hoverPopupRef.current = null
        containerRef.current?.removeEventListener('mousedown', onGestureDown, true)
        window.removeEventListener('mousemove', onShiftMove)
        window.removeEventListener('mouseup', onGestureUp)
        map.off('style.load', onStyle)
        map.off('click', handleAnchorClick)
        map.off('moveend', handleMove)
        map.off('moveend', syncCamera)
        map.off('rotate', syncCameraLive)
        map.off('pitch', syncCameraLive)
        map.off('pitch', applyTiltedTerrain)
        map.off('idle', scheduleImageryPrefetch)
        map.off('movestart', cancelImageryPrefetch)
        map.off('zoomstart', cancelImageryPrefetch)
        map.off('idle', scheduleDemPrefetch)
        map.off('pitchstart', prefetchDemTiles)
        map.off('zoomstart', markZoomStart)
        map.off('idle', reportZoom)
        delete (window as unknown as Record<string, unknown>).__atlasPerf
        if (!flat && fullPixelRatio >= 2) {
          map.off('movestart', dropPixelRatio)
          map.off('moveend', restorePixelRatio)
        }
        map.remove()
      }
    }).catch(error => {
      console.error('Unable to load 3D map renderer', error)
      setInitError('load')
    })
    return () => {
      alive = false
      cleanup?.()
      mapRef.current = null
      onReady(null)
    }
  // Each retry remounts the renderer; everything else stays per-view.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const raster = rasterTiles(basemap, historyRelease)
    if (map.getLayer('atlas-base-layer') && map.getSource('atlas-base')) {
      map.removeLayer('atlas-base-layer')
      map.removeSource('atlas-base')
      map.addSource('atlas-base', { type: 'raster', tiles: raster.tiles, tileSize: 256, maxzoom: raster.maxzoom, attribution: raster.attribution })
      map.addLayer({ id: 'atlas-base-layer', type: 'raster', source: 'atlas-base', layout: { visibility: dataVizModeRef.current ? 'none' : 'visible' } }, map.getLayer('atlas-hillshade') ? 'atlas-hillshade' : map.getStyle().layers[0]?.id)
    }
    // Labels flip ink with the basemap so they never sink into the tiles.
    const ink = labelInk(basemap)
    for (const id of ['atlas-labels', 'atlas-admin-labels', 'atlas-ward-labels', 'atlas-road-labels']) {
      if (!map.getLayer(id)) continue
      map.setPaintProperty(id, 'text-halo-color', ink.halo)
      map.setPaintProperty(id, 'text-halo-width', ink.haloWidth)
      map.setPaintProperty(id, 'text-halo-blur', ink.haloBlur)
      map.setPaintProperty(id, 'text-color', (id === 'atlas-admin-labels' || id === 'atlas-ward-labels')
        ? ['case', ['==', ['get', 'selected'], true], ink.selected, ink.text]
        : ink.text)
    }
  }, [basemap, historyRelease])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (map.getLayer('atlas-base-layer')) {
      map.setLayoutProperty('atlas-base-layer', 'visibility', dataVizMode ? 'none' : 'visible')
    }
    const isDark = (() => {
      const theme = document.documentElement.getAttribute('data-theme')
      if (theme === 'dark') return true
      if (theme === 'light') return false
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
    })()
    const ink = dataVizMode
      ? isDark
        ? { text: '#f8fafc', halo: 'rgba(15, 23, 32, .94)', haloWidth: 2.8, haloBlur: 0.15, selected: '#6ee7b7' }
        : { text: '#0f172a', halo: 'rgba(255, 255, 255, .96)', haloWidth: 2.8, haloBlur: 0.15, selected: '#0b4f3e' }
      : labelInk(basemap)
    for (const id of ['atlas-labels', 'atlas-admin-labels', 'atlas-ward-labels', 'atlas-road-labels']) {
      if (!map.getLayer(id)) continue
      map.setPaintProperty(id, 'text-halo-color', ink.halo)
      map.setPaintProperty(id, 'text-halo-width', ink.haloWidth)
      map.setPaintProperty(id, 'text-halo-blur', ink.haloBlur)
      map.setPaintProperty(id, 'text-color', (id === 'atlas-admin-labels' || id === 'atlas-ward-labels')
        ? ['case', ['==', ['get', 'selected'], true], ink.selected, ink.text]
        : ink.text)
    }
  }, [dataVizMode, basemap])

  useEffect(() => {
    const map = mapRef.current
    for (const id of ['atlas-road-casing', 'atlas-road-lines', 'atlas-road-labels']) {
      if (map?.getLayer(id)) map.setLayoutProperty(id, 'visibility', roadsVisible ? 'visible' : 'none')
    }
  }, [roadsVisible])

  useEffect(() => {
    const map = mapRef.current
    if (map) applyRoadSelection(map, selectedRoadRef, selectedRoadName, roadsVisible, () => focusHighwayRef.current)
  }, [selectedRoadRef, selectedRoadName, roadsVisible])

  useEffect(() => {
    const source = mapRef.current?.getSource('atlas-boundaries') as GeoJSONSource | undefined
    source?.setData({ type: 'FeatureCollection', features: boundaries as never[] })
    hoverPopupRef.current?.remove()
  }, [boundaries])

  useEffect(() => {
    const source = mapRef.current?.getSource('atlas-admin-labels') as GeoJSONSource | undefined
    source?.setData({ type: 'FeatureCollection', features: adminLabels as never[] })
  }, [adminLabels])

  useEffect(() => {
    const source = mapRef.current?.getSource('atlas-points') as GeoJSONSource | undefined
    source?.setData({ type: 'FeatureCollection', features: points.filter(feature => feature.properties.kind !== 'rain' && feature.properties.kind !== 'pm25' && feature.properties.kind !== 'road-selected') as never[] })
    const selectedBlock = mapRef.current?.getSource('atlas-selected-block') as GeoJSONSource | undefined
    selectedBlock?.setData({ type: 'FeatureCollection', features: points.filter(feature => feature.properties.kind === 'road-selected') as never[] })
    const rain = mapRef.current?.getSource('atlas-rain-heat') as GeoJSONSource | undefined
    rain?.setData({ type: 'FeatureCollection', features: points.filter(feature => feature.properties.kind === 'rain') as never[] })
    const pm25 = mapRef.current?.getSource('atlas-pm25-heat') as GeoJSONSource | undefined
    pm25?.setData({ type: 'FeatureCollection', features: points.filter(feature => feature.properties.kind === 'pm25') as never[] })
    if (mapRef.current) syncAtlasPinImages(mapRef.current, points)
  }, [points])

  useEffect(() => {
    if (!bounds) { lastBoundsKeyRef.current = null; return }
    const key = `${bounds[0][0]},${bounds[0][1]},${bounds[1][0]},${bounds[1][1]}`
    if (lastBoundsKeyRef.current === key) return
    lastBoundsKeyRef.current = key
    // A pick handler already owns the camera (search fly-to, a district or
    // palika fit of its own, zoom drill-down): stay put. Same contract the
    // 2D FitHelper honors through this shared flag.
    if (skipNextFit?.current) { skipNextFit.current = false; return }
    // Mount (or a mode switch remount): the camera already sits at the carried
    // over centre/zoom, so framing the bounds would yank the view.
    if (!mapRef.current) return
    mapRef.current.fitBounds([[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]], { padding: 70, maxZoom: 12, duration: 900 })
  }, [bounds, skipNextFit])

  // jumpTo keeps the slider in exact sync with the camera; easing per tick
  // rubber-bands. With an anchor, the camera centers on it: tilt pivots there.
  const applyPitch = (pitch: number) => {
    pitchRef.current = pitch
    setCamera(current => ({ ...current, pitch }))
    const map = mapRef.current
    if (!map) return
    const target = anchorRef.current
    map.jumpTo({ pitch, ...(target ? { center: [target.lng, target.lat] as [number, number] } : {}) })
  }

  // Slider value → camera. 360 is the dial's right end and means north, so the
  // UI keeps 360 while the map takes 0. The ref moves with the write, so the
  // map→UI sync that follows compares two fresh numbers instead of a stale one.
  const applyRotation = (bearing: number) => {
    const shown = bearing >= 360 ? 360 : bearing
    bearingRef.current = shown
    setCamera(current => ({ ...current, bearing: shown }))
    const map = mapRef.current
    if (!map) return
    const target = anchorRef.current
    map.jumpTo({ bearing: shown % 360, ...(target ? { center: [target.lng, target.lat] as [number, number] } : {}) })
  }

  // Ease back to north along the shortest arc so the compass needle glides home.
  const resetNorth = () => {
    const map = mapRef.current
    const target = anchorRef.current
    bearingRef.current = 0
    setCamera(current => ({ ...current, bearing: 0 }))
    map?.easeTo({ bearing: 0, ...(target ? { center: [target.lng, target.lat] as [number, number] } : {}), duration: 650 })
  }

  /** Camera placed relative to the anchor and riding the terrain surface:
   *  a low eye altitude gives a ground (street) view, a high one a drone view. */
  const anchorCamera = (map: MapLibreMap, target: { lng: number; lat: number }, altitudeAboveGround: number, pitch: number) => {
    const bearing = map.getBearing()
    const distanceBehindAnchor = altitudeAboveGround / Math.tan(Math.max(4, 90 - pitch) * Math.PI / 180)
    const cameraPosition = offsetLngLat(target.lng, target.lat, bearing + 180, distanceBehindAnchor)
    const groundElevation = map.queryTerrainElevation(cameraPosition) ?? map.queryTerrainElevation([target.lng, target.lat]) ?? 0
    return map.calculateCameraOptionsFromCameraLngLatAltRotation(
      cameraPosition,
      groundElevation + altitudeAboveGround,
      bearing,
      pitch,
    )
  }

  // Stand next to the pinned point: camera ~1.8 m off the ground at eye height.
  const enterGroundView = () => {
    const map = mapRef.current
    const target = anchorRef.current
    if (!map || !target) return
    const camera = anchorCamera(map, target, 1.8, 78)
    setCameraView('ground')
    map.easeTo({ ...camera, duration: 1400, essential: true })
  }

  // Hover above the pinned point like a drone: ~170 m up, pitched down 66°.
  const enterDroneView = () => {
    const map = mapRef.current
    const target = anchorRef.current
    if (!map || !target) return
    const camera = anchorCamera(map, target, 170, 66)
    setCameraView('drone')
    map.easeTo({ ...camera, duration: 1400, essential: true })
  }

  const exitView = () => {
    const map = mapRef.current
    const target = anchorRef.current
    setCameraView('free')
    if (!map) return
    map.easeTo({
      ...(target ? { center: [target.lng, target.lat] as [number, number] } : {}),
      zoom: 17,
      pitch: 70,
      duration: 1100,
      essential: true,
    })
  }

  const clearAnchor = () => {
    anchorMarkerRef.current?.remove()
    anchorMarkerRef.current = null
    anchorRef.current = null
    setAnchor(null)
    setCameraView('free')
  }

  return (
    <div ref={containerRef} className="atlas-maplibre" data-ground-view={cameraView} data-data-viz={dataVizMode ? 'true' : undefined} aria-label={flat ? 'Interactive 2D map of Nepal' : 'Interactive 3D terrain map of Nepal'}>
      {!flat && <div className="atlas-camera-controls">
        <div className="atlas-camera-toolbar">
          <button className="atlas-camera-trigger" type="button" aria-expanded={cameraOpen} onClick={() => setCameraOpen(open => !open)}>
            <CompassDial size={17} bearing={camera.bearing} /><span>{cameraView === 'ground' ? 'Ground view' : cameraView === 'drone' ? 'Drone view' : 'Camera'}</span><small>{camera.pitch}° tilt · {normBearing(camera.bearing)}°</small><ChevronDown size={13} className={cameraOpen ? 'is-open' : ''} />
          </button>
          <button className="atlas-compass-button" type="button" title="Face north" aria-label="Reset compass to north" onClick={resetNorth}>
            <CompassDial size={21} bearing={camera.bearing} /><span>N</span>
          </button>
        </div>
        {cameraOpen && <div className="atlas-camera-panel">
          {anchor && <div className="atlas-view-modes" role="group" aria-label="Pin point camera views">
            <button className={`atlas-ground-view-button${cameraView === 'ground' ? ' is-on' : ''}`} type="button" aria-pressed={cameraView === 'ground'} onClick={cameraView === 'ground' ? exitView : enterGroundView}>
              <PersonStanding size={15} />{cameraView === 'ground' ? 'Exit ground' : 'Ground view'}
            </button>
            <button className={`atlas-ground-view-button${cameraView === 'drone' ? ' is-on' : ''}`} type="button" aria-pressed={cameraView === 'drone'} onClick={cameraView === 'drone' ? exitView : enterDroneView}>
              <Send size={15} />{cameraView === 'drone' ? 'Exit drone' : 'Drone view'}
            </button>
          </div>}
          <label><span>Tilt <b>{camera.pitch}°</b></span><input aria-label="Map tilt" type="range" min="0" max="85" step="1" value={camera.pitch} onChange={event => applyPitch(Number(event.currentTarget.value))} /></label>
          <div className="atlas-camera-presets" aria-label="Tilt presets">
            {[['Flat', 0], ['Low', 45], ['Ground', 70], ['Horizon', 85]].map(([label, pitch]) => <button key={label} type="button" aria-pressed={camera.pitch === pitch} onClick={() => applyPitch(Number(pitch))}>{label}</button>)}
          </div>
          <label><span>360° rotation <b>{dialBearing(camera.bearing)}°</b></span><input aria-label="Map rotation" type="range" min="0" max="360" step="1" value={dialBearing(camera.bearing)} onChange={event => applyRotation(Number(event.currentTarget.value))} /></label>
          <div className="atlas-camera-actions">
            <button className="atlas-camera-reset" type="button" onClick={() => { bearingRef.current = 0; pitchRef.current = 70; setCameraView('free'); setCamera({ pitch: 70, bearing: 0 }); mapRef.current?.easeTo({ ...(anchor ? { center: [anchor.lng, anchor.lat] as [number, number], zoom: 17 } : {}), pitch: 70, bearing: 0, duration: 450 }) }}><RotateCcw size={13} /> Reset view</button>
            {anchor && <button className="atlas-camera-reset" type="button" onClick={clearAnchor}>Clear anchor</button>}
          </div>
          {anchor ? <small>Orbit anchored at {anchor.lat.toFixed(4)}°, {anchor.lng.toFixed(4)}°. Right-drag, Ctrl-drag or two fingers orbit · Shift-drag tilts. Ground and Drone pin the camera next to / over the point; click elsewhere to move it.</small> : <small>Click a place to pin it. Right-drag, Ctrl-drag or two fingers orbit · Shift-drag tilts.</small>}
        </div>}
      </div>
      }
      {gestureMode !== 'idle' && !initError && <div className="atlas-orbit-ring" aria-hidden="true" />}
      {gestureHint && !initError && <div className="atlas-gesture-hint" role="status"><b>Right-drag</b> or <b>Ctrl</b>+drag to orbit · <b>Shift</b>+drag to tilt · two fingers also work</div>}
      {loading && !initError && <div className="atlas-terrain-loading"><span className="atlas-terrain-spinner" /><span><strong>{flat ? 'Loading map' : 'Loading terrain'}</strong><small>{flat ? 'Preparing map layers…' : 'Preparing elevation and imagery…'}</small></span></div>}
      {initError && <div className="atlas-3d-fallback">
        <strong>{initError === 'webgl2' ? 'The map needs WebGL2' : 'The map renderer failed to load'}</strong>
        <span>Same engine Google Earth uses. Your browser couldn't create a WebGL2 context. Usually that means hardware acceleration is off. In Chrome or Edge: Settings → System → turn on “Use hardware acceleration”, then reload. Still stuck? Update your graphics driver or try another browser.</span>
        <div className="atlas-3d-fallback-actions">
          <button type="button" onClick={() => { setInitError(null); setLoading(true); setAttempt(a => a + 1) }}>Try again</button>
          {!flat && <button type="button" className="is-ghost" onClick={onFallback}>Switch to 2D</button>}
        </div>
      </div>}
    </div>
  )
}

