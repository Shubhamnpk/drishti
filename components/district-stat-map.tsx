'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { GraduationCap, Home, Maximize2, Mountain, Users, X } from 'lucide-react'
import { fetchLocalMunicipalities, municipalitiesOfDistrict, normName, canonDistrictKey, shiftCollection } from '@/lib/district-geo'
import { districtVital } from '@/lib/district-vital'
import { fetchNsoWardPopulation, nsoDistrictCode, nsoMunicipalityCode, nsoProvinceCodeForName } from '@/lib/nso-census'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import historyPopulation from '@/lib/map-data/nso/history-population.json'
import historyHouseholds from '@/lib/map-data/nso/history-households.json'
import historyLiteracy from '@/lib/map-data/nso/history-literacy-total.json'

const nf = new Intl.NumberFormat('en-IN')

export type DistrictStatMetric = 'population' | 'households' | 'literacy' | 'area'
export type DistrictStatCardData = { metric: DistrictStatMetric; label: string; value: string; note?: string }
export type DistrictPalikaValue = {
  slug: string
  name: string
  population: number | null
  households: number | null
  literacy: number | null
  areaSqKm: number | null
}

const METRIC_ICON = {
  population: <Users size={15} />,
  households: <Home size={15} />,
  literacy: <GraduationCap size={15} />,
  area: <Mountain size={15} />,
} as const

const METRICS: Record<DistrictStatMetric, { unit: (v: number) => string; ramp: [number[], number[]]; log: boolean; source: string }> = {
  population: { log: true, ramp: [[253, 230, 171], [180, 83, 9]], unit: v => `${nf.format(Math.round(v))} people`, source: 'BIPAD Census 2021 palika rows' },
  households: { log: true, ramp: [[253, 230, 171], [180, 83, 9]], unit: v => `${nf.format(Math.round(v))} households`, source: 'BIPAD Census 2021 palika rows' },
  literacy: { log: false, ramp: [[209, 231, 221], [13, 124, 95]], unit: v => `${v.toFixed(1)}% literate (age 5+)`, source: 'BIPAD Census 2021 palika rows' },
  area: { log: true, ramp: [[253, 230, 171], [180, 83, 9]], unit: v => `${nf.format(Math.round(v * 10) / 10)} km²`, source: 'OCHA COD boundary areas (palika-facts snapshot)' },
}

/** Metric value of one palika row, with the area field named for what it is. */
export function palikaValue(p: DistrictPalikaValue, metric: DistrictStatMetric): number | null {
  return metric === 'area' ? p.areaSqKm : p[metric]
}

/** Shape spellings drift from the canonical names (Budhanilakantha vs
 *  Budhanilkhantha), so an exact normalized match first, then a near match. */
function nearNormMatch(norm: string, candidates: string[]): string | null {
  if (candidates.includes(norm)) return norm
  for (const c of candidates) {
    if (Math.abs(c.length - norm.length) > 2) continue
    let prev = Array.from({ length: c.length + 1 }, (_, i) => i)
    for (let i = 1; i <= norm.length; i++) {
      const cur = [i]
      for (let j = 1; j <= c.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (norm[i - 1] === c[j - 1] ? 0 : 1)))
      prev = cur
    }
    if (prev[c.length] <= 2) return c
  }
  return null
}

