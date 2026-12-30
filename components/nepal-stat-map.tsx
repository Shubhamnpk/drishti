'use client'

import { useEffect, useMemo, useState } from 'react'
import { Building2, GraduationCap, HeartPulse, MapPin, Mountain, Users } from 'lucide-react'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { fetchDistrictPolygons, canonDistrictKey } from '@/lib/district-geo'
import { StatMapDialog, StatMapLoading, StatMapLegend, StatMapExtremes, StatMapHistory, StatMapFooter, StatMapCardButton } from '@/components/ui/stat-map'
import districtFactsJson from '@/lib/district-facts.json'
import districtVitalJson from '@/lib/district-vital.json'

const nf = new Intl.NumberFormat('en-IN')

export type NepalStatMetric = 'population' | 'literacy' | 'lifeExpectancy' | 'area' | 'density' | 'localUnits'
export type NepalStatCardData = { metric: NepalStatMetric; label: string; value: string; note?: string }

const METRIC_ICON = {
  population: <Users size={15} />,
  literacy: <GraduationCap size={15} />,
  lifeExpectancy: <HeartPulse size={15} />,
  area: <Mountain size={15} />,
  density: <MapPin size={15} />,
  localUnits: <Building2 size={15} />,
} as const

type MetricConfig = {
  log: boolean
  unit: (v: number) => string
  ramp: 'green' | 'amber'
  source: string
}

