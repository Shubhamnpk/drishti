'use client'

import { useEffect, useMemo, useState } from 'react'
import { fetchProvinceShapes } from '@/lib/district-geo'
import { PROVINCES } from '@/lib/geo-constants'

type Ring = [number, number][]
type Feature = { name: string; slug: string; rings: Ring[][] }

const slugByName = new Map(PROVINCES.map(p => [p.name.toLowerCase(), p.slug]))

export function ProvinceMiniMap() {
  const [features, setFeatures] = useState<Feature[] | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchProvinceShapes()
      .then(fc => {
        if (cancelled) return
        const parsed: Feature[] = []
        for (const f of fc.features) {
          const props = (f.properties ?? {}) as { name?: unknown }
          const name = String(props.name ?? '')
          const slug = slugByName.get(name.toLowerCase())
          const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined
          if (!slug || !geom) continue
          const polys: [number, number][][][] = geom.type === 'Polygon'
            ? [geom.coordinates as [number, number][][]]
            : geom.type === 'MultiPolygon'
              ? (geom.coordinates as [number, number][][][])
              : []
          const rings = polys.map(poly => poly.map(ring => {
            const step = Math.max(1, Math.floor(ring.length / 900))
            return ring.filter((_, i) => i % step === 0 || i === ring.length - 1)
          }))
          if (rings.length) parsed.push({ name, slug, rings })
        }
        setFeatures(parsed)
      })
      .catch(() => { if (!cancelled) setFeatures([]) })
    return () => { cancelled = true }
  }, [])

  const model = useMemo(() => {
    if (!features?.length) return null
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
    for (const f of features) for (const poly of f.rings) for (const ring of poly) for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
    const W = 560, H = 300, pad = 10
    const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
    const ox = (W - (maxLon - minLon) * scale) / 2
    const oy = (H - (maxLat - minLat) * scale) / 2
    const px = (lon: number) => ox + (lon - minLon) * scale
    const py = (lat: number) => H - (oy + (lat - minLat) * scale)
    const inRing = (lon: number, lat: number, ring: Ring) => {
      let inside = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i]
        const [xj, yj] = ring[j]
        if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
      }
      return inside
    }
    const shapes = features.map(f => {
      let d = ''
      let cLon = Infinity, cMaxLon = -Infinity, cLat = Infinity, cMaxLat = -Infinity
      for (const poly of f.rings) for (const ring of poly) {
        ring.forEach(([lon, lat], i) => {
          d += `${i === 0 ? 'M' : 'L'}${px(lon).toFixed(1)},${py(lat).toFixed(1)}`
          if (lon < cLon) cLon = lon
          if (lon > cMaxLon) cMaxLon = lon
          if (lat < cLat) cLat = lat
          if (lat > cMaxLat) cMaxLat = lat
        })
        d += 'Z'
      }
      // Label point: deepest inside point (pole of inaccessibility, coarse
      // grid), so the text sits inside the shape, never over the border.
      const inShape = (lon: number, lat: number) => f.rings.some(poly =>
        inRing(lon, lat, poly[0]) && !poly.slice(1).some(hole => inRing(lon, lat, hole)))
      let bestLon = (cLon + cMaxLon) / 2
      let bestLat = (cLat + cMaxLat) / 2
      let bestScore = -1
      const verts = f.rings.flatMap(poly => poly[0])
      for (let gx = 0; gx <= 28; gx++) for (let gy = 0; gy <= 28; gy++) {
        const lon = cLon + ((cMaxLon - cLon) * gx) / 28
        const lat = cLat + ((cMaxLat - cLat) * gy) / 28
        if (!inShape(lon, lat)) continue
        let score = Infinity
        for (const [vx, vy] of verts) {
          const dx = (lon - vx) * 0.88
          const dy = lat - vy
          const dist = dx * dx + dy * dy
          if (dist < score) score = dist
        }
        if (score > bestScore) { bestScore = score; bestLon = lon; bestLat = lat }
      }
      // Width available on the label line, in viewBox units, to size the text in.
      const crossings: number[] = []
      for (const poly of f.rings) {
        const ring = poly[0]
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [xi, yi] = ring[i]
          const [xj, yj] = ring[j]
          if ((yi > bestLat) !== (yj > bestLat)) crossings.push(xi + ((xj - xi) * (bestLat - yi)) / (yj - yi))
        }
      }
      crossings.sort((a, b) => a - b)
      let segW = (cMaxLon - cLon) * scale
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        if (bestLon >= crossings[k] && bestLon <= crossings[k + 1]) { segW = (crossings[k + 1] - crossings[k]) * scale; break }
      }
      const label = f.name.toUpperCase()
      const labelSize = Math.max(7.5, Math.min(12.5, ((segW * 0.82) / Math.max(1, label.length)) / 0.62))
      return { ...f, d, cx: px(bestLon), cy: py(bestLat), labelSize }
    })
    return { shapes, W, H }
  }, [features])

  if (features !== null && features.length === 0) return null

  return (
    <div>
      {model ? (
        <svg viewBox={`0 0 ${model.W} ${model.H}`} className="h-auto w-full" role="img" aria-label="Map of Nepal by province">
          {model.shapes.map(s => (
            <a key={s.slug} href={`/provinces/${s.slug}`} aria-label={`${s.name} province profile`}
              onMouseEnter={() => setHovered(s.slug)} onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(s.slug)} onBlur={() => setHovered(null)}>
              <title>{s.name}</title>
              <path d={s.d} fillRule="evenodd"
                style={{
                  fill: 'var(--accent)',
                  fillOpacity: hovered === s.slug ? 0.32 : 0.1,
                  stroke: 'var(--accent)',
                  strokeOpacity: hovered === s.slug ? 1 : 0.45,
                  strokeWidth: hovered === s.slug ? 1.4 : 1,
                  strokeLinejoin: 'round',
                  cursor: 'pointer',
                  filter: hovered === s.slug ? 'drop-shadow(0 2px 3px rgba(13,124,95,.28))' : undefined,
                  transition: 'fill-opacity .18s ease, stroke-opacity .18s ease, filter .18s ease',
                }} />
            </a>
          ))}
          {model.shapes.map(s => (
            <text key={`label-${s.slug}`} x={s.cx} y={s.cy} textAnchor="middle" dominantBaseline="middle"
              pointerEvents="none"
              style={{ fontSize: s.labelSize, letterSpacing: s.name.length > 8 ? '0.02em' : '0.06em', fontWeight: hovered === s.slug ? 800 : 600, fill: hovered === s.slug ? 'var(--text)' : 'var(--text-secondary)', paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3.5, transition: 'fill .18s ease' }}>
              {s.name.toUpperCase()}
            </text>
          ))}
        </svg>
      ) : (
        <div className="grid aspect-[560/300] place-items-center text-xs text-tertiary">Loading map…</div>
      )}
    </div>
  )
}
