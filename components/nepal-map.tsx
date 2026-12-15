'use client'

import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup, GeoJSON, useMap, type GeoJSONProps } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { shiftCollection } from '@/lib/district-geo'
import { PlacePinMarkers, type MapPlacePin } from '@/components/place-pin-markers'

export type NepalMapDistrict = {
  name: string
  slug: string
  lat: number
  lon: number
}

export type NepalMapAttraction = MapPlacePin

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [24, 24] })
    else if (points.length === 1) map.setView(points[0], 7)
  }, [map, points])
  return null
}

export function NepalMap({ geoSlugs, capital, districts, attractions = [] }: {
  geoSlugs: string[]
  capital: { name: string; lat: number; lon: number }
  districts: NepalMapDistrict[]
  attractions?: NepalMapAttraction[]
}) {
  const [shapes, setShapes] = useState<GeoJSONProps['data'][]>([])

  useEffect(() => {
    let cancelled = false
    Promise.all(
      geoSlugs.map(slug =>
        fetch(`/geo/provinces/${slug}.geojson`)
          .then(res => (res.ok ? res.json() : null))
          .catch(() => null),
      ),
    ).then(results => {
      if (!cancelled) setShapes(results.filter(Boolean).map(shiftCollection) as GeoJSONProps['data'][])
    })
    return () => {
      cancelled = true
    }
  }, [geoSlugs])

  const points = useMemo<[number, number][]>(() => [
    [capital.lat, capital.lon],
    ...districts.map(d => [d.lat, d.lon] as [number, number]),
    ...attractions.map(a => [a.lat, a.lon] as [number, number]),
  ], [capital.lat, capital.lon, districts, attractions])

  return (
    <MapContainer
      center={[capital.lat, capital.lon]}
      zoom={7}
      scrollWheelZoom={false}
      attributionControl={false}
      preferCanvas
      style={{ height: '100%', width: '100%', background: '#eef2f0' }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      <FitBounds points={points} />
      {shapes.map((shape, index) => (
        <GeoJSON
          key={index}
          data={shape}
          interactive={false}
          style={{ color: '#0d7c5f', weight: 1.2, fillColor: '#0d7c5f', fillOpacity: 0.05 }}
        />
      ))}
      {districts.map(district => (
        <CircleMarker
          key={district.slug}
          center={[district.lat, district.lon]}
          radius={4}
          pathOptions={{ color: '#0b4f3e', fillColor: '#0d7c5f', fillOpacity: 0.5, weight: 1.2 }}
        >
          <Tooltip direction="top" offset={[0, -5]}>
            {district.name}
          </Tooltip>
          <Popup>
            <a href={`/districts/${district.slug}`}>Open {district.name} district</a>
          </Popup>
        </CircleMarker>
      ))}
      <PlacePinMarkers places={attractions} />
      <CircleMarker
        center={[capital.lat, capital.lon]}
        radius={9}
        pathOptions={{ color: '#7c2d12', fillColor: '#ea580c', fillOpacity: 0.7, weight: 2 }}
      >
        <Tooltip permanent direction="top" offset={[0, -8]}>{`${capital.name} · capital`}</Tooltip>
      </CircleMarker>
    </MapContainer>
  )
}

export default NepalMap
