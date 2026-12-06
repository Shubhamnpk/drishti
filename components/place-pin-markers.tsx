'use client'

import L from 'leaflet'
import { Marker, Popup, Tooltip } from 'react-leaflet'

export type MapPlacePin = {
  title: string
  lat: number
  lon: number
  url: string
  note?: string
  image?: string | null
  extract?: string
  sitelinks?: number
}

let cachedPinIcon: L.DivIcon | null = null

function getPinIcon(): L.DivIcon {
  if (!cachedPinIcon) {
    cachedPinIcon = L.divIcon({
      className: 'place-pin-icon',
      iconSize: [26, 32],
      iconAnchor: [13, 31],
      popupAnchor: [0, -28],
      tooltipAnchor: [0, -26],
      html: `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="32" viewBox="0 0 26 32" fill="none" aria-hidden="true">
        <path d="M13 1.5C6.65 1.5 1.5 6.65 1.5 13c0 8.2 9.95 16.45 11.02 17.32a.78.78 0 0 0 .96 0C14.55 29.45 24.5 21.2 24.5 13 24.5 6.65 19.35 1.5 13 1.5Z" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/>
        <path d="M13 1.5C6.65 1.5 1.5 6.65 1.5 13c0 8.2 9.95 16.45 11.02 17.32a.78.78 0 0 0 .96 0C14.55 29.45 24.5 21.2 24.5 13 24.5 6.65 19.35 1.5 13 1.5Z" stroke="#92400e" stroke-opacity="0.45" stroke-width="0.9"/>
        <path d="m13 7.6 1.48 3 3.31.48-2.4 2.34.57 3.3L13 15.16l-2.96 1.56.57-3.3-2.4-2.34 3.31-.48L13 7.6Z" fill="#ffffff"/>
      </svg>`,
    })
  }
  return cachedPinIcon
}

function shortExtract(text?: string): string | null {
  if (!text) return null
  const clean = text.trim()
  if (!clean) return null
  return clean.length > 110 ? `${clean.slice(0, 107)}…` : clean
}

export function PlacePinMarkers({ places }: { places: MapPlacePin[] }) {
  if (!places.length) return null
  const icon = getPinIcon()

  return (
    <>
      {places.map(place => {
        const note = place.note ?? (place.sitelinks ? `${place.sitelinks} Wikipedia editions` : undefined)
        const blurb = shortExtract(place.extract)
        return (
          <Marker
            key={`place-${place.title}-${place.lat}-${place.lon}`}
            position={[place.lat, place.lon]}
            icon={icon}
            zIndexOffset={400}
          >
            <Tooltip direction="top" offset={[0, -26]}>
              <strong>{place.title}</strong>
              {note && <span style={{ display: 'block', fontSize: '10px', opacity: 0.78 }}>{note}</span>}
            </Tooltip>
            <Popup maxWidth={230}>
              <div className="place-map-popup">
                {place.image && <img src={place.image} alt={place.title} loading="lazy" />}
                <strong>{place.title}</strong>
                {note && <span className="place-map-popup-note">{note}</span>}
                {blurb && <p>{blurb}</p>}
                <a href={place.url} target="_blank" rel="noreferrer">Open on Wikipedia ↗</a>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </>
  )
}
