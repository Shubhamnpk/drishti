'use client'

import { useEffect, useRef } from 'react'
import type { GeoJSONSource, Map as LibreMap, MapMouseEvent } from 'maplibre-gl'

type Point = { lat: number; lng: number }
const sourceId = 'atlas-measure'
const fillId = 'atlas-measure-fill'
const lineId = 'atlas-measure-line'
const pointId = 'atlas-measure-points'
const labelsId = 'atlas-measure-labels'
const areaLabelId = 'atlas-measure-area-label'
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

/** Metres within which a hover or click snaps to the first vertex (12 screen px).
 *  Pass the same zoom the map reports elsewhere (2D uses zoom + 1). */
export function closeSnapMeters(lat: number, displayZoom: number): number {
  const mpp = 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, displayZoom)
  return Math.max(15, mpp * 12)
}

function haversineM(a: Point, b: Point): number {
  const R = 6371000
  const dLat = (b.lat - a.lat) * Math.PI / 180
  const dLng = (b.lng - a.lng) * Math.PI / 180
  const s = Math.sin(dLat / 2) ** 2
    + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

function polygonCentroid(pts: Point[]): Point {
  let twiceArea = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    const cross = p.lng * q.lat - q.lng * p.lat
    twiceArea += cross
    cx += (p.lng + q.lng) * cross
    cy += (p.lat + q.lat) * cross
  }
  if (Math.abs(twiceArea) < 1e-12) {
    return {
      lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length,
      lng: pts.reduce((s, p) => s + p.lng, 0) / pts.length,
    }
  }
  return { lng: cx / (3 * twiceArea), lat: cy / (3 * twiceArea) }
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
      map.addLayer({ id: labelsId, source: sourceId, type: 'symbol', filter: ['==', ['get', 'role'], 'label'], layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, -0.8], 'text-allow-overlap': true }, paint: { 'text-color': '#991b1b', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } })
      map.addLayer({ id: areaLabelId, source: sourceId, type: 'symbol', filter: ['==', ['get', 'role'], 'area'], layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#991b1b', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } })
      render.current(lastCursor.current)
    }
    render.current = cursor => {
      const { points: vertices, closed: isClosed, finished: done, areaLabel: aLabel } = state.current
      const fixed = vertices.map(({ lng, lat }) => [lng, lat] as [number, number])
      const canClose = !done && !isClosed && fixed.length >= 3 && !!cursor
      const snap = canClose && haversineM(vertices[0], cursor) < closeSnapMeters(cursor.lat, map.getZoom() + 1)
      const closedShape = (isClosed || snap) && fixed.length >= 3
      const path: [number, number][] = closedShape
        ? [...fixed, fixed[0]]
        : (!done && cursor && fixed.length ? [...fixed, [cursor.lng, cursor.lat]] : fixed)
      const features: GeoJSON.Feature[] = fixed.map((coordinates, i) => ({
        type: 'Feature', geometry: { type: 'Point', coordinates }, properties: { role: 'vertex', first: i === 0 },
      }))
      if (path.length > 1) features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: path }, properties: {} })
      if (closedShape) features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...fixed, fixed[0]]] }, properties: {} })
      for (let i = 1; i < path.length; i++) {
        const [ax, ay] = path[i - 1]
        const [bx, by] = path[i]
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [(ax + bx) / 2, (ay + by) / 2] }, properties: { role: 'label', label: state.current.segmentLabel({ lat: ay, lng: ax }, { lat: by, lng: bx }) } })
      }
      if (closedShape && aLabel) {
        const center = polygonCentroid(vertices)
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [center.lng, center.lat] }, properties: { role: 'area', label: aLabel } })
      }
      void map.getSource<GeoJSONSource>(sourceId)?.setData({ type: 'FeatureCollection', features })
    }
    if (map.getStyle()) install()
    map.on('style.load', install)
    map.doubleClickZoom.disable()
    map.getContainer().classList.add('atlas-measuring')
    let raf = 0
    const move = ({ lngLat }: MapMouseEvent) => {
      lastCursor.current = lngLat
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; state.current.onCursor(lastCursor.current ?? null); render.current(lastCursor.current) })
    }
    const leave = () => {
      lastCursor.current = undefined
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; state.current.onCursor(null); render.current(undefined) })
    }
    const click = ({ lngLat }: MapMouseEvent) => state.current.onPoint(lngLat)
    const finish = () => state.current.onFinish()
    map.on('mousemove', move)
    map.on('mouseout', leave)
    map.on('click', click)
    map.on('dblclick', finish)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      lastCursor.current = undefined
      render.current = () => {}
      map.off('style.load', install)
      map.off('mousemove', move)
      map.off('mouseout', leave)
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
