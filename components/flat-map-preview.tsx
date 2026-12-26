'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import * as maplibregl from 'maplibre-gl'
import type { Map as LibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { fetchBipadRoadBlocks } from '@/lib/bipad'
import { canonDistrictKey, fetchLocalDistricts, fetchLocalMunicipalities, fetchProvinceShapes } from '@/lib/district-geo'
import { loadHighway, roadRefKey } from '@/lib/prebuilt-highways'

type View = 'district' | 'highway'
const empty: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
const districtName = 'Kathmandu'
const highwayRef = 'NH01'

function boundary(feature: Record<string, unknown>, kind: string, name: string): GeoJSON.Feature {
  return {
    type: 'Feature',
    geometry: feature.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon,
    properties: { kind, name },
  }
}

export function FlatMapPreview() {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<LibreMap | null>(null)
  const [view, setView] = useState<View>('district')
  const [status, setStatus] = useState('Loading map…')

  useEffect(() => {
    if (!container.current) return
    let instance: LibreMap
    try {
      maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())
      instance = new maplibregl.Map({
        container: container.current,
        center: [85.32, 27.72],
        zoom: 9,
        maxPitch: 0,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tileSize: 256,
              tiles: ['a', 'b', 'c'].map(host => `https://${host}.tile.openstreetmap.org/{z}/{x}/{y}.png`),
              maxzoom: 19,
              attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
            },
            boundaries: { type: 'geojson', data: empty },
            highway: { type: 'geojson', data: empty, tolerance: 0, attribution: 'Highway geometry © OpenStreetMap contributors' },
            reports: { type: 'geojson', data: empty, attribution: 'Road reports via BIPAD' },
          },
          layers: [
            { id: 'background', type: 'background', paint: { 'background-color': '#eef2f0' } },
            { id: 'basemap', type: 'raster', source: 'osm' },
            { id: 'municipality-fill', type: 'fill', source: 'boundaries', filter: ['==', ['get', 'kind'], 'municipality'], paint: { 'fill-color': '#0f766e', 'fill-opacity': 0.06 } },
            { id: 'boundary-line', type: 'line', source: 'boundaries', paint: { 'line-color': ['match', ['get', 'kind'], 'province', '#94a3b8', 'district', '#64748b', '#0f766e'], 'line-width': 1.2 } },
            { id: 'highway-casing', type: 'line', source: 'highway', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 7 } },
            { id: 'highway-line', type: 'line', source: 'highway', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#b45309', 'line-width': 4.6 } },
            { id: 'road-report', type: 'circle', source: 'reports', paint: {
              'circle-radius': ['case', ['boolean', ['feature-state', 'selected'], false], 9, 5],
              'circle-color': ['match', ['get', 'status'], 'CLOSED', '#dc2626', 'PARTIAL_OPEN', '#f59e0b', 'OPEN', '#16a34a', '#64748b'],
              'circle-stroke-width': ['case', ['boolean', ['feature-state', 'selected'], false], 3, 1.5],
              'circle-stroke-color': ['case', ['boolean', ['feature-state', 'selected'], false], '#2563eb', '#fff'],
            } },
          ],
        },
      })
    } catch {
      setStatus('The preview requires a browser with working WebGL.')
      return
    }
    instance.touchZoomRotate.disableRotation()
    let selected: string | number | undefined
    const popup = new maplibregl.Popup({ offset: 10 })
    popup.on('close', () => {
      if (selected != null) instance.removeFeatureState({ source: 'reports', id: selected })
      selected = undefined
    })
    instance.once('style.load', () => setMap(instance))
    instance.on('click', 'road-report', event => {
      const report = event.features?.[0]
      if (!report) return
      popup.remove()
      selected = report.id
      if (selected != null) instance.setFeatureState({ source: 'reports', id: selected }, { selected: true })
      popup.setLngLat(event.lngLat).setText([report.properties.name, report.properties.label, report.properties.cause].filter(Boolean).join(' · ')).addTo(instance)
    })
    instance.on('mouseenter', 'road-report', () => { instance.getCanvas().style.cursor = 'pointer' })
    instance.on('mouseleave', 'road-report', () => { instance.getCanvas().style.cursor = '' })
    return () => { popup.remove(); instance.remove() }
  }, [])

  useEffect(() => {
    if (!map) return
    let cancelled = false
    setStatus('Loading map layers…')
    const update = async () => {
      const provinces = await fetchProvinceShapes()
      const outlines = provinces.features.map(feature => boundary(feature, 'province', ''))
      if (view === 'district') {
        const [districts, municipalities] = await Promise.all([fetchLocalDistricts(3), fetchLocalMunicipalities('Bagmati')])
        if (cancelled) return
        const active = municipalities.filter(municipality => municipality.district === canonDistrictKey(districtName))
        map.getSource<maplibregl.GeoJSONSource>('boundaries')?.setData({
          type: 'FeatureCollection',
          features: [
            ...outlines,
            ...districts.map(district => boundary(district.feature, 'district', district.name)),
            ...active.map(municipality => boundary(municipality.feature, 'municipality', municipality.name)),
          ],
        })
        map.getSource<maplibregl.GeoJSONSource>('highway')?.setData(empty)
        map.getSource<maplibregl.GeoJSONSource>('reports')?.setData(empty)
        map.jumpTo({ center: [85.32, 27.72], zoom: 9 })
        setStatus(active.length ? `${active.length} Kathmandu municipality boundaries` : 'Kathmandu municipality boundaries unavailable')
      } else {
        const [route, reports] = await Promise.all([loadHighway(highwayRef), fetchBipadRoadBlocks()])
        if (cancelled) return
        const features: GeoJSON.Feature<GeoJSON.Point>[] = reports.results.flatMap(report => {
          if (!report.point || roadRefKey(report.roadRefno) !== roadRefKey(highwayRef)) return []
          const status = report.status ?? ''
          const label = status === 'CLOSED' ? 'Closed' : status === 'PARTIAL_OPEN' ? 'Partially open' : status === 'OPEN' ? 'Reopened' : 'Status unknown'
          return [{
            type: 'Feature' as const,
            id: report.id,
            geometry: { type: 'Point' as const, coordinates: report.point.coordinates },
            properties: { name: report.location || report.title, status, label, cause: report.closureReason },
          }]
        })
        map.getSource<maplibregl.GeoJSONSource>('boundaries')?.setData({ type: 'FeatureCollection', features: outlines })
        map.getSource<maplibregl.GeoJSONSource>('highway')?.setData(route)
        map.getSource<maplibregl.GeoJSONSource>('reports')?.setData({ type: 'FeatureCollection', features })
        const bounds = new maplibregl.LngLatBounds()
        for (const line of route.geometry.coordinates) for (const [lng, lat] of line) bounds.extend([lng, lat])
        map.fitBounds(bounds, { padding: 48, duration: 0 })
        setStatus(`${features.length} mapped road reports`)
      }
    }
    void update().catch(() => { if (!cancelled) setStatus('Some map layers could not be loaded.') })
    return () => { cancelled = true }
  }, [map, view])

  return (
    <>
      <div className="atlas-map">
        <div ref={container} className="size-full bg-[#eef2f0]" aria-label="Flat MapLibre map of Nepal" />
      </div>
      <div className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-lg border border-line-light bg-card p-3 shadow-md">
        <Link href="/map" className="text-xs text-accent">← National map</Link>
        <h1 className="my-2 text-base font-semibold">Flat map preview</h1>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={view === 'district'} onClick={() => setView('district')} className="rounded-md border border-line-light px-2 py-1.5 text-xs aria-pressed:bg-sunken">Kathmandu district</button>
          <button type="button" aria-pressed={view === 'highway'} onClick={() => setView('highway')} className="rounded-md border border-line-light px-2 py-1.5 text-xs aria-pressed:bg-sunken">NH01 · East–West Highway</button>
        </div>
        <p role="status" className="mb-0 mt-2 text-xs text-secondary">{status}</p>
      </div>
    </>
  )
}
