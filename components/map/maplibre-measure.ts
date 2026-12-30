'use client'

import { useEffect, useRef } from 'react'
import type { GeoJSONSource, Map as LibreMap, MapMouseEvent } from 'maplibre-gl'
import { traceMeasurePath, type MeasurePoint as Point } from '@/lib/measure-geometry'
import { measurementAreaLabelPoint } from './measurement-label'

const sourceId = 'atlas-measure'
const fillId = 'atlas-measure-fill'
const lineId = 'atlas-measure-line'
const pointId = 'atlas-measure-points'
const labelsId = 'atlas-measure-labels'
const areaLabelId = 'atlas-measure-area-label'
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

export function snapsToMeasureStart(map: LibreMap, points: Point[], cursor: Point, radius = 10): boolean {
  if (points.length < 3) return false
  const first = map.project(points[0])
  // Tighten the target around small plots so nearby vertices stay editable.
  for (let i = 1; i < points.length; i++) radius = Math.min(radius, first.dist(map.project(points[i])) / 2)
  return first.dist(map.project(cursor)) <= radius
}



/** One smart measure tool: an open path reports distance, an enclosed loop
 *  (clicked back on its first vertex) fills as a polygon and reports area. */
export function useMapLibreMeasure(
  map: LibreMap | null,
  active: boolean,
  closed: boolean,
  points: Point[],
  finished: boolean,
  onPoint: (point: Point) => void,
  onFinish: () => void,
  onCursor: (point: Point | null) => void,
  segmentLabel: (a: Point, b: Point) => string,
  areaLabel: string | null,
) {
  const state = useRef({ closed, points, finished, onPoint, onFinish, onCursor, segmentLabel, areaLabel })
  state.current = { closed, points, finished, onPoint, onFinish, onCursor, segmentLabel, areaLabel }
  const lastCursor = useRef<Point | undefined>(undefined)
  const render = useRef<(cursor?: Point) => void>(() => {})
  useEffect(() => {
    if (!map || !active) return
    const install = () => {
      if (map.getSource(sourceId)) return
      map.addSource(sourceId, { type: 'geojson', data: EMPTY })
      map.addLayer({ id: fillId, source: sourceId, type: 'fill', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#dc2626', 'fill-opacity': 0.12, 'fill-outline-color': '#dc2626' } })
      map.addLayer({ id: lineId, source: sourceId, type: 'line', filter: ['!=', '$type', 'Point'], paint: { 'line-color': '#dc2626', 'line-width': 2.5, 'line-dasharray': [2, 1.5] } })
      map.addLayer({
        id: pointId, source: sourceId, type: 'circle', filter: ['==', ['get', 'role'], 'vertex'],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'first'], true], 6.5, 5],
          'circle-color': ['case', ['==', ['get', 'first'], true], '#ffffff', '#dc2626'],
          'circle-stroke-width': 2,
          'circle-stroke-color': ['case', ['==', ['get', 'first'], true], '#dc2626', '#ffffff'],
        },
      })
      map.addLayer({ id: labelsId, source: sourceId, type: 'symbol', filter: ['==', ['get', 'role'], 'label'], layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, -0.8], 'text-padding': 4 }, paint: { 'text-color': '#991b1b', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } })
      map.addLayer({ id: areaLabelId, source: sourceId, type: 'symbol', filter: ['==', ['get', 'role'], 'area'], layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-padding': 2, 'text-anchor': 'center', 'text-allow-overlap': true }, paint: { 'text-color': '#991b1b', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } })
      render.current(lastCursor.current)
    }
    render.current = cursor => {
      const { points: vertices, closed: isClosed, finished: done, areaLabel: aLabel } = state.current
      const fixed = vertices.map(({ lng, lat }) => [lng, lat] as [number, number])
      const closedShape = (isClosed || !!aLabel) && fixed.length >= 3
      const pathVertices = !closedShape && !done && cursor && fixed.length ? [...vertices, cursor] : vertices
      const path = traceMeasurePath(pathVertices, closedShape).map(({ lng, lat }) => [lng, lat])
      const labelVertices = closedShape ? [...vertices, vertices[0]] : pathVertices
      const screen = vertices.map(point => map.project(point))
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
      for (const { x, y } of screen) {
        left = Math.min(left, x)
        top = Math.min(top, y)
        right = Math.max(right, x)
        bottom = Math.max(bottom, y)
      }
      const width = right - left
      const height = bottom - top
      const compact = screen.length === 0 || Math.hypot(width, height) < 36
      const features: GeoJSON.Feature[] = []
      const shownVertices: typeof screen = []
      // Keep a single start handle while drawing. A finished tiny shape only needs its outline.
      if (!compact || (!isClosed && !done)) {
        fixed.forEach((coordinates, i) => {
          const point = screen[i]
          if ((compact && i > 0) || shownVertices.some(other => point.dist(other) < 18)) return
          shownVertices.push(point)
          features.push({ type: 'Feature', geometry: { type: 'Point', coordinates }, properties: { role: 'vertex', first: i === 0 } })
        })
      }
      if (path.length > 1) features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: path }, properties: {} })
      if (closedShape) features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [path] }, properties: {} })
      // Preserve the total-area label even for a few square metres. Skip
      // competing edge labels near the center instead of pushing it away.
      const areaCenter = closedShape && aLabel ? measurementAreaLabelPoint(vertices) : null
      const areaScreen = areaCenter ? map.project(areaCenter) : null
      for (let i = 1; i < labelVertices.length; i++) {
        const a = labelVertices[i - 1], b = labelVertices[i]
        const start = screen[i - 1]
        const end = screen[i] ?? (closedShape ? screen[0] : map.project(b))
        if (start.dist(end) < 60) continue
        const midpoint = { lng: (a.lng + b.lng) / 2, lat: (a.lat + b.lat) / 2 }
        const middle = map.project(midpoint)
        if (areaScreen && Math.abs(middle.x - areaScreen.x) < Math.max(36, (aLabel?.length ?? 0) * 4 + 14) && Math.abs(middle.y - areaScreen.y) < 24) continue
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [(a.lng + b.lng) / 2, (a.lat + b.lat) / 2] }, properties: { role: 'label', label: state.current.segmentLabel(a, b) } })
      }
      if (areaCenter && aLabel) {
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [areaCenter.lng, areaCenter.lat] }, properties: { role: 'area', label: aLabel } })
      }
      void map.getSource<GeoJSONSource>(sourceId)?.setData({ type: 'FeatureCollection', features })
    }
    if (map.getStyle()) install()
    map.on('style.load', install)
    map.doubleClickZoom.disable()
    map.getContainer().classList.add('atlas-measuring')
    let raf = 0
    const scheduleRender = () => {
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0
        state.current.onCursor(lastCursor.current ?? null)
        render.current(lastCursor.current)
      })
    }
    const move = ({ lngLat }: MapMouseEvent) => {
      lastCursor.current = lngLat
      scheduleRender()
    }
    const leave = () => {
      lastCursor.current = undefined
      scheduleRender()
    }
    const click = ({ lngLat, originalEvent }: MapMouseEvent) => {
      if (originalEvent.detail < 2) state.current.onPoint(lngLat)
    }
    const finish = () => state.current.onFinish()
    map.on('mousemove', move)
    map.on('mouseout', leave)
    map.on('zoom', scheduleRender)
    map.on('click', click)
    map.on('dblclick', finish)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      lastCursor.current = undefined
      render.current = () => {}
      map.off('style.load', install)
      map.off('mousemove', move)
      map.off('mouseout', leave)
      map.off('zoom', scheduleRender)
      map.off('click', click)
      map.off('dblclick', finish)
      map.doubleClickZoom.enable()
      map.getContainer().classList.remove('atlas-measuring')
      for (const id of [areaLabelId, labelsId, pointId, lineId, fillId]) if (map.getLayer(id)) map.removeLayer(id)
      if (map.getSource(sourceId)) map.removeSource(sourceId)
    }
  }, [map, active])
  useEffect(() => { render.current(lastCursor.current) }, [closed, points, finished, areaLabel])
}