const METRICS: Record<NepalStatMetric, MetricConfig> = {
  population: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} people`, source: 'NSO Census 2021, district totals' },
  literacy: { log: false, ramp: 'green', unit: v => `${v.toFixed(1)}% literate (age 5+)`, source: 'NSO Census 2021, district rates' },
  lifeExpectancy: { log: false, ramp: 'green', unit: v => `${v.toFixed(1)} years`, source: 'NHDR 2020 province-level life expectancy (2019 figures) via BIPAD, repeated per district' },
  area: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} km²`, source: 'OCHA COD boundary areas (district-facts snapshot)' },
  density: { log: true, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} people per km²`, source: 'Census 2021 population over OCHA COD area' },
  localUnits: { log: false, ramp: 'amber', unit: v => `${nf.format(Math.round(v))} local units`, source: 'Local unit counts per district (geo-constants, 753 total)' },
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

type Fact = { name: string; areaSqKm: number | null; population: number | null; literacy: number | null }
type Vital = { name: string; lifeExpectancy: number | null }

const FACTS = districtFactsJson as Fact[]
const VITALS = districtVitalJson as Vital[]

/** Metric value per district, keyed by canonical district key. */
function districtValues(metric: NepalStatMetric): Map<string, number> {
  const out = new Map<string, number>()
  if (metric === 'lifeExpectancy') {
    for (const v of VITALS) if (v.lifeExpectancy != null) out.set(canonDistrictKey(v.name), v.lifeExpectancy)
    return out
  }
  if (metric === 'localUnits') {
    for (const d of DISTRICTS) out.set(canonDistrictKey(d.name), LOCAL_UNITS.filter(u => u.district === d.name).length)
    return out
  }
  for (const f of FACTS) {
    const v = metric === 'population' ? f.population
      : metric === 'literacy' ? f.literacy
      : metric === 'area' ? f.areaSqKm
      : f.population != null && f.areaSqKm ? f.population / f.areaSqKm
      : null
    if (v != null) out.set(canonDistrictKey(f.name), v)
  }
  return out
}

const slugByCanon = new Map(DISTRICTS.map(d => [canonDistrictKey(d.name), d.slug]))

/** National 2011 to 2021 census line, where a real series exists. */
function historyLines(metric: NepalStatMetric): { title: string; rows: [string, string][]; note: string } {
  if (metric === 'population') return {
    title: 'Nepal population, census to census',
    rows: [['2011', `${nf.format(26494504)} people`], ['2021', `${nf.format(29164578)} people`]],
    note: 'Grew by about 10% over the decade. 2011 figures use the boundaries of the time, before the later district splits.',
  }
  if (metric === 'literacy') return {
    title: 'Nepal literacy, census to census',
    rows: [['2011', '65.9% (age 5+)'], ['2021', '76.2% (age 5+)']],
    note: 'Every district with both censuses recorded a higher rate in 2021.',
  }
  if (metric === 'density') return {
    title: 'Nepal density, census to census',
    rows: [['2011', '180 people per km²'], ['2021', '198 people per km²']],
    note: 'National averages hide the spread: Kathmandu district sits above 5,000 per km² while Dolpa and Mustang stay in single digits.',
  }
  if (metric === 'lifeExpectancy') return {
    title: 'Life expectancy by province',
    rows: [['Range across provinces', '69.5 to 72.5 years']],
    note: 'One province-level value per province (NHDR 2020, 2019 figures, via BIPAD), repeated on each district row. Districts in the same province share a shade, so this is a province gradient, not a district ranking.',
  }
  if (metric === 'area') return {
    title: 'Area over time',
    rows: [['2011 and 2021', '147,516 km²']],
    note: 'Land does not move between censuses. District and palika lines were redrawn under the federal structure, so a district area can change when its boundary does, not when the land does.',
  }
  return {
    title: 'Local units under the federal structure',
    rows: [['Since 2017', '753 local units']],
    note: '6 metropolitan cities, 11 sub-metropolitan cities, 276 municipalities and 460 rural municipalities replaced the old village bodies in the 2017 restructuring.',
  }
}

type Ring = [number, number][]
type Shape = { name: string; d: string }

function useDistrictShapes() {
  const [shapes, setShapes] = useState<Shape[] | null>(null)
  useEffect(() => {
    let cancelled = false
    fetchDistrictPolygons()
      .then(({ geojson }) => {
        if (cancelled) return
        const parsed: Shape[] = []
        // Project all districts together on one scale, decimated hard: this
        // is a small locator map, not the survey-grade outline.
        const all: { name: string; rings: Ring[][] }[] = []
        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
        for (const f of geojson.features) {
          const name = String((f.properties as { name?: unknown } | undefined)?.name ?? '')
          const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined
          if (!name || !geom) continue
          const polys: [number, number][][][] = geom.type === 'Polygon'
            ? [geom.coordinates as [number, number][][]]
            : geom.type === 'MultiPolygon' ? (geom.coordinates as [number, number][][][]) : []
          const rings = polys.map(poly => poly.map(ring => {
            const step = Math.max(1, Math.floor(ring.length / 140))
            return ring.filter((_, i) => i % step === 0 || i === ring.length - 1)
          }))
          if (!rings.length) continue
          for (const poly of rings) for (const ring of poly) for (const [lon, lat] of ring) {
            if (lon < minLon) minLon = lon
            if (lon > maxLon) maxLon = lon
            if (lat < minLat) minLat = lat
            if (lat > maxLat) maxLat = lat
          }
          all.push({ name, rings })
        }
        const W = 640, H = 340, pad = 12
        const scale = Math.min((W - pad * 2) / (maxLon - minLon), (H - pad * 2) / (maxLat - minLat))
        const ox = (W - (maxLon - minLon) * scale) / 2
        const oy = (H - (maxLat - minLat) * scale) / 2
        const px = (lon: number) => ox + (lon - minLon) * scale
        const py = (lat: number) => H - (oy + (lat - minLat) * scale)
        for (const shape of all) {
          let d = ''
          for (const poly of shape.rings) for (const ring of poly) {
            ring.forEach(([lon, lat], i) => { d += `${i === 0 ? 'M' : 'L'}${px(lon).toFixed(1)},${py(lat).toFixed(1)}` })
            d += 'Z'
          }
          parsed.push({ name: shape.name, d })
        }
        setShapes(parsed)
      })
      .catch(() => { if (!cancelled) setShapes([]) })
    return () => { cancelled = true }
  }, [])
  return shapes
}

function NepalStatDialog({ card, onClose }: { card: NepalStatCardData; onClose: () => void }) {
  const shapes = useDistrictShapes()
  const [hovered, setHovered] = useState<string | null>(null)
  const cfg = METRICS[card.metric]
  const model = useMemo(() => {
    const values = districtValues(card.metric)
    const nums = [...values.values()].sort((a, b) => a - b)
    const min = nums[0] ?? 0
    const max = nums[nums.length - 1] ?? 1
    const lo = cfg.log ? Math.log1p(min) : min
    const hi = cfg.log ? Math.log1p(max) : max
    const tFor = (canon: string) => {
      const v = values.get(canon)
      if (v == null) return null
      const x = cfg.log ? Math.log1p(v) : v
      return hi > lo ? (x - lo) / (hi - lo) : 0.5
    }
    const pick = (arr: number[], q: number) => arr[Math.min(arr.length - 1, Math.floor(q * arr.length))]
    const lowest = nums.length ? Object.entries(Object.fromEntries(values)).sort((a, b) => a[1] - b[1])[0] : null
    const highest = nums.length ? Object.entries(Object.fromEntries(values)).sort((a, b) => b[1] - a[1])[0] : null
    const nameFor = (canon: string) => DISTRICTS.find(d => canonDistrictKey(d.name) === canon)?.name ?? canon
    return { values, min, max, tFor, pick, nums, lowest, highest, nameFor }
  }, [card.metric, cfg.log])
  const history = historyLines(card.metric)
  const hoverValue = hovered ? model.values.get(hovered) : null

  return (
    <StatMapDialog
      titleId="nepal-stat-map-title"
      title={<> {card.label} across Nepal </>}
      subtitle={<> Nepal: <strong style={{ color: 'var(--text)' }}>{card.value}</strong>{card.note ? ` · ${card.note}` : ''} </>}
      icon={METRIC_ICON[card.metric]}
      onClose={onClose}
    >
        {shapes?.length ? (
          <svg viewBox="0 0 640 340" className="h-auto w-full" role="img" aria-label={`Map of Nepal shaded by ${card.label.toLowerCase()} per district`} style={{ marginTop: '.6rem' }}>
            {shapes.map(s => {
              const canon = canonDistrictKey(s.name)
              const t = model.tFor(canon)
              const v = model.values.get(canon)
              const slug = slugByCanon.get(canon)
              const isHover = hovered === canon
              const path = (
                <path d={s.d} fillRule="evenodd"
                  style={{
                    fill: t == null ? 'var(--bg-elevated)' : rampColor(cfg.ramp, t),
                    fillOpacity: hovered && !isHover ? 0.55 : 1,
                    stroke: 'var(--bg)',
                    strokeWidth: isHover ? 1.6 : 0.7,
                    strokeLinejoin: 'round',
                    cursor: slug ? 'pointer' : 'default',
                    transition: 'fill-opacity .15s ease',
                  }} />
              )
              return slug ? (
                <a key={s.name} href={`/districts/${slug}`} aria-label={`${model.nameFor(canon)} district, ${v != null ? cfg.unit(v) : 'no data'}`}
                  onMouseEnter={() => setHovered(canon)} onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(canon)} onBlur={() => setHovered(null)}>
                  <title>{model.nameFor(canon)}{v != null ? `: ${cfg.unit(v)}` : ''}</title>
                  {path}
                </a>
              ) : <g key={s.name}>{path}</g>
            })}
          </svg>
        ) : (
          <StatMapLoading loading={shapes === null} aspectRatio="640/340" />
        )}

        <StatMapLegend min={cfg.unit(model.min)} max={cfg.unit(model.max)} rampStart={rampColor(cfg.ramp, 0)} rampEnd={rampColor(cfg.ramp, 1)}>
          {hovered && hoverValue != null
              ? <><strong style={{ color: 'var(--text)' }}>{model.nameFor(hovered)} district</strong> · {cfg.unit(hoverValue)}</>
              : 'Hover a district to read it, click through for its full profile.'}
        </StatMapLegend>

        {model.highest && model.lowest && (
          <StatMapExtremes unitLabel="district" highest={{ name: model.nameFor(model.highest[0]), value: cfg.unit(model.highest[1]) }} lowest={{ name: model.nameFor(model.lowest[0]), value: cfg.unit(model.lowest[1]) }} />
        )}

        <StatMapHistory history={history} />
        <StatMapFooter>Source: {cfg.source}. Shading is relative across the 77 districts{cfg.log ? ' (log scale, so Kathmandu does not wash everything else out)' : ''}.</StatMapFooter>
    </StatMapDialog>
  )
}

/** The six headline Nepal stats as tappable cards: each opens the same modal
 *  shell with a district-shaded map of Nepal for that metric. */
export function NepalStatCards({ stats }: { stats: NepalStatCardData[] }) {
  const [open, setOpen] = useState<NepalStatCardData | null>(null)
  return (
    <>
      <section className="place-stats province-facts">
        {stats.map(card => (
          <StatMapCardButton key={card.metric} label={card.label} value={card.value} note={card.note}
            icon={METRIC_ICON[card.metric]} onClick={() => setOpen(card)}
            ariaLabel={`${card.label}: ${card.value}. View on a map of Nepal`} title={`View ${card.label.toLowerCase()} on a map of Nepal`} />
        ))}
      </section>
      {open && <NepalStatDialog card={open} onClose={() => setOpen(null)} />}
    </>
  )
}
