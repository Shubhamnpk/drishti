'use client'

import { useEffect, useMemo, useState } from 'react'
import { Building2, GraduationCap, Home, MapPin, Mountain, Users } from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { fetchDistrictPolygons, canonDistrictKey } from '@/lib/district-geo'
import { StatMapDialog, StatMapLoading, StatMapLegend, StatMapExtremes, StatMapHistory, StatMapFooter, StatMapCardButton } from '@/components/ui/stat-map'
import districtFactsJson from '@/lib/district-facts.json'
import historyPopulation from '@/lib/map-data/nso/history-population.json'
import historyHouseholds from '@/lib/map-data/nso/history-households.json'
import historyLiteracy from '@/lib/map-data/nso/history-literacy-total.json'
import historyDensity from '@/lib/map-data/nso/history-population-density.json'

const nf = new Intl.NumberFormat('en-IN')

export type ProvinceStatMetric = 'population' | 'households' | 'literacy' | 'area' | 'density' | 'localUnits'
export type ProvinceStatCardData = { metric: ProvinceStatMetric; label: string; value: string; note?: string }

const METRIC_ICON = {
  population: <Users size={15} />,
  households: <Home size={15} />,
  literacy: <GraduationCap size={15} />,
  area: <Mountain size={15} />,
  density: <MapPin size={15} />,
  localUnits: <Building2 size={15} />,
} as const

type MetricConfig = { unit: (v: number) => string; ramp: 'green' | 'amber'; log: boolean; source: string }

const METRICS: Record<ProvinceStatMetric, MetricConfig> = {
  population: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} people`, source: 'NSO Census 2021, district totals' },
  households: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} households`, source: 'NSO Census 2021, district totals' },
  literacy: { log: false, ramp: 'green', unit: v => `${v.toFixed(1)}% literate (age 5+)`, source: 'NSO Census 2021, district rates' },
  area: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} km²`, source: 'OCHA COD boundary areas (district-facts snapshot)' },
  density: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} people per km²`, source: 'Census 2021 population over OCHA COD area' },
  localUnits: { log: false, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} local units`, source: 'Local unit counts per district (753 nationally)' },
}

const RAMPS = {
  green: [[209, 231, 221], [13, 124, 95]] as const,
  amber: [[253, 230, 171], [180, 83, 9]] as const,
}

function rampColor(ramp: 'green' | 'amber', t: number) {
  const [lo, hi] = RAMPS[ramp]
  const mix = (i: number) => Math.round(lo[i] + (hi[i] - lo[i]) * t)
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`
}

type DistrictValue = { slug: string; name: string; canon: string } & Record<ProvinceStatMetric, number | null>

function districtValues(provinceName: string): DistrictValue[] {
  const facts = new Map((districtFactsJson as Array<{ name: string; population: number | null; households: number | null; literacy: number | null; areaSqKm: number | null }>)
    .map(f => [canonDistrictKey(f.name), f]))
  return DISTRICTS.filter(d => d.province === provinceName).map(d => {
    const f = facts.get(canonDistrictKey(d.name))
    const population = f?.population ?? null
    const areaSqKm = f?.areaSqKm ?? null
    return {
      slug: d.slug, name: d.name, canon: canonDistrictKey(d.name),
      population, households: f?.households ?? null, literacy: f?.literacy ?? null,
      area: areaSqKm, density: population != null && areaSqKm ? population / areaSqKm : null,
      localUnits: LOCAL_UNITS.filter(u => u.district === d.name).length,
    }
  })
}

type Ring = [number, number][]
type Shape = { name: string; canon: string; d: string }

function useProvinceShapes(districts: DistrictValue[]) {
  const [shapes, setShapes] = useState<Shape[] | null>(null)
  const wanted = useMemo(() => new Set(districts.map(d => d.canon)), [districts])
  useEffect(() => {
    let cancelled = false
    fetchDistrictPolygons()
      .then(({ geojson }) => {
        if (cancelled) return
        const raw: { name: string; rings: Ring[][] }[] = []
        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
        for (const f of geojson.features) {
          const name = String((f.properties as { name?: unknown } | undefined)?.name ?? '')
          if (!name || !wanted.has(canonDistrictKey(name))) continue
          const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined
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
          raw.push({ name, rings })
        }
        if (!raw.length || !Number.isFinite(minLon)) { setShapes([]); return }
        const W = 640, H = 420, pad = 14
        const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
        const ox = (W - (maxLon - minLon) * scale) / 2
        const oy = (H - (maxLat - minLat) * scale) / 2
        const px = (lon: number) => ox + (lon - minLon) * scale
        const py = (lat: number) => H - (oy + (lat - minLat) * scale)
        setShapes(raw.map(s => {
          let d = ''
          for (const poly of s.rings) for (const ring of poly) {
            ring.forEach(([lon, lat], i) => { d += `${i === 0 ? 'M' : 'L'}${px(lon).toFixed(1)},${py(lat).toFixed(1)}` })
            d += 'Z'
          }
          return { name: s.name, canon: canonDistrictKey(s.name), d }
        }))
      })
      .catch(() => { if (!cancelled) setShapes([]) })
    return () => { cancelled = true }
  }, [wanted])
  return shapes
}

