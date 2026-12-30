'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { Atlas3DFeature } from '@/components/national-map-3d'
import { pinSvg } from './atlas-pin-icons'
import { OsmRoads } from '@/components/osm-roads'
import { isArcgisRasterTemplate } from '@/lib/arcgis-raster'
import { ResilientRasterLayer } from './resilient-raster-layer'
import { traceMeasurePath, type MeasurePoint } from '@/lib/measure-geometry'
import { measurementAreaLabelPoint } from './measurement-label'
import { installPanGlide } from './pan-glide'
import { savedMeasurementFeatures, SAVED_MEASUREMENT_MIN_ZOOM } from './saved-measurement-layer'
import type { SavedMeasureArea } from './saved-measures'

type Bounds = [[number, number], [number, number]]
type Props = {
  center: MeasurePoint; zoom: number; bounds: Bounds | null; skipNextFit: { current: boolean }
  tileUrl: string | null; maxNativeZoom: number; background: string
  boundaries: Atlas3DFeature[]; adminLabels: Atlas3DFeature[]; points: Atlas3DFeature[]
  roadsVisible: boolean; selectedRoadRef: string | null
  savedMeasurements: SavedMeasureArea[]; selectedSavedMeasurementId: string | null
  inspecting?: boolean; measuring: boolean; measurePoints: MeasurePoint[]; measureClosed: boolean; measureDone: boolean
  measureCursor: MeasurePoint | null; measureLabel: string | null
  onMeasurePoint: (point: MeasurePoint) => void; onMeasureFinish: () => void
  onMeasureCursor: (point: MeasurePoint | null) => void
  onSelect: (kind: string, id: string) => void; onEmptyClick: (point: MeasurePoint) => void
  onMove: (lat: number, lng: number, zoom: number) => void
  onZoom: (lat: number, lng: number, zoom: number, userGesture: boolean) => void
  onReady: (map: L.Map | null) => void
}

function label(text: string, selected = false) {
  const node = document.createElement('span')
  node.textContent = text
  Object.assign(node.style, { whiteSpace: 'nowrap', fontWeight: selected ? '800' : '650', fontSize: 'var(--type-label)',
    color: selected ? '#0b4f3e' : '#334155', textShadow: '0 0 3px white, 0 0 3px white, 0 0 3px white',
    background: 'rgba(255,255,255,.82)', borderRadius: '4px', padding: '2px 4px' })
  return node
}

