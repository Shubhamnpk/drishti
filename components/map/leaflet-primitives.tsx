'use client'

import { useEffect, type ReactNode } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

/** Fits the Leaflet map view to `points` (or centers on a single point). */
export function FitBounds({
  points,
  padding = [26, 26],
  fallbackZoom = 7,
  maxZoom,
}: {
  points: [number, number][]
  padding?: [number, number]
  fallbackZoom?: number
  maxZoom?: number
}) {
  const map = useMap()
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(points, maxZoom != null ? { padding, maxZoom } : { padding })
    } else if (points.length === 1) {
      map.setView(points[0], maxZoom ?? fallbackZoom)
    }
  }, [fallbackZoom, map, maxZoom, padding, points])
  return null
}

/** Shared non-scroll-hijacking OpenStreetMap base map used across place locator maps. */
export function OsmMapShell({
  center,
  zoom,
  children,
}: {
  center: [number, number]
  zoom: number
  children: ReactNode
}) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      attributionControl={false}
      preferCanvas
      style={{ height: '100%', width: '100%', background: '#eef2f0' }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      {children}
    </MapContainer>
  )
}