function pickYear(file: { years: Record<string, Record<string, number | null>> }, year: string, districtName: string) {
  const rows = file.years[year]
  if (!rows) return null
  const key = Object.keys(rows).find(k => canonDistrictKey(k) === canonDistrictKey(districtName))
  return key ? rows[key] : null
}

/** One honest history line: the district in this province that moved most
 *  between the 2011 and 2021 censuses, where a real series exists. */
function historyLine(metric: ProvinceStatMetric, districts: DistrictValue[], provinceName: string): { title: string; rows: [string, string][]; note: string } {
  if (metric === 'area') return {
    title: `${provinceName} area over time`,
    rows: [['Boundary area', 'unchanged by censuses']],
    note: 'Land does not move between censuses. District lines were redrawn under the federal structure, so a district area reflects its current boundary.',
  }
  if (metric === 'localUnits') {
    const units = LOCAL_UNITS.filter(u => u.province === provinceName)
    const kinds = (['metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality'] as const)
      .map(k => `${units.filter(u => u.kind === k).length} ${k.replace('_', ' ')}s`)
    return {
      title: `Local units in ${provinceName}`,
      rows: [['Since 2017', `${nf.format(units.length)} local units`]],
      note: `The federal structure replaced the old village bodies in 2017: ${kinds.join(', ')}.`,
    }
  }
  const file = metric === 'population' ? historyPopulation : metric === 'households' ? historyHouseholds : metric === 'literacy' ? historyLiteracy : historyDensity
  const fmt = metric === 'literacy' ? (v: number) => `${v.toFixed(1)}%` : (v: number) => nf.format(Math.round(v))
  let best: { name: string; from: number; to: number; gain: number } | null = null
  for (const d of districts) {
    const from = pickYear(file, '2011', d.name)
    const to = pickYear(file, '2021', d.name)
    if (from == null || to == null) continue
    const gain = metric === 'literacy' ? to - from : from > 0 ? ((to - from) / from) * 100 : 0
    if (!best || gain > best.gain) best = { name: d.name, from, to, gain }
  }
  if (!best) return {
    title: `${provinceName} since the 2011 census`,
    rows: [['2021', 'current boundaries']],
    note: 'These districts were formed by splitting older districts after 2011, so no like-for-like series exists on today\u2019s boundaries.',
  }
  return {
    title: `Biggest mover in ${provinceName}, 2011 to 2021`,
    rows: [[`${best.name} 2011`, fmt(best.from)], [`${best.name} 2021`, fmt(best.to)]],
    note: metric === 'literacy'
      ? `${best.gain.toFixed(1)} percentage points gained, the most of any district in the province with both censuses published on comparable boundaries.`
      : `${best.gain >= 0 ? '+' : ''}${best.gain.toFixed(1)}%, the largest move of any district in the province with both censuses published on comparable boundaries.`,
  }
}

