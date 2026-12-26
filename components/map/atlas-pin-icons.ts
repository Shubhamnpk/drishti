'use client'

// MapLibre pin iconography: the old Leaflet marker art (hydro drop+bolt,
// weather sky pins, quake house, hazard glyphs, river waves, headquarters
// markers, place pin, GPS dot) rasterised once per icon key and registered as
// MapLibre style images. Symbol layers stay on the GPU, so hundreds of pins
// cost about nothing compared to DOM markers.
//
// Every icon is drawn in a 36-unit box with a 32-unit badge centred at (18,18)
// and registered at pixelRatio 2, so `icon-size: 1` renders the badge at 32 CSS
// px and the feature's `pinScale` scales it to the size the old map used.

import type { Map as LibreMap } from 'maplibre-gl'
import type { SkyKind } from '@/lib/condition'
import { hazardPinArt, safeHazardColor } from '@/lib/hazard-svg'
import { quakePinArt, skyMarkerArt } from '@/lib/sky-svg'

const VIEW = 36
const PIXEL_RATIO = 2
const CANVAS_PX = VIEW * PIXEL_RATIO
const BADGE_PX = 32

const SHADOW = `<defs><filter id="s" x="-35%" y="-35%" width="170%" height="170%"><feDropShadow dx="0" dy="1.1" stdDeviation="1.15" flood-color="#0b1220" flood-opacity=".34"/></filter></defs>`

const HYDRO_THEME: Record<string, [string, string, string]> = {
  operation: ['#22c55e', '#15803d', '#14532d'],
  generation: ['#3b82f6', '#1d4ed8', '#1e3a8a'],
  survey: ['#f59e0b', '#b45309', '#7c2d12'],
}

const RIVER_COLOR: Record<string, string> = {
  ok: '#16a34a',
  warn: '#d97706',
  danger: '#dc2626',
}

// ---------------------------------------------------------------------------
// Icon key builders (used by the map's point builder)

const HEX6 = /^#?[0-9a-f]{6}$/i

export function hydroIcon(kind: string): string {
  return `hydro:${kind in HYDRO_THEME ? kind : 'operation'}`
}

/** Old sizing: capacity in MW decides the badge diameter (12, 17, 24 or 30 px). */
export function hydroPinScale(mw: number): number {
  const px = mw >= 300 ? 30 : mw >= 100 ? 24 : mw >= 10 ? 17 : 12
  return px / BADGE_PX
}

export function riverIcon(level: string): string {
  return `river:${level in RIVER_COLOR ? level : 'ok'}`
}
export const RIVER_PIN_SCALE = 22 / BADGE_PX

export function quakeIcon(color: string, variant: 'big' | 'past' | null = null): string {
  const hex = HEX6.test(color) ? color.replace('#', '').toLowerCase() : 'f59e0b'
  return `quake:${hex}${variant ? `:${variant}` : ''}`
}

export function skyIcon(kind: SkyKind, night: boolean): string {
  return `sky:${kind}${night ? ':night' : ''}`
}

export function capitalIcon(level: 'country' | 'province' | 'district'): string {
  return `capital:${level}`
}