function rampColor([lo, hi]: [number[], number[]], t: number) {
  const mix = (i: number) => Math.round(lo[i] + (hi[i] - lo[i]) * t)
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`
}

type Ring = [number, number][]
type Shape = { name: string; norm: string; d: string }

function usePalikaShapes(provinceName: string, districtName: string) {
  const [shapes, setShapes] = useState<Shape[] | null>(null)
  useEffect(() => {
    let cancelled = false
    fetchLocalMunicipalities(provinceName)
      .then(all => {
        if (cancelled) return
        const locals = municipalitiesOfDistrict(all, districtName)
        const parsed: Shape[] = []
        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
        const raw: { name: string; rings: Ring[][] }[] = []
        for (const m of locals) {
          const geom = m.feature.geometry as { type?: string; coordinates?: unknown } | undefined
          if (!geom) continue
          const polys: [number, number][][][] = geom.type === 'Polygon'
            ? [geom.coordinates as [number, number][][]]
            : geom.type === 'MultiPolygon' ? (geom.coordinates as [number, number][][][]) : []
          const rings = polys.map(poly => poly.map(ring => {
            const step = Math.max(1, Math.floor(ring.length / 160))
            return ring.filter((_, i) => i % step === 0 || i === ring.length - 1)
          }))
          if (!rings.length) continue
          for (const poly of rings) for (const ring of poly) for (const [lon, lat] of ring) {
            if (lon < minLon) minLon = lon
            if (lon > maxLon) maxLon = lon
            if (lat < minLat) minLat = lat
            if (lat > maxLat) maxLat = lat
          }
          raw.push({ name: m.name, rings })
        }
        if (!raw.length || !Number.isFinite(minLon)) { setShapes([]); return }
        const W = 640, H = 420, pad = 14
        const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
        const ox = (W - (maxLon - minLon) * scale) / 2
        const oy = (H - (maxLat - minLat) * scale) / 2
        const px = (lon: number) => ox + (lon - minLon) * scale
        const py = (lat: number) => H - (oy + (lat - minLat) * scale)
        for (const s of raw) {
          let d = ''
          for (const poly of s.rings) for (const ring of poly) {
            ring.forEach(([lon, lat], i) => { d += `${i === 0 ? 'M' : 'L'}${px(lon).toFixed(1)},${py(lat).toFixed(1)}` })
            d += 'Z'
          }
          parsed.push({ name: s.name, norm: normName(s.name), d })
        }
        setShapes(parsed)
      })
      .catch(() => { if (!cancelled) setShapes([]) })
    return () => { cancelled = true }
  }, [provinceName, districtName])
  return shapes
}

function districtHistory(metric: DistrictStatMetric, districtName: string): { title: string; rows: [string, string][]; note: string } {
  const pick = (file: { years: Record<string, Record<string, number | null>> }, year: string) => {
    const rows = file.years[year]
    if (!rows) return null
    const key = Object.keys(rows).find(k => canonDistrictKey(k) === canonDistrictKey(districtName))
    return key ? rows[key] : null
  }
  if (metric === 'area') return {
    title: `${districtName} area over time`,
    rows: [['Boundary area', 'unchanged by censuses']],
    note: 'Land area does not move between censuses. Palika lines were redrawn under the federal structure, so an individual palika area reflects its current boundary.',
  }
  const file = metric === 'population' ? historyPopulation : metric === 'households' ? historyHouseholds : historyLiteracy
  const fmt = metric === 'literacy' ? (v: number) => `${v.toFixed(1)}%` : (v: number) => nf.format(Math.round(v))
  const y2011 = pick(file, '2011')
  const y2021 = pick(file, '2021')
  const rows: [string, string][] = []
  if (y2011 != null) rows.push(['2011', fmt(y2011)])
  if (y2021 != null) rows.push(['2021', fmt(y2021)])
  return {
    title: `${districtName} district, census to census`,
    rows: rows.length ? rows : [['2021', 'published']],
    note: y2011 == null
      ? 'No 2011 figure for this district on its current boundary: it was formed by splitting an older district after that census.'
      : 'District totals across the two censuses. Palikas only exist in their current form since the 2017 federal restructuring, so the trend is shown at district level.',
  }
}

type WardFeature = { properties?: { palika?: string; ward?: number | string; name?: string }; geometry?: { type?: string; coordinates?: unknown } }

/** Approximate polygon area in km² from lon/lat rings (display shading only). */
function ringAreaKm2(ring: [number, number][], latScale: number) {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    sum += x1 * y2 - x2 * y1
  }
  return Math.abs(sum / 2) * 111.32 * latScale * 110.57
}

function wardAreaKm2(geom: { type?: string; coordinates?: unknown }): number {
  const polys: [number, number][][][] = geom.type === 'Polygon'
    ? [geom.coordinates as [number, number][][]]
    : geom.type === 'MultiPolygon' ? (geom.coordinates as [number, number][][][]) : []
  let total = 0
  for (const poly of polys) {
    if (!poly.length) continue
    const lat0 = poly[0][0]?.[1] ?? 28
    const latScale = Math.cos((lat0 * Math.PI) / 180)
    poly.forEach((ring, i) => { total += (i === 0 ? 1 : -1) * ringAreaKm2(ring, latScale) })
  }
  return total
}

/** Ward-level view of one palika: community ward boundaries shaded by the
 *  Census 2021 ward population where published, else by ward area. */
function WardView({ districtSlug, palikaSlug, palikaName, provinceName }: {
  districtSlug: string
  palikaSlug: string
  palikaName: string
  provinceName: string
}) {
  const [features, setFeatures] = useState<WardFeature[] | null>(null)
  const [wardPop, setWardPop] = useState<Record<number, number> | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/geo/wards/${districtSlug}.geojson`, { next: { revalidate: 86400 } })
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (cancelled) return
        // Same boundary nudge as the palika/district shards, so ward lines
        // land on the same datum as every other outline on the map.
        shiftCollection(json)
        const feats: WardFeature[] = (json?.features ?? []).filter((f: WardFeature) => f.properties?.palika === palikaSlug)
        setFeatures(feats)
      })
      .catch(() => { if (!cancelled) setFeatures([]) })
    const pc = nsoProvinceCodeForName(provinceName)
    const dc = nsoDistrictCode(districtSlug)
    const mc = nsoMunicipalityCode(districtSlug, palikaSlug)
    if (pc != null && dc != null && mc != null) {
      fetchNsoWardPopulation({ province: pc, district: dc, municipality: mc })
        .then(v => { if (!cancelled) setWardPop(v) })
        .catch(() => {})
    }
    return () => { cancelled = true }
  }, [districtSlug, palikaSlug, provinceName])

  const model = useMemo(() => {
    if (!features?.length) return null
    type WardShape = { ward: number; d: string; pop: number | null; areaKm2: number }
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
    const raw: { ward: number; rings: Ring[][] }[] = []
    for (const f of features) {
      const ward = typeof f.properties?.ward === 'number' ? f.properties.ward : Number(f.properties?.ward)
      if (!Number.isFinite(ward) || !f.geometry) continue
      const polys: [number, number][][][] = f.geometry.type === 'Polygon'
        ? [f.geometry.coordinates as [number, number][][]]
        : f.geometry.type === 'MultiPolygon' ? (f.geometry.coordinates as [number, number][][][]) : []
      const rings = polys.map(poly => poly.map(ring => {
        const step = Math.max(1, Math.floor(ring.length / 120))
        return ring.filter((_, i) => i % step === 0 || i === ring.length - 1)
      }))
      if (!rings.length) continue
      for (const poly of rings) for (const ring of poly) for (const [lon, lat] of ring) {
        if (lon < minLon) minLon = lon
        if (lon > maxLon) maxLon = lon
        if (lat < minLat) minLat = lat
        if (lat > maxLat) maxLat = lat
      }
      raw.push({ ward, rings })
    }
    if (!raw.length || !Number.isFinite(minLon)) return null
    const W = 640, H = 420, pad = 14
    const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
    const ox = (W - (maxLon - minLon) * scale) / 2
    const oy = (H - (maxLat - minLat) * scale) / 2
    const px = (lon: number) => ox + (lon - minLon) * scale
    const py = (lat: number) => H - (oy + (lat - minLat) * scale)
    const shapes: WardShape[] = raw.map(s => {
      let d = ''
      for (const poly of s.rings) for (const ring of poly) {
        ring.forEach(([lon, lat], j) => { d += `${j === 0 ? 'M' : 'L'}${px(lon).toFixed(1)},${py(lat).toFixed(1)}` })
        d += 'Z'
      }
      return { ward: s.ward, d, pop: wardPop?.[s.ward] ?? null, areaKm2: 0 }
    })
    // Areas need the un-decimated geometry; compute from the source features.
    const areaByWard = new Map<number, number>()
    for (const f of features) {
      const ward = typeof f.properties?.ward === 'number' ? f.properties.ward : Number(f.properties?.ward)
      if (Number.isFinite(ward) && f.geometry) areaByWard.set(ward, wardAreaKm2(f.geometry))
    }
    for (const s of shapes) s.areaKm2 = areaByWard.get(s.ward) ?? 0
    const usePop = shapes.some(s => s.pop != null)
    const valueOf = (s: WardShape) => (usePop ? s.pop : s.areaKm2)
    const nums = shapes.map(valueOf).filter((v): v is number => v != null).sort((a, b) => a - b)
    const min = nums[0] ?? 0
    const max = nums[nums.length - 1] ?? 1
    const tFor = (v: number | null) => {
      if (v == null) return null
      const lo = Math.log1p(min), hi = Math.log1p(max)
      const x = Math.log1p(Math.max(0, v))
      return hi > lo ? (x - lo) / (hi - lo) : 0.5
    }
    const sorted = [...shapes].sort((a, b) => (valueOf(b) ?? 0) - (valueOf(a) ?? 0))
    return { shapes, usePop, min, max, tFor, valueOf, highest: sorted[0] ?? null, lowest: sorted[sorted.length - 1] ?? null }
  }, [features, wardPop])

  if (features === null) return <div className="grid place-items-center text-xs text-tertiary" style={{ aspectRatio: '640/420', marginTop: '.6rem' }}>Loading ward map…</div>
  if (!features.length || !model) return <div className="grid place-items-center text-xs text-tertiary" style={{ aspectRatio: '640/420', marginTop: '.6rem' }}>No ward boundaries published for {palikaName} yet.</div>

  const ramp: [number[], number[]] = [[253, 230, 171], [180, 83, 9]]
  const fmt = (v: number) => model.usePop ? `${nf.format(Math.round(v))} people` : `${(Math.round(v * 10) / 10)} km²`
  const hoveredShape = hovered != null ? model.shapes.find(s => s.ward === hovered) : null

  return (
    <div>
      <svg viewBox="0 0 640 420" className="h-auto w-full" role="img" aria-label={`Map of wards in ${palikaName}`} style={{ marginTop: '.6rem' }}>
        {model.shapes.map(s => {
          const v = model.valueOf(s)
          const t = model.tFor(v)
          const isHover = hovered === s.ward
          return (
            <g key={s.ward}
              onMouseEnter={() => setHovered(s.ward)} onMouseLeave={() => setHovered(null)}>
              <title>Ward {s.ward}: {fmt(v ?? 0)}</title>
              <path d={s.d} fillRule="evenodd"
                style={{
                  fill: t == null ? 'var(--bg-elevated)' : rampColor(ramp, t),
                  fillOpacity: hovered != null && !isHover ? 0.55 : 1,
                  stroke: 'var(--bg)',
                  strokeWidth: isHover ? 1.6 : 0.7,
                  strokeLinejoin: 'round',
                  cursor: 'pointer',
                  transition: 'fill-opacity .15s ease',
                }} />
            </g>
          )
        })}
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem 1rem', alignItems: 'center', justifyContent: 'space-between', marginTop: '.35rem', fontSize: '.72rem' }}>
        <span className="muted" aria-live="polite">
          {hoveredShape
            ? <><strong style={{ color: 'var(--text)' }}>Ward {hoveredShape.ward}</strong> · {fmt(model.valueOf(hoveredShape) ?? 0)}{wardPop ? '' : ' (area, ward population not published for this palika)'}</>
            : `${model.shapes.length} wards of ${palikaName}, shaded by ${model.usePop ? 'Census 2021 ward population' : 'ward area'}. Hover to read one.`}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem' }} className="muted">
          <span>{fmt(model.min)}</span>
          <span style={{ width: 90, height: 8, borderRadius: 999, background: `linear-gradient(90deg, ${rampColor(ramp, 0)}, ${rampColor(ramp, 1)})`, display: 'inline-block' }} />
          <span>{fmt(model.max)}</span>
        </span>
      </div>
      {model.highest && model.lowest && model.highest.ward !== model.lowest.ward && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.6rem', marginTop: '.8rem' }}>
          <div className="bg-sunken" style={{ borderRadius: 10, padding: '.6rem .75rem' }}>
            <span className="text-tertiary" style={{ fontSize: '.6rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }}>{model.usePop ? 'Most populous ward' : 'Largest ward'}</span>
            <strong style={{ display: 'block', fontSize: '.9rem', marginTop: '.15rem' }}>Ward {model.highest.ward}</strong>
            <span className="muted" style={{ fontSize: '.74rem' }}>{fmt(model.valueOf(model.highest) ?? 0)}</span>
          </div>
          <div className="bg-sunken" style={{ borderRadius: 10, padding: '.6rem .75rem' }}>
            <span className="text-tertiary" style={{ fontSize: '.6rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }}>{model.usePop ? 'Least populous ward' : 'Smallest ward'}</span>
            <strong style={{ display: 'block', fontSize: '.9rem', marginTop: '.15rem' }}>Ward {model.lowest.ward}</strong>
            <span className="muted" style={{ fontSize: '.74rem' }}>{fmt(model.valueOf(model.lowest) ?? 0)}</span>
          </div>
        </div>
      )}
      <p className="muted" style={{ margin: '.7rem 0 0', fontSize: '.72rem', lineHeight: 1.55 }}>
        Ward boundaries: community ward layer (Lalitgis/nepalboundaries via nepal_geo, MIT), not legal boundary records.
        {model.usePop ? ' Ward population: NSO Census 2021 ward distribution.' : ' Ward population is not published for this palika, so wards are shaded by area instead.'}
      </p>
    </div>
  )
}

function DistrictStatDialog({
  card, districtName, districtSlug, provinceName, placeLabel, highlightSlug, palikas, onClose,
}: {
  card: DistrictStatCardData
  districtName: string
  districtSlug: string
  provinceName: string
  placeLabel: string
  highlightSlug?: string
  palikas: DistrictPalikaValue[]
  onClose: () => void
}) {
  const shapes = usePalikaShapes(provinceName, districtName)
  const [hovered, setHovered] = useState<string | null>(null)
  useEscapeScrollLock(true, onClose)
  const cfg = METRICS[card.metric]
  const model = useMemo(() => {
    const byNorm = new Map(palikas.map(p => [normName(p.name), p]))
    const norms = [...byNorm.keys()]
    const valueOf = (p: DistrictPalikaValue) => palikaValue(p, card.metric)
    const nums = palikas.map(valueOf).filter((v): v is number => v != null).sort((a, b) => a - b)
    const min = nums[0] ?? 0
    const max = nums[nums.length - 1] ?? 1
    const lo = cfg.log ? Math.log1p(min) : min
    const hi = cfg.log ? Math.log1p(max) : max
    const tFor = (v: number | null) => {
      if (v == null) return null
      const x = cfg.log ? Math.log1p(v) : v
      return hi > lo ? (x - lo) / (hi - lo) : 0.5
    }
    const sorted = palikas.filter(p => valueOf(p) != null).sort((a, b) => (valueOf(b) ?? 0) - (valueOf(a) ?? 0))
    const resolve = (norm: string) => {
      const hit = nearNormMatch(norm, norms)
      return hit ? byNorm.get(hit) : undefined
    }
    return { byNorm, resolve, min, max, tFor, highest: sorted[0] ?? null, lowest: sorted[sorted.length - 1] ?? null }
  }, [palikas, card.metric, cfg.log])
  const history = districtHistory(card.metric, districtName)
  const hoveredPalika = hovered ? model.resolve(hovered) : null
  const isPalikaContext = Boolean(highlightSlug)
  const [view, setView] = useState<'palikas' | 'wards'>('palikas')
  const palikaName = highlightSlug ? (palikas.find(p => p.slug === highlightSlug)?.name ?? highlightSlug) : null
  const vital = districtVital(districtName)

  return (
    <div
      role="dialog" aria-modal="true" aria-labelledby="district-stat-map-title"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, .48)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(.75rem, 3vw, 1.5rem)' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 20, width: '100%', maxWidth: 860, maxHeight: '92vh', overflowY: 'auto', padding: '1.1rem 1.15rem 1rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.75rem' }}>
          <span className="place-stat-icon" style={{ marginTop: '.15rem' }}>{METRIC_ICON[card.metric]}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id="district-stat-map-title" style={{ margin: 0, fontSize: '1.05rem' }}>
              {card.label} · palikas of {districtName} district
            </h3>
            <p className="muted" style={{ margin: '.15rem 0 0', fontSize: '.78rem' }}>
              {placeLabel}: <strong style={{ color: 'var(--text)' }}>{card.value}</strong>{card.note ? ` · ${card.note}` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: '1px solid var(--border-light)', background: 'var(--bg-elevated)', borderRadius: 999, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer', flex: 'none', color: 'inherit' }}>
            <X size={16} />
          </button>
        </div>

        {vital?.lifeExpectancy != null && (
          <p className="muted" style={{ margin: '.55rem 0 0', fontSize: '.74rem', lineHeight: 1.55 }}>
            Life expectancy for the province containing {districtName}: <strong style={{ color: 'var(--text)' }}>{vital.lifeExpectancy.toFixed(1)} years</strong> (NHDR 2020, 2019 figures, via BIPAD).
            This is a province-level value repeated on every district row, not a {districtName} measurement, so it is shown as context rather than shaded per palika.
          </p>
        )}

        {isPalikaContext && palikaName && (
          <div role="tablist" aria-label="Map level" style={{ display: 'flex', gap: '.4rem', marginTop: '.7rem' }}>
            {([['palikas', `Palikas of ${districtName}`], ['wards', `Wards of ${palikaName}`]] as const).map(([v, label]) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
                style={{
                  border: '1px solid var(--border-light)', borderRadius: 999, padding: '.32rem .8rem', fontSize: '.76rem', fontWeight: 600, cursor: 'pointer',
                  background: view === v ? 'var(--accent)' : 'var(--bg-elevated)', color: view === v ? '#fff' : 'inherit',
                }}>
                {label}
              </button>
            ))}
          </div>
        )}

        {view === 'wards' && highlightSlug && palikaName ? (
          <WardView districtSlug={districtSlug} palikaSlug={highlightSlug} palikaName={palikaName} provinceName={provinceName} />
        ) : (
        <>
        {shapes?.length ? (
          <svg viewBox="0 0 640 420" className="h-auto w-full" role="img" aria-label={`Map of ${districtName} district palikas shaded by ${card.label.toLowerCase()}`} style={{ marginTop: '.6rem' }}>
            {shapes.map(s => {
              const p = model.resolve(s.norm)
              const v = p ? palikaValue(p, card.metric) : null
              const t = model.tFor(v)
              const isHover = hovered === s.norm
              const isSelf = Boolean(highlightSlug && p?.slug === highlightSlug)
              const path = (
                <path d={s.d} fillRule="evenodd"
                  style={{
                    fill: t == null ? 'var(--bg-elevated)' : rampColor(cfg.ramp, t),
                    fillOpacity: hovered && !isHover && !isSelf ? 0.55 : 1,
                    stroke: isSelf ? 'var(--text)' : 'var(--bg)',
                    strokeWidth: isSelf ? 2 : isHover ? 1.6 : 0.7,
                    strokeLinejoin: 'round',
                    cursor: p ? 'pointer' : 'default',
                    transition: 'fill-opacity .15s ease',
                  }} />
              )
              return p ? (
                <a key={s.name} href={`/districts/${districtSlug}/${p.slug}`} aria-label={`${p.name}, ${v != null ? cfg.unit(v) : 'no data'}`}
                  onMouseEnter={() => setHovered(s.norm)} onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(s.norm)} onBlur={() => setHovered(null)}>
                  <title>{p.name}{v != null ? `: ${cfg.unit(v)}` : ''}{isSelf ? ' (this palika)' : ''}</title>
                  {path}
                </a>
              ) : <g key={s.name}>{path}</g>
            })}
          </svg>
        ) : (
          <div className="grid place-items-center text-xs text-tertiary" style={{ aspectRatio: '640/420', marginTop: '.6rem' }}>
            {shapes === null ? 'Loading map…' : 'Map unavailable right now.'}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem 1rem', alignItems: 'center', justifyContent: 'space-between', marginTop: '.35rem', fontSize: '.72rem' }}>
          <span className="muted" aria-live="polite">
            {hoveredPalika
              ? <><strong style={{ color: 'var(--text)' }}>{hoveredPalika.name}</strong> · {palikaValue(hoveredPalika, card.metric) != null ? cfg.unit(palikaValue(hoveredPalika, card.metric) as number) : 'no data for this palika'} · click for its profile</>
              : isPalikaContext ? 'Your palika is outlined. Hover a palika to compare it.' : 'Hover a palika to read it, click through for its full profile.'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem' }} className="muted">
            <span>{cfg.unit(model.min)}</span>
            <span style={{ width: 90, height: 8, borderRadius: 999, background: `linear-gradient(90deg, ${rampColor(cfg.ramp, 0)}, ${rampColor(cfg.ramp, 1)})`, display: 'inline-block' }} />
            <span>{cfg.unit(model.max)}</span>
          </span>
        </div>

        {model.highest && model.lowest && model.highest.slug !== model.lowest.slug && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.6rem', marginTop: '.8rem' }}>
            <div className="bg-sunken" style={{ borderRadius: 10, padding: '.6rem .75rem' }}>
              <span className="text-tertiary" style={{ fontSize: '.6rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }}>Highest palika</span>
              <strong style={{ display: 'block', fontSize: '.9rem', marginTop: '.15rem' }}>{model.highest.name}</strong>
              <span className="muted" style={{ fontSize: '.74rem' }}>{cfg.unit(palikaValue(model.highest, card.metric) as number)}</span>
            </div>
            <div className="bg-sunken" style={{ borderRadius: 10, padding: '.6rem .75rem' }}>
              <span className="text-tertiary" style={{ fontSize: '.6rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }}>Lowest palika</span>
              <strong style={{ display: 'block', fontSize: '.9rem', marginTop: '.15rem' }}>{model.lowest.name}</strong>
              <span className="muted" style={{ fontSize: '.74rem' }}>{cfg.unit(palikaValue(model.lowest, card.metric) as number)}</span>
            </div>
          </div>
        )}
        </>
        )}

        <div style={{ marginTop: '1rem' }}>
          <h4 style={{ margin: '0 0 .4rem', fontSize: '.85rem' }}>{history.title}</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.45rem .6rem', alignItems: 'center' }}>
            {history.rows.map(([when, what], i) => (
              <span key={when} style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem' }}>
                {i > 0 && <span className="muted">→</span>}
                <span className="bg-sunken" style={{ borderRadius: 999, padding: '.28rem .7rem', fontSize: '.76rem' }}>
                  <span className="muted">{when}</span> · <strong>{what}</strong>
                </span>
              </span>
            ))}
          </div>
          <p className="muted" style={{ margin: '.5rem 0 0', fontSize: '.74rem', lineHeight: 1.55 }}>{history.note}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem 1rem', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '.8rem', borderTop: '1px solid var(--border-light)' }}>
          <span className="muted" style={{ fontSize: '.72rem' }}>Source: {cfg.source}. Shading is relative across the palikas of {districtName}{cfg.log ? ' (log scale)' : ''}.</span>
          <Link href="/map" style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontSize: '.8rem', fontWeight: 600 }}>
            <Maximize2 size={14} /> Open in the national map
          </Link>
        </div>
      </div>
    </div>
  )
}

/** District and palika headline stats as tappable cards. Each opens the shared
 *  modal shell with a palika-shaded map of the district for that metric; on a
 *  palika page the palika itself is outlined among its district siblings. */
export function DistrictStatCards(props: {
  districtName: string
  districtSlug: string
  provinceName: string
  placeLabel: string
  highlightSlug?: string
  cards: DistrictStatCardData[]
  palikas: DistrictPalikaValue[]
}) {
  const [open, setOpen] = useState<DistrictStatCardData | null>(null)
  return (
    <>
      <section className="place-stats">
        {props.cards.map(card => (
          <button
            key={card.metric} type="button" className="place-stat"
            onClick={() => setOpen(card)}
            aria-label={`${card.label}: ${card.value}. View palikas of ${props.districtName} on a map`}
            title={`View ${card.label.toLowerCase()} across the palikas of ${props.districtName}`}
            style={{ textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer', width: '100%' }}
          >
            <span className="place-stat-icon">{METRIC_ICON[card.metric]}</span>
            <p>{card.label}</p>
            <strong>{card.value}</strong>
            {card.note && <small>{card.note}</small>}
          </button>
        ))}
      </section>
      {open && <DistrictStatDialog {...props} card={open} onClose={() => setOpen(null)} />}
    </>
  )
}
