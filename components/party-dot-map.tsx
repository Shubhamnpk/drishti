'use client'

import { useLanguage } from '@/components/language-provider'
import { politicalMessage, politicalNumber, politicalPlace, partyMapCount } from '@/lib/political-locale'


import { ChartTooltip, chartPointerAnchor } from './chart-tooltip'
import { useEffect, useMemo, useId, useState } from 'react'
import { fetchProvinceShapes } from '@/lib/district-geo'

export type PartyPlace = {
  name: string
  slug: string
  lon?: number
  lat?: number
  /** Largest party in this place under the active filter, null when none. */
  partyLabel: string | null
  partyNameNe?: string | null
  /** Cross-tier breakdown for the default all-tiers view, when present. */
  detail?: string | null
  detailNe?: string | null
  /** Short party name for the legend, where one exists. */
  partyShort?: string | null
  partyColor: string | null
  share: number
  topCount: number
  total: number
}

type Ring = [number, number][]

function inRing(lon: number, lat: number, ring: Ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const NO_PARTY_COLOR = '#8a94a6'

/** Nepal as a dense dot matrix in the parties hero: a uniform grid clipped to
 *  the country, coloured by the active filter. District modes colour each dot
 *  by its nearest district's leading party; the national mode colours by
 *  province. Grey dots have no leader under the current filter. */
export function PartyDotMap({ districts, provinces, mode, caption, titleNoun }: {
  districts: PartyPlace[]
  provinces: PartyPlace[]
  mode: 'district' | 'province'
  caption: string
  titleNoun: string
}) {
  const { locale, t } = useLanguage()
  const [polys, setPolys] = useState<{ slug: string; rings: Ring[] }[] | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchProvinceShapes()
      .then(fc => {
        if (cancelled) return
        const parsed: { slug: string; rings: Ring[] }[] = []
        for (const f of fc.features) {
          const props = (f.properties ?? {}) as { name?: unknown }
          const name = String(props.name ?? '').toLowerCase()
          const slug = name === 'sudurpashchim' ? 'sudurpashchim' : name
          const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined
          if (!slug || !geom) continue
          const raw = (geom.type === 'Polygon'
            ? [geom.coordinates]
            : geom.type === 'MultiPolygon'
              ? geom.coordinates
              : []) as Ring[][]
          for (const poly of raw) {
            parsed.push({
              slug,
              rings: poly.map(ring => {
                const step = Math.max(1, Math.floor(ring.length / 600))
                return ring.filter((_, i) => i % step === 0 || i === ring.length - 1)
              }),
            })
          }
        }
        setPolys(parsed)
      })
      .catch(() => { if (!cancelled) setPolys([]) })
    return () => { cancelled = true }
  }, [])

  const model = useMemo(() => {
    if (!polys?.length) return null
    const provinceBySlug = new Map(provinces.map(p => [p.slug, p]))
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
    for (const s of polys) for (const ring of s.rings) for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
    const W = 560, H = 300, pad = 12
    const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
    const ox = (W - (maxLon - minLon) * scale) / 2
    const oy = (H - (maxLat - minLat) * scale) / 2
    const px = (lon: number) => ox + (lon - minLon) * scale
    const py = (lat: number) => H - (oy + (lat - minLat) * scale)

    const cols = 76
    const rows = 40
    const dots: { x: number; y: number; place: PartyPlace }[] = []
    for (let gy = 0; gy <= rows; gy++) {
      for (let gx = 0; gx <= cols; gx++) {
        const lon = minLon + ((maxLon - minLon) * gx) / cols
        const lat = maxLat - ((maxLat - minLat) * gy) / rows
        let hitSlug: string | null = null
        for (const s of polys) {
          if (inRing(lon, lat, s.rings[0]) && !s.rings.slice(1).some(hole => inRing(lon, lat, hole))) { hitSlug = s.slug; break }
        }
        if (!hitSlug) continue
        let place: PartyPlace | undefined
        if (mode === 'province') {
          place = provinceBySlug.get(hitSlug)
        } else {
          let best = Infinity
          for (const d of districts) {
            if (d.lon == null || d.lat == null) continue
            const dx = (lon - d.lon) * 0.88
            const dy = lat - d.lat
            const dist = dx * dx + dy * dy
            if (dist < best) { best = dist; place = d }
          }
        }
        if (place) dots.push({ x: px(lon), y: py(lat), place })
      }
    }
    return { dots, W, H }
  }, [polys, districts, provinces, mode])

  const legend = useMemo(() => {
    const source = mode === 'province' ? provinces : districts
    const byParty = new Map<string, { label: string; labelNe?: string | null; color: string; places: number }>()
    for (const p of source) {
      if (!p.partyLabel || !p.partyColor) continue
      const key = p.partyShort ?? p.partyLabel
      const entry = byParty.get(key) ?? { label: key, labelNe: p.partyNameNe, color: p.partyColor, places: 0 }
      entry.places++
      byParty.set(key, entry)
    }
    return [...byParty.values()].sort((a, b) => b.places - a.places).slice(0, 6)
  }, [districts, provinces, mode])

  const tooltipId = useId()
  const [tip, setTip] = useState<{ place: PartyPlace; x: number; y: number } | null>(null)
  const moveTip = (place: PartyPlace) => (e: React.MouseEvent) => {
    setTip({ place, ...chartPointerAnchor(e) })
  }

  if (polys !== null && polys.length === 0) return null

  return (
    <div className="relative w-full justify-self-end" style={{ alignSelf: 'start' }}>
      {model ? (
        <svg viewBox={`0 0 ${model.W} ${model.H}`} className="h-auto w-full" role="img" aria-label={t(politicalMessage("Dot map of Nepal coloured by the leading party under the current filter"))}
          onMouseLeave={() => setTip(null)}>
          {model.dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={2.6}
              fill={d.place.partyColor ?? NO_PARTY_COLOR}
              fillOpacity={tip && tip.place.slug !== d.place.slug ? 0.3 : d.place.partyColor ? 0.92 : 0.5}
              style={{ transition: 'fill-opacity .15s ease', cursor: 'pointer' }}
              onMouseEnter={moveTip(d.place)} onMouseMove={moveTip(d.place)} onClick={moveTip(d.place)} />
          ))}
        </svg>
      ) : (
        <div className="aspect-[560/300] w-full animate-pulse rounded-xl bg-sunken" aria-hidden />
      )}
      {tip && (
        <ChartTooltip id={tooltipId} anchor={tip}>
          <div className="max-w-[220px]">
          <p className="text-type-label font-bold leading-tight text-ink">{t(politicalPlace(tip.place.name))}</p>
          {tip.place.partyLabel ? (
            <>
              <p className="mt-1 flex items-center gap-1.5 text-type-label font-semibold leading-tight text-secondary">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: tip.place.partyColor ?? NO_PARTY_COLOR }} />
                {t(politicalMessage(tip.place.partyLabel, tip.place.partyNameNe))}
              </p>
              <p className="mt-0.5 text-type-label leading-snug text-tertiary">
                {(locale === 'ne' ? tip.place.detailNe ?? tip.place.detail : tip.place.detail) ?? t(partyMapCount(tip.place.topCount.toLocaleString('en-IN'), tip.place.total.toLocaleString('en-IN'), titleNoun, Math.round(tip.place.share * 100)))}
              </p>
            </>
          ) : (
            <p className="mt-1 text-type-label leading-snug text-tertiary">{t(politicalMessage("No party leader counted here under the current filter."))}</p>
          )}
          </div>
        </ChartTooltip>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        {legend.map(item => (
          <span key={item.label} title={item.label} className="inline-flex min-w-0 max-w-[180px] items-center gap-1.5 text-type-label text-secondary">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color }} />
            <span className="truncate">{t(politicalMessage(item.label, item.labelNe))}</span>
            <span className="shrink-0 text-type-caption text-tertiary">· {t(politicalNumber(item.places))}{mode === 'province' ? (' ' + t(politicalMessage(item.places === 1 ? 'province' : 'provinces'))) : ''}</span>
          </span>
        ))}
      </div>
      <p className="mt-1 text-type-label leading-snug text-tertiary">{t(politicalMessage(caption))}</p>
    </div>
  )
}