function ProvinceStatDialog({ card, provinceName, districts, onClose }: {
  card: ProvinceStatCardData
  provinceName: string
  districts: DistrictValue[]
  onClose: () => void
}) {
  const shapes = useProvinceShapes(districts)
  const [hovered, setHovered] = useState<string | null>(null)
  const cfg = METRICS[card.metric]
  const model = useMemo(() => {
    const byCanon = new Map(districts.map(d => [d.canon, d]))
    const nums = districts.map(d => d[card.metric]).filter((v): v is number => v != null).sort((a, b) => a - b)
    const min = nums[0] ?? 0
    const max = nums[nums.length - 1] ?? 1
    const lo = cfg.log ? Math.log1p(min) : min
    const hi = cfg.log ? Math.log1p(max) : max
    const tFor = (v: number | null) => {
      if (v == null) return null
      const x = cfg.log ? Math.log1p(v) : v
      return hi > lo ? (x - lo) / (hi - lo) : 0.5
    }
    const sorted = districts.filter(d => d[card.metric] != null).sort((a, b) => (b[card.metric] ?? 0) - (a[card.metric] ?? 0))
    return { byCanon, min, max, tFor, highest: sorted[0] ?? null, lowest: sorted[sorted.length - 1] ?? null }
  }, [districts, card.metric, cfg.log])
  const history = historyLine(card.metric, districts, provinceName)
  const hoveredDistrict = hovered ? model.byCanon.get(hovered) : null

  return (
    <StatMapDialog
      titleId="province-stat-map-title"
      title={<> {card.label} · districts of {provinceName} </>}
      subtitle={<> {provinceName} Province: <strong style={{ color: 'var(--text)' }}>{card.value}</strong>{card.note ? ` · ${card.note}` : ''} </>}
      icon={METRIC_ICON[card.metric]}
      onClose={onClose}
    >
        {shapes?.length ? (
          <svg viewBox="0 0 640 420" className="h-auto w-full" role="img" aria-label={`Map of ${provinceName} province districts shaded by ${card.label.toLowerCase()}`} style={{ marginTop: '.6rem' }}>
            {shapes.map(s => {
              const d = model.byCanon.get(s.canon)
              const v = d ? d[card.metric] : null
              const t = model.tFor(v)
              const isHover = hovered === s.canon
              const path = (
                <path d={s.d} fillRule="evenodd"
                  style={{
                    fill: t == null ? 'var(--bg-elevated)' : rampColor(cfg.ramp, t),
                    fillOpacity: hovered && !isHover ? 0.55 : 1,
                    stroke: 'var(--bg)',
                    strokeWidth: isHover ? 1.6 : 0.7,
                    strokeLinejoin: 'round',
                    cursor: d ? 'pointer' : 'default',
                    transition: 'fill-opacity .15s ease',
                  }} />
              )
              return d ? (
                <a key={s.name} href={`/districts/${d.slug}`} aria-label={`${d.name} district, ${v != null ? cfg.unit(v) : 'no data'}`}
                  onMouseEnter={() => setHovered(s.canon)} onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(s.canon)} onBlur={() => setHovered(null)}>
                  <title>{d.name}{v != null ? `: ${cfg.unit(v)}` : ''}</title>
                  {path}
                </a>
              ) : <g key={s.name}>{path}</g>
            })}
          </svg>
        ) : (
          <StatMapLoading loading={shapes === null} aspectRatio="640/420" />
        )}

        <StatMapLegend min={cfg.unit(model.min)} max={cfg.unit(model.max)} rampStart={rampColor(cfg.ramp, 0)} rampEnd={rampColor(cfg.ramp, 1)}>
          {hoveredDistrict
              ? <><strong style={{ color: 'var(--text)' }}>{hoveredDistrict.name} district</strong> · {hoveredDistrict[card.metric] != null ? cfg.unit(hoveredDistrict[card.metric] as number) : 'no data for this district'} · click for its profile</>
              : 'Hover a district to read it, click through for its full profile.'}
        </StatMapLegend>

        {model.highest && model.lowest && model.highest.slug !== model.lowest.slug && (
          <StatMapExtremes unitLabel="district" highest={{ name: model.highest.name, value: cfg.unit(model.highest[card.metric] as number) }} lowest={{ name: model.lowest.name, value: cfg.unit(model.lowest[card.metric] as number) }} />
        )}

        <StatMapHistory history={history} />
        <StatMapFooter>Source: {cfg.source}. Shading is relative across the districts of {provinceName}{cfg.log ? ' (log scale)' : ''}.</StatMapFooter>
    </StatMapDialog>
  )
}

/** Province headline stats as tappable cards: each opens the shared modal
 *  shell with a district-shaded map of the province for that metric. */
export function ProvinceStatCards({ provinceName, cards }: { provinceName: string; cards: ProvinceStatCardData[] }) {
  const districts = useMemo(() => districtValues(provinceName), [provinceName])
  const [open, setOpen] = useState<ProvinceStatCardData | null>(null)
  return (
    <>
      <section className="place-stats province-facts">
        {cards.map(card => (
          <StatMapCardButton key={card.metric} label={card.label} value={card.value} note={card.note}
            icon={METRIC_ICON[card.metric]} onClick={() => setOpen(card)}
            ariaLabel={`${card.label}: ${card.value}. View districts of ${provinceName} on a map`} title={`View ${card.label.toLowerCase()} across the districts of ${provinceName}`} />
        ))}
      </section>
      {open && <ProvinceStatDialog card={open} provinceName={provinceName} districts={districts} onClose={() => setOpen(null)} />}
    </>
  )
}