function AtlasOverlays(props: Props) {
  const map = useMap()
  const latest = useRef(props)
  latest.current = props
  const lastBounds = useRef<string | null>(null)
  useEffect(() => {
    // Keep vector/marker panes beneath Drishti's floating controls.
    const roads = map.getPane('selectedRoad') ?? map.createPane('selectedRoad')
    roads.style.zIndex = '450'
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => map.invalidateSize())
    ro?.observe(map.getContainer())
    const moved = () => {
      const { lat, lng } = map.getCenter()
      latest.current.onMove(lat, lng, map.getZoom())
    }
    let lastGesture = 0
    const gesture = () => { lastGesture = Date.now() }
    const container = map.getContainer()
    let cameraMoving = false
    const startMove = () => { cameraMoving = true }
    const finishMove = () => { cameraMoving = false }
    map.on('movestart', startMove).on('moveend', finishMove)
    const removePanGlide = installPanGlide(container, {
      enabled: () => !latest.current.measuring && !latest.current.inspecting,
      moving: () => cameraMoving,
      center: () => map.getCenter(),
      glide: (x, y, duration) => map.panBy([x, y], { animate: true, duration: duration / 1000, easeLinearity: 0.25 }),
    })
    container.addEventListener('wheel', gesture, { passive: true }); container.addEventListener('touchstart', gesture, { passive: true }); container.addEventListener('dblclick', gesture); container.addEventListener('keydown', gesture)
    const zoomed = () => {
      const { lat, lng } = map.getCenter()
      latest.current.onZoom(lat, lng, map.getZoom(), Date.now() - lastGesture < 1200)
    }
    const clicked = (e: L.LeafletMouseEvent) => {
      if (latest.current.measuring) {
        if (e.originalEvent.detail < 2) latest.current.onMeasurePoint(e.latlng)
      } else latest.current.onEmptyClick(e.latlng)
    }
    const mouseMove = (e: L.LeafletMouseEvent) => {
      if (latest.current.measuring) latest.current.onMeasureCursor(e.latlng)
    }
    const mouseOut = () => latest.current.onMeasureCursor(null)
    const doubleClick = () => { if (latest.current.measuring) latest.current.onMeasureFinish() }
    map.on('moveend', moved).on('zoomend', zoomed).on('click', clicked)
      .on('mousemove', mouseMove).on('mouseout', mouseOut).on('dblclick', doubleClick)
    latest.current.onReady(map)
    return () => {
      ro?.disconnect()
      removePanGlide()
      map.off('movestart', startMove).off('moveend', finishMove)
      container.removeEventListener('wheel', gesture); container.removeEventListener('touchstart', gesture); container.removeEventListener('dblclick', gesture); container.removeEventListener('keydown', gesture)
      map.off('moveend', moved).off('zoomend', zoomed).off('click', clicked)
        .off('mousemove', mouseMove).off('mouseout', mouseOut).off('dblclick', doubleClick)
      latest.current.onReady(null)
    }
  }, [map])
  useEffect(() => {
    const bounds = props.bounds
    const key = bounds ? JSON.stringify(bounds) : null
    if (key === lastBounds.current) return
    lastBounds.current = key
    if (!bounds) return
    if (props.skipNextFit.current) { props.skipNextFit.current = false; return }
    map.fitBounds(bounds, { padding: [65, 65], maxZoom: 13, animate: false })
  }, [map, props.bounds, props.skipNextFit])

  useEffect(() => {
    const pieces = props.boundaries.filter(f => f.geometry && Number(f.properties.weight ?? 1) > 0)
    const group = L.geoJSON({ type: 'FeatureCollection', features: pieces } as GeoJSON.FeatureCollection, {
      interactive: !props.measuring && !props.inspecting,
      style: f => {
        const p = f?.properties ?? {}
        return { color: String(p.color ?? '#64748b'), weight: Number(p.weight ?? 1),
          fillColor: String(p.fillColor ?? p.color ?? '#64748b'),
          fillOpacity: Number(p.fillOpacity ?? 0.04), opacity: 0.95 }
      },
      onEachFeature: (feature, layer) => {
        const p = feature.properties ?? {}
        if (!props.measuring && !props.inspecting) {
          layer.on('click', (e: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e.originalEvent)
            latest.current.onSelect(String(p.kind ?? ''), String(p.itemId ?? ''))
          })
          if (p.isDataWash) layer.bindTooltip(label(String(p.label ?? p.itemId)), { sticky: true })
        }
      },
      bubblingMouseEvents: false,
    }).addTo(map)
    return () => { group.remove() }
  }, [map, props.boundaries, props.measuring, props.inspecting])

  useEffect(() => {
    const group = L.layerGroup().addTo(map)
    for (const f of [...props.adminLabels, ...props.points]) {
      if (f.geometry?.type !== 'Point') continue
      const [lng, lat] = f.geometry.coordinates
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
      const p = f.properties
      const isAdmin = props.adminLabels.includes(f)
      const title = String(p.label ?? p.itemId ?? '')
      let layer: L.Marker | L.CircleMarker
      if (isAdmin) {
        layer = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: label(title, Boolean(p.selected)), iconSize: [0, 0], iconAnchor: [0, 0] }),
          interactive: !props.measuring && !props.inspecting, keyboard: !props.measuring && !props.inspecting, bubblingMouseEvents: false, title })
      } else if (p.icon) {
        const size = Math.max(12, Math.min(44, 36 * Number(p.pinScale ?? 1)))
        const node = document.createElement('span')
        // pinSvg returns only locally generated artwork, never external HTML.
        node.innerHTML = pinSvg(String(p.icon))
        const svg = node.querySelector('svg')
        svg?.setAttribute('width', String(size)); svg?.setAttribute('height', String(size))
        layer = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: node, iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
          interactive: !props.measuring && !props.inspecting, keyboard: !props.measuring && !props.inspecting, bubblingMouseEvents: false, title })
      } else {
        layer = L.circleMarker([lat, lng], { radius: Number(p.size ?? 5), color: '#fff', weight: 1.25, fillColor: String(p.color ?? '#0f766e'),
          fillOpacity: 0.9, interactive: !props.measuring && !props.inspecting, bubblingMouseEvents: false })
      }
      if (!props.measuring && !props.inspecting) {
        if (!isAdmin) layer.bindTooltip(label(title), { direction: 'top' })
        layer.on('click', (e: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e.originalEvent)
          latest.current.onSelect(p.kind === 'road-selected' ? 'road' : String(p.kind ?? ''), String(p.itemId ?? ''))
        })
      }
      group.addLayer(layer)
    }
    return () => { group.remove() }
  }, [map, props.adminLabels, props.points, props.measuring, props.inspecting])

  useEffect(() => {
    if (!props.measuring || props.measureDone) return
    map.doubleClickZoom.disable()
    map.getContainer().classList.add('atlas-measuring')
    return () => { map.doubleClickZoom.enable(); map.getContainer().classList.remove('atlas-measuring') }
  }, [map, props.measuring, props.measureDone, props.inspecting])

  // The same collection source as 3D. Keep names and geometry visible even
  // when the editor is closed; selection never changes the camera.
  useEffect(() => {
    const interactive = (!props.measuring || props.measureDone) && !props.inspecting
    const group = L.geoJSON(savedMeasurementFeatures(props.savedMeasurements, props.selectedSavedMeasurementId, props.zoom >= SAVED_MEASUREMENT_MIN_ZOOM), {
      style: { color: '#0f766e', weight: 3, fillOpacity: .21, interactive, bubblingMouseEvents: false },
      pointToLayer: (feature, latlng) => {
        const caption = label(String(feature.properties?.name ?? ''), true)
        Object.assign(caption.style, { display: 'inline-block', transform: 'translate(-50%, 5px)', boxShadow: '0 1px 4px #0003' })
        return L.marker(latlng, {
          icon: L.divIcon({ className: 'atlas-saved-measurement-label', html: caption, iconSize: [0, 0], iconAnchor: [0, 0] }),
          title: String(feature.properties?.name ?? ''), interactive, keyboard: interactive, bubblingMouseEvents: false,
        })
      },
      onEachFeature: (feature, layer) => {
        if (interactive) layer.on('click', (event: L.LeafletMouseEvent) => {
          if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent)
          const id = feature.properties?.id
          if (typeof id === 'string') latest.current.onSelect('saved-measurement', id)
        })
      },
    }).addTo(map)
    return () => { group.remove() }
  }, [map, props.savedMeasurements, props.selectedSavedMeasurementId, props.measuring, props.measureDone, props.inspecting, props.zoom >= SAVED_MEASUREMENT_MIN_ZOOM])

  useEffect(() => {
    if (!props.measuring) return
    const group = L.layerGroup().addTo(map)
    const points = props.measurePoints
    const vertices = !props.measureClosed && !props.measureDone && props.measureCursor ? [...points, props.measureCursor] : points
    const path = traceMeasurePath(vertices, props.measureClosed).map(({ lat, lng }) => L.latLng(lat, lng))
    if (path.length > 1) {
      if (props.measureClosed) L.polygon(path, { color: '#0d9488', weight: 3, fillOpacity: .20, interactive: false }).addTo(group)
      else L.polyline(path, { color: '#0d9488', weight: 3, interactive: false }).addTo(group)
    }
    for (const point of points) L.circleMarker(point, { radius: 5, color: '#0d9488', fillColor: '#fff', fillOpacity: 1, weight: 2, interactive: false }).addTo(group)
    if (props.measureClosed && props.measureLabel && path.length > 2) {
      const center = measurementAreaLabelPoint(points)
      const caption = label(props.measureLabel, true)
      // A zero-size Leaflet divIcon is anchored exactly at the centroid;
      // center its content on that anchor rather than stretching rightward.
      Object.assign(caption.style, { display: 'inline-block', transform: 'translate(-50%, -50%)', pointerEvents: 'none' })
      L.marker(center, { interactive: false, icon: L.divIcon({ className: 'atlas-measure-area-label', html: caption, iconSize: [0, 0], iconAnchor: [0, 0] }) }).addTo(group)
    }
    return () => { group.remove() }
  }, [map, props.measuring, props.measurePoints, props.measureClosed, props.measureDone, props.measureCursor, props.measureLabel])

  return props.roadsVisible && !props.measuring && !props.inspecting
    ? <OsmRoads visible selectedRef={props.selectedRoadRef} color="#b45309" onSelectRef={(ref, name) => latest.current.onSelect('highway', ref + '|' + (name ?? ''))} />
    : null
}

/** Leaflet mounts only after compatibility mode is chosen. Shared atlas state lives in NationalMap. */
export function LeafletAtlas(props: Props) {
  return <MapContainer center={props.center} zoom={props.zoom} zoomControl={false} attributionControl={false}
    minZoom={2} maxZoom={23} zoomSnap={0.25} inertia={typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches} inertiaDeceleration={2400} inertiaMaxSpeed={850} easeLinearity={0.25} preferCanvas style={{ width: '100%', height: '100%', background: props.background, zIndex: 0 }}
    aria-label="Interactive 2D map of Nepal (compatibility mode)">
    {props.tileUrl && (isArcgisRasterTemplate(props.tileUrl)
      ? <ResilientRasterLayer key={props.tileUrl} url={props.tileUrl} maxNativeZoom={props.maxNativeZoom} />
      : <TileLayer key={props.tileUrl} url={props.tileUrl} maxNativeZoom={props.maxNativeZoom} maxZoom={23} />)}
    <AtlasOverlays {...props} />
  </MapContainer>
}