export function incidentIcon(id: number | null | undefined, color?: string | null): string {
  const token = safeHazardColor(color).replace(/^#/, '')
  return `incident:${Number.isFinite(id) ? Number(id) : 0}:${token}`
}
export const INCIDENT_PIN_SCALE = 20 / BADGE_PX

// ---------------------------------------------------------------------------
// SVG art (36-unit viewBox)

function hydroSvg(kind: string): string {
  const [c1, c2, dark] = HYDRO_THEME[kind] ?? HYDRO_THEME.operation
  return `<defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="15.25" fill="url(#hg)" stroke="#ffffff" stroke-width="1.5"/></g>` +
    `<g transform="translate(18 18) scale(.86) translate(-12 -12)">` +
    `<path d="M12 1.9c.3 0 .56.15.74.39C14.3 4.6 18.2 10 18.2 13.5A6.2 6.2 0 0 1 5.8 13.5C5.8 10 9.7 4.6 11.26 2.29A.92.92 0 0 1 12 1.9z" fill="#ffffff"/>` +
    `<path d="M13.7 7.1 8.7 14.1h3.4l-1.9 6.4 5.4-8h-3.4z" fill="${dark}"/></g>`
}

function riverSvg(level: string): string {
  const color = RIVER_COLOR[level] ?? RIVER_COLOR.ok
  return `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="15" fill="${color}" stroke="#ffffff" stroke-width="2"/></g>` +
    `<g transform="translate(18 18) scale(.72) translate(-12 -15)" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round">` +
    `<path d="M2 12c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0"/><path d="M2 18c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0"/></g>`
}

function incidentSvg(id: number, color: string): string {
  return `${SHADOW}<g filter="url(#s)" transform="translate(2 2) scale(1.33333)">${hazardPinArt(id, color)}</g>`
}

function quakeSvg(color: string, variant?: string): string {
  const halo = variant === 'big' ? `<circle cx="18" cy="18" r="17.1" fill="none" stroke="${color}" stroke-opacity=".42" stroke-width="1.5"/>` : ''
  const body = `${halo}<g filter="url(#s)"><circle cx="18" cy="18" r="15.25" fill="#f8fafc" stroke="#d6dee8" stroke-width="1.5"/></g>` +
    `<g transform="translate(5 5)" stroke-linecap="round" stroke-linejoin="round">${quakePinArt(color)}</g>`
  return `${SHADOW}${variant === 'past' ? `<g opacity=".8">${body}</g>` : body}`
}

function skySvg(kind: SkyKind, night: boolean): string {
  return `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="15.25" fill="#fbfdff" stroke="#cbd6e2" stroke-width="1.5"/></g>` +
    `<g transform="translate(5 5)">${skyMarkerArt(kind, night)}</g>`
}

function capitalSvg(level: string): string {
  if (level === 'province') return `${SHADOW}<g filter="url(#s)"><rect x="11.5" y="11.5" width="13" height="13" rx="3" fill="#2563eb" stroke="#ffffff" stroke-width="2"/></g>`
  if (level === 'district') return `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="5.5" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/></g>`
  return `${SHADOW}<g filter="url(#s)" transform="rotate(-45 18 18)"><rect x="10.5" y="10.5" width="15" height="15" rx="4" fill="#dc2626" stroke="#ffffff" stroke-width="2"/></g>`
}

const PLACE_SVG = `${SHADOW}<g filter="url(#s)" transform="rotate(-45 18 18)">` +
  `<path d="M13 23 L13 18 A5 5 0 0 1 18 13 A5 5 0 0 1 23 18 A5 5 0 0 1 18 23 Z" fill="#dc2626" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/></g>`

const GPS_SVG = `<circle cx="18" cy="18" r="14" fill="rgba(37,99,235,.22)" stroke="rgba(37,99,235,.5)" stroke-width="1.5"/>` +
  `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="7" fill="#2563eb" stroke="#ffffff" stroke-width="2.5"/></g>`

const FALLBACK_SVG = `${SHADOW}<g filter="url(#s)"><circle cx="18" cy="18" r="8" fill="#2563eb" stroke="#ffffff" stroke-width="2"/></g>`

/** Complete SVG document for one icon key. Unknown keys get a neutral dot. */
export function pinSvg(key: string): string {
  const [family, a, b] = key.split(':')
  let body = FALLBACK_SVG
  if (family === 'hydro') body = hydroSvg(a)
  else if (family === 'river') body = riverSvg(a)
  else if (family === 'incident') body = incidentSvg(Number(a), b && /^[0-9a-f]{3,8}$/i.test(b) ? `#${b}` : (b ?? '#7c3aed'))
  else if (family === 'quake') body = quakeSvg(/^[0-9a-f]{6}$/i.test(a) ? `#${a}` : '#f59e0b', b)
  else if (family === 'sky') body = skySvg((a as SkyKind) || 'partly', b === 'night')
  else if (family === 'capital') body = capitalSvg(a)
  else if (family === 'place') body = PLACE_SVG
  else if (family === 'gps') body = GPS_SVG
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_PX}" height="${CANVAS_PX}" viewBox="0 0 ${VIEW} ${VIEW}">${body}</svg>`
}

// ---------------------------------------------------------------------------
// Rasterise + register with MapLibre

const imageCache = new Map<string, Promise<ImageData>>()

function rasterizePin(svg: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = CANVAS_PX
      canvas.height = CANVAS_PX
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('2D canvas unavailable')); return }
      ctx.drawImage(img, 0, 0, CANVAS_PX, CANVAS_PX)
      resolve(ctx.getImageData(0, 0, CANVAS_PX, CANVAS_PX))
    }
    img.onerror = () => reject(new Error('Pin SVG could not be decoded'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

type PointLike = { properties?: Record<string, unknown> | null }

/** Rasterise any pin icons present in `points` that the map does not have yet.
 *  Safe to call on every points update: in-flight and finished icons are cached,
 *  and failures never throw (the fallback path simply retries next update). */
export function syncAtlasPinImages(map: LibreMap, points: readonly PointLike[]): void {
  const seen = new Set<string>()
  for (const feature of points) {
    const key = feature.properties?.icon
    if (typeof key !== 'string' || !key || seen.has(key)) continue
    seen.add(key)
    let loaded: boolean
    try { loaded = map.hasImage(key) } catch { return }
    if (loaded) continue
    let pending = imageCache.get(key)
    if (!pending) {
      pending = rasterizePin(pinSvg(key))
      imageCache.set(key, pending)
      pending.catch(() => { imageCache.delete(key) })
    }
    void pending.then(image => {
      try {
        if (!map.hasImage(key)) map.addImage(key, image, { pixelRatio: PIXEL_RATIO })
      } catch { /* map was removed while the icon was rasterising */ }
    }).catch(() => {})
  }
}
