'use client'

import { useEffect, useRef } from 'react'
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import { areaFeature, type SavedMeasureArea } from './saved-measures'
import { measurementAreaLabelPoint } from './measurement-label'
import { measureEdge, edgePoint } from '@/lib/measure-geometry'

export const SAVED_MEASUREMENT_MIN_ZOOM = 13
const SOURCE = 'atlas-saved-measurements'
const FILL = 'atlas-saved-measurement-fill'
const LINE = 'atlas-saved-measurement-line'
const PIN = 'atlas-saved-measurement-pin'
const LABEL = 'atlas-saved-measurement-label'
const PICK_LAYERS = [LABEL, PIN, LINE, FILL]

function lineLabelPoint(points: SavedMeasureArea['points']) {
  const edges = points.slice(1).map((p, i) => measureEdge(points[i], p))
  let remaining = edges.reduce((sum, edge) => sum + edge.s13, 0) / 2
  for (const edge of edges) {
    if (remaining <= edge.s13) return edgePoint(edge, remaining)
    remaining -= edge.s13
  }
  return points[0]
}

/** Browser-local collection geometry, never a second data store. */
export function savedMeasurementFeatures(areas: SavedMeasureArea[], selectedId: string | null, showUnselected = true): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = []
  for (const area of areas) {
    if (area.points.length < (area.kind === 'line' ? 2 : 3)) continue
    const selected = area.id === selectedId
    if (!showUnselected && !selected) continue
    // The active editor draws its own shape; retain just the saved name.
    if (!selected) {
      const feature = areaFeature(area)
      features.push({ ...feature, properties: { id: area.id, name: area.name, role: 'shape' } } as GeoJSON.Feature)
    }
    const p = area.kind === 'line' ? lineLabelPoint(area.points) : measurementAreaLabelPoint(area.points)
    features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }, properties: { id: area.id, name: area.name, role: 'label', selected } })
  }
  return { type: 'FeatureCollection', features }
}

export function pickSavedMeasurement(map: MapLibreMap, point: MapMouseEvent['point']): string | null {
  const layers = PICK_LAYERS.filter(id => map.getLayer(id))
  if (!layers.length) return null
  // Lines and tiny plots have a modest click target, not just a one-pixel stroke.
  const features = map.queryRenderedFeatures([[point.x - 5, point.y - 5], [point.x + 5, point.y + 5]], { layers })
  const hit = PICK_LAYERS.flatMap(layer => features.filter(feature => feature.layer.id === layer))[0]
  const id = hit?.properties?.id
  return typeof id === 'string' ? id : null
}

export function useSavedMeasurementLayer(map: MapLibreMap | null, areas: SavedMeasureArea[], selectedId: string | null, showUnselected = true) {
  const latest = useRef({ areas, selectedId, showUnselected })
  latest.current = { areas, selectedId, showUnselected }
  useEffect(() => {
    if (!map) return
    const install = () => {
      if (map.getSource(SOURCE)) return
      const { areas, selectedId, showUnselected } = latest.current
      map.addSource(SOURCE, { type: 'geojson', data: savedMeasurementFeatures(areas, selectedId, showUnselected) })
      map.addLayer({ id: FILL, source: SOURCE, type: 'fill', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#0d9488', 'fill-opacity': 0.21 } })
      map.addLayer({ id: LINE, source: SOURCE, type: 'line', filter: ['!=', '$type', 'Point'], paint: { 'line-color': '#0f766e', 'line-width': 3, 'line-opacity': 0.95 } })
      map.addLayer({ id: PIN, source: SOURCE, type: 'circle', filter: ['==', ['get', 'role'], 'label'], paint: { 'circle-radius': ['case', ['==', ['get', 'selected'], true], 5, 4], 'circle-color': '#0f766e', 'circle-stroke-width': 1.5, 'circle-stroke-color': '#fff' } })
      map.addLayer({ id: LABEL, source: SOURCE, type: 'symbol', filter: ['==', ['get', 'role'], 'label'], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 13, 'text-offset': [0, 0.8], 'text-anchor': 'top', 'text-max-width': 16, 'text-padding': 3 }, paint: { 'text-color': '#fff', 'text-halo-color': '#134e4a', 'text-halo-width': 1.8 } })
    }
    if (map.getStyle()) install()
    map.on('style.load', install)
    return () => {
      map.off('style.load', install)
      for (const id of PICK_LAYERS) if (map.getLayer(id)) map.removeLayer(id)
      if (map.getSource(SOURCE)) map.removeSource(SOURCE)
    }
  }, [map])
  useEffect(() => {
    if (map) void map.getSource<GeoJSONSource>(SOURCE)?.setData(savedMeasurementFeatures(areas, selectedId, showUnselected))
  }, [map, areas, selectedId, showUnselected])
}
