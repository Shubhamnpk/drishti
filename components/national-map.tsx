'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Waves, CalendarDays, MapPin, ArrowLeft, Zap, Building2, Activity, History,
  AlertTriangle, CloudRain, SunMedium, Navigation, Landmark, TreePine,
  Plus, Minus, RotateCcw, SlidersHorizontal, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X, Sun, Moon,
  Maximize, Minimize, Expand, Search, Layers as LayersIcon, Check, Ruler, Eraser, Clock3, Undo2,
} from 'lucide-react'
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Marker, Popup, Tooltip, Pane, Polyline, Polygon, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { projects, projectProgressLabel, slugify } from '@/lib/data'
import { projectSite } from '@/lib/project-coords'
import { forecastDayLabel, isNptDay, isDayBySun, shortClock } from '@/lib/time'
import { formatNpr, formatNprText, formatNum } from '@/lib/currency'
import { matchDistricts } from '@/lib/geo'
import { fetchBipadDistricts, fetchDistrictPolygons, fetchLocalDistricts, districtsFromPolygons, provinceBbox, normName, fetchLocalMunicipalities, canonDistrictKey, fetchLocalProtected, fetchProvinceShapes, type BipadDistrict, type LocalDistrict, type LocalMunicipality } from '@/lib/district-geo'
import { fetchHydroProjects, hydroKind, HYDRO_KIND_COLOR, HYDRO_KIND_LABEL, type HydroProject, type HydroKind } from '@/lib/hydro'
import { OsmRoads } from '@/components/osm-roads'
import { fetchNepalQuakes, fetchCurrentWeather, fetchCurrentPm25, fetchHourlyTemps, fetchPm25Grid, NEPAL_PM25_GRID, type NepalQuake, type CurrentWeather } from '@/lib/meteo'
import { timeAgoLong } from '@/lib/time'
import { LineChart } from '@/components/charts'
import { WeatherIcon } from '@/components/weather-icon'
import { skyKind } from '@/lib/condition'
import { skyMarkerSvg, quakePinSvg } from '@/lib/sky-svg'
import { hazardPinSvg } from '@/lib/hazard-svg'
import L from 'leaflet'
import { fetchDhmForecast } from '@/lib/dhm'
import { fetchBipadIncidents, fetchBipadRainStationsAll, fetchBipadRiverStationsAll, fetchBipadDistrictProfile, fetchBipadDistrictIds, fetchBipadQuakeRisk, fetchBipadRoadBlocks, fetchBipadPalikaCensus, fetchBipadDistrictVulnerability, fetchBipadHazards, fetchBipadIncidentDetail, fetchBipadLoss, fetchBipadIncidentPlace, type PalikaCensus } from '@/lib/bipad'
import type { BipadIncident, BipadStation, DistrictProfile, DistrictVulnerability, BipadQuakeRisk, BipadRoadBlock, BipadHazard, BipadIncidentDetail, BipadLoss, BipadIncidentPlace } from '@/lib/bipad'
import { DISTRICTS as PLACE_DISTRICTS, LOCAL_UNITS, PROVINCES as PLACE_PROVINCES } from '@/lib/geo-constants'
import { districtFacts } from '@/lib/district-facts'
import { districtVital } from '@/lib/district-vital'
import { policeFacts, type PoliceYearFacts } from '@/lib/police-facts'
import { policeCrimeCases, POLICE_CRIME_YEARS } from '@/lib/police-crime-facts'
import { womenFeelSafeWalkingAfterDark } from '@/lib/women-safety-facts'
import { nsoDetail } from '@/lib/nso-detail'
import { palikaFact } from '@/lib/palika-facts'
import { useTheme } from '@/components/theme-provider'
import { NationalMap3D, type Atlas3DFeature } from '@/components/national-map-3d'
import type { Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

const PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] as const

/** Local geojson uses numeric ids 1–7 ("Province No. 1/2" for Koshi/Madhesh): match by id, never by name. */
const PROVINCE_ID_TO_NAME: Record<number, string> = {
  1: 'Koshi', 2: 'Madhesh', 3: 'Bagmati', 4: 'Gandaki', 5: 'Lumbini', 6: 'Karnali', 7: 'Sudurpashchim',
}

const PROVINCE_NAME_TO_NUM: Record<string, number> = {
  Koshi: 1, Madhesh: 2, Bagmati: 3, Gandaki: 4, Lumbini: 5, Karnali: 6, Sudurpashchim: 7,
}

const STATUS_COLOR: Record<string, string> = {
  Completed: '#0d7c5f',
  'On track': '#16a34a',
  'At risk': '#d97706',
  Delayed: '#dc2626',
}

/** Flood status from the BIPAD `status` string ("ABOVE DANGER/WARNING LEVEL"). */
function riverLevel(s: BipadStation): 'danger' | 'warn' | 'ok' {
  const st = (s.status ?? '').toUpperCase()
  const above = st.includes('ABOVE')
  if (above && st.includes('DANGER')) return 'danger'
  if (above && st.includes('WARNING')) return 'warn'
  return 'ok'
}

const RIVER_LEVEL_COLOR: Record<'danger' | 'warn' | 'ok', string> = {
  danger: '#dc2626',
  warn: '#d97706',
  ok: '#16a34a',
}

const HYDRO_HEADER: Record<HydroKind, string> = {
  operation: 'linear-gradient(135deg, #22c55e 0%, #15803d 60%, #14532d 100%)',
  generation: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 60%, #1e3a8a 100%)',
  survey: 'linear-gradient(135deg, #f59e0b 0%, #b45309 60%, #92400e 100%)',
}

/** Municipality border by palika class. Borders only (no fill) so the map
 *  underneath stays visible. The 700-level shades hold against the pale
 *  basemap and the dark district outline without shouting. */
const MUNI_TYPE_COLOR: Record<string, string> = {
  Mahanagarpalika: '#6d28d9',
  Upamahanagarpalika: '#1d4ed8',
  Nagarpalika: '#0e7490',
  Gaunpalika: '#15803d',
}
/** Palikas of the ACTIVE district only. Same pattern as the province layer:
 *  one stable layer for the whole province, the active district picked out by a
 *  pure predicate (no per-district refetch or remount). A dark slate outline
 *  keeps the inner boundaries legible even when every palika shares one type
 *  colour (e.g. all-green rural districts). */
function muniStyle(f: any, activeKey: string | null, selected: string | null) {
  const on = activeKey != null && f?.properties?._dkey === activeKey
  // `fill: false` (not just fillOpacity:0) so an off-district palika has NO
  // painted area and cannot swallow clicks meant for the map beneath it.
  if (!on) return { opacity: 0, fillOpacity: 0, weight: 0, fill: false }
  const c = MUNI_TYPE_COLOR[f?.properties?._type] ?? '#0f766e'
  const picked = selected != null && f?.properties?._muni === selected
  // Nearly-transparent fill: keeps the interior clickable without tinting the
  // map, so the palika's land use stays readable underneath.
  return picked
    ? { color: '#0b4f3e', weight: 2.4, opacity: 1, fillColor: c, fillOpacity: 0.14, fill: true }
    : { color: c, weight: 1.25, opacity: 0.95, fillColor: c, fillOpacity: 0.06, fill: true }
}

/** Protected areas — globally visible when parks layer is on.
 *  Selected park gets strongest highlight; active-district parks get medium;
 *  all others show as a faint translucent green presence. */
function parkStyle(f: any, activeKey: string | null, selectedPark: string | null) {
  const inActiveDistrict = activeKey != null && f?.properties?._dkey === activeKey
  const isSelected = selectedPark != null && f?.properties?._muni === selectedPark
  if (isSelected) return { color: '#065f46', weight: 2.2, fillColor: '#10b981', fillOpacity: 0.28, dashArray: undefined, opacity: 1 }
  if (inActiveDistrict) return { color: '#0f766e', weight: 1.6, fillColor: '#0f766e', fillOpacity: 0.18, dashArray: '6 4', opacity: 0.95 }
  return { color: '#0f766e', weight: 0.8, fillColor: '#0f766e', fillOpacity: 0.06, dashArray: '4 3', opacity: 0.55 }
}

/** Hydropower marker: a water drop with a lightning bolt cut into it (hydro +
 *  power), sized by licensed capacity, coloured by licence kind. The bolt is the
 *  darker shade so it reads as a cut-out against the white drop. Colour is inline
 *  so it can never be lost to CSS load order or a stale bundle. */
function hydroIcon(p: HydroProject, active: boolean): L.DivIcon {
  const px = p.mw >= 300 ? 30 : p.mw >= 100 ? 24 : p.mw >= 10 ? 17 : 12
  const kind = hydroKind(p.licenseType)
  const theme: Record<HydroKind, [string, string, string]> = {
    operation: ['#22c55e', '#14532d', 'rgba(22,163,74,.6)'],
    generation: ['#3b82f6', '#1e3a8a', 'rgba(37,99,235,.6)'],
    survey: ['#f59e0b', '#7c2d12', 'rgba(217,119,6,.55)'],
  }
  const [c1, c2, ring] = theme[kind]
  const style = [
    `width:${px}px`, `height:${px}px`, 'display:grid', 'place-items:center',
    'border-radius:50%', 'color:#fff', 'box-sizing:border-box', 'cursor:pointer',
    `background:linear-gradient(135deg,${c1},${c2})`,
    'border:1.5px solid rgba(255,255,255,.95)',
    active
      ? `transform:scale(1.25);box-shadow:0 0 0 3px #fff,0 0 0 7px ${ring},0 6px 16px rgba(0,0,0,.35)`
      : 'box-shadow:0 1px 4px rgba(0,0,0,.28)',
  ].join(';')
  const glyph = `<svg width="${Math.round(px * 0.8)}" height="${Math.round(px * 0.8)}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.9c.3 0 .56.15.74.39C14.3 4.6 18.2 10 18.2 13.5A6.2 6.2 0 0 1 5.8 13.5C5.8 10 9.7 4.6 11.26 2.29A.92.92 0 0 1 12 1.9z" fill="#ffffff"/><path d="M13.7 7.1 8.7 14.1h3.4l-1.9 6.4 5.4-8h-3.4z" fill="${c2}"/></svg>`
  return L.divIcon({
    html: `<span class="hydro-node ${kind}${active ? ' active' : ''}" style="${style}">${glyph}</span>`,
    className: 'hydro-node-wrap',
    iconSize: [px, px],
    iconAnchor: [px / 2, px / 2],
  })
}

/** River-station marker: colour + pulse convey live flood status. */
function riverIcon(s: BipadStation, active: boolean): L.DivIcon {
  const lvl = riverLevel(s)
  const color = RIVER_LEVEL_COLOR[lvl]
  const style = [
    'width:22px', 'height:22px', 'display:grid', 'place-items:center', 'border-radius:50%',
    'color:#fff', 'box-sizing:border-box', 'cursor:pointer', 'position:relative',
    `background:${color}`, 'border:2px solid #fff',
    active
      ? 'transform:scale(1.3);box-shadow:0 0 0 3px rgba(37,99,235,.45),0 6px 16px rgba(0,0,0,.35)'
      : 'box-shadow:0 1px 4px rgba(0,0,0,.28)',
  ].join(';')
  const wave = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 12c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0"/><path d="M2 18c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0"/></svg>`
  return L.divIcon({
    html: `<span class="river-node ${lvl}${active ? ' active' : ''}" style="${style}">${wave}</span>`,
    className: 'river-node-wrap',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })
}

/** Rainfall window the heat map shows, in hours. */
const RAIN_HEAT_INTERVAL = 24
/** Readings past this are sensor faults, not weather (Nepal's 24 h records sit well under it). */
const RAIN_SANE_MM = 500
/** A gauge whose last reading is older than this is stale - kept out of a "now" heat map. */
const RAIN_FRESH_H = 48

/** A gauge's 24 h rainfall, or null when its reading is missing, implausible or stale. */
function rainReading(s: BipadStation): number | null {
  const avgs = Array.isArray(s.averages) ? s.averages : []
  const v = avgs.find(a => a?.interval === RAIN_HEAT_INTERVAL)?.value
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > RAIN_SANE_MM) return null
  const at = s.measuredOn ? Date.parse(s.measuredOn) : NaN
  if (Number.isNaN(at) || Date.now() - at > RAIN_FRESH_H * 3_600_000) return null
  return v
}

/** Drizzle → cloudburst. Colour climbs with the accumulation; alpha climbs with it too. */
const RAIN_RAMP: [number, [number, number, number]][] = [
  [0.2, [56, 189, 248]],
  [2, [34, 197, 94]],
  [6, [250, 204, 21]],
  [15, [249, 115, 22]],
  [30, [239, 68, 68]],
  [60, [190, 24, 93]],
]

/** The neutral band for a watched, rainless cell. Slate rather than near-white: the
 *  basemap is already pale, so a light grey wash would be invisible on it. */
const RAIN_NEUTRAL_RGB: [number, number, number] = [100, 116, 139]
/** Ground no gauge reaches at all: barely tinted, so a real hole stays distinguishable
 *  from "watched, and it did not rain". */
const RAIN_VEIL_A = 0.05
/** A watched-but-dry cell: a solid neutral cell, so the honeycomb reads across the dry
 *  half of the country without claiming rain there. */
const RAIN_DRY_A = 0.45
/** A gauge tints its cell out to the next gauge, but never past this reach, so we never
 *  paint rainfall over ground no gauge actually watches. Wide enough that the thin gauge
 *  network up in the high mountains still falls inside someone's cell. */
const RAIN_COVER_KM = 250
/** Field resolution: one sample per N screen px, smoothed up to full size afterwards.
 *  Small enough that the cell seams read as a honeycomb rather than a blur. */
const RAIN_SAMPLE_PX = 6
/** The canvas is oversized by this much on every side: panning inside the margin is free
 *  (Leaflet drags the pane), and a redraw only happens on zoom or past the margin. */
const RAIN_MARGIN_PX = 300
/** Spatial-bucket size for the nearest-gauge search. Kept small and fixed: sizing it to
 *  the gauge reach would put every gauge in the country in a sample's neighbourhood. */
const RAIN_BUCKET_PX = 48

function rainColor(mm: number): [number, number, number] {
  let c = RAIN_RAMP[0][1]
  for (const [at, rgb] of RAIN_RAMP) if (mm >= at) c = rgb
  return c
}

const RAIN_HEAT_GRADIENT =
  'linear-gradient(90deg, #38bdf8 0%, #22c55e 22%, #facc15 45%, #f97316 65%, #ef4444 82%, #be185d 100%)'

/** PM2.5 bands are the WHO 24 h air-quality guidelines and interim targets (15, 25, 35,
 *  50) with the guide value 5 at the clean end and the unhealthiest band on top. */
const PM25_RAMP: [number, [number, number, number]][] = [
  [5, [34, 197, 94]],
  [15, [250, 204, 21]],
  [25, [249, 115, 22]],
  [35, [239, 68, 68]],
  [50, [153, 27, 27]],
  [75, [126, 34, 206]],
]
/** A grid node owns its cell out to `coverKm`, so this reaches the half-diagonal of the
 *  ~0.4° sampling lattice - every point in Nepal still lands inside someone's cell. */
const PM25_COVER_KM = 45

function pm25Color(v: number): [number, number, number] {
  let c = PM25_RAMP[0][1]
  for (const [at, rgb] of PM25_RAMP) if (v >= at) c = rgb
  return c
}

const PM25_HEAT_GRADIENT =
  'linear-gradient(90deg, #22c55e 0%, #facc15 24%, #f97316 44%, #ef4444 62%, #991b1b 80%, #7e22ce 100%)'

/** Data maps: snapshot statistics shaded per district or province (a
 *  choropleth heat wash). Every folder reads a bundled snapshot, so no
 *  network is spent. A new folder is one more entry here plus a snapshot
 *  builder feeding the same shape. */
type DataMetric = {
  id: string
  label: string
  unit: string
  level: 'district' | 'province'
  /** Color meaning: good metrics run pale to deep green (higher is nicer),
   *  bad metrics pale to deep red (higher is worse), neutral counts amber. */
  polarity: 'good' | 'bad' | 'neutral'
  /** Skewed counts (Kathmandu dwarfs the rest) compress on a log scale. */
  log: boolean
  /** Extra search words so the catalog finds datasets by plain language. */
  keywords?: string
  valueFor: (name: string, year: string) => number | null
  format: (v: number) => string
}
const censusValue = (pick: (f: NonNullable<ReturnType<typeof districtFacts>>) => number | null) =>
  (name: string) => { const f = districtFacts(name); return f ? pick(f) : null }
const vitalValue = (pick: (v: NonNullable<ReturnType<typeof districtVital>>) => number | null) =>
  (name: string) => { const v = districtVital(name); return v ? pick(v) : null }
const nsoValue = (pick: (v: NonNullable<ReturnType<typeof nsoDetail>>) => number | null) =>
  (name: string) => { const v = nsoDetail(name); return v ? pick(v) : null }
const policeValue = (pick: (y: PoliceYearFacts) => number | null) =>
  (name: string, year: string) => {
    const p = policeFacts(name)
    if (!p) return null
    const y = p.byYear[year] ?? p.byYear[p.latest]
    return y ? pick(y) : null
  }
const DATA_FOLDERS: { id: string; title: string; sub: string; years: string[]; metrics: DataMetric[]; sourceHref?: string; sourceLabel?: string }[] = [
  {
    id: 'women-safety',
    title: 'Women’s safety',
    sub: 'NSO + UNICEF survey estimate, women aged 15–49. Perceived safety, not a composite index.',
    sourceHref: 'https://www.unicef.org/nepal/media/28566/file/Final_Nepal%20Multiple%20Indicator%20Cluster%20Survey%202024-25.pdf.pdf#page=303',
    sourceLabel: 'Nepal MICS 2024–25, Table PR.6.1W.S ↗',
    years: ['2024–25'],
    metrics: [
      {
        id: 'women-feel-safe-after-dark',
        label: 'Feel safe walking alone after dark',
        unit: '% of women aged 15–49',
        level: 'province',
        log: false,
        polarity: 'good',
        keywords: 'women female girls safety security index feeling perception neighbourhood night dark MICS survey',
        valueFor: (name) => womenFeelSafeWalkingAfterDark(name),
        format: v => `${v.toFixed(1)}% of women aged 15–49`,
      },
    ],
  },
  {
    id: 'census',
    title: 'Census',
    sub: 'NSO + BIPAD census snapshots, district level, pick a year below',
    years: ['2021'],
    metrics: [
      {
        id: 'density', label: 'Population density', unit: 'people/km²', level: 'district', log: true, polarity: 'neutral', keywords: 'crowded people living area',
        valueFor: censusValue(f => (f.population != null && f.areaSqKm ? f.population / f.areaSqKm : null)),
        format: v => `${Math.round(v).toLocaleString('en-IN')} people/km²`,
      },
      {
        id: 'population', label: 'Population', unit: 'people', level: 'district', log: true, polarity: 'neutral', keywords: 'people headcount total',
        valueFor: censusValue(f => f.population),
        format: v => `${formatNum(v)} people`,
      },
      {
        id: 'literacy', label: 'Literacy rate', unit: '% aged 5+ literate', level: 'district', log: false, polarity: 'good', keywords: 'education read write school literate',
        valueFor: censusValue(f => f.literacy),
        format: v => `${v.toFixed(1)}% literate`,
      },
      {
        id: 'households', label: 'Households', unit: 'households', level: 'district', log: true, polarity: 'neutral', keywords: 'homes families houses',
        valueFor: censusValue(f => f.households),
        format: v => `${formatNum(v)} households`,
      },
      {
        id: 'hdi', label: 'Human Development Index', unit: 'HDI, 0 to 1', level: 'district', log: false, polarity: 'good', keywords: 'development human index progress',
        valueFor: vitalValue(v => v.hdi),
        format: v => `HDI ${v.toFixed(2)}`,
      },
      {
        id: 'lifeExpectancy', label: 'Life expectancy', unit: 'years', level: 'district', log: false, polarity: 'good', keywords: 'longevity years lived health',
        valueFor: vitalValue(v => v.lifeExpectancy),
        format: v => `${v.toFixed(1)} years`,
      },
      {
        id: 'income', label: 'Per-capita income', unit: 'NPR per year', level: 'district', log: true, polarity: 'good', keywords: 'money earn salary per capita income',
        valueFor: vitalValue(v => v.percapita),
        format: v => `${formatNpr(v)} per year`,
      },
      {
        id: 'tapWater', label: 'Tap water inside or outside', unit: '% of households', level: 'district', log: false, polarity: 'good', keywords: 'drinking water tap household',
        valueFor: vitalValue(v => v.tapWaterPct),
        format: v => `${v.toFixed(1)}% of households`,
      },
      {
        id: 'flushToilet', label: 'Flush toilet (pit, sewerage, public)', unit: '% of households', level: 'district', log: false, polarity: 'good', keywords: 'toilet sanitation flush sewerage latrine',
        valueFor: vitalValue(v => v.flushToiletPct),
        format: v => `${v.toFixed(1)}% of households`,
      },
      {
        id: 'internet', label: 'Internet access', unit: '% of households', level: 'district', log: false, polarity: 'good', keywords: 'online digital connectivity broadband',
        valueFor: vitalValue(v => v.internetPct),
        format: v => `${v.toFixed(1)}% of households`,
      },
      {
        id: 'femaleLiteracy', label: 'Female literacy rate', unit: '% aged 5+ literate', level: 'district', log: false, polarity: 'good', keywords: 'women girls education read write female',
        valueFor: nsoValue(v => v.femaleLiteracy),
        format: v => `${v.toFixed(1)}% literate`,
      },
      {
        id: 'maleLiteracy', label: 'Male literacy rate', unit: '% aged 5+ literate', level: 'district', log: false, polarity: 'good', keywords: 'men boys education read write male',
        valueFor: nsoValue(v => v.maleLiteracy),
        format: v => `${v.toFixed(1)}% literate`,
      },
      {
        id: 'neverMarried', label: 'Never married', unit: '% of population', level: 'district', log: false, polarity: 'neutral', keywords: 'marriage marital unmarried single',
        valueFor: nsoValue(v => v.neverMarried),
        format: v => `${v.toFixed(1)}% never married`,
      },
      {
        id: 'disability', label: 'Disability prevalence', unit: '% of population', level: 'district', log: false, polarity: 'bad', keywords: 'disabled differently abled disability differently-abled',
        valueFor: nsoValue(v => v.disabilityPct),
        format: v => `${v.toFixed(1)}% with disability`,
      },
    ],
  },
  {
    id: 'police',
    title: 'Police and safety',
    sub: 'Nepal Police via OpenDataNepal, province level, rates per Census 2021 population',
    years: ['2079/80', '2080/81', '2081/82'],
    metrics: [
      {
        id: 'suicideRate', label: 'Suicide rate', unit: 'per 100k people', level: 'province', log: false, polarity: 'bad', keywords: 'death suicide died self harm',
        valueFor: policeValue(p => p.suicidePer100k),
        format: v => `${v.toFixed(1)} per 100k`,
      },
      {
        id: 'suicideCases', label: 'Suicide cases registered', unit: 'cases', level: 'province', log: true, polarity: 'bad', keywords: 'death suicide died cases registered',
        valueFor: policeValue(p => p.suicideCases),
        format: v => `${formatNum(v)} cases`,
      },
      {
        id: 'cyberRate', label: 'Cyber-crime applications rate', unit: 'per 100k people', level: 'province', log: false, polarity: 'bad', keywords: 'online fraud cyber internet crime digital',
        valueFor: policeValue(p => p.cyberPer100k),
        format: v => `${v.toFixed(1)} per 100k`,
      },
      {
        id: 'cyberCases', label: 'Cyber-crime applications', unit: 'applications', level: 'province', log: true, polarity: 'bad', keywords: 'online fraud cyber internet crime applications complaints',
        valueFor: policeValue(p => p.cyberApplications),
        format: v => `${formatNum(v)} applications`,
      },
      {
        id: 'cyberCourt', label: 'Cyber-crime court cases', unit: 'court cases', level: 'province', log: true, polarity: 'bad', keywords: 'court cyber cases registered prosecution',
        valueFor: policeValue(p => p.cyberCourtCases),
        format: v => `${formatNum(v)} court cases`,
      },
    ],
  },
  {
    id: 'police-crime',
    title: 'Police crime registrations',
    sub: 'Nepal Police CID; FY 2079/80–2080/81; Bagmati includes Kathmandu Valley',
    sourceHref: 'https://cid.nepalpolice.gov.np/media/filer_public/79/d1/79d1a25d-4a13-4444-9c22-98f079bfc9b2/cid_magazine_2082.pdf#page=33',
    sourceLabel: 'Nepal Police CID Magazine 2082, p. 19 ↗',
    years: [...POLICE_CRIME_YEARS],
    metrics: [
      {
        id: 'registeredCrimeCases', label: 'Crime cases registered', unit: 'cases', level: 'province', log: true, polarity: 'bad', keywords: 'police crime cases registered cid offenses',
        valueFor: (name, year) => policeCrimeCases(name, year),
        format: v => `${formatNum(v)} cases`,
      },
      {
        id: 'registeredCrimeRate', label: 'Crime cases registered rate', unit: 'per 100k people', level: 'province', log: false, polarity: 'bad', keywords: 'police crime cases rate population per capita cid offenses',
        valueFor: (name, year) => {
          const cases = policeCrimeCases(name, year)
          if (cases == null) return null
          const population = PLACE_DISTRICTS
            .filter(d => d.province === name)
            .reduce((sum, d) => sum + (districtFacts(d.name)?.population ?? 0), 0)
          return population > 0 ? (cases / population) * 100000 : null
        },
        format: v => `${v.toFixed(1)} per 100k`,
      },
    ],
  },
]
const DATA_RAMPS: Record<DataMetric['polarity'], [number, number, number][]> = {
  neutral: [
    [254, 249, 195], [253, 230, 138], [245, 158, 11], [234, 88, 12], [185, 28, 28], [127, 29, 29],
  ],
  bad: [
    [254, 249, 195], [253, 230, 138], [245, 158, 11], [234, 88, 12], [185, 28, 28], [127, 29, 29],
  ],
  good: [
    [217, 249, 157], [190, 242, 100], [132, 204, 22], [101, 163, 13], [63, 98, 18], [54, 83, 20],
  ],
}
const DATA_GRADIENTS: Record<DataMetric['polarity'], string> = {
  neutral: 'linear-gradient(90deg, #fef9c3, #fde68a, #f59e0b, #ea580c, #b91c1c, #7f1d1d)',
  bad: 'linear-gradient(90deg, #fef9c3, #fde68a, #f59e0b, #ea580c, #b91c1c, #7f1d1d)',
  good: 'linear-gradient(90deg, #d9f99d, #bef264, #84cc16, #65a30d, #3f6212, #365314)',
}

function dataColor(metric: DataMetric, v: number, lo: number, hi: number): string {
  const t = metric.log
    ? (Math.log(Math.max(1, v)) - Math.log(Math.max(1, lo))) / Math.max(0.0001, Math.log(Math.max(1, hi)) - Math.log(Math.max(1, lo)))
    : (v - lo) / Math.max(0.0001, hi - lo)
  const ramp = DATA_RAMPS[metric.polarity]
  const x = Math.min(1, Math.max(0, t)) * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(x))
  const f = x - i
  const a = ramp[i]
  const b = ramp[i + 1]
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)})`
}

const ROAD_STATUS: Record<string, { color: string; label: string }> = {
  CLOSED: { color: '#dc2626', label: 'Closed' },
  PARTIAL_OPEN: { color: '#f59e0b', label: 'Partially open' },
  OPEN: { color: '#16a34a', label: 'Reopened' },
}

/** Only live obstructions are mapped: DoR's `status` is the latest reported state, so
 *  reopened (OPEN) events are dropped rather than drawn as if the road were still shut. */
const roadBlocked = (r: BipadRoadBlock) => r.status === 'CLOSED' || r.status === 'PARTIAL_OPEN'
const roadClosed = (r: BipadRoadBlock) => r.status === 'CLOSED'

/** "NH03" and "NH3" are the same highway — group labels and the DoR log on this key. */
const roadRefKey = (s?: string | null) =>
  (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^NH0*(\d+)$/, 'NH$1')

/** BIPAD's 24px line-art icons disappear at pin size, so incidents reuse the
 *  hydro/quake approach: a bold inline-SVG glyph on the hazard's own colour. */
function incidentPin(h?: BipadHazard, id?: number | null) {
  return L.divIcon({
    className: 'atlas-incident-pin',
    html: hazardPinSvg(id ?? h?.id, h?.color || '#7c3aed'),
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

/** DoR timestamps occasionally arrive as BS dates ("2083-03-29") — refuse those rather than print a year that cannot exist. */
function roadWhen(s?: string | null): string | null {
  if (!s) return null
  const d = new Date(s)
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000 || d.getFullYear() > 2100) return null
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** The shape the heat fields are clipped to: country, open province, or open district. */
type RainBoundary = { type?: string; features?: { properties?: { id?: number }; geometry?: unknown }[] } | null

type HeatSample = { id: number; lat: number; lon: number; v: number }
/** Colour for one field sample: `null` means no sample was within reach of that pixel. */
type HeatPaint = (v: number | null) => [number, number, number, number]

/** A nearest-sample wash on a coarse canvas field, shared by every heat layer: each field
 *  pixel takes the value of the nearest sample within `coverKm`, `paint` decides the RGBA,
 *  and the whole raster is clipped to the focused boundary. Extracted from the rain layer
 *  so a second indicator (PM2.5) gets the same pan/zoom/anchor behaviour for free. */
function HeatFieldLayer({
  paneName, zIndex, samples, boundary, coverKm, paint, onPick,
  samplePx = RAIN_SAMPLE_PX, marginPx = RAIN_MARGIN_PX, bucketPx = RAIN_BUCKET_PX,
}: {
  paneName: string
  zIndex: number
  samples: HeatSample[]
  boundary: RainBoundary
  coverKm: number
  paint: HeatPaint
  onPick?: (id: number) => void
  samplePx?: number
  marginPx?: number
  bucketPx?: number
}) {
  const map = useMap()
  const points = useRef(samples)
  points.current = samples
  const edge = useRef(boundary)
  edge.current = boundary
  const pick = useRef(onPick)
  pick.current = onPick
  const paintRef = useRef(paint)
  paintRef.current = paint
  const drawRef = useRef<() => void>(() => {})
  const fieldRef = useRef<{ canvas: HTMLCanvasElement; img: ImageData; w: number; h: number } | null>(null)
  const clipRef = useRef<{ source: RainBoundary; path: Path2D; minX: number; minY: number; maxX: number; maxY: number } | null>(null)

  useEffect(() => {
    const pane = map.getPane(paneName) ?? map.createPane(paneName)
    pane.style.zIndex = String(zIndex) // above the tiles, below the district/palika shapes
    pane.style.pointerEvents = 'none'
    const canvas = L.DomUtil.create('canvas', 'rain-heat leaflet-zoom-animated') as HTMLCanvasElement
    pane.appendChild(canvas)
    let raf = 0
    // A zoom animation scales every zoom-aware layer through its own transform. Without
    // this the wash would sit unscaled while the map zooms around it, then snap on zoomend.
    let animating = false

    /** Nepal's outline (the seven provinces joined) as a Path2D in scale-0 world pixels,
     *  plus its bounding box so sampling can skip everything outside the country.
     *  Leaflet projects the world linearly per zoom, so one build serves every zoom and
     *  the ~142k boundary vertices are never reprojected while panning or zooming. */
    const borderPath = (): { path: Path2D; minX: number; minY: number; maxX: number; maxY: number } | null => {
      const src = edge.current
      if (!src?.features?.length) return null
      if (clipRef.current?.source === src) return clipRef.current
      const path = new Path2D()
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const f of src.features) {
        const g = f.geometry as { type?: string; coordinates?: unknown } | undefined
        const polys =
          g?.type === 'Polygon' ? [g.coordinates as number[][][]]
            : g?.type === 'MultiPolygon' ? (g.coordinates as number[][][][])
              : []
        for (const poly of polys) {
          for (const ring of poly) {
            for (let i = 0; i < ring.length; i++) {
              const p = map.project([ring[i][1], ring[i][0]], 0)
              if (i) path.lineTo(p.x, p.y)
              else path.moveTo(p.x, p.y)
              if (p.x < minX) minX = p.x
              if (p.x > maxX) maxX = p.x
              if (p.y < minY) minY = p.y
              if (p.y > maxY) maxY = p.y
            }
            path.closePath()
          }
        }
      }
      const built = { path, minX, minY, maxX, maxY }
      clipRef.current = { source: src, ...built }
      return built
    }

    /** Where the canvas sits in layer px, so a pan is carried by Leaflet moving the map
     *  pane instead of us resampling the country on every frame. */
    const anchor = { x: NaN, y: NaN, z: NaN }

    drawRef.current = () => {
      const size = map.getSize()
      const z = map.getZoom()
      const tl = map.containerPointToLayerPoint([0, 0])
      const m = marginPx
      // Mid-animation the pane transform is carrying the canvas: resampling now would both
      // fight the animation and cost a rebuild per frame. zoomend repaints.
      if (animating) return
      // Panning inside the margin needs no work at all: the pane drags the canvas along.
      if (anchor.z === z && Math.abs(tl.x - anchor.x) <= m && Math.abs(tl.y - anchor.y) <= m) return
      anchor.z = z
      anchor.x = Math.round(tl.x)
      anchor.y = Math.round(tl.y)
      const origin = L.point(anchor.x - m, anchor.y - m) // canvas top-left, layer px
      const cw = size.x + m * 2
      const ch = size.y + m * 2
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
        canvas.style.width = `${cw}px`
        canvas.style.height = `${ch}px`
      }
      L.DomUtil.setPosition(canvas, origin)
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const scale = Math.pow(2, z)
      const pixelOrigin = map.getPixelOrigin()
      const bp = borderPath()
      // Nepal's outline in canvas px: outside it nothing is ever shown, so nothing is
      // sampled either (the canvas reaches a margin beyond the viewport, most of which is
      // India and Tibet).
      const cx0 = bp ? bp.minX * scale - (pixelOrigin.x + origin.x) : 0
      const cy0 = bp ? bp.minY * scale - (pixelOrigin.y + origin.y) : 0
      const cx1 = bp ? bp.maxX * scale - (pixelOrigin.x + origin.x) : cw
      const cy1 = bp ? bp.maxY * scale - (pixelOrigin.y + origin.y) : ch

      // Sample reach in screen px at this zoom (metres-per-pixel from the Web-Mercator scale).
      const metersPerPx = (156543.03392 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / Math.pow(2, z)
      const coverPx = (coverKm * 1000) / metersPerPx

      // Project the samples into canvas-local px, keeping only those a cell could reach.
      const cells: { x: number; y: number; v: number }[] = []
      for (const g of points.current) {
        const p = map.latLngToLayerPoint([g.lat, g.lon])
        const x = p.x - origin.x
        const y = p.y - origin.y
        if (x < -coverPx || y < -coverPx || x > cw + coverPx || y > ch + coverPx) continue
        cells.push({ x, y, v: g.v })
      }

      const step = samplePx
      const w = Math.max(1, Math.ceil(cw / step))
      const h = Math.max(1, Math.ceil(ch / step))
      let field = fieldRef.current
      if (!field || field.w !== w || field.h !== h) {
        const fc = document.createElement('canvas')
        fc.width = w
        fc.height = h
        field = { canvas: fc, img: new ImageData(w, h), w, h }
        fieldRef.current = field
      }
      const { data } = field.img

      // Bucket the samples on a fixed, small cell so the common case tests a handful of
      // candidates instead of every sample in the country; the rare far-from-anyone sample
      // falls back to a full scan, which is what keeps remote valleys filled.
      const b = Math.max(step, Math.min(coverPx, bucketPx))
      const cols = Math.ceil(cw / b) + 1
      const rows = Math.ceil(ch / b) + 1
      const buckets: (number[] | undefined)[] = new Array(cols * rows)
      const clampX = (i: number) => Math.min(cols - 1, Math.max(0, i))
      const clampY = (i: number) => Math.min(rows - 1, Math.max(0, i))
      for (let i = 0; i < cells.length; i++) {
        const k = clampY(Math.floor(cells[i].y / b)) * cols + clampX(Math.floor(cells[i].x / b))
        if (buckets[k]) buckets[k]!.push(i)
        else buckets[k] = [i]
      }

      const cover2 = coverPx * coverPx
      data.fill(0) // transparent everywhere; only Nepal's box is sampled below
      const gx0 = Math.max(0, Math.floor(cx0 / step))
      const gx1 = Math.min(w, Math.ceil(cx1 / step) + 1)
      const gy0 = Math.max(0, Math.floor(cy0 / step))
      const gy1 = Math.min(h, Math.ceil(cy1 / step) + 1)
      for (let gy = gy0; gy < gy1; gy++) {
        const py = gy * step + step * 0.5
        const cy = clampY(Math.floor(py / b))
        for (let gx = gx0; gx < gx1; gx++) {
          const px = gx * step + step * 0.5
          const cx = clampX(Math.floor(px / b))
          let v = NaN
          let best = cover2
          for (let oy = -1; oy <= 1; oy++) {
            const ny = cy + oy
            if (ny < 0 || ny >= rows) continue
            for (let ox = -1; ox <= 1; ox++) {
              const nx = cx + ox
              if (nx < 0 || nx >= cols) continue
              const bucket = buckets[ny * cols + nx]
              if (!bucket) continue
              for (const i of bucket) {
                const c = cells[i]
                const dx = c.x - px
                const dy = c.y - py
                const d2 = dx * dx + dy * dy
                if (d2 < best) { best = d2; v = c.v }
              }
            }
          }
          if (Number.isNaN(v)) {
            // Nothing within a bucket's reach: find the truly nearest sample.
            for (const c of cells) {
              const dx = c.x - px
              const dy = c.y - py
              const d2 = dx * dx + dy * dy
              if (d2 < best) { best = d2; v = c.v }
            }
          }
          const o = (gy * w + gx) * 4
          const [R, G, B, A] = paintRef.current(Number.isNaN(v) ? null : v)
          data[o] = R
          data[o + 1] = G
          data[o + 2] = B
          data[o + 3] = Math.round(255 * Math.min(1, Math.max(0, A)))
        }
      }

      const fctx = field.canvas.getContext('2d')
      if (!fctx) return
      fctx.putImageData(field.img, 0, 0)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cw, ch)

      // Clip to Nepal: the scale-0 world path mapped into canvas px, then the field painted
      // in the same space, so the wash covers the country and stops dead at the border.
      ctx.save()
      if (bp) {
        ctx.setTransform(scale, 0, 0, scale, -(pixelOrigin.x + origin.x), -(pixelOrigin.y + origin.y))
        ctx.clip(bp.path)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(field.canvas, 0, 0, w, h, 0, 0, cw, ch)
      ctx.restore()
    }
    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(() => { raf = 0; drawRef.current() })
    }
    /** Ride the zoom animation: move the canvas to where its anchor lands at the target
     *  zoom and scale it, exactly like the tile layers do. */
    const onZoomAnim = (e: L.ZoomAnimEvent) => {
      if (!Number.isFinite(anchor.x)) return
      animating = true
      const corner = map.layerPointToLatLng(L.point(anchor.x - marginPx, anchor.y - marginPx))
      const viewHalf = map.getSize().divideBy(2)
      const panePos = L.DomUtil.getPosition(map.getPane('mapPane') as HTMLElement) ?? L.point(0, 0)
      const newTopLeft = map.project(e.center, e.zoom).subtract(viewHalf).add(panePos)
      L.DomUtil.setTransform(canvas, map.project(corner, e.zoom).subtract(newTopLeft), map.getZoomScale(e.zoom))
    }
    const onZoomEnd = () => { animating = false }
    drawRef.current()
    map.on('move zoom viewreset resize', schedule)
    map.on('zoomanim', onZoomAnim)
    map.on('zoomend', onZoomEnd)
    return () => {
      map.off('move zoom viewreset resize', schedule)
      map.off('zoomanim', onZoomAnim)
      map.off('zoomend', onZoomEnd)
      if (raf) cancelAnimationFrame(raf)
      canvas.remove()
    }
  }, [map])

  useEffect(() => { drawRef.current() }, [samples])
  // Boundaries arrive async: repaint once Nepal's outline is there to clip against.
  useEffect(() => { drawRef.current() }, [boundary])

  useEffect(() => {
    const handler = (e: L.LeafletMouseEvent) => {
      if (!pick.current) return
      let best: { id: number; d: number } | null = null
      for (const g of points.current) {
        const p = map.latLngToContainerPoint([g.lat, g.lon])
        const d = Math.hypot(p.x - e.containerPoint.x, p.y - e.containerPoint.y)
        if (d <= 20 && (!best || d < best.d)) best = { id: g.id, d }
      }
      if (best && pick.current) pick.current(best.id)
    }
    map.on('click', handler)
    return () => { map.off('click', handler) }
  }, [map])

  return null
}

/** Rain-gauge 24 h totals on the shared heat field: honeycomb cells (nearest gauge wins),
 *  grey where a gauge reports dry, and a bare veil where no gauge reaches at all. */
function RainHeatLayer({ gauges, boundary, onPick }: { gauges: { id: number; lat: number; lon: number; mm: number }[]; boundary: RainBoundary; onPick: (id: number) => void }) {
  const samples = useMemo(() => gauges.map(g => ({ id: g.id, lat: g.lat, lon: g.lon, v: g.mm })), [gauges])
  const paint = useCallback<HeatPaint>((v) => {
    if (v == null) return [...RAIN_NEUTRAL_RGB, RAIN_VEIL_A]
    if (v <= 0) return [...RAIN_NEUTRAL_RGB, RAIN_DRY_A]
    const t = Math.min(1, Math.log1p(v) / Math.log1p(60))
    const [R, G, B] = rainColor(v)
    return [R, G, B, Math.min(1, RAIN_VEIL_A + 0.55 + 0.4 * t)]
  }, [])
  return (
    <HeatFieldLayer
      paneName="rainheat"
      zIndex={350}
      samples={samples}
      boundary={boundary}
      coverKm={RAIN_COVER_KM}
      paint={paint}
      onPick={onPick}
    />
  )
}

/** Model PM2.5 on the shared heat field, sampled at CAMS' own ~0.4° grid spacing. */
function Pm25HeatLayer({ nodes, boundary }: { nodes: HeatSample[]; boundary: RainBoundary }) {
  const paint = useCallback<HeatPaint>((v) => {
    if (v == null) return [0, 0, 0, 0]
    const t = Math.min(1, v / 75)
    const [R, G, B] = pm25Color(v)
    return [R, G, B, 0.32 + 0.28 * t]
  }, [])
  return (
    <HeatFieldLayer
      paneName="pmheat"
      zIndex={345}
      samples={nodes}
      boundary={boundary}
      coverKm={PM25_COVER_KM}
      paint={paint}
    />
  )
}

/** A rain gauge / river station usable on the map. */
function stationCoord(s: BipadStation): [number, number] | null {
  const c = s.point?.coordinates
  if (!Array.isArray(c) || c.length < 2) return null
  const [lon, lat] = c
  if (typeof lon !== 'number' || typeof lat !== 'number') return null
  return [lat, lon]
}

/** District · Province for a station, using the BIPAD district list we already
 *  load (its `id` is the same numeric code the station carries) + province ids. */
function stationArea(districts: BipadDistrict[], s: BipadStation): string {
  const d = s.district != null ? districts.find(x => x.id === s.district)?.name : undefined
  const p = s.province != null ? PROVINCE_ID_TO_NAME[s.province] : undefined
  const fallback = typeof s.description === 'string' ? s.description.split(',')[0]?.trim() : ''
  const parts = [d || (fallback && fallback !== '0' ? fallback : undefined), p].filter(Boolean) as string[]
  return parts.join(' · ')
}

type RainInterval = { value: number | null; status?: { danger?: boolean; warning?: boolean }; interval: number }

/** Rain gauges describe themselves as "District,Municipality,Station,id". */
function rainLocality(s: BipadStation): string {
  const parts = typeof s.description === 'string' ? s.description.split(',') : []
  const name = parts[2]?.trim()
  return name && name !== '0' ? name : ''
}

function populationAtRisk(s: BipadStation): { people: number; households: number } | null {
  const d = s.affectedDemography as { maleCount?: number; femaleCount?: number; householdCount?: number } | undefined
  if (!d || (d.maleCount == null && d.femaleCount == null && d.householdCount == null)) return null
  return { people: (d.maleCount ?? 0) + (d.femaleCount ?? 0), households: d.householdCount ?? 0 }
}

function nptShort(iso?: string): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  return new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kathmandu' })
}

// Nepali year 2083 BS ≈ 13 Apr 2026 – 14 Apr 2027 AD. Incident feed is scoped here.
const BS2083_START = Date.parse('2026-04-13T00:00:00+05:45')
const BS2083_END = Date.parse('2027-04-14T00:00:00+05:45')

function incidentDate(i: BipadIncident): number {
  const r = i as unknown as Record<string, unknown>
  for (const k of ['incidentOn', 'reportedOn', 'createdOn']) {
    const t = Date.parse(String(r[k] ?? ''))
    if (!Number.isNaN(t)) return t
  }
  return NaN
}

// Name variants between BIPAD, DataNepal and okfnepal spellings (mirrors lib/geo SPELL_FIX).
const NAME_ALIAS: Record<string, string> = {
  chitawan: 'chitwan',
  chitwan: 'chitawan',
  dhanusa: 'dhanusha',
  dhanusha: 'dhanusa',
  kabhrepalanchok: 'kavrepalanchok',
  kavrepalanchok: 'kabhrepalanchok',
  kavrepalanchowk: 'kavrepalanchok',
  makwanpur: 'makawanpur',
  makawanpur: 'makwanpur',
  nawalparasie: 'nawalparasieast',
  nawalparasieast: 'nawalparasie',
  nawalparasiw: 'nawalparasiwest',
  nawalparasiwest: 'nawalparasiw',
  rukume: 'rukumeast',
  rukumeast: 'rukume',
  rukumw: 'rukumwest',
  rukumwest: 'rukumw',
  sindhupalchok: 'sindhupalchowk',
  sindhupalchowk: 'sindhupalchok',
}

function hash01(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000
  return h / 1000
}

const NEPAL_BBOX: [[number, number], [number, number]] = [[26.2, 80.2], [30.4, 88.3]]

type BasemapKey = 'osm' | 'terrain' | 'topo' | 'satellite'

const BASEMAPS: Record<BasemapKey, { name: string; url: string; attribution: string; bg: string; maxNativeZoom?: number }> = {
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    bg: 'linear-gradient(135deg, #f6f2e8 0%, #e9e2d2 35%, #dce7d6 70%, #efe9dc 100%)',
  },
  terrain: {
    name: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Style &copy; OpenTopoMap (CC-BY-SA)',
    bg: 'linear-gradient(135deg, #eef1e2 0%, #d9e3c4 40%, #e6d8c0 72%, #c8d8bc 100%)',
    maxNativeZoom: 17,
  },
  topo: {
    name: 'Topo',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    bg: 'linear-gradient(135deg, #e8f0d8 0%, #b8cfa0 40%, #d4b896 70%, #a8c8a0 100%)',
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, Maxar',
    bg: 'linear-gradient(135deg, #1a2a1a 0%, #2a3a1a 30%, #1a2a30 60%, #0a1a0a 100%)',
    // Keep zooming past the reliable Nepal imagery range by enlarging z18 tiles.
    maxNativeZoom: 18,
  },
}

const BASEMAP_KEYS: BasemapKey[] = ['osm', 'terrain', 'topo', 'satellite']

/** Esri World Imagery Wayback: the satellite archive. Latest release of each
 *  year from config.maptiles.arcgis.com/waybackconfig.json (checked 2026-12-13,
 *  tiles answer keyless). December releases suit Nepal (post-monsoon, clear);
 *  2026 is the Nov release, newest in the archive. */
const WAYBACK_YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
const WAYBACK_RELEASES: Record<number, number> = {
  2014: 5844, 2015: 28163, 2016: 18966, 2017: 25521, 2018: 23448, 2019: 4756,
  2020: 29260, 2021: 26120, 2022: 45134, 2023: 56102, 2024: 16453, 2025: 13192, 2026: 3692,
}
const WAYBACK_DATES: Record<number, string> = {
  2014: '30 Dec 2014', 2015: '16 Dec 2015', 2016: '20 Dec 2016', 2017: '16 Nov 2017',
  2018: '14 Dec 2018', 2019: '12 Dec 2019', 2020: '16 Dec 2020', 2021: '21 Dec 2021',
  2022: '14 Dec 2022', 2023: '7 Dec 2023', 2024: '12 Dec 2024', 2025: '18 Dec 2025', 2026: '18 Nov 2026',
}
const waybackTileUrl = (year: number) =>
  `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${WAYBACK_RELEASES[year]}/{z}/{y}/{x}`
/** Esri tilemap change check: select[0] is the closest release with local
 *  changes at that tile (keyless JSON, CORS *). */
const waybackTilemapUrl = (release: number, level: number, row: number, col: number) =>
  `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tilemap/${release}/${level}/${row}/${col}`

/** Places offered before typing, in the search box. */
const POPULAR_PLACES = ['Kathmandu', 'Pokhara', 'Dharan', 'Biratnagar', 'Bharatpur', 'Birgunj', 'Butwal', 'Dhangadhi']

function BasemapPreview({ kind, className = '' }: { kind: BasemapKey; className?: string }) {
  const strokes: Record<BasemapKey, ReactElement> = {
    osm: <><path d="M0 23h64M32 0v46M0 9h64M0 37h64" stroke="#fff" strokeWidth="3.2"/><path d="M0 23h64M32 0v46" stroke="#e0d6bf" strokeWidth=".9"/><path d="M6 0v46M52 0v46" stroke="#f4d59a" strokeWidth="1.2"/></>,
    terrain: <><path d="M0 18Q16 10 30 16T64 12M0 27Q18 20 32 26T64 22M0 36Q18 30 34 35T64 31" stroke="#8a9a62" strokeWidth="1.3" fill="none"/><path d="M8 44Q22 36 36 42T64 39" stroke="#b08a5a" strokeWidth="1.6" fill="none"/></>,
    topo: <><path d="M0 20Q16 14 32 18T64 16M0 30Q20 24 40 28T64 26M8 40Q24 34 40 38" stroke="#4a7c40" strokeWidth="1.5" fill="none"/><path d="M12 8q8-6 16 0t16 0" stroke="#78986c" fill="none"/></>,
    satellite: <><path d="M0 11Q13 5 23 13T48 10T64 14M0 34Q14 28 25 36T50 32T64 37" stroke="#91a77a" strokeWidth="3" fill="none" opacity=".65"/><path d="M9 0v46M37 0v46" stroke="#6c7160" strokeWidth="1" opacity=".7"/></>,
  }
  return <div className={`atlas-basemap-preview ${className}`} style={{ background: BASEMAPS[kind].bg }}><svg viewBox="0 0 64 46" preserveAspectRatio="none" aria-hidden="true">{strokes[kind]}</svg></div>
}

const COUNTRY_CAPITAL = { name: 'Kathmandu', lat: 27.7172, lng: 85.324 }
const PROVINCE_CAPITALS: Record<string, { name: string; lat: number; lng: number }> = {
  Koshi: { name: 'Biratnagar', lat: 26.455, lng: 87.270 },
  Madhesh: { name: 'Janakpurdham', lat: 26.7288, lng: 85.925 },
  Bagmati: { name: 'Hetauda', lat: 27.4284, lng: 85.0322 },
  Gandaki: { name: 'Pokhara', lat: 28.2096, lng: 83.9855 },
  Lumbini: { name: 'Deukhuri · Bhalubang', lat: 27.84112, lng: 82.76103 },
  Karnali: { name: 'Birendranagar', lat: 28.59669, lng: 81.61658 },
  Sudurpashchim: { name: 'Godawari', lat: 28.91, lng: 80.59 },
}

// A few district HQ names are older spellings or town names while the local
// boundary files use the current municipality name.
const HQ_LOCALITY_ALIASES: Record<string, string> = {
  ilam: 'illam', taplejung: 'phungling', diktel: 'rupakotmajhuwagadhi', dudhkunda: 'solududhakunda',
  pokhara: 'pokharalekhnath', jomsom: 'gharapjhong', kusma: 'kushma',
  dhunche: 'gosaikunda', jaleshwar: 'jaleswor', malangwa: 'malangawa',
  birganj: 'birgunj', salyan: 'sharada', dunai: 'thulibheri', simikot: 'simkot',
  manma: 'khandachakra', gamghadi: 'chhayanathrara', khalanga: 'bheri',
  tribhuwannagar: 'ghorahi', liwang: 'rolpa', nepalganj: 'nepalgunj',
  'dipayalsilgadhi': 'dipayalsilgadi', jayaprithvi: 'jayaprithivi',
  dasharathchand: 'dasharathchanda', darchula: 'mahakali', bhimeshwar: 'bhimeshwor',
  nilkantha: 'nilakantha', chautara: 'chautarasangachokgadhi', besisahar: 'besishahar',
  kapilvastu: 'kapilbastu', parasi: 'ramgram', rukumkot: 'sisne', martadi: 'badimalika',
}

function headquartersIcon(level: 'country' | 'province' | 'district') {
  return L.divIcon({
    html: `<span class="atlas-hq-marker atlas-hq-${level}"><span></span></span>`,
    className: 'atlas-hq-icon',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

type Layers = { projects: boolean; hydro: boolean; quakes: boolean; quakesPast: boolean; weather: boolean; incidents: boolean; parks: boolean; roads: boolean; rain: boolean; pm25: boolean; rivers: boolean; capitals: boolean }

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function pointInGeometry(lng: number, lat: number, geometry: any): boolean {
  if (!geometry) return false
  if (geometry.type === 'Polygon') {
    const [outer, ...holes] = geometry.coordinates as number[][][]
    return !!outer && pointInRing(lng, lat, outer) && !holes.some(ring => pointInRing(lng, lat, ring))
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as number[][][][]).some(polygon => pointInGeometry(lng, lat, { type: 'Polygon', coordinates: polygon }))
  }
  return false
}

function MapInstanceBridge({
  onMapReady,
  onMove,
  onZoom,
  autoZoomPending,
}: {
  onMapReady: (map: L.Map | null) => void
  onMove: (lat: number, lng: number, zoom: number) => void
  onZoom: (lat: number, lng: number, zoom: number) => void
  autoZoomPending: { current: boolean }
}) {
  const map = useMap()
  const onMapReadyRef = useRef(onMapReady)
  const onMoveRef = useRef(onMove)
  const onZoomRef = useRef(onZoom)
  onMapReadyRef.current = onMapReady
  onMoveRef.current = onMove
  onZoomRef.current = onZoom

  useEffect(() => {
    onMapReadyRef.current(map)
    const handleMove = () => {
      const c = map.getCenter()
      onMoveRef.current(c.lat, c.lng, map.getZoom())
    }
    const handleZoom = () => {
      if (!autoZoomPending.current) return
      autoZoomPending.current = false
      const c = map.getCenter()
      onZoomRef.current(c.lat, c.lng, map.getZoom())
    }
    const container = map.getContainer()
    let zoomIntentTimer = 0
    const armZoomIntent = () => {
      autoZoomPending.current = true
      window.clearTimeout(zoomIntentTimer)
      zoomIntentTimer = window.setTimeout(() => { autoZoomPending.current = false }, 1500)
    }
    const handleTouchStart = (event: TouchEvent) => { if (event.touches.length > 1) armZoomIntent() }
    const handleKeyDown = (event: KeyboardEvent) => { if (['+', '=', '-', '_'].includes(event.key)) armZoomIntent() }
    container.addEventListener('wheel', armZoomIntent, { passive: true })
    container.addEventListener('dblclick', armZoomIntent)
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('keydown', handleKeyDown)
    const handleMoveStart = () => {
      const closeLayerTooltips = (layer: L.Layer) => {
        layer.closeTooltip()
        if (layer instanceof L.LayerGroup) layer.eachLayer(closeLayerTooltips)
      }
      map.eachLayer(closeLayerTooltips)
    }
    // Suppress shape hover only while the USER is dragging. Programmatic flights
    // also fire movestart; blanking pointer-events then made a second click land
    // on the map background, which stepped a level out instead of moving on.
    const handleDragStart = () => map.getContainer().classList.add('map-is-moving')
    const handleDragEnd = () => map.getContainer().classList.remove('map-is-moving')
    const handleMoveEnd = () => {
      map.getContainer().classList.remove('map-is-moving')
    }
    // Report settled map state only. Updating React state on every animation
    // frame re-renders all React-Leaflet layers and interrupts marker zooming.
    map.on('moveend', handleMove)
    map.on('zoomend', handleMove)
    map.on('zoomend', handleZoom)
    map.on('movestart', handleMoveStart)
    map.on('dragstart', handleDragStart)
    map.on('dragend', handleDragEnd)
    map.on('moveend', handleMoveEnd)
    handleMove()
    return () => {
      map.off('moveend', handleMove)
      map.off('zoomend', handleMove)
      map.off('zoomend', handleZoom)
      map.off('movestart', handleMoveStart)
      map.off('dragstart', handleDragStart)
      map.off('dragend', handleDragEnd)
      map.off('moveend', handleMoveEnd)
      container.removeEventListener('wheel', armZoomIntent)
      container.removeEventListener('dblclick', armZoomIntent)
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('keydown', handleKeyDown)
      window.clearTimeout(zoomIntentTimer)
      autoZoomPending.current = false
      onMapReadyRef.current(null)
    }
  }, [map, autoZoomPending])

  useEffect(() => {
    type SmoothZoomMap = L.Map & {
      _moveStart: (zoomChanged: boolean, noMoveStart: boolean) => void
      _move: (center: L.LatLng, zoom: number) => void
      _moveEnd: (zoomChanged: boolean) => void
      _stop: () => void
      _panAnim?: { stop: () => void }
    }
    const smoothMap = map as SmoothZoomMap
    const container = map.getContainer()
    let animationFrame = 0
    let gestureTimer = 0
    let intentTimer = 0
    let gestureActive = false
    let zoomStarted = false
    let targetZoom = map.getZoom()
    let anchorPoint: L.Point | null = null
    let anchorLatLng: L.LatLng | null = null

    const finishZoom = () => {
      if (!zoomStarted) return
      smoothMap._moveEnd(true)
      zoomStarted = false
    }
    const animateZoom = () => {
      animationFrame = 0
      if (!anchorPoint || !anchorLatLng) return
      const currentZoom = map.getZoom()
      const difference = targetZoom - currentZoom
      if (Math.abs(difference) < 0.004) {
        if (gestureActive) return
        if (zoomStarted && difference !== 0) {
          const centerPoint = map.getSize().divideBy(2)
          const offset = anchorPoint.subtract(centerPoint)
          const center = map.unproject(map.project(anchorLatLng, targetZoom).subtract(offset), targetZoom)
          smoothMap._move(center, targetZoom)
        }
        finishZoom()
        return
      }

      const nextZoom = currentZoom + difference * 0.24
      const centerPoint = map.getSize().divideBy(2)
      const offset = anchorPoint.subtract(centerPoint)
      const center = map.unproject(map.project(anchorLatLng, nextZoom).subtract(offset), nextZoom)
      if (!zoomStarted) {
        smoothMap._moveStart(true, false)
        zoomStarted = true
      }
      smoothMap._move(center, nextZoom)
      if (!gestureActive && Math.abs(targetZoom - nextZoom) < 0.004) {
        targetZoom = nextZoom
      }
      animationFrame = window.requestAnimationFrame(animateZoom)
    }
    const onTrackpadPinch = (event: WheelEvent) => {
      // Chromium and Safari report trackpad pinches as Ctrl+wheel. Leave regular
      // mouse-wheel events to Leaflet so their existing behavior stays unchanged.
      if (!event.ctrlKey || event.deltaY === 0) return
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()

      if (!gestureActive && !zoomStarted) {
        smoothMap._stop()
        smoothMap._panAnim?.stop()
        targetZoom = map.getZoom()
      }
      const startsGesture = !gestureActive
      gestureActive = true
      if (startsGesture || !anchorPoint) anchorPoint = map.mouseEventToContainerPoint(event)
      // Keep the same geographic point under the gesture throughout a pinch.
      // Recomputing it on every wheel event makes the map drift as it zooms.
      if (startsGesture || !anchorLatLng) anchorLatLng = map.containerPointToLatLng(anchorPoint)
      const pinchDelta = Math.max(-0.35, Math.min(0.35, -event.deltaY * 0.01))
      targetZoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), targetZoom + pinchDelta))

      autoZoomPending.current = true
      window.clearTimeout(intentTimer)
      intentTimer = window.setTimeout(() => { autoZoomPending.current = false }, 1500)
      window.clearTimeout(gestureTimer)
      gestureTimer = window.setTimeout(() => {
        gestureActive = false
        if (!animationFrame) animationFrame = window.requestAnimationFrame(animateZoom)
      }, 140)
      if (!animationFrame) animationFrame = window.requestAnimationFrame(animateZoom)
    }

    container.addEventListener('wheel', onTrackpadPinch, { capture: true, passive: false })
    let coordinateAnchor: L.CircleMarker | null = null
    const onMapClick = (event: L.LeafletMouseEvent) => {
      if (event.originalEvent.defaultPrevented) return
      const target = event.originalEvent.target
      if (target instanceof HTMLElement && target.closest('.leaflet-interactive, .leaflet-marker-icon, .leaflet-popup, .leaflet-tooltip')) return
      coordinateAnchor?.remove()
      coordinateAnchor = L.circleMarker(event.latlng, {
        radius: 6,
        color: '#fff',
        weight: 2,
        fillColor: '#f59e0b',
        fillOpacity: 1,
        bubblingMouseEvents: false,
      }).addTo(map)
      coordinateAnchor.bindTooltip('Map anchor · ' + event.latlng.lat.toFixed(5) + ', ' + event.latlng.lng.toFixed(5), { direction: 'top', offset: [0, -7] })
    }
    map.on('click', onMapClick)
    return () => {
      container.removeEventListener('wheel', onTrackpadPinch, true)
      map.off('click', onMapClick)
      coordinateAnchor?.remove()
      window.clearTimeout(gestureTimer)
      window.clearTimeout(intentTimer)
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      if (zoomStarted) smoothMap._moveEnd(true)
    }
  }, [map, autoZoomPending])
  return null
}

function FitHelper({ bbox, skipNextFit }: { bbox: [[number, number], [number, number]] | null; skipNextFit: { current: boolean } }) {
  const map = useMap()
  const first = useRef(true)
  const lastKey = useRef<string | null>(null)
  useEffect(() => {
    if (!bbox) return
    const key = `${bbox[0][0]},${bbox[0][1]},${bbox[1][0]},${bbox[1][1]}`
    if (lastKey.current === key) return
    lastKey.current = key
    if (skipNextFit.current) { skipNextFit.current = false; return }
    map.flyToBounds(bbox, { padding: [60, 60], duration: first.current ? 0.1 : 1.2 })
    first.current = false
  }, [map, bbox])
  return null
}

/** Travel to a picked blockage: at national zoom the tiles carry no named alignment,
 *  so the road it sits on only becomes visible (and highlights) from z8 up, and a
 *  blockage picked from the highway card list may be anywhere in the country. */
function RoadFocus({ road }: { road: BipadRoadBlock | null }) {
  const map = useMap()
  const last = useRef<number | null>(null)
  useEffect(() => {
    if (!road?.point) { last.current = null; return }
    if (last.current === road.id) return
    last.current = road.id
    const [lon, lat] = road.point.coordinates
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    map.flyTo([lat, lon], Math.max(map.getZoom(), 11), { duration: 0.9 })
  }, [map, road])
  return null
}

/** Centre of a polygon's coordinate bbox — only used to pick the right palika
 *  census row when the boundary file's name differs from BIPAD's (e.g. the
 *  boundary still says "Pokhara Lekhnath" while BIPAD files "Pokhara"). */
function featureCenter(feature: unknown): [number, number] | null {
  let w = 180, s = 90, e = -180, n = -90
  const walk = (a: unknown) => {
    if (!Array.isArray(a)) return
    if (typeof a[0] === 'number' && typeof a[1] === 'number') {
      const [lng, lat] = a as [number, number]
      if (lng < w) w = lng
      if (lng > e) e = lng
      if (lat < s) s = lat
      if (lat > n) n = lat
      return
    }
    for (const b of a) walk(b)
  }
  walk((feature as { geometry?: { coordinates?: unknown } })?.geometry?.coordinates)
  return w <= e ? [(w + e) / 2, (s + n) / 2] : null
}

/** Census row for a palika: name match first, then the nearest BIPAD centroid
 *  (within the district's own palika list, so a rename cannot cross districts). */
function palikaRow(c: { byName: Record<string, PalikaCensus>; rows: PalikaCensus[] }, m: LocalMunicipality): PalikaCensus | null {
  const hit = c.byName[normName(m.name)]
  if (hit) return hit
  const ctr = featureCenter(m.feature)
  if (!ctr) return null
  let best: PalikaCensus | null = null
  let bestD = Infinity
  for (const r of c.rows) {
    if (!r.centroid) continue
    const d = (r.centroid[0] - ctr[0]) ** 2 + (r.centroid[1] - ctr[1]) ** 2
    if (d < bestD) { bestD = d; best = r }
  }
  return best
}

/** Fly the view to a picked palika's own bounds (click on the inner map). */
function MuniFocus({ muni }: { muni: LocalMunicipality | null }) {
  const map = useMap()
  const last = useRef<string | null>(null)
  useEffect(() => {
    if (!muni) { last.current = null; return }
    if (last.current === muni.name) return
    last.current = muni.name
    try {
      const b = L.geoJSON(muni.feature as never).getBounds()
      if (b.isValid()) map.flyToBounds(b, { padding: [40, 40], maxZoom: 17, duration: 1 })
    } catch { /* geometry unusable: stay put */ }
  }, [map, muni])
  return null
}

type Pt = { lat: number; lng: number }

/** Great-circle distance between two points, metres (haversine). */
function haversineM(a: Pt, b: Pt): number {
  const R = 6371000
  const dLat = (b.lat - a.lat) * Math.PI / 180
  const dLng = (b.lng - a.lng) * Math.PI / 180
  const s = Math.sin(dLat / 2) ** 2
    + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

function pathDistanceM(pts: Pt[]): number {
  let total = 0
  for (let i = 1; i < pts.length; i++) total += haversineM(pts[i - 1], pts[i])
  return total
}

/** Published highway lengths and descriptions live in the Wikipedia lead
 *  ("a 174-kilometre-long highway connecting ..."); the DoR log's chainage is
 *  too erratic to total a length from. One summary fetch fills both. */
type HwWiki = { length: string | null; title: string; extract: string }
const hwWikiCache = new Map<string, HwWiki | null>()
async function wikiSummary(title: string): Promise<HwWiki | null> {
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
  if (!r.ok) return null
  const j = await r.json()
  const text = String(j?.extract ?? '')
  if (!text) return null
  const m = text.slice(0, 900).match(/([\d,]+(?:\.\d+)?)\s*[-–]?\s*kilometres?(?:\s+long|-\s*long)/i) ?? text.slice(0, 900).match(/([\d,]+(?:\.\d+)?)\s*km\s+long/i)
  return { length: m ? `${m[1]} km` : null, title: String(j?.title ?? title), extract: text }
}
async function fetchHighwayWiki(name: string): Promise<HwWiki | null> {
  const key = name.trim().toLowerCase()
  if (!key) return null
  if (hwWikiCache.has(key)) return hwWikiCache.get(key) ?? null
  let found: HwWiki | null = null
  try {
    found = await wikiSummary(name.trim())
    if (!found) {
      // OSM and log names drift from article titles ("Pushpalal Mid Hill
      // Highway" vs "Pushpalal Highway"): one search hit bridges the gap.
      const s = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(name.trim())}&srlimit=1&format=json&origin=*`)
      if (s.ok) {
        const sj = await s.json()
        const hit = String(sj?.query?.search?.[0]?.title ?? '')
        if (hit) found = await wikiSummary(hit)
      }
    }
  } catch { /* offline or no article: the card says not published */ }
  hwWikiCache.set(key, found)
  return found
}

/** Geodesic polygon area, m² (Chamberlain & Duquette spherical excess). */
function polygonAreaM2(pts: Pt[]): number {
  if (pts.length < 3) return 0
  const R = 6371008.8
  let total = 0
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i]
    const p2 = pts[(i + 1) % pts.length]
    total += (p2.lng - p1.lng) * Math.PI / 180 * (2 + Math.sin(p1.lat * Math.PI / 180) + Math.sin(p2.lat * Math.PI / 180))
  }
  return Math.abs(total * R * R / 2)
}

function fmtDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`
  return m < 10000 ? `${(m / 1000).toFixed(2)} km` : `${(m / 1000).toFixed(1)} km`
}

function fmtArea(m2: number): string {
  if (m2 < 1_000_000) return `${Math.round(m2).toLocaleString('en-US')} m²`
  const km2 = m2 / 1_000_000
  return km2 < 100 ? `${km2.toFixed(2)} km²` : `${Math.round(km2).toLocaleString('en-US')} km²`
}

/** Clicking empty map (not a shape, pin, popup or control) steps one level out. */
function MapDeselect({ onEmptyClick, suppressedRef }: { onEmptyClick: () => void; suppressedRef?: { current: boolean } }) {
  const map = useMap()
  const onClickRef = useRef(onEmptyClick)
  onClickRef.current = onEmptyClick

  useEffect(() => {
    const handler = (e: { originalEvent: MouseEvent }) => {
      if (suppressedRef?.current) return
      const t = e.originalEvent.target as HTMLElement | null
      if (t?.closest?.('.leaflet-interactive, .leaflet-popup, .leaflet-control, .atlas-topbar, .atlas-bottom-controls, .atlas-station, .atlas-inspector, .atlas-legend-floating, .atlas-float')) return
      onClickRef.current()
    }
    map.on('click', handler as never)
    return () => {
      map.off('click', handler as never)
    }
  }, [map])
  return null
}

/** Measure tool: clicks add vertices, the cursor rubber-bands a preview and
 *  each finished segment carries its length. Distance mode draws a polyline;
 *  area mode fills the polygon. Double-click (or the parent Done button)
 *  finishes; double-click zoom is parked meanwhile. */
function MeasureLayer({ mode, points, cursor, finished, onPoint, onCursor, onFinish }: {
  mode: 'distance' | 'area'
  points: Pt[]
  cursor: Pt | null
  finished: boolean
  onPoint: (p: Pt) => void
  onCursor: (p: Pt | null) => void
  onFinish: () => void
}) {
  const map = useMap()
  const onPointRef = useRef(onPoint)
  const onCursorRef = useRef(onCursor)
  const onFinishRef = useRef(onFinish)
  onPointRef.current = onPoint
  onCursorRef.current = onCursor
  onFinishRef.current = onFinish

  useEffect(() => {
    const container = map.getContainer()
    container.classList.add('atlas-measuring')
    map.doubleClickZoom?.disable()
    let raf = 0
    let pending: Pt | null = null
    const flush = () => {
      raf = 0
      onCursorRef.current(pending)
    }
    const onMove = (e: L.LeafletMouseEvent) => {
      pending = { lat: e.latlng.lat, lng: e.latlng.lng }
      if (!raf) raf = requestAnimationFrame(flush)
    }
    const onClick = (e: L.LeafletMouseEvent) => onPointRef.current({ lat: e.latlng.lat, lng: e.latlng.lng })
    const onDblClick = () => onFinishRef.current()
    const onLeave = () => onCursorRef.current(null)
    map.on('mousemove', onMove)
    map.on('click', onClick)
    map.on('dblclick', onDblClick)
    container.addEventListener('mouseleave', onLeave)
    return () => {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      map.off('dblclick', onDblClick)
      container.removeEventListener('mouseleave', onLeave)
      container.classList.remove('atlas-measuring')
      map.doubleClickZoom?.enable()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [map])

  const preview = !finished && cursor && points.length > 0 ? [...points, cursor] : points
  const positions = preview.map(p => [p.lat, p.lng] as [number, number])
  const closed = points.length >= 3

  return (
    <>
      {mode === 'area' && closed && (
        <Polygon positions={points.map(p => [p.lat, p.lng] as [number, number])} pathOptions={{ color: '#dc2626', weight: 2, fillColor: '#dc2626', fillOpacity: 0.12 }} interactive={false} />
      )}
      {positions.length > 1 && (
        <Polyline positions={positions} pathOptions={{ color: '#dc2626', weight: 2.5, dashArray: '6 4' }} interactive={false} />
      )}
      {preview.slice(1).map((b, i) => {
        const a = preview[i]
        const mid: [number, number] = [(a.lat + b.lat) / 2, (a.lng + b.lng) / 2]
        const label = fmtDistance(haversineM(a, b))
        return (
          <Marker
            key={`seg-${i}`}
            position={mid}
            interactive={false}
            icon={L.divIcon({
              html: `<span class="atlas-measure-seg">${label}</span>`,
              className: 'atlas-measure-seg-icon',
              iconSize: [48, 16],
              iconAnchor: [24, 8],
            })}
          />
        )
      })}
      {points.map((p, i) => (
        <CircleMarker key={i} center={[p.lat, p.lng]} radius={i === 0 && mode === 'area' ? 7 : i === 0 ? 6 : 5} pathOptions={{ color: '#dc2626', fillColor: '#fff', fillOpacity: 1, weight: 2 }} interactive={false} />
      ))}
    </>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any */

function makeProvinceEach(selectProvince: (p: string) => void, selected: string | null, quiet = false) {
  return (f: any, l: any) => {
    const props: { id?: number; name?: string } = f?.properties ?? {}
    const label: string = props.name ?? ''
    const target = (typeof props.id === 'number' && PROVINCE_ID_TO_NAME[props.id]) || null
    // Outline only: a fill would hide the district boundaries underneath.
    const base = () => {
      const isActive = target != null && target === selected
      return {
        weight: isActive ? 2.2 : 1.1,
        fillOpacity: 0,
        color: isActive ? '#0b4f3e' : '#94a3b8',
      }
    }
    // Re-clicking the province we are already in used to drop the open district
    // and fly back out to the whole province. Stay put instead.
    l.on('click', () => { if (target && target !== selected) selectProvince(target) })
    // With the rain wash on, hovering must not restyle the outline out from under the
    // readings, so the layer stays quiet: click still drills into the province.
    if (quiet) return
    l.bindTooltip(label, { sticky: true, direction: 'top' })
    l.on('mouseover', () => l.setStyle({ weight: 2.6, fillOpacity: 0, color: '#0b4f3e' }))
    l.on('mouseout', () => l.setStyle(base()))
  }
}

function districtStyle(f: any, district: string | null) {
  const active = f?.properties?._district === district
  // Border-only: the active district reads from a thick outline so palika and
  // park borders inside stay fully visible. No fill on any district. The ACTIVE
  // district drops its fill hit-area too, so clicks inside it reach the palikas
  // underneath instead of being swallowed by this whole-district polygon.
  return {
    fillColor: 'transparent',
    fillOpacity: 0,
    fill: !active,
    color: active ? '#0b4f3e' : '#94a3b8',
    weight: active ? 2.2 : 1.1,
  }
}

function makeDistrictEach(onPick: (name: string) => void, quiet = false) {
  return (f: any, l: any) => {
    const name: string = f?.properties?._district ?? f?.properties?.name ?? ''
    if (!quiet) l.bindTooltip(name, { sticky: true, direction: 'top' })
    l.on('click', () => onPick(name))
  }
}

/** Hover/click each palika inside the open district: tooltip names it, click
 *  focuses it (the `<MuniFocus>` child flies the map to its bounds). */
function makeMuniEach(setMuniSel: (fn: (cur: LocalMunicipality | null) => LocalMunicipality | null) => void, byName: Map<string, LocalMunicipality>) {
  return (f: any, l: any) => {
    const name: string = f?.properties?._muni ?? ''
    const type: string = f?.properties?._type ?? ''
    l.bindTooltip(`${name}${type ? ` · ${type}` : ''}`, { sticky: true, direction: 'top' })
    l.on('click', () => {
      const m = byName.get(name)
      if (m) setMuniSel(cur => (cur?.name === name ? null : m))
    })
  }
}

type DhmStation = {
  id: number
  name: string
  latitude: number
  longitude: number
  condition?: string
  sunrise?: string
  sunset?: string
  days: { day: number; from_temperature: number | null; to_temperature: number | null; rain_probability: number; weather?: { name: string } }[]
}

export function NationalMap() {
  const [initialMapView] = useState(() => {
    if (typeof window === 'undefined') return null
    const params = new URLSearchParams(window.location.search)
    const latValue = params.get('lat')
    const lngValue = params.get('lng') ?? params.get('lon')
    if (!latValue || !lngValue) return null
    const lat = Number(latValue)
    const lng = Number(lngValue)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85.0511 || lat > 85.0511 || lng < -180 || lng > 180) return null
    const zoomValue = params.get('zoom')
    const requestedZoom = zoomValue === null || zoomValue.trim() === '' ? 11 : Number(zoomValue)
    const layer = params.get('layer')
    return {
      center: { lat, lng },
      zoom: Number.isFinite(requestedZoom) ? Math.min(22, Math.max(0, requestedZoom)) : 11,
      quakeLayer: layer === 'earthquakes' ? 'all' : layer === 'quakes' || layer === 'quakesPast' ? layer : null,
      mapMode: params.get('view') === '2d' ? '2d' : '3d',
    }
  })
  const [provinceGeo, setProvinceGeo] = useState<Record<string, unknown> | null>(null)
  const [districts, setDistricts] = useState<BipadDistrict[]>([])
  const [polyByName, setPolyByName] = useState<Record<string, Record<string, unknown>>>({})
  const [localDistricts, setLocalDistricts] = useState<LocalDistrict[]>([])
  const [hydro, setHydro] = useState<HydroProject[]>([])
  const [rainStations, setRainStations] = useState<BipadStation[]>([])
  const [pm25Nodes, setPm25Nodes] = useState<(number | null)[] | null>(null)
  const [pm25Loading, setPm25Loading] = useState(false)
  const pm25RequestStarted = useRef(false)
  // Data maps: active metric (null is off), picked from the Data inspector
  // drawer. The wash is mutually exclusive with rain/PM2.5, same as those
  // are with each other.
  const [dataMetricId, setDataMetricId] = useState<string | null>(null)
  const [dataYearByFolder, setDataYearByFolder] = useState<Record<string, string>>({})
  const [yearMenuOpen, setYearMenuOpen] = useState(false)
  const yearForFolder = (folderId: string) => {
    const folder = DATA_FOLDERS.find(f => f.id === folderId)
    return dataYearByFolder[folderId] ?? folder?.years.at(-1) ?? ''
  }
  const [dataFolderOpen, setDataFolderOpen] = useState<Record<string, boolean>>({ census: true })
  const [roadBlocks, setRoadBlocks] = useState<BipadRoadBlock[]>([])
  const [roadSel, setRoadSel] = useState<BipadRoadBlock | null>(null)
  const [highwaySel, setHighwaySel] = useState<{ ref: string; name?: string } | null>(null)
  const [hwWiki, setHwWiki] = useState<{ key: string; data: HwWiki | null; loaded: boolean } | null>(null)
  useEffect(() => {
    const name = highwaySel?.name?.trim()
    const ref = highwaySel?.ref?.trim()
    if (!name && !ref) { setHwWiki(null); return }
    // Wikipedia titles are the road name ("Prithvi Highway"). A code-only
    // pick (dot click, overview row) has no OSM name, so borrow the log's own
    // most common route title for the ref and let the search fallback close
    // the gap. Keyed on ref, so the card finds it either way.
    let lookup = name
    if (!lookup && ref) {
      const k = roadRefKey(ref)
      const rows = roadBlocks.filter(r => roadRefKey(r.roadRefno) === k)
      const activeRows = rows.filter(roadBlocked)
      const src = activeRows.length ? activeRows : rows
      const titles = new Map<string, number>()
      for (const r of src) if (r.title) titles.set(r.title, (titles.get(r.title) ?? 0) + 1)
      lookup = [...titles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]?.replace(/\s*\([^)]*\)\s*$/, '').trim()
    }
    const key = roadRefKey(ref) || (highwaySel?.name ?? lookup ?? '').trim().toLowerCase()
    if (!lookup) { setHwWiki({ key, data: null, loaded: true }); return }
    let dead = false
    setHwWiki({ key, data: null, loaded: false })
    void fetchHighwayWiki(lookup).then(data => { if (!dead) setHwWiki({ key, data, loaded: true }) })
    return () => { dead = true }
  }, [highwaySel?.ref, highwaySel?.name, roadBlocks])
  // Roads browser chain: blockage card, its highway card, all highways.
  const [roadsOverview, setRoadsOverview] = useState(false)
  const [roadsOverviewQuery, setRoadsOverviewQuery] = useState('')
  /** Site-photo lightbox over one blockage's DoR uploads. */
  const [sitePhoto, setSitePhoto] = useState<{ images: string[]; index: number; title: string; sub: string } | null>(null)
  useEffect(() => {
    if (!sitePhoto) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setSitePhoto(cur => cur && cur.images.length > 1 ? { ...cur, index: (cur.index + 1) % cur.images.length } : cur)
      if (event.key === 'ArrowLeft') setSitePhoto(cur => cur && cur.images.length > 1 ? { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length } : cur)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sitePhoto !== null])
  const [incidents, setIncidents] = useState<BipadIncident[]>([])
  const [incidentSel, setIncidentSel] = useState<BipadIncident | null>(null)
  const [incidentExtra, setIncidentExtra] = useState<{ id: number; detail: BipadIncidentDetail | null; loss: BipadLoss | null; place: BipadIncidentPlace | null; loading: boolean } | null>(null)
  const [hazards, setHazards] = useState<Record<number, BipadHazard>>({})
  const [quakeRisk, setQuakeRisk] = useState<Record<number, BipadQuakeRisk>>({})
  const [districtIds, setDistrictIds] = useState<Record<string, number> | null>(null)
  const [profiles, setProfiles] = useState<Record<number, DistrictProfile | null>>({})
  /** Census 2021 vulnerability aggregates (HDI, life expectancy, amenities),
   *  fetched on the same on-demand gate as the census profile and cached. */
  const [vulnProfiles, setVulnProfiles] = useState<Record<number, DistrictVulnerability | null>>({})
  const [palikaCensus, setPalikaCensus] = useState<Record<number, { year: string; rows: PalikaCensus[]; byName: Record<string, PalikaCensus> } | null>>({})
  const [riverStations, setRiverStations] = useState<BipadStation[]>([])
  const [quakes, setQuakes] = useState<NepalQuake[]>([])
  const [stations, setStations] = useState<DhmStation[]>([])
  const [province, setProvince] = useState<string | null>(null)
  const [district, setDistrict] = useState<string | null>(null)
  const districtsRef = useRef(districts)
  districtsRef.current = districts
  const [stationSel, setStationSel] = useState<DhmStation | null>(null)
  const [hydroSel, setHydroSel] = useState<HydroProject | null>(null)
  const [riverSel, setRiverSel] = useState<BipadStation | null>(null)
  const [rainSel, setRainSel] = useState<BipadStation | null>(null)
  const [hydroKinds, setHydroKinds] = useState<HydroKind[]>(['operation', 'generation', 'survey'])
  const toggleHydroKind = (k: HydroKind) => setHydroKinds(cur =>
    cur.includes(k) ? (cur.length > 1 ? cur.filter(x => x !== k) : cur) : [...cur, k])
  const [stationWx, setStationWx] = useState<CurrentWeather | null>(null)
  const [stationPm, setStationPm] = useState<number | null>(null)
  const [stationHourly, setStationHourly] = useState<{ time: string; value: number }[]>([])
  const [stationLoading, setStationLoading] = useState(false)
  const [districtsReady, setDistrictsReady] = useState(false)
  const [districtsLive, setDistrictsLive] = useState(false)
  const liveRef = useRef(false)
  const [localLoading, setLocalLoading] = useState(false)
  const [polyCount, setPolyCount] = useState<number | null>(null)
  const [munis, setMunis] = useState<LocalMunicipality[]>([])
  const [viewportMunis, setViewportMunis] = useState<LocalMunicipality[]>([])
  const [parks, setParks] = useState<LocalMunicipality[]>([])
  const [allParks, setAllParks] = useState<LocalMunicipality[]>([])
  const [munisLoading, setMunisLoading] = useState(false)
  // Weather and roads stay off on open; their data is prefetched like the rest.
  const [layers, setLayers] = useState<Layers>(() => ({ projects: false, hydro: false, quakes: initialMapView?.quakeLayer === 'quakes' || initialMapView?.quakeLayer === 'all', quakesPast: initialMapView?.quakeLayer === 'quakesPast' || initialMapView?.quakeLayer === 'all', weather: false, incidents: false, parks: false, roads: false, rain: false, pm25: false, rivers: false, capitals: true }))
  const [parkSel, setParkSel] = useState<LocalMunicipality | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const searchRef = useRef<HTMLInputElement | null>(null)
  // Places from OpenStreetMap (Nominatim), debounced — popular spots the
  // bundled indexes don't carry. Cleared when the search closes.
  type OsmPlace = { name: string; sub: string; lat: number; lon: number }
  const [osmPlaces, setOsmPlaces] = useState<OsmPlace[]>([])
  const [osmLoading, setOsmLoading] = useState(false)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  const searchActiveRef = useRef(0)
  const osmSeq = useRef(0)
  // A palika picked from search whose geometry is not loaded yet: resolved
  // to a highlight as soon as the district's palikas arrive.
  const [pendingPalika, setPendingPalika] = useState<string | null>(null)
  // Pin dropped for a picked place (search result / OSM place).
  const [placePin, setPlacePin] = useState<{ lat: number; lng: number; label: string } | null>(null)
  // Measure tool (2D). Mode 'area' fills the polygon and reports its area.
  const [measureMode, setMeasureMode] = useState<'off' | 'distance' | 'area'>('off')
  const [measurePoints, setMeasurePoints] = useState<Pt[]>([])
  const [measureCursor, setMeasureCursor] = useState<Pt | null>(null)
  // True once the current measurement is finished (Done, double-click, or the
  // first point tapped again in area mode): the rubber band stops growing.
  const [measureDone, setMeasureDone] = useState(false)
  const measuringRef = useRef(false)
  measuringRef.current = measureMode !== 'off'

  // Nominatim (OpenStreetMap) place search for Nepal, debounced. This is the
  // public instance: keep it polite (800 ms debounce, ≥3 chars, small limit).
  useEffect(() => {
    const q = searchQuery.trim()
    if (q.length < 3 || !searchFocused) { setOsmPlaces([]); setOsmLoading(false); return }
    const seq = ++osmSeq.current
    const t = window.setTimeout(async () => {
      setOsmLoading(true)
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=np&addressdetails=1&accept-language=en&q=${encodeURIComponent(q)}`
        const res = await fetch(url)
        if (!res.ok || osmSeq.current !== seq) { if (osmSeq.current === seq) setOsmLoading(false); return }
        const data = (await res.json()) as {
          name?: string; display_name?: string; lat: string; lon: string; type?: string; class?: string
          address?: Record<string, string | undefined>
        }[]
        if (osmSeq.current !== seq) return
        setOsmPlaces(data.map(r => {
          const a = r.address ?? {}
          const sub = [a.state, a.county].filter(Boolean).join(' · ') || r.type || ''
          return { name: r.name || (r.display_name ?? '').split(',')[0], sub, lat: Number(r.lat), lon: Number(r.lon) }
        }).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)))
        setOsmLoading(false)
      } catch { if (osmSeq.current === seq) { setOsmPlaces([]); setOsmLoading(false) } }
    }, 800)
    return () => window.clearTimeout(t)
  }, [searchQuery, searchFocused])

  // Search dropdown keyboard highlight (DOM-driven: arrow keys move
  // searchActiveRef and repaint .is-active on the existing result rows).
  useEffect(() => {
    searchActiveRef.current = 0
    const paint = () => {
      const rows = searchWrapRef.current?.querySelectorAll<HTMLElement>('button.atlas-search-row')
      rows?.forEach((r, i) => r.classList.toggle('is-active', i === searchActiveRef.current))
    }
    paint()
    const t = window.setTimeout(paint, 60)
    return () => window.clearTimeout(t)
  }, [searchQuery, searchFocused, osmPlaces])
  const [quakeSel, setQuakeSel] = useState<NepalQuake | null>(null)
  const [muniSel, setMuniSel] = useState<LocalMunicipality | null>(null)
  const router = useRouter()
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null)
  const [zoomLevel, setZoomLevel] = useState(initialMapView?.zoom ?? 7)
  const [centerCoord, setCenterCoord] = useState<{ lat: number; lng: number }>(initialMapView?.center ?? { lat: 28.4, lng: 84.2 })
  const skipNextRegionFit = useRef(Boolean(initialMapView))

  const handleGoBack = useCallback(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const fromUrl = params.get('from')
      if (fromUrl && fromUrl.startsWith('/')) {
        router.push(fromUrl)
        return
      }

      // Check if the user navigated from an internal relative link on our site
      const hasInternalReferrer =
        Boolean(document.referrer) &&
        (document.referrer.startsWith(window.location.origin) ||
          document.referrer.includes(window.location.host))

      if (hasInternalReferrer && window.history.length > 1) {
        router.back()
        return
      }
    }
    // Default fallback: return directly to the home page
    router.push('/')
  }, [router])
  const [basemap, setBasemap] = useState<BasemapKey>('satellite')
  // Satellite history year (Esri Wayback). null = live satellite imagery.
  const [historyYear, setHistoryYear] = useState<number | null>(null)
  // Timeline armed (slider shown) but still on live imagery until scrubbed.
  const [historyOpen, setHistoryOpen] = useState(false)
  const historyRelease = historyYear != null ? WAYBACK_RELEASES[historyYear] ?? null : null
  // Years that brought fresh imagery to the map centre (tilemap dots). null = unknown yet.
  const [historyAvail, setHistoryAvail] = useState<number[] | null>(null)
  const historyTouchedRef = useRef(false)
  const historySeqRef = useRef(0)
  const historyFetchRef = useRef({ lat: 0, lng: 0, level: -1 })
  // Thumb position while live: newest dotted year for this spot, else latest year.
  const historySliderYear = historyYear ?? (historyAvail?.length ? Math.max(...historyAvail) : WAYBACK_YEARS[WAYBACK_YEARS.length - 1])
  const [mapMode, setMapMode] = useState<'2d' | '3d'>(initialMapView?.mapMode === '2d' ? '2d' : '3d')
  const map3dRef = useRef<MapLibreMap | null>(null)
  // Last 3D tilt/orientation, restored when toggling back from 2D so the view
  // round-trips exactly (2D is always flat, so there is nothing to carry over
  // in that direction beyond centre and zoom).
  const view3dRef = useRef({ pitch: 0, bearing: 0 })

  // A picked blockage also travels: in 3D there is no RoadFocus (Leaflet-only),
  // so fly the MapLibre camera to the blockage point, zoomed in enough for the
  // highlighted alignment to read. Pitch and bearing stay as they are.
  useEffect(() => {
    if (mapMode !== '3d' || !roadSel?.point) return
    const [lon, lat] = roadSel.point.coordinates
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    const m = map3dRef.current
    if (!m) return
    m.flyTo({ center: [lon, lat], zoom: Math.max(m.getZoom(), 11), duration: 1100 })
  }, [roadSel?.id, mapMode])

  // 2D/3D switch keeps the same spot, same zoom, same position: read the live
  // camera off whichever map is on screen (settled React state can lag a
  // gesture), and tell both region-fit helpers to stay put on the remount.
  const switchMapMode = (mode: '2d' | '3d') => {
    if (mode === mapMode) return
    if (mode === '2d') {
      const m3 = map3dRef.current
      if (m3) {
        view3dRef.current = { pitch: m3.getPitch(), bearing: m3.getBearing() }
        const c = m3.getCenter()
        setCenterCoord({ lat: c.lat, lng: c.lng })
        setZoomLevel(m3.getZoom())
        // Drop the ref now, not at unmount: pick handlers run right after a
        // switch resolve their flyTo/fitBounds against map3dRef, and flying a
        // map that is about to be removed crashes inside MapLibre (reading
        // 'on' of undefined) when the removal lands mid-flight.
        map3dRef.current = null
      }
    } else if (mapInstance) {
      const c = mapInstance.getCenter()
      setCenterCoord({ lat: c.lat, lng: c.lng })
      setZoomLevel(mapInstance.getZoom())
    }
    skipNextRegionFit.current = true
    setMapMode(mode)
  }
  const autoZoomPending = useRef(false)
  const [districtQuiet, setDistrictQuiet] = useState(false)
  // Census blocks stay folded in the place cards: the card is a summary, the
  // full census lives on the place page. Keyed so the fold resets per place.
  const [censusOpenFor, setCensusOpenFor] = useState<string | null>(null)
  // The district/palika GeoJSON handlers are created when their layer mounts,
  // long before a zoom quietly selects a district, so the click handler reads
  // the quiet flag through a ref instead of a stale render closure.
  const districtQuietRef = useRef(false)
  useEffect(() => { districtQuietRef.current = districtQuiet }, [districtQuiet])
  const [isBasemapMenuOpen, setIsBasemapMenuOpen] = useState(false)
  const [isLayersOpen, setIsLayersOpen] = useState(false)
  const [isInspectorOpen, setIsInspectorOpen] = useState(false)
  const [isLegendOpen, setIsLegendOpen] = useState(false)
  const [isRegionMenuOpen, setIsRegionMenuOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLegendExpanded, setIsLegendExpanded] = useState(true)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsPosition, setGpsPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const { theme, toggle: toggleTheme } = useTheme()


  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.')
      return
    }
    // If we already have a position, clear it (toggle off)
    if (gpsPosition) {
      setGpsPosition(null)
      setGpsError(null)
      return
    }
    setGpsLoading(true)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords
        setGpsPosition({ lat, lng, accuracy })
        setGpsLoading(false)
        // Fly to user location
        mapInstance?.flyTo([lat, lng], Math.max(13, zoomLevel), { duration: 1.2 })
        map3dRef.current?.flyTo({ center: [lng, lat], zoom: Math.max(13, zoomLevel), duration: 1200 })
      },
      (err) => {
        setGpsLoading(false)
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location access denied. Please allow location in browser settings.'
            : err.code === err.TIMEOUT
            ? 'Location request timed out.'
            : 'Could not determine your location.',
        )
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl/Cmd+Z pops the last measure point (never while typing in a field).
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && measureMode !== 'off') {
        const t = e.target as HTMLElement | null
        if (t?.tagName === 'INPUT' || t?.tagName === 'TEXTAREA') return
        e.preventDefault()
        setMeasurePoints(prev => prev.slice(0, -1))
        setMeasureDone(false)
        return
      }
      if (e.key === 'Escape') {
        if (sitePhoto) setSitePhoto(null)
        else if (searchFocused) { setSearchQuery(''); searchRef.current?.blur(); setSearchFocused(false) }
        else if (measureMode !== 'off') { setMeasureMode('off'); setMeasurePoints([]); setMeasureCursor(null); setMeasureDone(false) }
        else if (historyOpen) { setHistoryOpen(false); setHistoryYear(null); historyTouchedRef.current = false }
        else if (placePin) setPlacePin(null)
        else if (isRegionMenuOpen) setIsRegionMenuOpen(false)
        else if (isInspectorOpen) setIsInspectorOpen(false)
        else if (isLegendOpen) setIsLegendOpen(false)
        else if (isLayersOpen) setIsLayersOpen(false)
        else if (yearMenuOpen) setYearMenuOpen(false)
        else if (stationSel) setStationSel(null)
        else if (hydroSel) setHydroSel(null)
        else if (riverSel) setRiverSel(null)
        else if (rainSel) setRainSel(null)
        else if (incidentSel) setIncidentSel(null)
        else if (roadSel) setRoadSel(null)
        else if (highwaySel) setHighwaySel(null)
        else if (roadsOverview) setRoadsOverview(false)
        else if (quakeSel) setQuakeSel(null)
        else if (parkSel) setParkSel(null)
        else if (muniSel) setMuniSel(null)
        else if (district) { skipNextRegionFit.current = true; setDistrict(null); setDistrictQuiet(false) }
        else if (province) selectProvince(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [searchFocused, measureMode, historyOpen, placePin, isRegionMenuOpen, isInspectorOpen, isLegendOpen, isLayersOpen, yearMenuOpen, stationSel, hydroSel, riverSel, rainSel, roadSel, highwaySel, roadsOverview, sitePhoto, incidentSel, quakeSel, parkSel, muniSel, district, province])

  /** The pin only knows the slim list row; the card joins the full record, the
   *  linked loss row (casualties/damage) and the ward → palika → district names. */
  useEffect(() => {
    const i = incidentSel
    if (!i) { setIncidentExtra(null); return }
    let cancelled = false
    setIncidentExtra({ id: i.id, detail: null, loss: null, place: null, loading: true })
    ;(async () => {
      const detail = await fetchBipadIncidentDetail(i.id)
      const [loss, place] = await Promise.all([
        i.loss ? fetchBipadLoss(i.loss) : Promise.resolve(null),
        detail?.wards?.[0] ? fetchBipadIncidentPlace(detail.wards[0]) : Promise.resolve(null),
      ])
      if (!cancelled) setIncidentExtra({ id: i.id, detail, loss, place, loading: false })
    })()
    return () => { cancelled = true }
  }, [incidentSel])

  useEffect(() => {
    let cancelled = false
    fetchProvinceShapes()
      .then(d => { if (!cancelled && d.features.length) setProvinceGeo(d) })
      .catch(() => {})
    // District list first (tiny BIPAD payload, cached): pins, zoom and
    // filtering never wait on shapes. Shapes load lazily per province below.
    fetchBipadDistricts()
      .then(d => {
        if (cancelled) return
        if (d.length) {
          setDistricts(d)
          setDistrictsLive(true)
          liveRef.current = true
        }
        setDistrictsReady(true)
      })
      .catch(() => { if (!cancelled) setDistrictsReady(true) })
    fetchDistrictPolygons()
      .then(p => { if (!cancelled) { setPolyByName(p.byName); setPolyCount(p.geojson.features.length) } })
      .catch(() => { if (!cancelled) setPolyCount(0) })
    // Per-district seismic risk: 77 rows, one request, keyed by BIPAD district id.
    fetchBipadQuakeRisk().then(list => {
      if (!cancelled) setQuakeRisk(Object.fromEntries(list.map(r => [r.district, r])))
    }).catch(() => {})
    // Name → BIPAD id: district ids in this component can come from polygon files,
    // whose ids are synthetic, so the census/risk joins go through the name.
    fetchBipadDistrictIds().then(m => { if (!cancelled) setDistrictIds(m) }).catch(() => { if (!cancelled) setDistrictIds({}) })
    return () => { cancelled = true }
  }, [])

  // Indicator feeds (the 2D and 3D renderers both read this one state) load
  // only when their layer is switched on, like the PM2.5 grid below. No feed's
  // numbers exist before its indicator is active. Each is requested at most
  // once per session; toggle the layer off and on to retry a failed fetch.
  const startedFeeds = useRef<Record<string, boolean>>({})
  const startFeed = (key: string, task: () => Promise<void>) => {
    if (startedFeeds.current[key]) return
    startedFeeds.current[key] = true
    task().catch(() => { startedFeeds.current[key] = false })
  }
  useEffect(() => {
    if (layers.hydro) startFeed('hydro', async () => { setHydro(await fetchHydroProjects()) })
    if (layers.rain) startFeed('rain', async () => { setRainStations(await fetchBipadRainStationsAll()) })
    if (layers.rivers) startFeed('rivers', async () => { setRiverStations(await fetchBipadRiverStationsAll()) })
    // Department of Roads blockage log: ~405 events over ~6 months, one request.
    if (layers.roads) startFeed('roads', async () => { setRoadBlocks((await fetchBipadRoadBlocks()).results) })
    if (layers.quakes || layers.quakesPast) startFeed('quakes', async () => { setQuakes(await fetchNepalQuakes()) })
    if (layers.weather) startFeed('weather', async () => {
      const f = await fetchDhmForecast()
      setStations((f?.stations ?? []).map(s => ({
        id: s.id, name: s.name, latitude: s.latitude, longitude: s.longitude,
        condition: s.manual_forecast?.[0]?.weather?.name ?? undefined,
        sunrise: s.sunrise, sunset: s.sunset,
        days: (s.manual_forecast ?? []).map(d => ({
          day: d.day, from_temperature: d.from_temperature ?? null, to_temperature: d.to_temperature ?? null,
          rain_probability: d.rain_probability ?? 0, weather: d.weather ? { name: d.weather.name } : undefined,
        })),
      })))
    })
    if (layers.incidents) {
      startFeed('incidents', async () => { setIncidents((await fetchBipadIncidents(1000, 'id,title,point,hazard,incident_on,source,verified,loss')).results) })
      startFeed('hazards', async () => {
        setHazards(Object.fromEntries((await fetchBipadHazards()).results.map(x => [Number(x.id), x])))
      })
    }
    if (layers.parks) startFeed('parks', async () => {
      // Protected areas for ALL provinces, so parks show nation-wide once on.
      const provincesAll = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim']
      const results = await Promise.all(provincesAll.map(p => fetchLocalProtected(p)))
      // A protected area can be listed under every province it touches
      // (Koshi Tappu sits in Koshi + Madhesh) - keep one row per name.
      setAllParks([...new Map(results.flat().map(m => [m.name, m])).values()])
    })
  }, [layers.hydro, layers.rain, layers.rivers, layers.roads, layers.quakes, layers.quakesPast, layers.weather, layers.incidents, layers.parks])

  // The regional PM2.5 model grid is optional; avoid its large multi-coordinate
  // request until the user turns that layer on. Keep a single in-flight request
  // even if the layer is toggled while the data is loading.
  useEffect(() => {
    if (!layers.pm25 || pm25RequestStarted.current || pm25Nodes !== null) return
    pm25RequestStarted.current = true
    setPm25Loading(true)
    fetchPm25Grid(NEPAL_PM25_GRID)
      .then(nodes => setPm25Nodes(nodes))
      .catch(() => { pm25RequestStarted.current = false })
      .finally(() => setPm25Loading(false))
  }, [layers.pm25, pm25Nodes])

  const provinceDistricts = useMemo(
    () => (province ? districts.filter(d => d.province === province) : []),
    [districts, province],
  )

  // Lazy shapes: only the opened province's file (~76–226KB), cached per
  // province: never the whole country, never twice.
  useEffect(() => {
    if (!province) {
      setLocalDistricts([])
      return
    }
    let cancelled = false
    const num = PROVINCE_NAME_TO_NUM[province]
    // Clear the previous province's shapes immediately: never show stale districts.
    setLocalDistricts([])
    setLocalLoading(true)
    fetchLocalDistricts(num)
      .then(local => {
        if (cancelled) return
        setLocalDistricts(local)
        setPolyCount(local.length)
        // Polygon-derived rows only when the API never answered (and only
        // then, so a fallback can never pin one province over another).
        if (!liveRef.current) {
          setDistricts(districtsFromPolygons(local))
          setDistrictsReady(true)
        }
      })
      .catch(() => { if (!cancelled) setPolyCount(0) })
      .finally(() => { if (!cancelled) setLocalLoading(false) })
    return () => { cancelled = true }
  }, [province])

  // Municipalities + protected areas of the OPENED PROVINCE (~140 features,
  // cached per province). Loaded once per province, not per district, so
  // switching districts is a pure style change with nothing to refetch.
  useEffect(() => {
    if (!province) {
      setMunis([])
      setParks([])
      return
    }
    let cancelled = false
    setMunis([])
    setParks([])
    setMunisLoading(true)
    Promise.all([fetchLocalMunicipalities(province), fetchLocalProtected(province)])
      .then(([allMunis, allParks]) => {
        if (cancelled) return
        setMunis(allMunis)
        setParks(allParks)
      })
      .catch(() => { if (!cancelled) { setMunis([]); setParks([]) } })
      .finally(() => { if (!cancelled) setMunisLoading(false) })
    return () => { cancelled = true }
  }, [province])

  const activeKey = useMemo(() => (district ? canonDistrictKey(district) : null), [district])
  const activeMunis = useMemo(() => (activeKey ? munis.filter(m => m.district === activeKey) : []), [munis, activeKey])

  // Resolve a palika picked from search once its geometry has loaded for the
  // district (MuniFocus then flies to it in 2D; the 3D map gets the same
  // bounds flight here, since MuniFocus only exists in the Leaflet tree).
  useEffect(() => {
    if (!pendingPalika) return
    const hit = activeMunis.find(m => normName(m.name) === normName(pendingPalika))
    if (hit) {
      setMuniSel(hit); setPendingPalika(null)
      try {
        const b = L.geoJSON(hit.feature as never).getBounds()
        if (b.isValid()) map3dRef.current?.fitBounds([[b.getWest(), b.getSouth()], [b.getEast(), b.getNorth()]], { padding: 45, maxZoom: 13, pitch: 0, bearing: 0, duration: 800 })
      } catch { /* geometry unusable: the search fly-to already framed it */ }
    }
  }, [pendingPalika, activeMunis])
  const activeParks = useMemo(() => (activeKey ? parks.filter(m => m.district === activeKey) : []), [parks, activeKey])
  const displayParks = useMemo(() => {
    const list = allParks.length > 0 ? allParks : parks
    // A cross-district park is listed once per district in the shards. The
    // all-parks feed dedupes by name (line above), the province fallback does
    // not, so the same row reached search twice (duplicate React keys).
    return [...new Map(list.map(m => [m.name, m])).values()]
  }, [allParks, parks])
  const muniByName = useMemo(() => new Map(munis.map(m => [m.name, m] as const)), [munis])

  // A palika belongs to one district: drop the pick when the district changes.
  useEffect(() => {
    setMuniSel(current => current && current.district === activeKey ? current : null)
  }, [district, province, activeKey])

  const districtId = district && districtIds ? districtIds[canonDistrictKey(district)] ?? null : null
  /** Census profile: the API files it per palika, so it is fetched once per district
   *  opened (11–22 rows) and cached in `profiles` for the rest of the session.
   *  Land area, headcount and literacy come from the bundled snapshot, so this
   *  request only fires when someone actually opens the census fold or the
   *  explorer drawer — it is not spent on every plain district click. */
  const districtCensusWanted = districtId != null
    && (isInspectorOpen || (district != null && censusOpenFor === `district:${district}`))
  useEffect(() => {
    if (!districtCensusWanted || districtId == null || profiles[districtId] !== undefined) return
    let cancelled = false
    fetchBipadDistrictProfile(districtId)
      .then(p => { if (!cancelled) setProfiles(cur => ({ ...cur, [districtId]: p })) })
      .catch(() => { if (!cancelled) setProfiles(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [districtCensusWanted, districtId, profiles])

  useEffect(() => {
    if (!districtCensusWanted || districtId == null || vulnProfiles[districtId] !== undefined) return
    let cancelled = false
    fetchBipadDistrictVulnerability(districtId)
      .then(v => { if (!cancelled) setVulnProfiles(cur => ({ ...cur, [districtId]: v })) })
      .catch(() => { if (!cancelled) setVulnProfiles(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [districtCensusWanted, districtId, vulnProfiles])

  /** Palika-level census, fetched only when a palika is opened (one extra request
   *  per district) and cached like the district profile. */
  useEffect(() => {
    if (!muniSel || districtId == null || palikaCensus[districtId] !== undefined) return
    let cancelled = false
    fetchBipadPalikaCensus(districtId)
      .then(c => { if (!cancelled) setPalikaCensus(cur => ({ ...cur, [districtId]: c })) })
      .catch(() => { if (!cancelled) setPalikaCensus(cur => ({ ...cur, [districtId]: null })) })
    return () => { cancelled = true }
  }, [muniSel, districtId, palikaCensus])

  const muniFeatures = useMemo(
    () => ({
      type: 'FeatureCollection',
      features: munis.map(m => ({
        ...(m.feature as object),
        properties: { ...((m.feature as { properties?: object }).properties ?? {}), _muni: m.name, _type: m.type, _dkey: m.district },
      })),
    }),
    [munis],
  )

  const parkFeatures = useMemo(
    () => ({
      type: 'FeatureCollection',
      features: parks.map(m => ({
        ...(m.feature as object),
        properties: { ...((m.feature as { properties?: object }).properties ?? {}), _muni: m.name, _type: m.type, _dkey: m.district },
      })),
    }),
    [parks],
  )

  const localByName = useMemo(() => new Map(localDistricts.map(d => [normName(d.name), d] as const)), [localDistricts])

  const districtHeadquarters = useMemo(() => provinceDistricts.flatMap(d => {
    const hq = localByName.get(normName(d.name))?.hq
    if (!hq) return []
    const hqKey = normName(hq)
    const localityKey = HQ_LOCALITY_ALIASES[hqKey] ?? hqKey
    const candidates = munis.filter(m => normName(m.name) === localityKey)
    const districtKey = canonDistrictKey(d.name)
    const locality = candidates.find(m => canonDistrictKey(m.district) === districtKey) ?? (candidates.length === 1 ? candidates[0] : undefined)
    if (!locality) return []
    try {
      const bounds = L.geoJSON(locality.feature as never).getBounds()
      if (!bounds.isValid()) return []
      const center = bounds.getCenter()
      return [{ district: d.name, hq, lat: center.lat, lng: center.lng }]
    } catch {
      return []
    }
  }), [provinceDistricts, localByName, munis])

  const districtFeatures = useMemo(() => {
    const feats: Record<string, unknown>[] = []
    for (const d of provinceDistricts) {
      const key = normName(d.name)
      const local = localByName.get(key) ?? (NAME_ALIAS[key] ? localByName.get(NAME_ALIAS[key]) : undefined)
      if (local) {
        feats.push({ ...local.feature, properties: { ...((local.feature as { properties?: object }).properties ?? {}), _district: d.name } })
        continue
      }
      const feat = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      if (feat) feats.push({ ...(feat as object), properties: { ...((feat as { properties?: object }).properties ?? {}), _district: d.name } })
    }
    return { type: 'FeatureCollection', features: feats }
  }, [provinceDistricts, polyByName, localByName])

  const allDistrictFeatures3d = useMemo(() => ({
    type: 'FeatureCollection',
    features: districts.flatMap(d => {
      const key = normName(d.name)
      const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      return feature
        ? [{ ...(feature as object), properties: { ...((feature as { properties?: object }).properties ?? {}), _district: d.name } }]
        : []
    }),
  }), [districts, polyByName])

  const fit: [[number, number], [number, number]] | null = useMemo(() => {
    if (district) {
      const d = districts.find(x => x.name === district)
      if (d?.bbox) return [[d.bbox[1], d.bbox[0]], [d.bbox[3], d.bbox[2]]]
      if (d) return [[d.lat - 0.4, d.lon - 0.4], [d.lat + 0.4, d.lon + 0.4]]
      return null
    }
    if (province) return provinceBbox(provinceDistricts)
    return null
  }, [district, province, districts, provinceDistricts])

  // Our 30 projects → district centroid (+ deterministic jitter), province fallback.
  const projectPoints = useMemo(() => {
    const byNorm = new Map(districts.map(d => [normName(d.name), d] as const))
    for (const [a, b] of Object.entries(NAME_ALIAS)) {
      if (byNorm.has(a) && !byNorm.has(b)) byNorm.set(b, byNorm.get(a)!)
    }
    const provCentroid = new Map<string, { lat: number; lon: number }>()
    for (const p of PROVINCES) {
      const ds = districts.filter(d => d.province === p)
      if (ds.length) provCentroid.set(p, { lat: ds.reduce((a, d) => a + d.lat, 0) / ds.length, lon: ds.reduce((a, d) => a + d.lon, 0) / ds.length })
    }
    return projects.map(p => {
      // 1) Researched site (dam, airfield, temple: confidence labeled).
      const site = projectSite(p.name)
      if (site) {
        return {
          p, district: null as string | null, provinceLevel: false,
          exact: true, siteLabel: site.label, confident: site.confidence === 'high',
          lat: site.lat, lon: site.lon,
        }
      }
      // 2) District centroid → 3) province centroid → unpinned (national).
      const hits = matchDistricts(`${p.name} ${p.location}`)
      const d = hits.map(h => byNorm.get(normName(h))).find(Boolean)
      const fallback = provCentroid.get(p.province ?? '')
      const base = d ?? fallback
      if (!base || p.province === 'National') return { p, district: d?.name ?? null, provinceLevel: false, exact: false, siteLabel: '', confident: false, lat: null as number | null, lon: null as number | null }
      const j = hash01(p.name)
      const j2 = hash01(p.location + p.name)
      return { p, district: d?.name ?? null, provinceLevel: !d, exact: false, siteLabel: '', confident: false, lat: base.lat + (j - 0.5) * 0.22, lon: base.lon + (j2 - 0.5) * 0.22 }
    })
  }, [districts])

  // Resolve the live viewport center to the deepest boundary currently available.
  // This is deliberately separate from the user's selected filter: dragging the
  // map updates the location readout without unexpectedly changing layer scope.
  const viewportPlace = useMemo(() => {
    const { lat, lng } = centerCoord
    const geo = provinceGeo as { features?: { properties?: { id?: number }; geometry?: unknown }[] } | null
    const provinceFeature = geo?.features?.find(feature => pointInGeometry(lng, lat, feature.geometry))
    const provinceName = provinceFeature?.properties?.id != null
      ? PROVINCE_ID_TO_NAME[provinceFeature.properties.id]
      : null
    const district = provinceName && zoomLevel >= 9.5
      ? districts.find(d => {
          if (d.province !== provinceName) return false
          const key = normName(d.name)
          const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
          return pointInGeometry(lng, lat, (feature as { geometry?: unknown } | undefined)?.geometry)
        }) ?? null
      : null
    const palika = district && zoomLevel >= 11.5
      ? viewportMunis.find(m => m.district === canonDistrictKey(district.name) && pointInGeometry(lng, lat, (m.feature as { geometry?: unknown })?.geometry)) ?? null
      : null
    const localProjects = projectPoints.filter(item => {
      if (item.lat == null || item.lon == null) return false
      if (palika) return pointInGeometry(item.lon, item.lat, (palika.feature as { geometry?: unknown })?.geometry)
      if (district) {
        const key = normName(district.name)
        const feature = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
        return pointInGeometry(item.lon, item.lat, (feature as { geometry?: unknown } | undefined)?.geometry)
      }
      if (provinceFeature) return pointInGeometry(item.lon, item.lat, provinceFeature.geometry)
      return true
    }).length
    return { province: provinceName, district, palika, projects: localProjects }
  }, [centerCoord, zoomLevel, provinceGeo, districts, polyByName, viewportMunis, projectPoints])

  // Labels follow the camera even when the user pans into a province that is not
  // the currently selected filter. Reuse the open province data when possible;
  // otherwise fetch that province's municipality shapes only at local zoom.
  useEffect(() => {
    const visibleProvince = viewportPlace.province
    if (!visibleProvince || zoomLevel < 11.5) {
      setViewportMunis([])
      return
    }
    const provinceDistrictKeys = new Set(districtsRef.current.filter(d => d.province === visibleProvince).map(d => canonDistrictKey(d.name)))
    const alreadyLoaded = munis.filter(m => provinceDistrictKeys.has(m.district))
    if (alreadyLoaded.length) {
      setViewportMunis(alreadyLoaded)
      return
    }
    let cancelled = false
    setViewportMunis([])
    fetchLocalMunicipalities(visibleProvince)
      .then(rows => { if (!cancelled) setViewportMunis(rows) })
      .catch(() => { if (!cancelled) setViewportMunis([]) })
    return () => { cancelled = true }
  }, [viewportPlace.province, zoomLevel, munis])

  const inScope = useCallback((lat: number | null, lon: number | null): boolean => {
    if (lat == null || lon == null) return false
    if (district) {
      const d = districts.find(x => x.name === district)
      if (!d?.bbox) return true
      return lon >= d.bbox[0] && lon <= d.bbox[2] && lat >= d.bbox[1] && lat <= d.bbox[3]
    }
    if (province) {
      const ds = districts.filter(x => x.province === province)
      return ds.some(d => d.bbox && lon >= d.bbox[0] && lon <= d.bbox[2] && lat >= d.bbox[1] && lat <= d.bbox[3])
    }
    return true
  }, [district, districts, province])

  const visibleProjects = projectPoints.filter(x => x.lat != null && inScope(x.lat, x.lon))
  const nationalProjects = projectPoints.filter(x => x.lat == null)
  const visibleHydro = hydro.filter(
    h =>
      hydroKinds.includes(hydroKind(h.licenseType)) &&
      inScope(h.lat, h.lng),
  )
  const hydroTotals = useMemo(() => {
    const t: Record<HydroKind, { n: number; mw: number }> = {
      operation: { n: 0, mw: 0 },
      generation: { n: 0, mw: 0 },
      survey: { n: 0, mw: 0 },
    }
    for (const h of hydro) {
      const k = hydroKind(h.licenseType)
      t[k].n += 1
      t[k].mw += h.mw || 0
    }
    return t
  }, [hydro])

  const visibleRivers = riverStations.filter(s => { const c = stationCoord(s); return c ? inScope(c[0], c[1]) : false })
  // Heat inputs: in-scope rain gauges carrying a fresh, plausible 24 h reading. A clear
  // day keeps every mm at 0, so the field simply stays empty instead of drawing zeros.
  const rainHeat = useMemo(
    () =>
      rainStations.flatMap(s => {
        const c = stationCoord(s)
        if (!c || !inScope(c[0], c[1])) return []
        const mm = rainReading(s)
        return mm != null
          ? [{ id: s.id, lat: c[0], lon: c[1], mm, name: s.title, area: stationArea(districts, s) }]
          : []
      }),
    [rainStations, districts, province, district],
  )
  // The wash is limited to whatever the map is focused on: the whole country, the open
  // province, or the open district - never across the level above it.
  const rainClip = useMemo((): RainBoundary => {
    if (district) {
      const key = normName(district)
      const f = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
      if (f) return { type: 'FeatureCollection', features: [f] }
    }
    if (province) {
      const geo = provinceGeo as { features?: { properties?: { id?: number } }[] } | null
      const f = geo?.features?.find(x => x.properties?.id != null && PROVINCE_ID_TO_NAME[x.properties.id] === province)
      if (f) return { type: 'FeatureCollection', features: [f] }
    }
    return provinceGeo as RainBoundary
  }, [district, province, provinceGeo, polyByName])

  // PM2.5 nodes: the model lattice carries no scope filter - the clip decides what shows,
  // and keeping every node means a focused district still fills to its edges.
  const pm25Heat = useMemo(
    () =>
      (pm25Nodes ?? []).flatMap((v, i) => {
        const p = NEPAL_PM25_GRID[i]
        return typeof v === 'number' && p ? [{ id: i, lat: p.lat, lon: p.lon, v }] : []
      }),
    [pm25Nodes],
  )

  // Every gauge carries its number - tiny at national zoom, legible as you zoom in.
  const rainZoom = zoomLevel >= 10 ? 'hi' : zoomLevel >= 8 ? 'md' : 'lo'
  const visibleQuakes = quakes.filter(q => inScope(q.coordinates[1], q.coordinates[0]))
  const yearQuakes = visibleQuakes.filter(q => q.time >= BS2083_START && q.time < BS2083_END)
  const pastQuakes = visibleQuakes.filter(q => !(q.time >= BS2083_START && q.time < BS2083_END))
  const visibleStations = stations.filter(s => inScope(s.latitude, s.longitude))
  const visibleIncidents = incidents.filter(i => {
    if (!i.point || !inScope(i.point.coordinates[1], i.point.coordinates[0])) return false
    const t = incidentDate(i)
    return !Number.isNaN(t) && t >= BS2083_START && t < BS2083_END
  })

  // Station drawer data — current + PM2.5 + 24h curve for the tapped station.
  useEffect(() => {
    if (!stationSel) return
    let cancelled = false
    setStationLoading(true)
    setStationWx(null)
    setStationPm(null)
    setStationHourly([])
    const at = { lat: stationSel.latitude, lon: stationSel.longitude }
    Promise.all([fetchCurrentWeather(at), fetchCurrentPm25(at), fetchHourlyTemps(at)])
      .then(([w, pm, h]) => {
        if (cancelled) return
        setStationWx(w)
        setStationPm(pm)
        setStationHourly(h)
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setStationLoading(false) })
    return () => { cancelled = true }
  }, [stationSel])

  const selectProvince = (p: string | null) => {
    setProvince(p)
    setDistrict(null)
    setDistrictQuiet(false)
  }

  // Place cards hand off to the full place pages. Slugs live in the bundled
  // hierarchy; boundary files spell a few names differently ("Pokhara Lekhnath"
  // vs "Pokhara"), so district keys and palika names are canonicalised first.
  const districtSlugOf = (name: string | null | undefined) => {
    if (!name) return null
    const key = canonDistrictKey(name)
    return PLACE_DISTRICTS.find(d => canonDistrictKey(d.name) === key)?.slug ?? null
  }
  const palikaSlugOf = (districtName: string | null | undefined, palikaName: string) => {
    if (!districtName) return null
    const key = canonDistrictKey(districtName)
    return LOCAL_UNITS.find(u => canonDistrictKey(u.district) === key && normName(u.name) === normName(palikaName))?.slug ?? null
  }
  const provinceSlugOf = (name: string | null | undefined) =>
    PLACE_PROVINCES.find(p => p.name === name)?.slug ?? null

  /** Palika / city picked from search ("Dharan", "Pokhara"…): open its
   *  district, fly to the palika centroid, and highlight it once the
   *  district geometry arrives. */
  const handleSelectPalika = (unit: (typeof LOCAL_UNITS)[number]) => {
    const d = districts.find(x => canonDistrictKey(x.name) === canonDistrictKey(unit.district))
    const fact = palikaFact(unit.name)
    // The bundled unit names its province/district too, so the pick works even
    // before the live district list has loaded.
    selectProvince(d?.province ?? unit.province)
    setDistrict(d?.name ?? unit.district)
    setDistrictQuiet(false)
    skipNextRegionFit.current = true
    setPendingPalika(unit.name)
    if (fact?.lat != null && fact?.lon != null) {
      mapInstance?.flyTo([fact.lat, fact.lon], 12, { duration: 1 })
      map3dRef.current?.flyTo({ center: [fact.lon, fact.lat], zoom: 12, duration: 1000 })
      setPlacePin({ lat: fact.lat, lng: fact.lon, label: unit.name })
    }
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  /** OpenStreetMap place picked from search: fly there and drop a pin. */
  const handleSelectOsmPlace = (p: { name: string; lat: number; lon: number }) => {
    mapInstance?.flyTo([p.lat, p.lon], 13, { duration: 1 })
    map3dRef.current?.flyTo({ center: [p.lon, p.lat], zoom: 13, duration: 1000 })
    setPlacePin({ lat: p.lat, lng: p.lon, label: p.name })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  // ── Measure tool ──
  const startMeasure = (mode: 'distance' | 'area') => {
    switchMapMode('2d')
    setMeasureMode(mode)
    setMeasurePoints([])
    setMeasureCursor(null)
    setMeasureDone(false)
  }
  const stopMeasure = () => { setMeasureMode('off'); setMeasurePoints([]); setMeasureCursor(null); setMeasureDone(false) }
  const clearMeasure = () => { setMeasurePoints([]); setMeasureCursor(null); setMeasureDone(false) }
  const undoMeasurePoint = () => { setMeasurePoints(prev => prev.slice(0, -1)); setMeasureDone(false) }
  const finishMeasure = () => {
    if (measurePoints.length >= (measureMode === 'area' ? 3 : 2)) setMeasureDone(true)
  }
  const addMeasurePoint = (p: Pt) => {
    const prev = measurePoints
    // Double-click lands two clicks on nearly the same spot: keep one vertex.
    if (prev.length && haversineM(prev[prev.length - 1], p) < 2) return
    // Tapping the first vertex again (within ~12 px) closes an area measure.
    if (measureMode === 'area' && prev.length >= 3) {
      const zoom = mapInstance?.getZoom() ?? 12
      const mpp = 156543.03392 * Math.cos(p.lat * Math.PI / 180) / Math.pow(2, zoom)
      if (haversineM(prev[0], p) < Math.max(15, mpp * 12)) { setMeasureDone(true); return }
    }
    setMeasurePoints([...prev, p])
    setMeasureDone(false)
  }
  const measurePreview = !measureDone && measureCursor && measurePoints.length > 0 ? [...measurePoints, measureCursor] : measurePoints
  const measureDistance = pathDistanceM(measurePreview)
  const measureArea = measureMode === 'area' ? polygonAreaM2(measurePreview) : 0
  const anyLayerOn = (['hydro', 'projects', 'quakes', 'quakesPast', 'incidents', 'rain', 'pm25', 'rivers', 'weather', 'roads', 'parks'] as const).some(k => layers[k])

  // Satellite history toggle (top-bar toolbar): opening only arms the
  // timeline and stays on live imagery (already the latest). The pictures
  // switch only when the user drags the slider. Closing returns to live.
  const toggleHistory = () => {
    if (historyOpen) { setHistoryOpen(false); setHistoryYear(null); historyTouchedRef.current = false }
    else { setBasemap('satellite'); setHistoryOpen(true); historyTouchedRef.current = false }
  }

  // Which years brought new imagery to the map centre? Esri's tilemap endpoint
  // answers select[0] = closest release with local changes at that tile, so a
  // year earns a timeline dot when its select differs from the previous year's.
  useEffect(() => {
    if (!historyOpen || basemap !== 'satellite') return
    const level = Math.min(16, Math.max(10, Math.round(zoomLevel)))
    const last = historyFetchRef.current
    if (Math.abs(last.lat - centerCoord.lat) < 0.02 && Math.abs(last.lng - centerCoord.lng) < 0.02 && last.level === level) return
    const seq = ++historySeqRef.current
    const t = window.setTimeout(async () => {
      const n = 2 ** level
      const x = Math.floor((centerCoord.lng + 180) / 360 * n)
      const latRad = centerCoord.lat * Math.PI / 180
      const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n)
      const selects: (number | null)[] = []
      for (const year of WAYBACK_YEARS) {
        if (historySeqRef.current !== seq) return
        try {
          const res = await fetch(waybackTilemapUrl(WAYBACK_RELEASES[year], level, y, x))
          if (!res.ok) { selects.push(null); continue }
          const j = (await res.json()) as { select?: number[] }
          selects.push(j.select?.[0] ?? null)
        } catch { selects.push(null) }
      }
      if (historySeqRef.current !== seq) return
      historyFetchRef.current = { lat: centerCoord.lat, lng: centerCoord.lng, level }
      const avail: number[] = []
      WAYBACK_YEARS.forEach((year, i) => {
        if (selects[i] != null && (i === 0 || selects[i] !== selects[i - 1])) avail.push(year)
      })
      // Even empty: a spot with no dotted year at all shows no timeline.
      setHistoryAvail(avail)
    }, 700)
    return () => window.clearTimeout(t)
  }, [historyOpen, basemap, centerCoord, zoomLevel])

  const handleMapMove = useCallback((lat: number, lng: number, z: number) => {
    setCenterCoord(prev => {
      if (Math.abs(prev.lat - lat) < 0.0001 && Math.abs(prev.lng - lng) < 0.0001) return prev
      return { lat, lng }
    })
    setZoomLevel(prev => (prev === z ? prev : z))
  }, [])

  const handleMapZoom = useCallback((lat: number, lng: number, z: number) => {
    const geo = provinceGeo as { features?: { properties?: { id?: number }; geometry?: unknown }[] } | null
    const provinceFeature = geo?.features?.find(feature => {
      const id = feature.properties?.id
      return typeof id === 'number' && pointInGeometry(lng, lat, feature.geometry)
    })
    const provinceName = provinceFeature?.properties?.id != null
      ? PROVINCE_ID_TO_NAME[provinceFeature.properties.id]
      : undefined

    if (z < 7.2) {
      if (province || district) {
        skipNextRegionFit.current = true
        setProvince(null)
        setDistrict(null)
        setDistrictQuiet(false)
      }
      return
    }
    if (!provinceName || z < 8) return

    let districtName: string | null = null
    if (z >= 10) {
      districtName = districts.find(d => {
        if (d.province !== provinceName) return false
        const key = normName(d.name)
        const geometry = polyByName[key] ?? (NAME_ALIAS[key] ? polyByName[NAME_ALIAS[key]] : undefined)
        return pointInGeometry(lng, lat, (geometry as { geometry?: unknown } | undefined)?.geometry)
      })?.name ?? null
    }

    if (province !== provinceName || district !== districtName) {
      skipNextRegionFit.current = true
      setProvince(provinceName)
      setDistrict(districtName)
      // Zoom only drills the map down; the place card waits for a click.
      setDistrictQuiet(districtName != null)
      setMuniSel(null)
    }
  }, [provinceGeo, province, district, districts, polyByName])

  const handleEmptyClick = useCallback(() => {
    // Stepping out of a place only closes the card: yanking the map back to the
    // wider bounds made an accidental tap look like the view reset itself.
    skipNextRegionFit.current = true
    setPlacePin(null)
    if (district) { setDistrict(null); setDistrictQuiet(false) }
    else if (province) selectProvince(null)
  }, [district, province])

  const counts = {
    projects: visibleProjects.length,
    hydro: visibleHydro.length,
    quakes: yearQuakes.length,
    quakesPast: pastQuakes.length,
    weather: visibleStations.length,
    incidents: visibleIncidents.length,
    roadblocks: roadBlocks.filter(r => r.point && roadBlocked(r)).length,
    roadClosed: roadBlocks.filter(r => r.point && roadClosed(r)).length,
    roadPartial: roadBlocks.filter(r => r.point && r.status === 'PARTIAL_OPEN').length,
    rain: rainHeat.filter(g => g.mm > 0).length,
    pm25: pm25Heat.filter(p => p.v > 25).length,
    rivers: visibleRivers.length,
    capitals: (!province || province === 'Bagmati' ? 1 : 0)
      + Object.keys(PROVINCE_CAPITALS).filter(p => !province || p === province).length
      + districtHeadquarters.length,
  }

  // Rain and PM2.5 are both whole-country washes, so only one can be on at a time:
  // switching either on switches the other off rather than stacking two quantities.
  const toggle = (k: keyof Layers) => {
    // Roads are the one indicator the 3D renderer fully supports (lines,
    // blockage dots, name/ref labels), so it stays put. Every other
    // indicator (heat washes, quakes, hydro, projects...) still opens in 2D.
    if (k !== 'roads') switchMapMode('2d')
    if ((k === 'rain' && !layers.rain) || (k === 'pm25' && !layers.pm25)) setDataMetricId(null)
    setLayers(l => {
      if (k === 'rain') return { ...l, rain: !l.rain, pm25: l.rain ? l.pm25 : false }
      if (k === 'pm25') return { ...l, pm25: !l.pm25, rain: l.pm25 ? l.rain : false }
      return { ...l, [k]: !l[k] }
    })
  }

  /** Picking a data metric shades every district and clears the weather washes.
   *  Clicking the active metric again turns the shade off. */
  const pickDataMetric = (id: string) => {
    setYearMenuOpen(false)
    switchMapMode('2d')
    setLayers(l => ({ ...l, rain: false, pm25: false }))
    setDataMetricId(cur => (cur === id ? null : id))
  }
  const dataMetric = DATA_FOLDERS.flatMap(f => f.metrics).find(m => m.id === dataMetricId) ?? null
  const dataFolder = dataMetric ? DATA_FOLDERS.find(f => f.metrics.includes(dataMetric)) ?? null : null
  const dataMetricYear = dataFolder ? yearForFolder(dataFolder.id) : ''
  const [dataQuery, setDataQuery] = useState('')
  /** Min/max across the level the metric shades, so the legend reads true. */
  const dataRange = useMemo(() => {
    if (!dataMetric) return null
    const names: string[] = dataMetric.level === 'province'
      ? ((provinceGeo as { features?: { properties?: { id?: number } }[] } | null)?.features ?? [])
          .flatMap(f => (f.properties?.id != null ? [PROVINCE_ID_TO_NAME[f.properties.id]] : []))
          .filter(Boolean)
      : allDistrictFeatures3d.features.flatMap((f: any) =>
          f?.properties?._district ? [f.properties._district as string] : [])
    const vals = names.flatMap(name => {
      const v = dataMetric.valueFor(name, dataMetricYear)
      return v != null && Number.isFinite(v) ? [v] : []
    })
    return vals.length ? { lo: Math.min(...vals), hi: Math.max(...vals) } : null
  }, [dataMetric, dataMetricYear, allDistrictFeatures3d, provinceGeo])

  /** A heat wash is up: outlines go quiet so hovering cannot restyle over the field. */
  const washOn = layers.rain || layers.pm25 || dataMetric != null

  const handleSelectProject = (pt: (typeof projectPoints)[0]) => {
    if (!layers.projects) setLayers(l => ({ ...l, projects: true }))
    if (pt.lat != null && pt.lon != null) {
      mapInstance?.flyTo([pt.lat, pt.lon], 12, { duration: 1.2 })
      map3dRef.current?.flyTo({ center: [pt.lon, pt.lat], zoom: 12, duration: 1200 })
    }
    if (pt.district) {
      const d = districts.find(x => x.name.toLowerCase() === pt.district?.toLowerCase())
      if (d) {
        selectProvince(d.province)
        setDistrict(d.name)
      }
    } else if (pt.p.province && pt.p.province !== 'National') {
      selectProvince(pt.p.province)
    }
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectHydro = (h: HydroProject) => {
    if (!layers.hydro) setLayers(l => ({ ...l, hydro: true }))
    setHydroSel(h)
    mapInstance?.flyTo([h.lat, h.lng], 13, { duration: 1.2 })
    map3dRef.current?.flyTo({ center: [h.lng, h.lat], zoom: 13, duration: 1200 })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectPark = (p: LocalMunicipality) => {
    if (!layers.parks) setLayers(l => ({ ...l, parks: true }))
    setParkSel(p)
    try {
      const b = L.geoJSON(p.feature as never).getBounds()
      if (b.isValid()) mapInstance?.flyToBounds(b, { padding: [40, 40], maxZoom: 13, duration: 1.2 })
      if (b.isValid()) map3dRef.current?.fitBounds([[b.getWest(), b.getSouth()], [b.getEast(), b.getNorth()]], { padding: 60, maxZoom: 13, duration: 1200 })
    } catch {}
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectDistrict = (d: BipadDistrict) => {
    selectProvince(d.province)
    setDistrict(d.name)
    const bounds: [[number, number], [number, number]] = d.bbox
      ? [[d.bbox[1], d.bbox[0]], [d.bbox[3], d.bbox[2]]]
      : [[d.lat - 0.4, d.lon - 0.4], [d.lat + 0.4, d.lon + 0.4]]
    if (mapInstance) {
      if (province !== d.province || district !== d.name) skipNextRegionFit.current = true
      mapInstance.flyToBounds(bounds, { padding: [45, 45], maxZoom: 10, duration: 0.9 })
    }
    map3dRef.current?.fitBounds([[bounds[0][1], bounds[0][0]], [bounds[1][1], bounds[1][0]]], { padding: 55, maxZoom: 10, pitch: 0, bearing: 0, duration: 900 })
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  const handleSelectProvince = (p: string) => {
    selectProvince(p)
    setSearchQuery('')
    setSearchFocused(false)
    searchRef.current?.blur()
  }

  /** A click always opens the place card, even when zoom quietly pre-selected it. */
  const pickDistrict = (name: string) => {
    setDistrict(cur => (cur === name && !districtQuietRef.current ? null : name))
    setDistrictQuiet(false)
  }

  const asAtlasFeatures = (value: any, kind: string, selectedName?: string | null): Atlas3DFeature[] =>
    (value?.features ?? []).map((feature: any, index: number) => {
      const props = feature.properties ?? {}
      const provinceName = PROVINCE_ID_TO_NAME[Number(props.id)]
      const name = props._muni ?? props._district ?? props.name ?? props.NAME_1 ?? props.DISTRICT ?? props.district ?? provinceName ?? ''
      return {
        type: 'Feature', id: `${kind}-${index}`, geometry: feature.geometry ?? null,
        properties: { ...props, kind, itemId: String(name), selected: selectedName != null && name === selectedName, color: selectedName != null && name === selectedName ? '#0f9f79' : kind === 'province' ? '#159b78' : kind === 'park' ? '#15803d' : '#64748b' },
      }
    })

  const atlasAdminLabels = useMemo<Atlas3DFeature[]>(() => {
    if (zoomLevel < 7.5) {
      const geo = provinceGeo as { features?: Record<string, unknown>[] } | null
      return (geo?.features ?? []).flatMap((feature, index) => {
        const props = feature.properties as { id?: number } | undefined
        const name = props?.id != null ? PROVINCE_ID_TO_NAME[props.id] : undefined
        const center = featureCenter(feature)
        if (!name || !center) return []
        return [{
          type: 'Feature' as const, id: `province-label-${index}`,
          geometry: { type: 'Point', coordinates: center },
          properties: { kind: 'province', itemId: name, selected: viewportPlace.province === name },
        }]
      })
    }
    if (!viewportPlace.province) return []
    if (zoomLevel < 11.5 || !viewportPlace.district) {
      return districts.filter(d => d.province === viewportPlace.province).map(d => ({
        type: 'Feature' as const, id: `district-label-${d.id}`,
        geometry: { type: 'Point' as const, coordinates: [d.lon, d.lat] as [number, number] },
        properties: { kind: 'district', itemId: d.name, selected: district === d.name },
      }))
    }
    return viewportMunis.filter(m => m.district === canonDistrictKey(viewportPlace.district!.name)).flatMap((m, index) => {
      const center = featureCenter(m.feature)
      if (!center) return []
      return [{
        type: 'Feature' as const, id: `palika-label-${index}`,
        geometry: { type: 'Point' as const, coordinates: center },
        properties: { kind: 'palika', itemId: m.name, selected: muniSel?.name === m.name },
      }]
    })
  }, [zoomLevel, provinceGeo, viewportPlace, districts, district, viewportMunis, muniSel?.name])

  const selectedDistrictBoundary = useMemo(() => district
    ? allDistrictFeatures3d.features.find(feature => (feature.properties as { _district?: string } | undefined)?._district === district)
    : undefined, [allDistrictFeatures3d, district])
  const selectedDistrictPalikas = useMemo(() => district
    ? { ...muniFeatures, features: muniFeatures.features.filter(feature => (feature.properties as { _dkey?: string } | undefined)?._dkey === canonDistrictKey(district)) }
    : { ...muniFeatures, features: [] }, [muniFeatures, district])

  const atlasBoundaries = useMemo<Atlas3DFeature[]>(() => [
    ...asAtlasFeatures(provinceGeo, 'province', province),
    ...asAtlasFeatures(selectedDistrictBoundary ? { features: [selectedDistrictBoundary] } : null, 'district', district),
    ...asAtlasFeatures(selectedDistrictPalikas, 'palika', muniSel?.name),
    ...displayParks.flatMap(p => asAtlasFeatures({ features: [p.feature] }, 'park', parkSel?.name)),
  ], [provinceGeo, province, selectedDistrictBoundary, district, selectedDistrictPalikas, muniSel?.name, displayParks, parkSel?.name])

  const atlasPoints = useMemo<Atlas3DFeature[]>(() => {
  const atlasPoints: Atlas3DFeature[] = []
  const addPoint = (kind: string, id: string | number, name: string, lat: number, lng: number, color: string, size = 5, intensity?: number) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    atlasPoints.push({ type: 'Feature', id: `${kind}-${id}`, geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { kind, itemId: String(id), label: name, color, size, ...(intensity === undefined ? {} : { intensity }) } })
  }
  if (layers.projects) for (const x of visibleProjects) addPoint('project', x.p.name, `${x.p.name} · ${x.p.status} · ${projectProgressLabel(x.p)}`, x.lat as number, x.lon as number, STATUS_COLOR[x.p.status] ?? '#0d7c5f', 5.5)
  if (layers.hydro) for (const h of visibleHydro) addPoint('hydro', h.name, `${h.name} · ${h.mw} MW · ${h.licenseType}`, h.lat, h.lng, HYDRO_KIND_COLOR[hydroKind(h.licenseType)], Math.min(9, 4 + Math.log2(Math.max(1, h.mw))))
  if (layers.quakes) for (const q of yearQuakes) addPoint('quake', q.id, `M${q.mag.toFixed(1)} · ${q.place}`, q.coordinates[1], q.coordinates[0], q.mag >= 4.5 ? '#dc2626' : '#f59e0b', 4 + Math.min(5, q.mag))
  if (layers.quakesPast) for (const q of pastQuakes) addPoint('quake', q.id, `Past · M${q.mag.toFixed(1)} · ${q.place}`, q.coordinates[1], q.coordinates[0], '#b45309', 4 + Math.min(4, q.mag))
  if (layers.weather) for (const s of visibleStations) addPoint('weather', s.id, `${s.name}${s.condition ? ` · ${s.condition}` : ''}`, s.latitude, s.longitude, '#2563eb', 5)
  if (layers.incidents) for (const i of visibleIncidents) if (i.point) addPoint('incident', i.id, `${i.title}${i.hazard != null ? ` · ${hazards[i.hazard]?.title ?? 'Incident'}` : ''}`, i.point.coordinates[1], i.point.coordinates[0], '#7c3aed', 6)
  if (layers.roads) for (const r of roadBlocks.filter(r => r.point && roadBlocked(r))) addPoint('road', r.id, `${r.roadRefno ?? 'Road'} · ${ROAD_STATUS[r.status ?? '']?.label ?? 'Blocked'} · ${r.location ?? r.title}`, r.point!.coordinates[1], r.point!.coordinates[0], ROAD_STATUS[r.status ?? '']?.color ?? '#dc2626', roadClosed(r) ? 7 : 5)
  if (layers.rain) for (const g of rainHeat) { const rgb = rainColor(g.mm); addPoint('rain', g.id, `${g.name} · ${g.mm.toFixed(1)} mm / 24 h`, g.lat, g.lon, `rgb(${rgb.join(',')})`, 5 + Math.min(3, g.mm / 15), Math.min(1, Math.max(0.08, g.mm / 100))) }
  if (layers.pm25) for (const p of pm25Heat) { const rgb = pm25Color(p.v); if (inScope(p.lat, p.lon)) addPoint('pm25', p.id, `Model PM2.5 · ${p.v.toFixed(1)} µg/m³`, p.lat, p.lon, `rgb(${rgb.join(',')})`, 4 + Math.min(4, p.v / 25), Math.min(1, Math.max(0.08, p.v / 100))) }
  if (layers.rivers) for (const s of visibleRivers) { const c = stationCoord(s); if (c) addPoint('river', s.id, `${s.title} · ${s.status ?? 'River station'}`, c[0], c[1], RIVER_LEVEL_COLOR[riverLevel(s)], 6) }
  if (layers.capitals) {
    if (!province || province === 'Bagmati') addPoint('capital', 'national', 'Kathmandu · National capital', COUNTRY_CAPITAL.lat, COUNTRY_CAPITAL.lng, '#475569', 8)
    for (const [p, c] of Object.entries(PROVINCE_CAPITALS).filter(([p]) => !province || province === p)) addPoint('capital', `province-${p}`, `${p} capital · ${c.name}`, c.lat, c.lng, '#475569', 7)
    for (const hq of districtHeadquarters) addPoint('capital', `district-${hq.district}`, `${hq.district} district HQ · ${hq.hq}`, hq.lat, hq.lng, '#64748b', 5)
  }
  return atlasPoints
  }, [layers, projectPoints, inScope, hydro, hydroKinds, quakes, stations, incidents, hazards, roadBlocks, rainHeat, pm25Heat, riverStations, province, districtHeadquarters])

  /** Open a blockage without losing its highway: the highway card stays
   *  underneath (synthesised from the ref when the pick came from a dot), so
   *  Back and Escape return to it instead of a bare map. */
  const openRoadBlock = (r: BipadRoadBlock) => {
    setRoadSel(r)
    setRoadsOverview(false)
    if (r.roadRefno && roadRefKey(r.roadRefno) !== roadRefKey(highwaySel?.ref)) setHighwaySel({ ref: r.roadRefno })
  }

  const selectAtlasFeature = (kind: string, id: string) => {
    if (kind === 'province') {
      handleSelectProvince(id)
      map3dRef.current?.easeTo({ pitch: 0, bearing: 0, duration: 650 })
      return
    }
    if (kind === 'district') {
      const selectedDistrict = districts.find(item => item.name === id)
      if (selectedDistrict) {
        handleSelectDistrict(selectedDistrict)
      }
      return
    }
    if (kind === 'palika') {
      const m = [...viewportMunis, ...munis].find(item => normName(item.name) === normName(id))
      if (m) {
        const parentDistrict = districts.find(item => canonDistrictKey(item.name) === m.district)
        if (parentDistrict) handleSelectDistrict(parentDistrict)
        setMuniSel(m)
        try {
          const b = L.geoJSON(m.feature as never).getBounds()
          if (b.isValid()) {
            mapInstance?.flyToBounds(b, { padding: [40, 40], maxZoom: 13, duration: 0.8 })
            map3dRef.current?.fitBounds([[b.getWest(), b.getSouth()], [b.getEast(), b.getNorth()]], { padding: 45, maxZoom: 13, pitch: 0, bearing: 0, duration: 800 })
          }
        } catch {}
      }
      return
    }
    // Roads work in both renderers: a blockage dot or a highway label opens
    // its card right here, no mode switch. Everything else below is 2D-only.
    if (kind === 'highway') {
      const [ref, name] = id.split('|')
      if (ref || name) { setHighwaySel({ ref: ref || '', name: name || undefined }); setRoadSel(null); setRoadsOverview(false) }
      return
    }
    if (kind === 'road') { const r = roadBlocks.find(x => String(x.id) === id); if (r) openRoadBlock(r); return }
    // The 3D indicator interactions are still being tuned; open their details
    // in the fully supported 2D view for now.
    switchMapMode('2d')
    if (kind === 'park') { const p = displayParks.find(x => x.name === id); if (p) setParkSel(p); return }
    if (kind === 'project') { const x = projectPoints.find(x => x.p.name === id); if (x) handleSelectProject(x); return }
    if (kind === 'hydro') { const h = hydro.find(x => x.name === id); if (h) handleSelectHydro(h); return }
    if (kind === 'quake') { const q = [...quakes, ...yearQuakes, ...pastQuakes].find(x => String(x.id) === id); if (q) setQuakeSel(q); return }
    if (kind === 'weather') { const s = stations.find(x => String(x.id) === id); if (s) setStationSel(s); return }
    if (kind === 'incident') { const i = incidents.find(x => String(x.id) === id); if (i) setIncidentSel(i); return }
    if (kind === 'rain') { const g = rainStations.find(x => String(x.id) === id); if (g) setRainSel(g); return }
    if (kind === 'river') { const s = riverStations.find(x => String(x.id) === id); if (s) setRiverSel(s); return }
    if (kind === 'capital' && id.startsWith('district-')) {
      const selectedDistrict = districts.find(item => item.name === id.replace(/^district-/, ''))
      if (selectedDistrict) {
        handleSelectDistrict(selectedDistrict)
      }
    }
  }

  const viewportLabel = viewportPlace.palika?.name
    ?? viewportPlace.district?.name
    ?? viewportPlace.province
    ?? 'Nepal (All)'
  // Breadcrumb: province › district › palika. A district and its namesake palika
  // (Bhaktapur) collapse into one crumb instead of repeating. Capped by CSS so a
  // long name cannot stretch the top bar.
  const crumbs = [viewportPlace.province, viewportPlace.district?.name, viewportPlace.palika?.name]
    .filter((part): part is string => Boolean(part))
    .filter((part, index, list) => part !== list[index - 1])
  const viewportCrumbs = crumbs.length ? crumbs : [viewportLabel]

  return (
    <>
      <div className="atlas-map">
        {mapMode === '3d' && <NationalMap3D basemap={basemap} historyRelease={basemap === 'satellite' ? historyRelease : null} center={centerCoord} zoom={zoomLevel} initialPitch={view3dRef.current.pitch} initialBearing={view3dRef.current.bearing} bounds={fit} skipNextFit={skipNextRegionFit} boundaries={atlasBoundaries} adminLabels={atlasAdminLabels} points={atlasPoints} roadsVisible={layers.roads} selectedRoadRef={highwaySel?.ref || roadSel?.roadRefno || null} selectedRoadName={highwaySel?.name ?? null} onSelect={selectAtlasFeature} onMove={(lat, lng, zoom) => { setCenterCoord({ lat, lng }); setZoomLevel(zoom) }} onReady={map => { map3dRef.current = map }} onFallback={() => switchMapMode('2d')} />}
        {mapMode === '2d' && <MapContainer
          center={[centerCoord.lat, centerCoord.lng] as [number, number]}
          zoom={zoomLevel}
          minZoom={0}
          maxZoom={22}
          zoomSnap={0}
          worldCopyJump={true}
          zoomControl={false}
          attributionControl={false}
          style={{ height: '100%', width: '100%', background: '#eef2f0' }}
        >
          <TileLayer
            key={`${basemap}-${historyRelease ?? 'live'}`}
            url={basemap === 'satellite' && historyYear != null ? waybackTileUrl(historyYear) : BASEMAPS[basemap].url}
            attribution={basemap === 'satellite' && historyYear != null
              ? `Tiles &copy; Esri, Maxar · World Imagery Wayback ${historyYear}`
              : BASEMAPS[basemap].attribution}
            maxZoom={22}
            maxNativeZoom={basemap === 'satellite' && historyYear != null ? 19 : BASEMAPS[basemap].maxNativeZoom}
          />
          <MapInstanceBridge
            onMapReady={setMapInstance}
            onMove={handleMapMove}
            onZoom={handleMapZoom}
            autoZoomPending={autoZoomPending}
          />
          <FitHelper bbox={fit ?? NEPAL_BBOX} skipNextFit={skipNextRegionFit} />
          <MuniFocus muni={muniSel} />
          <RoadFocus road={roadSel} />
          <MapDeselect onEmptyClick={handleEmptyClick} suppressedRef={measuringRef} />
          {measureMode !== 'off' && (
            <MeasureLayer mode={measureMode} points={measurePoints} cursor={measureCursor} finished={measureDone} onPoint={addMeasurePoint} onCursor={setMeasureCursor} onFinish={finishMeasure} />
          )}
          {/* Stacking is by pane, not load order: polygons stay low so the
              asynchronously-loaded shapes can never cover the clickable pins. */}
          <Pane name="shapes" style={{ zIndex: 390 }} />
          {/* District borders get their own pane ABOVE the palika fills so the
              active district's outline is never overpainted (the palika layer
              mounts later, so load order alone can't guarantee this). */}
          <Pane name="borders" style={{ zIndex: 430 }} />
          <Pane name="points" style={{ zIndex: 620 }} />
          <Pane name="gps" style={{ zIndex: 700 }} />
          {placePin && (
            <Marker
              pane="gps"
              interactive={false}
              position={[placePin.lat, placePin.lng]}
              icon={L.divIcon({
                html: '<span class="atlas-place-pin"></span>',
                className: 'atlas-place-pin-icon',
                iconSize: [18, 18],
                iconAnchor: [9, 9],
              })}
            >
              <Tooltip permanent direction="top" offset={[0, -10]}>{placePin.label}</Tooltip>
            </Marker>
          )}
          {gpsPosition && (
            <Marker
              pane="gps"
              position={[gpsPosition.lat, gpsPosition.lng]}
              icon={L.divIcon({
                html: '<span class="atlas-gps-marker"><span class="atlas-gps-ring"></span><span class="atlas-gps-dot"></span></span>',
                className: 'gps-location-icon',
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              })}
              interactive={false}
            />
          )}
          {layers.roads && (
            <OsmRoads
              visible={layers.roads}
              selectedRef={highwaySel?.ref ?? roadSel?.roadRefno ?? null}
              color={highwaySel ? '#b45309' : ROAD_STATUS[roadSel?.status ?? '']?.color ?? '#dc2626'}
              outline={provinceGeo}
              onSelectRef={(ref, name) => { setHighwaySel({ ref, name }); setRoadSel(null); setRoadsOverview(false) }}
            />
          )}
          {provinceGeo && (
            <GeoJSON
              key={`provinces-${province ?? 'all'}-${washOn}`}
              pane="shapes"
              data={provinceGeo as any}
              style={(f: any) => {
                const id: number | undefined = f?.properties?.id
                const isActive = province != null && id != null && PROVINCE_ID_TO_NAME[id] === province
                return {
                  fillColor: 'transparent',
                  fillOpacity: 0,
                  color: isActive ? '#0b4f3e' : '#94a3b8',
                  weight: isActive ? 2.2 : 1.1,
                  opacity: 1,
                }
              }}
              onEachFeature={makeProvinceEach(selectProvince, province, washOn) as any}
            />
          )}
          {province && districtFeatures.features.length > 0 && (
            <GeoJSON
              key={`districts-${province}-${washOn}`}
              pane="borders"
              data={districtFeatures as any}
              style={(f: any) => districtStyle(f, district)}
              onEachFeature={makeDistrictEach(pickDistrict, washOn) as any}
            />
          )}
          {dataMetric && dataRange && (dataMetric.level === 'province' ? provinceGeo : allDistrictFeatures3d) && (
            <GeoJSON
              key={`datawash-${dataMetric.id}-${dataMetricYear}`}
              pane="shapes"
              data={(dataMetric.level === 'province' ? provinceGeo : allDistrictFeatures3d) as any}
              style={(f: any) => {
                const name = dataMetric.level === 'province'
                  ? (f?.properties?.id != null ? PROVINCE_ID_TO_NAME[f.properties.id] : '')
                  : (f?.properties?._district as string | undefined)
                const v = name ? dataMetric.valueFor(name, dataMetricYear) : null
                const picked = dataMetric.level === 'province'
                  ? province != null && name === province
                  : district != null && name === district
                return {
                  fillColor: v != null ? dataColor(dataMetric, v, dataRange.lo, dataRange.hi) : '#94a3b8',
                  fillOpacity: v != null ? (picked ? 0.72 : 0.58) : 0.25,
                  color: picked ? '#0b4f3e' : 'rgba(255,255,255,0.65)',
                  weight: picked ? 2.2 : 0.8,
                  opacity: 1,
                }
              }}
              onEachFeature={(f: any, l: any) => {
                const name: string = dataMetric.level === 'province'
                  ? (f?.properties?.id != null ? PROVINCE_ID_TO_NAME[f.properties.id] : '')
                  : (f?.properties?._district ?? '')
                const v = name ? dataMetric.valueFor(name, dataMetricYear) : null
                l.bindTooltip(`${name} · ${dataMetric.label}${dataFolder && dataFolder.years.length > 1 ? ` (${dataMetricYear})` : ''}: ${v != null ? dataMetric.format(v) : 'not published'}`, { sticky: true, direction: 'top' })
                l.on('click', () => { if (dataMetric.level === 'province') selectProvince(name); else pickDistrict(name) })
              }}
            />
          )}
          {district && muniFeatures.features.length > 0 && (
            <GeoJSON
              key={`munis-${province}`}
              pane="shapes"
              data={muniFeatures as any}
              style={(f: any) => muniStyle(f, activeKey, muniSel?.name ?? null)}
              onEachFeature={makeMuniEach(setMuniSel, muniByName) as any}
            />
          )}
          {layers.parks && displayParks.length > 0 && (
            <GeoJSON
              key={`allparks-${displayParks.length}`}
              pane="shapes"
              data={{
                type: 'FeatureCollection',
                features: displayParks.map(m => ({
                  ...(m.feature as object),
                  properties: { ...((m.feature as { properties?: object }).properties ?? {}), _muni: m.name, _type: m.type, _dkey: m.district },
                })),
              } as any}
              style={(f: any) => parkStyle(f, activeKey, parkSel?.name ?? null)}
              onEachFeature={(f: any, l: any) => {
                const name: string = f?.properties?._muni ?? ''
                const type: string = f?.properties?._type ?? ''
                l.bindTooltip(`${name}${type ? ` · ${type}` : ''}`, { sticky: true, direction: 'top' })
                l.on('click', () => {
                  const m = displayParks.find(p => p.name === name)
                  if (m) setParkSel(cur => (cur?.name === name ? null : m))
                })
              }}
            />
          )}
          {layers.capitals && (!province || province === 'Bagmati') && (
            <Marker position={[COUNTRY_CAPITAL.lat, COUNTRY_CAPITAL.lng]} icon={headquartersIcon('country')} pane="points">
              <Tooltip direction="top" offset={[0, -9]}>{`National capital · ${COUNTRY_CAPITAL.name}`}</Tooltip>
            </Marker>
          )}
          {layers.capitals && Object.entries(PROVINCE_CAPITALS)
            .filter(([capitalProvince]) => !province || capitalProvince === province)
            .map(([capitalProvince, capital]) => (
              <Marker key={`province-hq-${capitalProvince}`} position={[capital.lat, capital.lng]} icon={headquartersIcon('province')} pane="points">
                <Tooltip direction="top" offset={[0, -9]}>{`${capitalProvince} provincial capital · ${capital.name}`}</Tooltip>
              </Marker>
            ))}
          {layers.capitals && districtHeadquarters.map(hq => (
            <Marker
              key={`district-hq-${hq.district}`}
              position={[hq.lat, hq.lng]}
              icon={headquartersIcon('district')}
              pane="points"
              eventHandlers={{ click: () => {
                const selectedDistrict = districts.find(item => item.name === hq.district)
                if (selectedDistrict) handleSelectDistrict(selectedDistrict)
              } }}
            >
              <Tooltip direction="top" offset={[0, -9]}>{`${hq.district} district HQ · ${hq.hq} (locality marker)`}</Tooltip>
            </Marker>
          ))}
          {layers.projects && visibleProjects.map(({ p, district: dd, provinceLevel, exact, siteLabel, confident, lat, lon }) => (
            <CircleMarker
              key={`p-${p.name}`}
              pane="points"
              center={[lat as number, lon as number]}
              radius={exact ? 7 : provinceLevel ? 8 : 6}
              pathOptions={{
                color: '#ffffff', weight: 1.5,
                fillColor: STATUS_COLOR[p.status] ?? '#0d7c5f',
                fillOpacity: 0.95,
                dashArray: exact && confident ? undefined : '3 2',
              }}
            >
              <Tooltip direction="top" offset={[0, -8]}>{p.name} · {projectProgressLabel(p)}</Tooltip>
              <Popup>
                <div style={{ fontSize: '.75rem', lineHeight: 1.45 }}>
                  <strong>{p.name}</strong><br />
                  {p.status} · {projectProgressLabel(p)} · {p.budget}
                  {exact
                    ? <><br />◎ {siteLabel}{confident ? ' · GPS verified' : ' · anchor, see registry'}</>
                    : dd ? <><br />≈ {dd} district</> : <><br />≈ {p.province} (province-level pin)</>}<br />
                  <a href={`/projects/${slugify(p.name)}`}>Open tracker →</a>
                </div>
              </Popup>
            </CircleMarker>
          ))}
          {layers.hydro && visibleHydro.map(h => {
            const active = hydroSel?.name === h.name
            return (
              <Marker
                key={`h-${h.name}-${h.licNo}`}
                pane="points"
                position={[h.lat, h.lng]}
                icon={hydroIcon(h, active)}
                eventHandlers={{ click: () => setHydroSel(cur => (cur?.name === h.name ? null : h)) }}
              >
                {active
                  ? <Tooltip permanent direction="top" offset={[0, -6]}>{`⚡ ${h.name} · ${h.mw} MW`}</Tooltip>
                  : <Tooltip direction="top" offset={[0, -8]}>{h.name} · {h.mw} MW · {h.licenseType}</Tooltip>}
              </Marker>
            )
          })}
          {layers.quakes && yearQuakes.map(q => {
            const qc = q.mag >= 4.5 ? '#dc2626' : '#f59e0b'
            const big = q.mag >= 4.5
            return (
              <Marker
                key={`q-${q.id}`}
                position={[q.coordinates[1], q.coordinates[0]]}
                icon={L.divIcon({
                  html: `<span class="quake-ripples${big ? ' big' : ''}${quakeSel?.id === q.id ? ' selected' : ''}" style="--qc:${qc}"><span class="quake-pin">${quakePinSvg(qc)}</span></span>`,
                  className: 'quake-pin-wrap',
                  iconSize: [32, 32],
                  iconAnchor: [16, 16],
                })}
                eventHandlers={{ click: () => setQuakeSel(cur => (cur?.id === q.id ? null : q)) }}
              >
                <Tooltip direction="top" offset={[0, -8]}>M{q.mag.toFixed(1)} · {q.place}</Tooltip>
              </Marker>
            )
          })}
          {layers.quakesPast && pastQuakes.map(q => {
            const qc = q.mag >= 4.5 ? '#dc2626' : '#b45309'
            return (
              <Marker
                key={`qp-${q.id}`}
                position={[q.coordinates[1], q.coordinates[0]]}
                icon={L.divIcon({
                  html: `<span class="quake-pin" style="opacity:.8">${quakePinSvg(qc)}</span>`,
                  className: 'quake-pin-wrap',
                  iconSize: [32, 32],
                  iconAnchor: [16, 16],
                })}
                eventHandlers={{ click: () => setQuakeSel(cur => (cur?.id === q.id ? null : q)) }}
              >
                <Tooltip direction="top" offset={[0, -8]}>M{q.mag.toFixed(1)} · {q.place}</Tooltip>
              </Marker>
            )
          })}
          {layers.weather && visibleStations.map(s => (
            <Marker
              key={`w-${s.id}`}
              position={[s.latitude, s.longitude]}
              icon={L.divIcon({
                html: `<span class="sky-pin${stationSel?.id === s.id ? ' active' : ''}">${skyMarkerSvg(skyKind(s.condition), !isNptDay())}</span>`,
                className: 'sky-pin-wrap',
                iconSize: [32, 32],
                iconAnchor: [16, 16],
              })}
              eventHandlers={{ click: () => setStationSel(cur => (cur?.id === s.id ? null : s)) }}
            >
              <Tooltip direction="top" offset={[0, -18]}>{s.name}{s.condition ? ` · ${s.condition}` : ''}</Tooltip>
            </Marker>
          ))}
          {layers.incidents && visibleIncidents.map(i => {
            const hz = i.hazard != null ? hazards[i.hazard] : undefined
            const kind = hz?.title ?? hz?.titleEn ?? 'Incident'
            return (
              <Marker
                key={`i-${i.id}`}
                pane="points"
                position={[i.point!.coordinates[1], i.point!.coordinates[0]]}
                icon={incidentPin(hz, i.hazard)}
                eventHandlers={{ click: () => setIncidentSel(cur => (cur?.id === i.id ? null : i)) }}
              >
                <Tooltip direction="top" offset={[0, -10]}>
                  <strong>{kind}</strong> · {i.title}
                </Tooltip>
              </Marker>
            )
          })}
          {layers.roads && roadBlocks.filter(r => r.point && roadBlocked(r)).map(r => {
            const st = ROAD_STATUS[r.status ?? ''] ?? ROAD_STATUS.CLOSED
            const shut = roadClosed(r)
            return (
              <CircleMarker
                key={`rb-${r.id}`}
                pane="points"
                center={[r.point!.coordinates[1], r.point!.coordinates[0]]}
                radius={shut ? 7 : 5}
                pathOptions={{ color: '#ffffff', weight: 1, fillColor: st.color, fillOpacity: shut ? 0.95 : 0.8 }}
                eventHandlers={{ click: () => { if (roadSel?.id === r.id) setRoadSel(null); else openRoadBlock(r) } }}
              >
                <Tooltip direction="top" offset={[0, -6]} permanent={shut}>
                  {shut
                    ? `${r.roadRefno ?? 'Road'} · closed`
                    : `${r.roadRefno ?? 'Road'} · ${st.label.toLowerCase()} · ${r.location ?? r.title}`}
                </Tooltip>
              </CircleMarker>
            )
          })}
          {layers.rain && (
            <RainHeatLayer
              gauges={rainHeat}
              boundary={rainClip}
              onPick={id => setRainSel(cur => (cur?.id === id ? null : rainStations.find(s => s.id === id) ?? null))}
            />
          )}
          {layers.pm25 && <Pm25HeatLayer nodes={pm25Heat} boundary={rainClip} />}
          {layers.rain && rainHeat.map(g => {
            const wet = g.mm > 0
            const [R, G, B] = rainColor(g.mm)
            return (
              <Marker
                key={`rm-${g.id}`}
                pane="points"
                position={[g.lat, g.lon]}
                icon={L.divIcon({
                  html: `<span class="rain-mm${wet ? '' : ' dry'}${rainSel?.id === g.id ? ' active' : ''}" style="--rc:rgb(${R},${G},${B})">${wet ? (g.mm < 10 ? g.mm.toFixed(1) : Math.round(g.mm)) : '0'}</span>`,
                  className: `rain-mm-wrap ${rainZoom}`,
                  iconAnchor: [0, 0],
                })}
                eventHandlers={{ click: () => setRainSel(cur => (cur?.id === g.id ? null : rainStations.find(s => s.id === g.id) ?? null)) }}
              >
                <Tooltip direction="top" offset={[0, -4]}>{g.name}{g.area ? ` · ${g.area}` : ''} · {g.mm.toFixed(1)} mm / 24 h</Tooltip>
              </Marker>
            )
          })}
          {layers.rivers && visibleRivers.map(s => {
            const c = stationCoord(s)!
            const active = riverSel?.id === s.id
            return (
              <Marker
                key={`rv-${s.id}`}
                pane="points"
                position={c}
                icon={riverIcon(s, active)}
                eventHandlers={{ click: () => setRiverSel(cur => (cur?.id === s.id ? null : s)) }}
              >
                <Tooltip direction="top" offset={[0, -8]}>{s.title} · {s.status ?? ''}</Tooltip>
              </Marker>
            )
          })}
        </MapContainer>}
      </div>

      {/* Top Floating Control Bar */}
      <header className="atlas-topbar">
        {/* Left: Back Link & Region Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleGoBack}
            className="atlas-topbar-pill text-accent"
            style={{ fontSize: '.74rem', fontWeight: 700, padding: '5px 10px', height: 34, background: 'var(--bg-elevated)', cursor: 'pointer', border: '1px solid var(--border-light)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title="Go back or return to home"
          >
            <ArrowLeft size={14} /> Back
          </button>

          <div className="atlas-view-switch" role="group" aria-label="Map dimension">
            <button type="button" onClick={() => switchMapMode('2d')} aria-pressed={mapMode === '2d'}>2D</button>
            <button type="button" onClick={() => switchMapMode('3d')} aria-pressed={mapMode === '3d'}>3D</button>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setIsRegionMenuOpen(o => !o)}
              className="atlas-topbar-pill text-ink"
              style={{
                fontSize: '.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: viewportPlace.province ? '1.5px solid var(--accent)' : '1px solid var(--border-light)',
                padding: '5px 11px',
                height: 34,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
              title={`${viewportLabel}. Click to select Province or District.`}
              aria-label={`Current map location: ${viewportCrumbs.join(' › ')}. Open place selector.`}
            >
              <MapPin size={13} className={viewportPlace.province ? 'text-accent' : 'text-tertiary'} />
              <span className="atlas-current-place">
                <span className="atlas-crumbs">
                  {viewportCrumbs.slice(0, -1).map((part, index) => (
                    <span key={`${index}-${part}`} className="atlas-crumb is-parent">{part} ›</span>
                  ))}
                  <span className="atlas-crumb is-leaf">{viewportCrumbs[viewportCrumbs.length - 1]}</span>
                </span>
              </span>
              <ChevronDown size={13} className="text-tertiary" />
            </button>

            {isRegionMenuOpen && (
              <div
                className="atlas-float"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  width: 270,
                  maxHeight: 380,
                  overflowY: 'auto',
                  padding: '.8rem',
                  zIndex: 900,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.6rem' }}>
                  <span style={{ fontSize: '.58rem', fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }} className="text-tertiary">
                    Select Jurisdiction
                  </span>
                  {viewportPlace.province && (
                    <button
                      onClick={() => { selectProvince(null); setIsRegionMenuOpen(false); }}
                      style={{ fontSize: '.64rem', fontWeight: 700, color: 'var(--accent)', border: 'none', background: 'transparent', cursor: 'pointer' }}
                    >
                      Reset ✕
                    </button>
                  )}
                </div>
                <button
                  onClick={() => { selectProvince(null); setIsRegionMenuOpen(false); }}
                  style={{
                    width: '100%',
                    padding: '.4rem .6rem',
                    borderRadius: 8,
                    fontSize: '.72rem',
                    fontWeight: !viewportPlace.province ? 700 : 500,
                    background: !viewportPlace.province ? 'var(--accent-light)' : 'transparent',
                    color: !viewportPlace.province ? 'var(--accent)' : 'var(--text)',
                    cursor: 'pointer',
                    border: 'none',
                    textAlign: 'left',
                    marginBottom: '.3rem',
                  }}
                >
                  🇳🇵 All Nepal (Overview)
                </button>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.25rem' }}>
                  {PROVINCES.map(p => {
                    const isCurProv = viewportPlace.province === p
                    const menuDistricts = districts.filter(d => d.province === p)
                    return (
                      <div key={p}>
                        <button
                          onClick={() => {
                            handleSelectProvince(p)
                          }}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '.35rem .6rem',
                            borderRadius: 8,
                            fontSize: '.72rem',
                            fontWeight: isCurProv ? 700 : 500,
                            background: isCurProv ? 'var(--accent-light)' : 'transparent',
                            color: isCurProv ? 'var(--accent)' : 'var(--text)',
                            cursor: 'pointer',
                            border: 'none',
                            textAlign: 'left',
                          }}
                        >
                          <span>{p} Province</span>
                          <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)' }}>
                            {menuDistricts.length} districts
                          </span>
                        </button>
                        {isCurProv && menuDistricts.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '.3rem .4rem .5rem 1rem' }}>
                            {menuDistricts.map(d => (
                              <button
                                key={d.id}
                                onClick={() => {
                                  handleSelectDistrict(d)
                                  setIsRegionMenuOpen(false)
                                }}
                                style={{
                                  fontSize: '.62rem',
                                  fontWeight: viewportPlace.district?.name === d.name ? 700 : 500,
                                  padding: '2px 7px',
                                  borderRadius: 99,
                                  border: viewportPlace.district?.name === d.name ? '1px solid var(--accent)' : '1px solid var(--border-light)',
                                  background: viewportPlace.district?.name === d.name ? 'var(--accent)' : 'var(--bg-sunken)',
                                  color: viewportPlace.district?.name === d.name ? '#fff' : 'var(--text-secondary)',
                                  cursor: 'pointer',
                                }}
                              >
                                {d.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {viewportPlace.province && (
            <button
              onClick={() => selectProvince(null)}
              className="atlas-topbar-pill text-tertiary"
              style={{ fontSize: '.68rem', fontWeight: 600, padding: '5px 8px', height: 34, cursor: 'pointer' }}
              title="Reset view to whole country"
            >
              ✕
            </button>
          )}
        </div>

        {/* Center: Search Bar */}
        <div className="atlas-search-wrap" ref={searchWrapRef}>
          <div className={`atlas-search-box${searchFocused ? ' is-focused' : ''}`}>
            <Search size={14} className={searchFocused ? 'text-accent' : 'text-tertiary'} style={{ flexShrink: 0 }} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search places, projects, hydro, parks…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 240)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  const rows = searchWrapRef.current?.querySelectorAll<HTMLElement>('button.atlas-search-row')
                  if (!rows?.length) return
                  e.preventDefault()
                  const dir = e.key === 'ArrowDown' ? 1 : -1
                  searchActiveRef.current = (searchActiveRef.current + dir + rows.length) % rows.length
                  rows.forEach((r, i) => r.classList.toggle('is-active', i === searchActiveRef.current))
                  rows[searchActiveRef.current]?.scrollIntoView({ block: 'nearest' })
                } else if (e.key === 'Enter') {
                  // The highlighted row wins; otherwise fall back to the chain below.
                  const activeBtn = searchWrapRef.current?.querySelectorAll<HTMLButtonElement>('button.atlas-search-row')[searchActiveRef.current]
                  if (activeBtn) {
                    e.preventDefault()
                    activeBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
                    return
                  }
                  e.preventDefault()
                  const q = searchQuery.trim().toLowerCase()
                  const pMatch = projectPoints.find(pt => pt.p.name.toLowerCase().includes(q) || (pt.p.category && pt.p.category.toLowerCase().includes(q)))
                  if (pMatch) { handleSelectProject(pMatch); return }
                  const hMatch = hydro.find(h => h.name.toLowerCase().includes(q) || (h.river && h.river.toLowerCase().includes(q)))
                  if (hMatch) { handleSelectHydro(hMatch); return }
                  const dMatch = districts.find(d => d.name.toLowerCase().includes(q))
                  if (dMatch) { handleSelectDistrict(dMatch); return }
                  const pkMatch = displayParks.find(p => p.name.toLowerCase().includes(q))
                  if (pkMatch) { handleSelectPark(pkMatch); return }
                  const prMatch = PROVINCES.find(p => p.toLowerCase().includes(q))
                  if (prMatch) { handleSelectProvince(prMatch); return }
                  const paMatch = LOCAL_UNITS.find(u => u.name.toLowerCase().includes(q))
                  if (paMatch) { handleSelectPalika(paMatch); return }
                  if (osmPlaces[0]) { handleSelectOsmPlace(osmPlaces[0]); return }
                } else if (e.key === 'Escape') {
                  setSearchQuery('')
                  setSearchFocused(false)
                  searchRef.current?.blur()
                }
              }}
              className="atlas-search-input"
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); searchRef.current?.focus() }} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 0, lineHeight: 1, fontSize: '.8rem', flexShrink: 0 }} aria-label="Clear search">✕</button>
            )}
          </div>
          {/* Focused and empty: one-tap popular places (bundled, instant). */}
          {searchFocused && searchQuery.trim().length === 0 && (
            <div className="atlas-search-results">
              <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Popular places</div>
              {POPULAR_PLACES
                .map(name => LOCAL_UNITS.find(u => u.name === name))
                .filter((u): u is (typeof LOCAL_UNITS)[number] => Boolean(u))
                .map(u => (
                  <button
                    key={`pop-${u.slug}-${u.district}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectPalika(u) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={12} className="text-accent" /><span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)' }}>{u.name}</span></div>
                    <span style={{ fontSize: '.62rem', color: 'var(--text-tertiary)' }}>{u.district}</span>
                  </button>
                ))}
            </div>
          )}
          {searchFocused && searchQuery.trim().length >= 1 && (() => {
            const q = searchQuery.trim().toLowerCase()
            const projMatches = projectPoints.filter(pt =>
              pt.p.name.toLowerCase().includes(q) ||
              (pt.p.category && pt.p.category.toLowerCase().includes(q)) ||
              (pt.p.location && pt.p.location.toLowerCase().includes(q)) ||
              (pt.siteLabel && pt.siteLabel.toLowerCase().includes(q))
            ).slice(0, 5)
            const hydroMatches = hydro.filter(h =>
              h.name.toLowerCase().includes(q) ||
              (h.river && h.river.toLowerCase().includes(q)) ||
              (h.promoter && h.promoter.toLowerCase().includes(q)) ||
              (h.district && h.district.toLowerCase().includes(q))
            ).slice(0, 4)
            const distMatches = districts.filter(d =>
              d.name.toLowerCase().includes(q) || d.province.toLowerCase().includes(q)
            ).slice(0, 5)
            const parkMatches = displayParks.filter(p =>
              p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q)
            ).slice(0, 4)
            const provMatches = PROVINCES.filter(p => p.toLowerCase().includes(q)).slice(0, 3)
            // Cities and towns (Dharan, Pokhara, Biratnagar…) from the bundled
            // palika list — instant, no network.
            const palikaMatches = LOCAL_UNITS.filter(u => u.name.toLowerCase().includes(q)).slice(0, 4)
            // OpenStreetMap hits that duplicate a bundled place only add noise.
            const bundledNames = new Set([...palikaMatches.map(u => normName(u.name)), ...distMatches.map(d => normName(d.name))])
            const osmShown = osmPlaces.filter(p => !bundledNames.has(normName(p.name)))

            const totalMatches = projMatches.length + hydroMatches.length + distMatches.length + parkMatches.length + provMatches.length + palikaMatches.length + osmShown.length

            if (totalMatches === 0) {
              return (
                <div className="atlas-search-results atlas-search-empty">
                  <span style={{ fontSize: '.72rem', color: 'var(--text-tertiary)' }}>{osmLoading ? 'Searching OpenStreetMap…' : <>No projects, districts or places found for &ldquo;{searchQuery}&rdquo;</>}</span>
                </div>
              )
            }

            return (
              <div className="atlas-search-results">
                {projMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Projects</div>}
                {projMatches.map(pt => (
                  <button
                    key={`sproj-${pt.p.name}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectProject(pt) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <Building2 size={13} style={{ color: STATUS_COLOR[pt.p.status] ?? 'var(--accent)', flexShrink: 0 }} />
                      <span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pt.p.name}</span>
                    </div>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)', flexShrink: 0 }}>{projectProgressLabel(pt.p)}</span>
                  </button>
                ))}

                {hydroMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Hydropower</div>}
                {hydroMatches.map(h => (
                  <button
                    key={`shydro-${h.name}-${h.licNo}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectHydro(h) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <Zap size={13} style={{ color: HYDRO_KIND_COLOR[hydroKind(h.licenseType)], flexShrink: 0 }} />
                      <span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
                    </div>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)', flexShrink: 0 }}>{h.mw} MW</span>
                  </button>
                ))}

                {distMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">District</div>}
                {distMatches.map(d => (
                  <button
                    key={`sd-${d.id}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectDistrict(d) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={12} className="text-tertiary" /><span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)' }}>{d.name}</span></div>
                    <span style={{ fontSize: '.62rem', color: 'var(--text-tertiary)' }}>{d.province}</span>
                  </button>
                ))}

                {palikaMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">City / Palika</div>}
                {palikaMatches.map(u => (
                  <button
                    key={`spal-${u.slug}-${u.district}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectPalika(u) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Building2 size={12} className="text-tertiary" /><span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)' }}>{u.name}</span></div>
                    <span style={{ fontSize: '.62rem', color: 'var(--text-tertiary)' }}>{u.district}</span>
                  </button>
                ))}

                {provMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Province</div>}
                {provMatches.map(p => (
                  <button
                    key={`sp-${p}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectProvince(p) }}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <MapPin size={12} className="text-accent" />
                    <span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)' }}>{p} Province</span>
                  </button>
                ))}

                {parkMatches.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Protected Area</div>}
                {parkMatches.map(p => (
                  <button
                    key={`sk-${p.name}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectPark(p) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><TreePine size={12} style={{ color: '#0f766e' }} /><span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)' }}>{p.name}</span></div>
                    <span style={{ fontSize: '.62rem', color: 'var(--text-tertiary)' }}>{p.type}</span>
                  </button>
                ))}

                {osmShown.length > 0 && <div style={{ padding: '.45rem .7rem .2rem', fontSize: '.56rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">Places · OpenStreetMap</div>}
                {osmShown.map((p, i) => (
                  <button
                    key={`sosm-${i}-${p.lat}-${p.lon}`}
                    onMouseDown={(e) => { e.preventDefault(); handleSelectOsmPlace(p) }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, width: '100%', padding: '.4rem .7rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                    className="atlas-search-row"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}><MapPin size={12} style={{ color: '#dc2626', flexShrink: 0 }} /><span style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span></div>
                    <span style={{ fontSize: '.6rem', color: 'var(--text-tertiary)', flexShrink: 0 }}>{p.sub}</span>
                  </button>
                ))}
                {osmLoading && <div className="atlas-search-note">Searching OpenStreetMap…</div>}
              </div>
            )
          })()}
        </div>

        {/* Layer Toggles */}
        {/* Toolbar: icons only. Layers live in a panel dropping from it. */}
        <div className="atlas-layer-bar-wrap">
          <div className="atlas-layer-bar">
            <button type="button" onClick={() => setIsLayersOpen(o => !o)} className={`atlas-toolbtn${isLayersOpen ? ' is-on' : ''}`} aria-pressed={isLayersOpen} aria-expanded={isLayersOpen} title="Layers" aria-label="Layers">
              <LayersIcon size={16} />
              {anyLayerOn && <span className="atlas-toolbtn-dot" aria-hidden="true" />}
            </button>
            <span className="atlas-tool-divider" aria-hidden="true" />
            <button type="button" onClick={toggleHistory} className={`atlas-toolbtn${historyOpen && basemap === 'satellite' ? ' is-history-on' : ''}`} aria-pressed={historyOpen && basemap === 'satellite'} title={historyOpen ? (historyYear != null ? `Satellite imagery from ${historyYear}. Click to close` : 'Timeline open on live imagery. Drag it to travel back') : 'See this same place in earlier years, 2014 to 2026'} aria-label="Satellite history">
              <Clock3 size={16} />
            </button>
            <button type="button" onClick={() => (measureMode === 'off' ? startMeasure('distance') : stopMeasure())} className={`atlas-toolbtn${measureMode !== 'off' ? ' is-measure-on' : ''}`} aria-pressed={measureMode !== 'off'} title={measureMode === 'off' ? 'Measure distance or area' : 'Stop measuring'} aria-label="Measure">
              <Ruler size={16} />
            </button>
          </div>
          {isLayersOpen && (
            <div className="atlas-layers-panel" role="group" aria-label="Map layers">
              <div className="atlas-layers-panel-title">Layers</div>
              <div className="atlas-layers-panel-chips">
          {([
            { key: 'hydro', label: 'Hydro', color: '#16a34a', count: counts.hydro },
            { key: 'projects', label: 'Projects', color: '#0d7c5f', count: counts.projects },
            { key: 'quakes', label: 'Earthquake', color: '#f59e0b', count: counts.quakes },
            { key: 'quakesPast', label: 'History', color: '#b45309', count: counts.quakesPast },
            { key: 'incidents', label: 'Incidents', color: '#7c3aed', count: counts.incidents },
            { key: 'rain', label: 'Rain 24 h', color: '#0ea5e9', count: counts.rain },
            { key: 'pm25', label: 'Air PM2.5', color: '#7e22ce', count: counts.pm25 },
            { key: 'rivers', label: 'Rivers', color: '#dc2626', count: counts.rivers },
            { key: 'weather', label: 'Weather', color: '#2563eb', count: counts.weather },
            { key: 'roads', label: 'Roads', color: '#b45309', count: counts.roadblocks },
            { key: 'parks', label: 'Protected', color: '#0f766e', count: displayParks.length },
            { key: 'capitals', label: 'Capitals', color: '#475569', count: counts.capitals },
          ] as { key: keyof Layers; label: string; color: string; count: number | null }[]).map(({ key, label, color, count }) => {
            const active = layers[key]
            return (
              <button
                key={key}
                onClick={() => toggle(key)}
                className={`atlas-layer-chip ${active ? 'active' : 'inactive'}`}
                style={{
                  borderColor: active ? color : 'transparent',
                }}
                title={`${label}${count != null && count > 0 ? ` (${count})` : ''} · Click to toggle on/off`}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: color,
                    flexShrink: 0,
                    boxShadow: active ? `0 0 6px ${color}` : 'none',
                  }}
                />
                <span>{label}</span>
                {count != null && count > 0 && (
                  <span
                    style={{
                      fontSize: '.62rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: 99,
                      background: active ? `${color}25` : 'var(--bg-sunken)',
                      color: active ? color : 'var(--text-tertiary)',
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
              </div>

          {layers.hydro && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 3px', borderRadius: 99, background: 'var(--bg-sunken)', border: '1px solid var(--border-light)', marginLeft: 2 }}>
              {(['all', 'operation', 'generation', 'survey'] as const).map(k => {
                const active = k === 'all' ? hydroKinds.length === 3 : hydroKinds.includes(k)
                return (
                <button
                  key={k}
                  onClick={(e) => { e.stopPropagation(); if (k === 'all') setHydroKinds(['operation', 'generation', 'survey']); else toggleHydroKind(k) }}
                  aria-pressed={active}
                  style={{
                    fontSize: '.58rem',
                    fontWeight: active ? 800 : 500,
                    padding: '2px 6px',
                    borderRadius: 99,
                    cursor: 'pointer',
                    border: 'none',
                    background: active ? (k === 'all' ? 'var(--accent)' : HYDRO_KIND_COLOR[k]) : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease',
                  }}
                  title={k === 'all' ? 'Show all hydropower plants' : `${HYDRO_KIND_LABEL[k]} hydro, click to toggle`}
                >
                  {k === 'all' ? 'All' : k === 'operation' ? 'Op' : k === 'generation' ? 'Gen' : 'Surv'}
                </button>
                )
              })}
            </div>
          )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            onClick={() => setIsInspectorOpen(o => !o)}
            className={`atlas-topbar-pill ${isInspectorOpen ? 'text-accent' : 'text-ink'}`}
            style={{
              fontSize: '.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isInspectorOpen ? '1.5px solid var(--accent)' : '1px solid var(--border-light)',
              height: 34,
              padding: '5px 11px',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
            title={dataMetric ? `Data · shading: ${dataMetric.label}` : 'Data maps: census, police and wellbeing'}
          >
            <SlidersHorizontal size={14} className={isInspectorOpen ? 'text-accent' : 'text-secondary'} />
            <span>Data{dataMetric ? ' · on' : ''}</span>
          </button>

          {/* Active data year, outside the drawer: flip years without reopening Data */}
          {dataMetric && dataFolder && (
            <div style={{ position: 'relative' }}>
              <button type="button" onClick={() => setYearMenuOpen(o => !o)}
                className="atlas-topbar-pill text-accent"
                aria-expanded={yearMenuOpen} aria-haspopup="menu"
                aria-label={`Data year ${dataFolder.id.startsWith('police') ? `FY ${dataMetricYear}` : dataMetricYear}, click to change year`}
                title={`Data year: ${dataFolder.title} ${dataFolder.id.startsWith('police') ? `FY ${dataMetricYear}` : dataMetricYear}`}
                style={{ fontSize: '.68rem', fontWeight: 800, cursor: 'pointer', border: '1.5px solid var(--accent)', height: 34, padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg-elevated)' }}>
                {dataFolder.id.startsWith('police') ? `FY ${dataMetricYear}` : dataMetricYear}
                <ChevronDown size={12} style={{ transform: yearMenuOpen ? 'rotate(180deg)' : undefined, transition: 'transform .15s ease' }} />
              </button>
              {yearMenuOpen && (
                <div role="menu" aria-label="Data year"
                  style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 930, minWidth: 148, padding: '.4rem', borderRadius: 12, background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)' }}>
                  <p style={{ margin: '0 .35rem .35rem', fontSize: '.55rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase' }} className="text-tertiary">
                    Year · {dataFolder.title}
                  </p>
                  {dataFolder.years.map(y => {
                    const activeYear = dataMetricYear === y
                    return (
                      <button key={y} type="button" role="menuitemradio" aria-checked={activeYear}
                        onClick={() => { setDataYearByFolder(cur => ({ ...cur, [dataFolder.id]: y })); setYearMenuOpen(false) }}
                        style={{ display: 'flex', alignItems: 'center', gap: 7, width: '100%', padding: '.42rem .5rem', borderRadius: 8, border: 'none', background: activeYear ? 'var(--bg-sunken)' : 'transparent', cursor: 'pointer', textAlign: 'left', fontSize: '.7rem', fontWeight: activeYear ? 800 : 600, color: 'var(--text)' }}>
                        <span style={{ width: 14, flexShrink: 0 }}>{activeYear && <Check size={13} className="text-accent" />}</span>
                        {dataFolder.id.startsWith('police') ? `FY ${y}` : y}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <button
            onClick={toggleTheme}
            className="atlas-topbar-pill text-ink"
            style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', cursor: 'pointer' }}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="atlas-topbar-pill text-ink"
            style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', cursor: 'pointer' }}
            title={isFullscreen ? 'Exit full screen' : 'Full screen map'}
            aria-label="Toggle full screen"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </header>

      {stationSel && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>DHM STATION</p>
              <strong style={{ fontSize: '.95rem' }}>{stationSel.name}</strong>
              <p className="muted" style={{ margin: '.1rem 0 0', fontSize: '.62rem' }}>
                {stationSel.latitude.toFixed(2)}°N, {stationSel.longitude.toFixed(2)}°E
              </p>
            </div>
            <button onClick={() => setStationSel(null)} aria-label="Close station" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
          </div>
          {stationLoading ? (
            <p className="muted" style={{ fontSize: '.72rem', margin: '.7rem 0 0' }}>Reading live sensors…</p>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.7rem', marginTop: '.6rem' }}>
                <WeatherIcon kind={skyKind(stationSel.condition)} size={54} night={!isNptDay()} />
                <div>
                  <strong style={{ fontSize: '1.9rem', letterSpacing: '-.04em', lineHeight: 1, display: 'block' }}>
                    {stationWx?.temperature_2m != null ? `${stationWx.temperature_2m.toFixed(1)}°C` : '-'}
                  </strong>
                  <span style={{ fontSize: '.68rem' }} className="text-secondary">
                    {stationSel.condition ?? ''}{stationPm != null ? ` · PM2.5 ${stationPm.toFixed(1)}` : ''}
                  </span>
                </div>
              </div>
              {stationSel.sunrise && stationSel.sunset && (
                <p style={{ margin: '.45rem 0 0', fontSize: '.66rem' }} className="text-secondary">
                  ↑ {shortClock(stationSel.sunrise)} · ↓ {shortClock(stationSel.sunset)}
                </p>
              )}
              {stationHourly.length > 1 && (
                <div style={{ marginTop: '.5rem' }}>
                  <LineChart
                    data={stationHourly.filter((_, i) => i % 2 === 0).map(h => ({ year: h.time, value: h.value }))}
                    color="var(--primary)"
                    height={90}
                    formatValue={v => `${v.toFixed(1)}°C`}
                    title="Last 24 hours"
                  />
                </div>
              )}
              {stationSel.days.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: '.4rem' }}>
                  {[...stationSel.days].sort((a, b) => (a.day ?? 0) - (b.day ?? 0)).slice(0, 3).map(d => (
                    <div key={d.day} className="signal" style={{ padding: '.5rem 0' }}>
                      <WeatherIcon kind={skyKind(d.weather?.name)} size={30} night={!isNptDay()} />
                      <div>
                        <strong>{d.from_temperature ?? '-'}° / {d.to_temperature ?? '-'}°</strong>
                        <p>{forecastDayLabel(d.day, undefined)} · {d.weather?.name ?? ''} · {d.rain_probability}% rain</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href={`/environment/${slugify(stationSel.name)}`}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.35rem',
                  marginTop: '.7rem', padding: '.55rem', borderRadius: 9,
                  fontSize: '.72rem', fontWeight: 800, background: 'var(--primary)', color: '#fff',
                }}
              >
                View full details →
              </Link>
            </>
          )}
        </div>
      )}

      {hydroSel && (
        <div className="atlas-float atlas-station" style={{ overflow: 'hidden', padding: 0 }}>
          <div style={{ background: HYDRO_HEADER[hydroKind(hydroSel.licenseType)], color: '#fff', padding: '.9rem 1rem 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <p className="eyebrow" style={{ margin: 0, color: 'rgba(255,255,255,.85)' }}>HYDROPOWER · LICENCE REGISTER</p>
              <button onClick={() => setHydroSel(null)} aria-label="Close plant" style={{ fontSize: '.8rem', fontWeight: 700, color: '#fff', opacity: .8 }}>✕</button>
            </div>
            <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: '.2rem', lineHeight: 1.25 }}>{hydroSel.name}</strong>
            <span style={{ display: 'inline-block', marginTop: '.35rem', fontSize: '.6rem', fontWeight: 700, letterSpacing: '.06em', padding: '.15rem .45rem', borderRadius: 99, background: 'rgba(255,255,255,.2)' }}>
              {hydroKind(hydroSel.licenseType) === 'operation' ? '● OPERATIONAL' : `○ ${HYDRO_KIND_LABEL[hydroKind(hydroSel.licenseType)].toUpperCase()}`}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.45rem', marginTop: '.5rem' }}>
              <strong style={{ fontSize: '2.2rem', letterSpacing: '-.04em', lineHeight: 1 }}>{hydroSel.mw}</strong>
              <span style={{ fontSize: '.72rem', opacity: .85 }}>MW licensed</span>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,.22)', marginTop: '.6rem', position: 'relative' }}>
              <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, Math.max(4, (hydroSel.mw / 900) * 100))}%`, borderRadius: 99, background: 'linear-gradient(90deg, #67e8f9, #fff)' }} />
            </div>
            <p style={{ fontSize: '.6rem', margin: '.35rem 0 0', opacity: .7 }}>Scale vs the 900 MW class (Arun-3)</p>
          </div>
          <div style={{ padding: '.8rem 1rem .9rem', display: 'flex', flexDirection: 'column', gap: '.45rem', fontSize: '.72rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <MapPin size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> {hydroSel.district}{hydroSel.municipality ? ` · ${hydroSel.municipality}` : ''}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <Waves size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> {hydroSel.river} river
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <CalendarDays size={14} style={{ color: HYDRO_KIND_COLOR[hydroKind(hydroSel.licenseType)], flexShrink: 0 }} /> Licence {hydroSel.issueDate} · valid to {hydroSel.validity}
            </span>
            {hydroSel.promoter && (
              <span style={{ fontSize: '.66rem' }} className="text-tertiary">Promoter: {hydroSel.promoter}</span>
            )}
            <span style={{ fontSize: '.62rem' }} className="text-tertiary">
              {hydroSel.lat.toFixed(3)}°N, {hydroSel.lng.toFixed(3)}°E · Lic {hydroSel.licNo}
            </span>
          </div>
        </div>
      )}

      {riverSel && (() => {
        const lvl = riverLevel(riverSel)
        const cur = riverSel.waterLevel
        const dang = riverSel.dangerLevel
        const warn = riverSel.warningLevel
        const risk = populationAtRisk(riverSel)
        const area = stationArea(districts, riverSel)
        const pct = cur != null && dang != null && dang > 0 ? Math.min(100, Math.max(0, (cur / dang) * 100)) : null
        const warnPct = warn != null && dang != null && dang > 0 ? Math.min(100, (warn / dang) * 100) : null
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>RIVER STATION · BIPAD / HYDROLOGY</p>
                <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{riverSel.title}</strong>
                {area && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', marginTop: '.25rem', fontSize: '.66rem' }} className="text-secondary">
                    <MapPin size={12} /> {area}{riverSel.elevation != null ? ` · ${riverSel.elevation} m` : ''}
                  </span>
                )}
              </div>
              <button onClick={() => setRiverSel(null)} aria-label="Close station" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
              <strong style={{ fontSize: '2.1rem', letterSpacing: '-.04em', lineHeight: 1, color: RIVER_LEVEL_COLOR[lvl] }}>
                {cur != null ? cur.toFixed(2) : '-'}
              </strong>
              <span style={{ fontSize: '.7rem' }} className="text-secondary">m water level</span>
              <span style={{ marginLeft: 'auto', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.2rem .45rem', borderRadius: 99, color: '#fff', background: RIVER_LEVEL_COLOR[lvl] }}>
                {lvl === 'danger' ? 'Danger' : lvl === 'warn' ? 'Warning' : 'Normal'}
              </span>
            </div>
            {pct != null && (
              <div className="level-gauge" title={`Current ${cur} m · Warning ${warn ?? '-'} m · Danger ${dang} m`}>
                <span className="fill" style={{ width: `${pct}%`, background: RIVER_LEVEL_COLOR[lvl] }} />
                {warnPct != null && <span className="mark" style={{ left: `${warnPct}%` }} />}
                <span className="mark danger" style={{ left: '100%' }} />
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.4rem', marginTop: '.6rem' }}>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: '.54rem', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">Warning</span>
                <strong style={{ display: 'block', fontSize: '.74rem', marginTop: '.1rem' }}>{warn != null ? `${warn} m` : '-'}</strong>
              </div>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: '.54rem', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">Danger</span>
                <strong style={{ display: 'block', fontSize: '.74rem', marginTop: '.1rem', color: 'var(--danger)' }}>{dang != null ? `${dang} m` : '-'}</strong>
              </div>
              <div style={{ padding: '.5rem .55rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: '.54rem', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">Trend</span>
                <strong style={{ display: 'block', fontSize: '.74rem', marginTop: '.1rem' }}>{riverSel.steady ? riverSel.steady.toLowerCase() : '-'}</strong>
              </div>
            </div>
            <p style={{ margin: '.6rem 0 0', fontSize: '.68rem' }} className="text-secondary">
              <strong>{riverSel.status ?? 'No reading'}</strong>{riverSel.basin ? ` · ${riverSel.basin} basin` : ''}
            </p>
            {risk && (
              <p style={{ margin: '.35rem 0 0', fontSize: '.66rem' }} className="text-secondary">
                Downstream reach: <strong>{risk.people.toLocaleString()}</strong> people · {risk.households.toLocaleString()} households
              </p>
            )}
            {typeof riverSel.description === 'string' && riverSel.description.trim() !== '' && riverSel.description !== '0' && (
              <p style={{ margin: '.35rem 0 0', fontSize: '.64rem' }} className="text-tertiary">{riverSel.description}</p>
            )}
            <p style={{ margin: '.4rem 0 0', fontSize: '.62rem' }} className="text-tertiary">
              {riverSel.waterLevelOn ? `Reading ${nptShort(riverSel.waterLevelOn)} NPT · ` : ''}
              {typeof riverSel.dataSource === 'string' && riverSel.dataSource ? `${riverSel.dataSource} · ` : ''}
              <a href="https://bipadportal.gov.np" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>BIPAD →</a>
            </p>
          </div>
        )
      })()}

      {rainSel && (() => {
        const avgs = (Array.isArray(rainSel.averages) ? rainSel.averages : []) as RainInterval[]
        const at = (iv: number) => avgs.find(a => a.interval === iv)
        const seeded = avgs.filter(a => a.value != null)
        const peak = seeded.reduce<RainInterval | null>((m, a) => (m == null || (a.value ?? 0) > (m.value ?? 0) ? a : m), null)
        const head = at(24)?.value ?? peak?.value ?? null
        const headIv = at(24)?.value != null ? 24 : peak?.interval
        const tone = peak?.status?.danger ? '#dc2626' : peak?.status?.warning ? '#d97706' : '#0ea5e9'
        const anyDanger = avgs.some(a => a.status?.danger)
        const risk = populationAtRisk(rainSel)
        const area = stationArea(districts, rainSel)
        const locality = rainLocality(rainSel)
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>RAIN GAUGE · BIPAD / HYDROLOGY</p>
                <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{rainSel.title}{locality && locality.toLowerCase() !== rainSel.title.toLowerCase() ? ` · ${locality}` : ''}</strong>
                {area && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', marginTop: '.25rem', fontSize: '.66rem' }} className="text-secondary">
                    <MapPin size={12} /> {area}{rainSel.elevation != null ? ` · ${rainSel.elevation} m` : ''}
                  </span>
                )}
              </div>
              <button onClick={() => setRainSel(null)} aria-label="Close gauge" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
              <strong style={{ fontSize: '2.1rem', letterSpacing: '-.04em', lineHeight: 1, color: tone }}>
                {head != null ? head.toFixed(1) : '-'}
              </strong>
              <span style={{ fontSize: '.7rem' }} className="text-secondary">mm{headIv ? ` / ${headIv}h` : ''}</span>
              {anyDanger && (
                <span style={{ marginLeft: 'auto', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.2rem .45rem', borderRadius: 99, color: '#fff', background: '#dc2626' }}>Danger</span>
              )}
            </div>
            {seeded.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '.3rem', marginTop: '.6rem' }}>
                {[1, 3, 6, 12, 24].map(iv => {
                  const a = at(iv)
                  const danger = !!a?.status?.danger
                  return (
                    <div key={iv} style={{ padding: '.45rem .25rem', textAlign: 'center' }} className="bg-sunken rounded-[8px]">
                      <span style={{ fontSize: '.52rem', fontWeight: 700 }} className="text-tertiary">{iv}h</span>
                      <strong style={{ display: 'block', fontSize: '.72rem', marginTop: '.1rem', color: danger ? 'var(--danger)' : undefined }}>
                        {a?.value != null ? a.value.toFixed(1) : '-'}
                      </strong>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p style={{ margin: '.6rem 0 0', fontSize: '.68rem' }} className="text-tertiary">No rainfall recorded by this gauge yet.</p>
            )}
            <p style={{ margin: '.6rem 0 0', fontSize: '.68rem' }} className="text-secondary">
              <strong>{rainSel.status ?? 'No live reading'}</strong>{rainSel.basin ? ` · ${rainSel.basin} basin` : ''}
            </p>
            {risk && (
              <p style={{ margin: '.35rem 0 0', fontSize: '.66rem' }} className="text-secondary">
                Catchment reach: <strong>{risk.people.toLocaleString()}</strong> people · {risk.households.toLocaleString()} households
              </p>
            )}
            <p style={{ margin: '.4rem 0 0', fontSize: '.62rem' }} className="text-tertiary">
              {rainSel.measuredOn ? `Reading ${nptShort(rainSel.measuredOn)} NPT · ` : ''}
              {typeof rainSel.dataSource === 'string' && rainSel.dataSource ? `${rainSel.dataSource} · ` : ''}
              <a href="https://bipadportal.gov.np" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>BIPAD →</a>
            </p>
          </div>
        )
      })()}

      {quakeSel && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>TREMOR · USGS {quakeSel.time >= BS2083_START ? 'BS 2083' : 'ARCHIVE'}</p>
              <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{quakeSel.place.replace(/, Nepal$/, '')}</strong>
            </div>
            <button onClick={() => setQuakeSel(null)} aria-label="Close tremor" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '.5rem', marginTop: '.6rem' }}>
            <strong style={{ fontSize: '2.2rem', letterSpacing: '-.04em', lineHeight: 1, color: quakeSel.mag >= 4.5 ? 'var(--danger)' : 'var(--warning)' }}>
              M{quakeSel.mag.toFixed(1)}
            </strong>
            <span style={{ fontSize: '.7rem' }} className="text-secondary">magnitude</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem', marginTop: '.6rem' }}>
            <div style={{ padding: '.5rem .6rem' }} className="bg-sunken rounded-[8px]">
              <span style={{ fontSize: '.56rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">When</span>
              <strong style={{ display: 'block', fontSize: '.76rem', marginTop: '.1rem' }}>
                {timeAgoLong(quakeSel.time)}
                <span style={{ display: 'block', fontSize: '.62rem', color: 'var(--text-secondary)', fontWeight: 500, marginTop: '.16rem' }}>
                  {new Date(quakeSel.time).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kathmandu' })} NPT
                </span>
              </strong>
            </div>
            <div style={{ padding: '.5rem .6rem' }} className="bg-sunken rounded-[8px]">
              <span style={{ fontSize: '.56rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">Depth</span>
              <strong style={{ display: 'block', fontSize: '.76rem', marginTop: '.1rem' }}>{quakeSel.depthKm != null ? `${Math.round(quakeSel.depthKm)} km` : '-'}</strong>
            </div>
          </div>
          <p style={{ margin: '.55rem 0 0', fontSize: '.66rem' }} className="text-secondary">
            {quakeSel.coordinates[1].toFixed(3)}°N, {quakeSel.coordinates[0].toFixed(3)}°E ·{' '}
            <a href={quakeSel.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>USGS event page →</a>
          </p>
        </div>
      )}

      {muniSel && !stationSel && !hydroSel && !quakeSel && !riverSel && !rainSel && !parkSel && !roadSel && !highwaySel && !roadsOverview && (
        <div className="atlas-float atlas-station">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>
                {canonDistrictKey(district ?? '') === muniSel.district ? (district?.toUpperCase() ?? '') + ' · PALIKA' : 'PALIKA'}
              </p>
              <strong style={{ fontSize: '1.1rem', display: 'block', marginTop: '.15rem' }}>{muniSel.name} {muniSel.type}</strong>
              {palikaFact(muniSel.name) && (
                <p style={{ marginTop: '.1rem', fontSize: '.68rem', color: 'var(--text-tertiary)' }}>
                  Area: {palikaFact(muniSel.name)?.areaSqKm != null
                    ? `${palikaFact(muniSel.name)?.areaSqKm?.toLocaleString('en-US')} km²`
                    : ''}
                </p>
              )}
              <p className="muted" style={{ margin: '.1rem 0 0', fontSize: '.64rem' }}>
                {activeMunis.length} palikas in {district} · this one highlighted
              </p>
            </div>
            <button onClick={() => setMuniSel(null)} aria-label="Close palika" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
          </div>
          {(() => {
            const key = `palika:${district ?? ''}:${muniSel.name}`
            const open = censusOpenFor === key
            const c = districtId != null ? palikaCensus[districtId] : undefined
            const row = c ? palikaRow(c, muniSel) : null
            const dist = districtId != null ? profiles[districtId]?.population ?? 0 : 0
            const share = row && dist > 0 ? (row.population / dist) * 100 : null
            const femaleShare = row && row.population > 0 ? (row.female / row.population) * 100 : null
            const districtSlug = districtSlugOf(muniSel.district)
            const palikaSlug = palikaSlugOf(muniSel.district, muniSel.name)
            return (
              <>
                {districtId != null && (
                  <>
                    <button
                      onClick={() => setCensusOpenFor(open ? null : key)}
                      aria-expanded={open}
                      style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginTop: '.7rem', padding: '.45rem .1rem', border: 0, borderTop: '1px solid var(--border-light)', background: 'transparent', cursor: 'pointer', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}
                    >
                      <span>Census profile{row ? ` · ${row.censusYear}` : ''}</span>
                      <span>{open ? '▲' : '▼'}</span>
                    </button>
                    {open && (c === undefined
                      ? <p className="muted" style={{ fontSize: '.62rem', margin: '.2rem 0 0' }}>Loading palika census…</p>
                      : (!row
                        ? <p className="muted" style={{ fontSize: '.62rem', margin: '.2rem 0 0' }}>No census row matched this palika.</p>
                        : (
                          <div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem' }}>
                              {[
                                ['Population', row.population.toLocaleString('en-US'), '#2563eb'],
                                ['Households', row.households.toLocaleString('en-US'), '#0891b2'],
                                ['Literate · 5+', row.literacy != null ? `${row.literacy.toFixed(0)}%` : 'N/A', '#16a34a'],
                                ['Share of district', share != null ? `${share.toFixed(1)}%` : 'N/A', '#7c3aed'],
                              ].map(([label, val, c2]) => (
                                <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                                  <span style={{ fontSize: '.52rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                                  <strong style={{ display: 'block', fontSize: '.95rem', marginTop: '.05rem', color: c2 as string }}>{val}</strong>
                                </div>
                              ))}
                            </div>
                            {femaleShare != null && (
                              <div style={{ marginTop: '.6rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.55rem', fontWeight: 700 }} className="text-tertiary">
                                  <span>Male {row.male.toLocaleString('en-US')}</span>
                                  <span>Female {row.female.toLocaleString('en-US')}</span>
                                </div>
                                <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', marginTop: '.25rem' }}>
                                  <span style={{ width: `${100 - femaleShare}%`, background: '#2563eb' }} />
                                  <span style={{ width: `${femaleShare}%`, background: '#db2777' }} />
                                </div>
                              </div>
                            )}
                            <p className="muted" style={{ fontSize: '.58rem', margin: '.55rem 0 0' }}>
                              Census {row.censusYear} counts as filed for this palika (NDRRMA/BIPAD){share == null ? '' : ', with the share computed here from the district total'}.
                            </p>
                          </div>
                        )))}
                  </>
                )}
                {districtSlug && (
                  <Link
                    href={palikaSlug ? `/districts/${districtSlug}/${palikaSlug}` : `/districts/${districtSlug}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '.7rem', padding: '.5rem .7rem', borderRadius: 9, background: 'var(--accent-light)', color: 'var(--accent)', fontSize: '.72rem', fontWeight: 800, textDecoration: 'none' }}
                  >
                    Open {palikaSlug ? 'palika' : 'district'} page <span aria-hidden>→</span>
                  </Link>
                )}
              </>
            )
          })()}
        </div>
      )}

      {/* Park / Protected Area info panel */}
      {parkSel && !stationSel && !hydroSel && !quakeSel && !riverSel && !rainSel && (
        <div className="atlas-float atlas-station" style={{ overflow: 'hidden', padding: 0 }}>
          <div style={{ background: 'linear-gradient(135deg, #064e3b 0%, #065f46 50%, #0f766e 100%)', color: '#fff', padding: '.9rem 1rem 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <p className="eyebrow" style={{ margin: 0, color: 'rgba(255,255,255,.8)' }}>PROTECTED AREA · NEPAL</p>
              <button onClick={() => setParkSel(null)} aria-label="Close park" style={{ fontSize: '.8rem', fontWeight: 700, color: '#fff', opacity: .8 }}>✕</button>
            </div>
            <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: '.2rem', lineHeight: 1.25 }}>{parkSel.name}</strong>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: '.6rem', fontWeight: 700, letterSpacing: '.06em', padding: '.15rem .45rem', borderRadius: 99, background: 'rgba(255,255,255,.2)' }}>
              <TreePine size={10} /> {parkSel.type.toUpperCase()}
            </span>
          </div>
          <div style={{ padding: '.8rem 1rem .9rem', display: 'flex', flexDirection: 'column', gap: '.45rem', fontSize: '.72rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }} className="text-secondary">
              <MapPin size={14} style={{ color: '#0f766e', flexShrink: 0 }} />
              {parkSel.district.replace(/\b\w/g, c => c.toUpperCase())} District
            </span>
            <p style={{ margin: 0, fontSize: '.68rem' }} className="text-secondary">
              Nepal’s protected area network covers over 23% of its total land area, conserving ecosystems from sub-tropical plains to alpine zones.
            </p>
            <a href="https://dnpwc.gov.np" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', marginTop: '.3rem', fontSize: '.68rem', fontWeight: 700, color: '#0f766e' }}>DNPWC Nepal →</a>
          </div>
        </div>
      )}

      {/* Incident card: slim list row + full record + linked loss + ward/palika/district */}
      {incidentSel && layers.incidents && (() => {
        const i = incidentSel
        const hz = i.hazard != null ? hazards[i.hazard] : undefined
        const kind = hz?.title ?? hz?.titleEn ?? 'Incident'
        const t = incidentDate(i)
        const when = Number.isNaN(t) ? null : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' })
        const extra = incidentExtra?.id === i.id ? incidentExtra : null
        const det = extra?.detail
        const loss = extra?.loss
        const place = extra?.place
        const raw = i as unknown as Record<string, unknown>
        const source = (typeof det?.source === 'string' ? det.source : null) ?? (typeof raw.source === 'string' ? raw.source : typeof raw.dataSource === 'string' ? raw.dataSource : null)
        const coords = i.point ? `${i.point.coordinates[1].toFixed(3)}°N, ${i.point.coordinates[0].toFixed(3)}°E` : null
        const local = place
          ? [[place.municipality, place.municipalityType].filter(Boolean).join(' ') + (place.ward ? `-${place.ward}` : ''), place.district].filter(Boolean).join(', ')
          : ''
        const rows: [string, string][] = [
          ['Date', when ?? 'not given'],
          ['Location', local || coords || 'N/A'],
          ['Source', source ? source.replace(/_/g, ' ') : 'not given'],
          ['Verified', i.verified ? 'yes' : 'not verified'],
        ]
        const n = (v?: number | null) => typeof v === 'number' ? v.toLocaleString('en-US') : 'N/A'
        const impact: [string, string][] = loss ? [
          ['Deaths', n(loss.peopleDeathCount)],
          ['Missing', n(loss.peopleMissingCount)],
          ['Injured', n(loss.peopleInjuredCount)],
          ['Families', n(loss.familyAffectedCount)],
        ] : []
        const detailRows: [string, string][] = []
        if (loss) {
          if (loss.peopleAffectedCount) detailRows.push(['People affected', n(loss.peopleAffectedCount)])
          if (loss.familyRelocatedCount) detailRows.push(['Relocated', n(loss.familyRelocatedCount)])
          if (loss.familyEvacuatedCount) detailRows.push(['Evacuated', n(loss.familyEvacuatedCount)])
          if (loss.infrastructureDestroyedHouseCount) detailRows.push(['Houses destroyed', n(loss.infrastructureDestroyedHouseCount)])
          if (loss.infrastructureAffectedHouseCount) detailRows.push(['Houses damaged', n(loss.infrastructureAffectedHouseCount)])
          if (loss.livestockDestroyedCount) detailRows.push(['Livestock lost', n(loss.livestockDestroyedCount)])
          detailRows.push(['Estimated loss', typeof loss.estimatedLoss === 'number' ? formatNpr(loss.estimatedLoss) : 'not filed'])
        }
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>INCIDENT · BIPAD</p>
                <strong style={{ fontSize: '.9rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{i.title}</strong>
                {det?.titleNe && (
                  <p lang="ne" className="text-secondary" style={{ margin: '.15rem 0 0', fontSize: '.66rem', lineHeight: 1.45 }}>{det.titleNe}</p>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.15rem .45rem', borderRadius: 99, background: `${hz?.color ?? '#7c3aed'}1f`, color: hz?.color ?? '#7c3aed' }}>
                  <span style={{ display: 'inline-flex', lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: hazardPinSvg(i.hazard, hz?.color, 14) }} />
                  {kind}
                </span>
              </div>
              <button onClick={() => setIncidentSel(null)} aria-label="Close incident" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: '.28rem', fontSize: '.66rem' }}>
              {rows.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 62, flexShrink: 0 }} className="text-tertiary">{k}</span>
                  <span style={{ flex: 1 }}>{v}</span>
                </div>
              ))}
              {coords && local && (
                <div style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 62, flexShrink: 0 }} className="text-tertiary">Coords</span>
                  <span style={{ flex: 1 }}>{coords}</span>
                </div>
              )}
            </div>
            {impact.length > 0 && (
              <>
                <p className="eyebrow" style={{ margin: '.7rem 0 .3rem', fontSize: '.52rem' }}>LOSS · LINKED BIPAD RECORD</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                  {impact.map(([k, v]) => (
                    <div key={k} className="bg-sunken" style={{ borderRadius: 6, padding: '.35rem .2rem', textAlign: 'center' }}>
                      <strong style={{ display: 'block', fontSize: '.82rem', lineHeight: 1.2, color: k === 'Deaths' && Number(v.replace(/,/g, '')) > 0 ? '#b91c1c' : undefined }}>{v}</strong>
                      <span className="text-tertiary" style={{ display: 'block', fontSize: '.48rem', fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', marginTop: 1 }}>{k}</span>
                    </div>
                  ))}
                </div>
                {detailRows.length > 0 && (
                  <div style={{ marginTop: '.4rem', display: 'flex', flexDirection: 'column', gap: '.24rem', fontSize: '.64rem' }}>
                    {detailRows.map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                        <span style={{ width: 96, flexShrink: 0 }} className="text-tertiary">{k}</span>
                        <span style={{ flex: 1 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {extra?.loading && (
              <p className="muted" style={{ fontSize: '.58rem', margin: '.55rem 0 0' }}>Loading the linked BIPAD loss record…</p>
            )}
            {extra && !extra.loading && !loss && (
              <p className="muted" style={{ fontSize: '.58rem', margin: '.55rem 0 0' }}>
                No loss record is linked to this incident; casualties and damage may not have been filed yet.
              </p>
            )}
            {det?.cause && (
              <p style={{ margin: '.55rem 0 0', fontSize: '.64rem' }} className="text-secondary">
                <strong>Cause:</strong> {det.cause}
              </p>
            )}
            {det?.description && (
              <p style={{ margin: '.3rem 0 0', fontSize: '.64rem' }} className="text-secondary">
                <strong>Details:</strong> {det.description}
              </p>
            )}
            {det?.verificationMessage && (
              <p style={{ margin: '.3rem 0 0', fontSize: '.6rem' }} className="text-tertiary">
                <strong>Verification note:</strong> {det.verificationMessage}
              </p>
            )}
            <p className="muted" style={{ fontSize: '.56rem', margin: '.55rem 0 0' }}>
              Incident and loss figures are as filed on BIPAD (NDRRMA); zeros are filed zeros, not missing values. Relief payouts are a separate, sparse dataset.
            </p>
          </div>
        )
      })()}

      {/* Highway card: opened by clicking an NHxx label on the road layer */}
      {highwaySel && layers.roads && !roadSel && (() => {
        const hw = highwaySel.ref
        const key = roadRefKey(hw)
        const rows = key ? roadBlocks.filter(r => roadRefKey(r.roadRefno) === key) : []
        const active = rows.filter(roadBlocked)
        const closed = active.filter(roadClosed).length
        const partial = active.length - closed
        const names = new Map<string, number>()
        for (const r of active) if (r.title) names.set(r.title, (names.get(r.title) ?? 0) + 1)
        const name = highwaySel.name ?? [...names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (hw ? `Highway ${hw}` : 'Road')
        // Where it runs: the log's own route title ("Naubise-Mugling-Pokhara")
        // plus every district the log has ever filed this highway under.
        const routeNames = new Map<string, number>()
        for (const r of rows) if (r.title) routeNames.set(r.title, (routeNames.get(r.title) ?? 0) + 1)
        const routeTitle = [...routeNames.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
        const routeText = routeTitle ? routeTitle.replace(/\s*\([^)]*\)\s*$/, '').split('-').map(s => s.trim()).filter(Boolean).join(' → ') : null
        const hit = [...new Set(rows.map(r => r.district).filter((x): x is number => typeof x === 'number'))]
          .map(id => districts.find(d => d.id === id)?.name).filter((x): x is string => Boolean(x))
        const wikiKey = key || (highwaySel.name ?? '').toLowerCase()
        const wiki = hwWiki && hwWiki.key === wikiKey ? hwWiki : null
        const lengthText = !wiki ? '…' : wiki.loaded ? (wiki.data?.length ?? 'not published') : '…'
        const wikiExtract = wiki?.data?.extract ? wiki.data.extract.replace(/\s+/g, ' ').trim() : null
        const wikiBlurb = wikiExtract ? (wikiExtract.length > 420 ? `${wikiExtract.slice(0, wikiExtract.lastIndexOf(' ', 420))}…` : wikiExtract) : null
        const causes = new Map<string, number>()
        for (const r of active) if (r.closureReason) causes.set(r.closureReason, (causes.get(r.closureReason) ?? 0) + 1)
        const cause = [...causes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
        const starts = active.map(r => r.dateRoadblockStart ?? '').filter(s => /^\d{4}-\d{2}-\d{2}/.test(s) && Number(s.slice(0, 4)) < 2100).sort()
        const latest = roadWhen(starts[starts.length - 1])
        const list = [...active].sort((a, b) => (b.dateRoadblockStart ?? '').localeCompare(a.dateRoadblockStart ?? '')).slice(0, 5)
        return (
          <div className="atlas-float atlas-station">
            <button onClick={() => { setHighwaySel(null); setRoadsOverview(true) }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0, marginBottom: '.45rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '.62rem', fontWeight: 700, color: 'var(--accent)' }}>
              <ArrowLeft size={12} /> All highways
            </button>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>HIGHWAY{hw ? ` · ${hw}` : ''}</p>
                <strong style={{ fontSize: '.95rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{name}</strong>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.15rem .45rem', borderRadius: 99, background: `${closed ? '#dc2626' : partial ? '#f59e0b' : '#16a34a'}1f`, color: closed ? '#dc2626' : partial ? '#f59e0b' : '#16a34a' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 99, background: closed ? '#dc2626' : partial ? '#f59e0b' : '#16a34a' }} />
                  {active.length ? `${closed} closed · ${partial} partial` : 'no live blockage'}
                </span>
              </div>
              <button onClick={() => setHighwaySel(null)} aria-label="Close highway" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <div style={{ marginTop: '.55rem', display: 'flex', flexDirection: 'column', gap: '.28rem', fontSize: '.66rem' }}>
              {([
                ...(routeText ? [['Route', routeText] as [string, string]] : []),
                ['Length', lengthText],
                ['Live blocks', String(active.length)],
                ['Events in log', key ? `${rows.length} (last ~6 months)` : 'no log entry for this road'],
                ['Runs through', hit.length ? `${hit.slice(0, 4).join(', ')}${hit.length > 4 ? ` +${hit.length - 4}` : ''}` : 'not given'],
                ['Latest block', latest ?? 'not given'],
                ['Main cause', cause ?? 'not recorded'],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 84, flexShrink: 0 }} className="text-tertiary">{k}</span>
                  <span style={{ flex: 1 }}>{v}</span>
                </div>
              ))}
            </div>
            {wikiBlurb && wiki?.data && (
              <div style={{ marginTop: '.6rem', borderTop: '1px solid var(--border-light, #e7e5e4)', paddingTop: '.45rem' }}>
                <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: '.52rem' }}>HIGHWAY DETAILS · WIKIPEDIA</p>
                <p style={{ margin: 0, fontSize: '.63rem', lineHeight: 1.45 }} className="text-secondary">{wikiBlurb}</p>
                <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(wiki.data.title)}`} target="_blank" rel="noreferrer"
                  style={{ display: 'inline-block', marginTop: '.3rem', fontSize: '.6rem', fontWeight: 700, color: 'var(--accent)' }}>
                  Read more on Wikipedia ↗
                </a>
              </div>
            )}
            {list.length > 0 && (
              <div style={{ marginTop: '.6rem', borderTop: '1px solid var(--border-light, #e7e5e4)', paddingTop: '.45rem' }}>
                <p className="eyebrow" style={{ margin: '0 0 .3rem', fontSize: '.52rem' }}>BLOCKAGES ON THIS HIGHWAY</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {list.map(r => {
                    const st = ROAD_STATUS[r.status ?? ''] ?? ROAD_STATUS.CLOSED
                    return (
                      <button key={r.id} onClick={() => openRoadBlock(r)}
                        title={`Open ${r.location ?? r.title}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', textAlign: 'left', padding: '2px 0', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '.63rem', color: 'var(--text)' }}>
                        <span style={{ width: 6, height: 6, borderRadius: 99, background: st.color, flexShrink: 0 }} />
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.location ?? r.title}</span>
                        <span style={{ fontSize: '.55rem', color: st.color, fontWeight: 800, flexShrink: 0 }}>{st.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <p style={{ margin: '.55rem 0 0', fontSize: '.6rem', fontWeight: 700, color: '#b45309' }}>
              ━ {hw} alignment highlighted on the map
            </p>
            <p className="muted" style={{ fontSize: '.56rem', margin: '.35rem 0 0' }}>
              DoR blockage log via BIPAD; alignment from OpenStreetMap; length and highway details from Wikipedia where published. Blockage history covers roughly six months, so “live blocks” is a snapshot, not a road condition.
            </p>
          </div>
        )
      })()}

      {/* Road blockage card: Department of Roads log carried by BIPAD */}
      {roadSel && (() => {
        const r = roadSel
        const st = ROAD_STATUS[r.status ?? ''] ?? ROAD_STATUS.CLOSED
        const shut = roadClosed(r)
        const started = roadWhen(r.dateRoadblockStart)
        const ended = roadWhen(r.dateRoadblockEnd)
        const eta = roadWhen(r.dateRoadblockEndEstimated)
        const rows: [string, string][] = [
          ['Location', r.location ?? 'N/A'],
          ['Division', r.division ?? 'N/A'],
          ['Chainage', r.chainage ?? 'N/A'],
          ['Blocked since', started ?? 'date not given'],
          ['Reopen ETA', r.repairEta || eta || 'not given'],
        ]
        if (ended) rows.push(['Reopened (reported)', ended])
        if (r.actualRepairTime && !shut) rows.push(['Actual repair', r.actualRepairTime])
        if (r.contactPerson) rows.push(['Roads contact', r.contactPerson])
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'center', gap: '.9rem', marginBottom: '.45rem' }}>
              {highwaySel && (
                <button onClick={() => setRoadSel(null)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontSize: '.62rem', fontWeight: 700, color: 'var(--accent)' }}>
                  <ArrowLeft size={12} /> {r.roadRefno ?? 'Highway'} details
                </button>
              )}
              <button onClick={() => { setRoadSel(null); setHighwaySel(null); setRoadsOverview(true) }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontSize: '.62rem', fontWeight: 700, color: 'var(--accent)' }}>
                <ArrowLeft size={12} /> All highways
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>ROAD BLOCK · {r.roadRefno ?? 'NEPAL'}</p>
                <strong style={{ fontSize: '.95rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{r.title}</strong>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: '.35rem', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '.15rem .45rem', borderRadius: 99, background: `${st.color}1f`, color: st.color }}>
                  <span style={{ width: 6, height: 6, borderRadius: 99, background: st.color }} />
                  {st.label}
                </span>
              </div>
              <button onClick={() => setRoadSel(null)} aria-label="Close road block" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <p style={{ margin: '.55rem 0 0', fontSize: '.7rem', fontWeight: 600 }}>
              {r.closureReason ?? 'Cause not recorded'}
            </p>
            <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: '.28rem', fontSize: '.66rem' }}>
              {rows.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}>
                  <span style={{ width: 86, flexShrink: 0 }} className="text-tertiary">{k}</span>
                  <span style={{ flex: 1 }}>{v}</span>
                </div>
              ))}
            </div>
            {r.effortsBeingMade && (
              <p style={{ margin: '.55rem 0 0', fontSize: '.64rem' }} className="text-secondary">
                <strong>Efforts:</strong> {r.effortsBeingMade}
              </p>
            )}
            {r.remarks && r.remarks.toLowerCase() !== (r.division ?? '').toLowerCase() && (
              <p style={{ margin: '.3rem 0 0', fontSize: '.62rem' }} className="text-secondary">
                <strong>Remarks:</strong> {r.remarks}
              </p>
            )}
            {r.images && r.images.length > 0 && (
              <div style={{ marginTop: '.65rem', borderTop: '1px solid var(--border-light, #e7e5e4)', paddingTop: '.55rem' }}>
                <p className="eyebrow" style={{ margin: '0 0 .35rem', fontSize: '.52rem' }}>SITE PHOTOS · {r.images.length}</p>
                <div style={{ display: 'grid', gridTemplateColumns: r.images.length === 1 ? '1fr' : 'repeat(3, 1fr)', gap: 4 }}>
                  {r.images.map((u, i) => (
                    <button key={`${u}-${i}`} type="button"
                      onClick={() => setSitePhoto({ images: r.images!, index: i, title: r.title, sub: `${r.roadRefno ?? 'Road block'} · ${r.location ?? ''}` })}
                      title={`View site photo ${i + 1} of ${r.images!.length}`}
                      aria-label={`View site photo ${i + 1} of ${r.images!.length}`}
                      className="bg-sunken"
                      style={{ display: 'block', width: '100%', padding: 0, border: 'none', cursor: 'zoom-in', aspectRatio: r.images!.length === 1 ? '16 / 9' : '4 / 3', overflow: 'hidden', borderRadius: 6 }}>
                      <img src={u} alt={`${r.title} site photo ${i + 1}`} loading="lazy" referrerPolicy="no-referrer"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                  ))}
                </div>
                <button type="button"
                  onClick={() => setSitePhoto({ images: r.images!, index: 0, title: r.title, sub: `${r.roadRefno ?? 'Road block'} · ${r.location ?? ''}` })}
                  style={{ display: 'inline-block', marginTop: '.35rem', padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontSize: '.6rem', fontWeight: 700, color: 'var(--accent)' }}>
                  View {r.images.length} site photo{r.images.length === 1 ? '' : 's'}
                </button>
              </div>
            )}
            {r.roadRefno && (
              <p style={{ margin: '.55rem 0 0', fontSize: '.6rem', fontWeight: 700, color: st.color }}>
                ━ {r.roadRefno} alignment highlighted on the map
              </p>
            )}
            <p className="muted" style={{ fontSize: '.56rem', margin: '.55rem 0 0' }}>
              Department of Roads blockage log via BIPAD; road lines from OpenStreetMap. Only closed and partially open roads are mapped; {roadBlocks.length - counts.roadblocks} reopened events are left off.
            </p>
          </div>
        )
      })()}

      {/* All highways overview: every ref in the DoR log with its live block
          count. Reached from a highway or blockage card; a row opens that
          highway's card. */}
      {roadsOverview && layers.roads && !roadSel && !highwaySel && (() => {
        const groups = new Map<string, { ref: string; rows: BipadRoadBlock[] }>()
        for (const r of roadBlocks) {
          if (!r.roadRefno) continue
          const k = roadRefKey(r.roadRefno)
          const g = groups.get(k) ?? { ref: r.roadRefno, rows: [] }
          g.rows.push(r)
          groups.set(k, g)
        }
        const q = roadsOverviewQuery.trim().toLowerCase()
        const entries = [...groups.values()].map(g => {
          const titles = new Map<string, number>()
          for (const r of g.rows) if (r.title) titles.set(r.title, (titles.get(r.title) ?? 0) + 1)
          const title = [...titles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? g.ref
          const live = g.rows.filter(roadBlocked)
          return { ref: g.ref, title, live: live.length, closed: live.filter(roadClosed).length, photos: g.rows.filter(r => r.images?.length).length }
        }).filter(e => !q || e.ref.toLowerCase().includes(q) || e.title.toLowerCase().includes(q))
          .sort((a, b) => b.live - a.live || b.closed - a.closed || a.ref.localeCompare(b.ref))
        const totalLive = roadBlocks.filter(roadBlocked).length
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>ALL HIGHWAYS</p>
                <strong style={{ fontSize: '.95rem', display: 'block', marginTop: '.15rem', lineHeight: 1.3 }}>{groups.size} highways · {totalLive} live blocks</strong>
                <span className="muted" style={{ fontSize: '.58rem' }}>DoR log via BIPAD, last ~6 months. Pick one for its details and blockages.</span>
              </div>
              <button onClick={() => setRoadsOverview(false)} aria-label="Close all highways" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            <input value={roadsOverviewQuery} onChange={e => setRoadsOverviewQuery(e.target.value)} placeholder="Filter by code or name, e.g. NH17"
              aria-label="Filter highways"
              style={{ width: '100%', boxSizing: 'border-box', marginTop: '.55rem', padding: '.4rem .5rem', fontSize: '.68rem', fontWeight: 600, color: 'var(--text)', background: 'var(--bg-sunken, #f5f5f4)', border: '1px solid var(--border-light, #e7e5e4)', borderRadius: 8, outline: 'none' }} />
            <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '46vh', overflowY: 'auto', paddingRight: 2 }}>
              {!roadBlocks.length && <p className="muted" style={{ fontSize: '.66rem' }}>Loading blockage log…</p>}
              {roadBlocks.length > 0 && entries.length === 0 && <p className="muted" style={{ fontSize: '.66rem' }}>No highway matches “{roadsOverviewQuery}”.</p>}
              {entries.map(e => {
                const dot = e.closed ? '#dc2626' : e.live ? '#f59e0b' : '#16a34a'
                return (
                  <button key={e.ref} onClick={() => { setHighwaySel({ ref: e.ref }); setRoadsOverview(false) }}
                    title={`Open ${e.ref} details`}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', textAlign: 'left', padding: '4px 2px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '.63rem', color: 'var(--text)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: 99, background: dot, flexShrink: 0 }} />
                    <span style={{ fontWeight: 800, flexShrink: 0 }}>{e.ref}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} className="text-secondary">{e.title}</span>
                    <span style={{ fontSize: '.55rem', color: dot, fontWeight: 800, flexShrink: 0 }}>{e.live ? `${e.live} live${e.closed ? ` · ${e.closed} closed` : ''}` : 'clear'}</span>
                  </button>
                )
              })}
            </div>
            <p className="muted" style={{ fontSize: '.56rem', margin: '.45rem 0 0' }}>
              “Clear” means no live closure in the log right now, not a guarantee the road is open.
            </p>
          </div>
        )
      })()}

      {/* Site photo modal: DoR uploads for the picked blockage, big and browsable. */}
      {sitePhoto && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`Site photos for ${sitePhoto.title}`} onClick={() => setSitePhoto(null)}>
          <div className="gallery-lightbox-shell" onClick={event => event.stopPropagation()}>
            <header className="gallery-lightbox-header">
              <div>
                <span className="gallery-lightbox-kicker">SITE PHOTOS · {sitePhoto.sub}</span>
                <strong>{sitePhoto.title}</strong>
              </div>
              <div className="gallery-lightbox-controls">
                <span className="gallery-lightbox-count">{sitePhoto.index + 1} <span>/</span> {sitePhoto.images.length}</span>
                <button type="button" className="gallery-control" onClick={() => setSitePhoto(null)} aria-label="Close site photos"><X size={19} /></button>
              </div>
            </header>
            <div className="gallery-stage">
              <img src={sitePhoto.images[sitePhoto.index]} alt={`${sitePhoto.title} site photo ${sitePhoto.index + 1}`} referrerPolicy="no-referrer" />
              {sitePhoto.images.length > 1 && <>
                <button type="button" className="gallery-arrow previous" aria-label="Previous photo"
                  onClick={() => setSitePhoto(cur => cur ? { ...cur, index: (cur.index - 1 + cur.images.length) % cur.images.length } : cur)}><ChevronLeft size={22} /></button>
                <button type="button" className="gallery-arrow next" aria-label="Next photo"
                  onClick={() => setSitePhoto(cur => cur ? { ...cur, index: (cur.index + 1) % cur.images.length } : cur)}><ChevronRight size={22} /></button>
              </>}
            </div>
            <div className="gallery-photo-meta">
              <p>{sitePhoto.title}</p>
              <span>{sitePhoto.sub} · DoR site photo via BIPAD</span>
              <a href={sitePhoto.images[sitePhoto.index]} target="_blank" rel="noreferrer">Open original <Expand size={11} /></a>
            </div>
            {sitePhoto.images.length > 1 && <div className="gallery-filmstrip" aria-label="Choose a photo">
              {sitePhoto.images.map((u, i) => <button type="button" key={`${u}-${i}`} onClick={() => setSitePhoto(cur => cur ? { ...cur, index: i } : cur)} aria-label={`Show photo ${i + 1}`} aria-current={i === sitePhoto.index}>
                <img src={u} alt="" referrerPolicy="no-referrer" />
              </button>)}
            </div>}
            <footer className="gallery-lightbox-footer"><span>Use arrow keys to browse · Esc to close</span><span>{sitePhoto.index + 1} of {sitePhoto.images.length} photos</span></footer>
          </div>
        </div>
      )}

      {district && !districtQuiet && !muniSel && !stationSel && !hydroSel && !quakeSel && !riverSel && !rainSel && !roadSel && !highwaySel && !roadsOverview && (() => {
        const d = districts.find(x => x.name === district)
        if (!d) return null
        // Land area + census basics come from the bundled snapshot: they never
        // change between censuses, so the card shows them before any API call.
        const facts = districtFacts(d.name)
        const hq = localByName.get(normName(d.name))?.hq
        const inBox = d.bbox
        const nProj = projectPoints.filter(x => x.district === d.name).length
        const nHydro = inBox ? hydro.filter(h => h.lng >= inBox[0] && h.lng <= inBox[2] && h.lat >= inBox[1] && h.lat <= inBox[3]).length : 0
        const nQuake = inBox ? quakes.filter(q => q.coordinates[0] >= inBox[0] && q.coordinates[0] <= inBox[2] && q.coordinates[1] >= inBox[1] && q.coordinates[1] <= inBox[3]).length : 0
        const nInc = inBox ? incidents.filter(i => i.point && i.point.coordinates[0] >= inBox[0] && i.point.coordinates[0] <= inBox[2] && i.point.coordinates[1] >= inBox[1] && i.point.coordinates[1] <= inBox[3]).length : 0
        return (
          <div className="atlas-float atlas-station">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.5rem' }}>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{d.province.toUpperCase()} PROVINCE</p>
                <strong style={{ fontSize: '1.1rem', display: 'block', marginTop: '.15rem' }}>{d.name}</strong>
                <p className="muted" style={{ margin: '.1rem 0 0', fontSize: '.64rem' }}>
                  {hq ? `HQ ${hq} · ` : ''}{d.lat.toFixed(2)}°N, {d.lon.toFixed(2)}°E
                  {munisLoading
                    ? ' · loading palikas…'
                    : `${activeMunis.length > 0 ? ` · ${activeMunis.length} palikas` : ''}${activeParks.length > 0 ? ` · ${activeParks.length} protected` : ''}`}
                </p>
                {/* The facts that don't change between censuses: land area, people,
                    literacy — shown first, before anything that costs a call. */}
                {facts && (facts.areaSqKm != null || facts.literacy != null || facts.population != null) && (
                  <p style={{ display: 'flex', flexWrap: 'wrap', gap: '.55rem', margin: '.35rem 0 0', fontSize: '.72rem' }} className="text-secondary">
                    {facts.areaSqKm != null && (
                      <span title="Land area, OCHA COD boundary"><strong>{facts.areaSqKm.toLocaleString('en-US')}</strong> km²</span>
                    )}
                    {facts.population != null && (
                      <span title={`${facts.population.toLocaleString('en-US')} people${facts.censusYear ? `, Census ${facts.censusYear}` : ''}`}>
                        <strong>{formatNum(facts.population)}</strong> people
                      </span>
                    )}
                    {facts.literacy != null && (
                      <span title={`Literate share of the 5+ population${facts.censusYear ? `, Census ${facts.censusYear}` : ''}`}>
                        <strong>{facts.literacy.toFixed(0)}%</strong> literate
                      </span>
                    )}
                  </p>
                )}
              </div>
              <button onClick={() => { skipNextRegionFit.current = true; setDistrict(null); setDistrictQuiet(false) }} aria-label="Close district" style={{ fontSize: '.8rem', fontWeight: 700 }} className="text-tertiary">✕</button>
            </div>
            {/* Secondary stats — one compact line, only when there's something to
                show. These live on the layers, so they stay out of the way. */}
            {(nProj || nHydro || nQuake || nInc) && (
              <div style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem', padding: '.35rem .1rem', borderRadius: 9, background: 'var(--bg-sunken)' }}>
                {nProj && <div style={{ minWidth: 0 }} title={`Projects: ${nProj}`}><strong style={{ color: '#0d7c5f', fontSize: '.8rem' }}>{nProj}</strong><span style={{ display: 'block', marginTop: 1, fontSize: '.45rem', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">projects</span></div>}
                {nHydro && <div style={{ minWidth: 0 }} title={`Hydro plants: ${nHydro}`}><strong style={{ color: '#16a34a', fontSize: '.8rem' }}>{nHydro}</strong><span style={{ display: 'block', marginTop: 1, fontSize: '.45rem', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">hydro</span></div>}
                {nQuake && <div style={{ minWidth: 0 }} title={`Quakes: ${nQuake}`}><strong style={{ color: '#f59e0b', fontSize: '.8rem' }}>{nQuake}</strong><span style={{ display: 'block', marginTop: 1, fontSize: '.45rem', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">quakes</span></div>}
                {nInc && <div style={{ minWidth: 0 }} title={`Incidents: ${nInc}`}><strong style={{ color: '#7c3aed', fontSize: '.8rem' }}>{nInc}</strong><span style={{ display: 'block', marginTop: 1, fontSize: '.45rem', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">incidents</span></div>}
              </div>
            )}
            {(() => {
              const prof = districtId != null ? profiles[districtId] : undefined
              const risk = districtId != null ? quakeRisk[districtId] : undefined
              const key = `district:${d.name}`
              const open = censusOpenFor === key
              const peak = prof ? Math.max(1, ...prof.ageBands.map(b => Math.max(b.male, b.female))) : 1
              const vuln = districtId != null ? vulnProfiles[districtId] : undefined
              // Headline ratios read straight off the pyramid bands: who works,
              // who is minded, and the sex balance. No extra request.
              const ageLine = (() => {
                if (!prof || !prof.ageBands.length) return null
                const starts = prof.ageBands.map(b => parseInt(b.band, 10))
                const total = prof.ageBands.reduce((s, b) => s + b.male + b.female, 0)
                const inRange = (lo: number, hi: number) => prof.ageBands.reduce((s, b, i) => (starts[i] >= lo && starts[i] < hi ? s + b.male + b.female : s), 0)
                const child = inRange(0, 15)
                const working = inRange(15, 65)
                const elderly = inRange(65, 999)
                if (!total || !working) return null
                const pct = (n: number) => `${Math.round((n / total) * 100)}%`
                const sexRatio = prof.male > 0 ? Math.round((prof.female / prof.male) * 100) : null
                return `${sexRatio != null ? `Sex ratio ${sexRatio} women per 100 men · ` : ''}Working-age (15–64) ${pct(working)} · Children (0–14) ${pct(child)} · 65+ ${pct(elderly)} · Dependency ${Math.round(((child + elderly) / working) * 100)} per 100 working-age`
              })()
              // The toggle always shows; the profile fetch only fires once the
              // fold is opened (or the inspector), so a plain district click
              // spends no calls. "Loading…" appears only inside the open fold,
              // while that fetch is in flight — never on the plain card.
              return (
                <>
                  <button
                    onClick={() => setCensusOpenFor(open ? null : key)}
                    aria-expanded={open}
                    style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', marginTop: '.8rem', padding: '.45rem .1rem', border: 0, borderTop: '1px solid var(--border-light)', background: 'transparent', cursor: 'pointer', fontSize: '.58rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}
                  >
                    <span>Census profile{prof?.censusYear ? ` · ${prof.censusYear}` : ''}</span>
                    <span>{open ? '▲' : '▼'}</span>
                  </button>
                  {open && (prof === undefined
                    ? <p className="muted" style={{ fontSize: '.62rem', margin: '.35rem 0 0' }}>Loading district profile…</p>
                    : (prof == null && !risk
                      ? <p className="muted" style={{ fontSize: '.62rem', margin: '.35rem 0 0' }}>No NDRRMA profile matched this district.</p>
                      : (
                    <div style={{ marginTop: '.5rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem' }}>
                        {[
                          ['Households', prof ? prof.households.toLocaleString('en-US') : 'N/A', '#0891b2'],
                          ['Literate · 5+', prof?.literacy != null ? `${prof.literacy.toFixed(0)}%` : 'N/A', '#16a34a'],
                          ['Seismic risk', risk ? `${risk.riskScore.toFixed(1)} · #${risk.rank}` : 'N/A', '#dc2626'],
                        ].map(([label, val, c]) => (
                          <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                            <span style={{ fontSize: '.52rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                            <strong style={{ display: 'block', fontSize: '.95rem', marginTop: '.05rem', color: c as string }}>{val}</strong>
                          </div>
                        ))}
                      </div>
                      {prof && prof.ageBands.length > 0 && (
                        <div style={{ marginTop: '.6rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.55rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                            <span>‹ Male</span><span>Age band</span><span>Female ›</span>
                          </div>
                          <div style={{ marginTop: '.25rem', display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {prof.ageBands.map(b => (
                              <div key={b.band} style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontSize: '.55rem' }}>
                                <span style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                                  <span style={{ width: `${(b.male / peak) * 100}%`, height: 6, background: '#2563eb', borderRadius: '3px 0 0 3px', minWidth: b.male > 0 ? 1 : 0 }} />
                                </span>
                                <span className="text-tertiary" style={{ width: 34, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{b.band}</span>
                                <span style={{ flex: 1 }}>
                                  <span style={{ width: `${(b.female / peak) * 100}%`, height: 6, display: 'block', background: '#db2777', borderRadius: '0 3px 3px 0', minWidth: b.female > 0 ? 1 : 0 }} />
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {ageLine && (
                        <p className="muted" style={{ fontSize: '.6rem', margin: '.55rem 0 0', lineHeight: 1.5 }}>{ageLine}</p>
                      )}
                      {vuln === undefined && prof && (
                        <p className="muted" style={{ fontSize: '.62rem', margin: '.6rem 0 0' }}>Loading Census 2021 HDI and amenities…</p>
                      )}
                      {vuln && (
                        <div style={{ marginTop: '.7rem' }}>
                          <div style={{ fontSize: '.55rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                            More from Census {vuln.censusYear} · BIPAD
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem', marginTop: '.3rem' }}>
                            {[
                              ['HDI', vuln.hdi != null ? vuln.hdi.toFixed(3) : 'N/A', '#0d7c5f'],
                              ['Life expectancy', vuln.lifeExpectancy != null ? `${Math.round(vuln.lifeExpectancy)} yrs` : 'N/A', '#2563eb'],
                              ['Income per person', vuln.percapita != null ? formatNpr(Math.round(vuln.percapita)) : 'N/A', '#b45309'],
                              ['Internet households', vuln.internetPct != null ? `${Math.round(vuln.internetPct)}%` : 'N/A', '#0891b2'],
                              ['Tap water', vuln.tapWaterPct != null ? `${Math.round(vuln.tapWaterPct)}%` : 'N/A', '#0284c7'],
                              ['Flush toilet', vuln.flushToiletPct != null ? `${Math.round(vuln.flushToiletPct)}%` : 'N/A', '#059669'],
                            ].map(([label, val, c]) => (
                              <div key={label as string} style={{ padding: '.45rem .6rem' }} className="bg-sunken rounded-[8px]">
                                <span style={{ fontSize: '.52rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                                <strong style={{ display: 'block', fontSize: '.95rem', marginTop: '.05rem', color: c as string }}>{val}</strong>
                              </div>
                            ))}
                          </div>
                          <p className="muted" style={{ fontSize: '.58rem', margin: '.45rem 0 0' }}>
                            Population-weighted means of {vuln.units} palika rows, computed here. Income is per person per year.
                          </p>
                        </div>
                      )}
                      <p className="muted" style={{ fontSize: '.58rem', margin: '.55rem 0 0' }}>
                        {prof ? `${prof.units} palika rows summed here  ` : ''}
                        Seismic risk score is NDRRMA&apos;s own per-district ranking.
                      </p>
                    </div>
                      )))}
                </>
              )
            })()}
            {districtSlugOf(d.name) && (
              <Link
                href={`/districts/${districtSlugOf(d.name)}`}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '.7rem', padding: '.5rem .7rem', borderRadius: 9, background: 'var(--accent-light)', color: 'var(--accent)', fontSize: '.72rem', fontWeight: 800, textDecoration: 'none' }}
              >
                Open district page <span aria-hidden>→</span>
              </Link>
            )}
            <p className="muted" style={{ fontSize: '.62rem', margin: '.6rem 0 0' }}>Projects in scope are listed in the right panel.</p>
          </div>
        )
      })()}

      {/* Bottom-left: Legend + Scale Bar */}
      <div className="atlas-bottom-left">
        <div className="atlas-legend-dock">
          <div className="legend-header" onClick={() => setIsLegendExpanded(v => !v)}>
            <span style={{ fontSize: '.58rem', letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 800 }}>🗺 Map Legend</span>
            <span style={{ fontSize: '.62rem', color: 'var(--text-tertiary)' }}>{isLegendExpanded ? '▲' : '▼'}</span>
          </div>
          {isLegendExpanded && (
            <div className="legend-items">
              {([
                { key: 'projects', color: '#0d7c5f', label: 'Projects' },
                { key: 'hydro', color: '#16a34a', label: 'Hydropower' },
                { key: 'rain', color: '#0ea5e9', label: 'Rain 24 h' },
                { key: 'pm25', color: '#7e22ce', label: 'Air PM2.5' },
                { key: 'rivers', color: '#dc2626', label: 'River Level' },
                { key: 'quakes', color: '#f59e0b', label: 'Earthquake' },
                { key: 'quakesPast', color: '#b45309', label: 'Historic EQ' },
                { key: 'incidents', color: '#7c3aed', label: 'Incidents' },
                { key: 'weather', color: '#2563eb', label: 'Weather Stn' },
                { key: 'roads', color: '#b45309', label: 'Roads' },
                { key: 'parks', color: '#0f766e', label: 'Protected Areas' },
              ] as { key: keyof Layers; color: string; label: string }[]).map(({ key, color, label }, i) => (
                <button key={`${key}-${i}`} onClick={() => toggle(key)} className="atlas-legend-dot"
                  style={{ opacity: layers[key] ? 1 : 0.45, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: '.63rem' }}
                  title={`${label} - click to ${layers[key] ? 'hide' : 'show'}`}>
                  <span style={{ width: key === 'rain' || key === 'pm25' ? 22 : 8, height: 8, borderRadius: key === 'roads' ? 2 : key === 'rain' ? 99 : '50%', background: key === 'rain' ? RAIN_HEAT_GRADIENT : key === 'pm25' ? PM25_HEAT_GRADIENT : color, flexShrink: 0 }} />
                  {label}
                </button>
              ))}
              {layers.hydro && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1, paddingLeft: '1.05rem', width: '100%' }}>
                  {(['operation', 'generation', 'survey'] as const).map(k => (
                    <button key={k} onClick={() => toggleHydroKind(k)} className="atlas-legend-dot"
                      aria-pressed={hydroKinds.includes(k)}
                      style={{ opacity: hydroKinds.includes(k) ? 1 : 0.45, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: '.6rem', textAlign: 'left' }}
                      title={`${HYDRO_KIND_LABEL[k]} hydro, click to ${hydroKinds.includes(k) ? 'hide' : 'show'}`}>
                      <span style={{ width: 7, height: 7, borderRadius: 2, background: HYDRO_KIND_COLOR[k], flexShrink: 0 }} />
                      {HYDRO_KIND_LABEL[k]}
                    </button>
                  ))}
                </div>
              )}
              {layers.roads && (
                <span className="atlas-hq-legend-item" style={{ gap: 6 }} title="Department of Roads blockage events carried by BIPAD. Only closed and partially open roads are drawn; reopened events are left off.">
                  <span style={{ display: 'inline-flex', gap: 3 }}>
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: '#dc2626' }} />
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: '#f59e0b' }} />
                  </span>
                  {counts.roadClosed} closed · {counts.roadPartial} partial
                </span>
              )}
              {layers.roads && (
                <span className="atlas-hq-legend-item" style={{ fontSize: '.52rem', opacity: 0.65 }} title="Road geometry: OpenStreetMap via OpenFreeMap vector tiles">
                  Road lines © OpenStreetMap contributors · OpenFreeMap
                </span>
              )}
              {[
                { level: 'country', label: 'National capital' },
                { level: 'province', label: 'Province capital' },
                { level: 'district', label: 'District HQ locality' },
              ].map(({ level, label }) => (
                <span key={level} className="atlas-hq-legend-item">
                  <span className={`atlas-hq-legend-dot atlas-hq-${level}`} />{label}
                </span>
              ))}
            </div>
          )}
          {/* Scale bar — always visible at bottom of legend */}
          {(() => {
            const metersPerPx = 156543.03392 * Math.cos(centerCoord.lat * Math.PI / 180) / Math.pow(2, zoomLevel)
            // Largest nice value that fits ~110px, so the bar never balloons zoomed far out.
            const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000].reverse()
              .find(n => n <= 110 * metersPerPx) ?? 1
            const widthPx = Math.max(24, Math.round(nice / metersPerPx))
            const scaleLabel = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`
            // Active heat wash scale on the same row as the distance scale
            // bar, with true current lo/hi and a direction hint.
            const wash = dataMetric && dataRange
              ? { label: `${dataMetric.label}${dataFolder && dataFolder.years.length > 1 ? ` · FY ${dataMetricYear}` : ''}`, grad: DATA_GRADIENTS[dataMetric.polarity], lo: dataMetric.format(dataRange.lo), hi: dataMetric.format(dataRange.hi), hint: dataMetric.polarity === 'good' ? 'higher is better' : dataMetric.polarity === 'bad' ? 'lower is better' : '', title: 'Snapshot statistic shaded from the Data drawer' }
              : layers.rain && rainHeat.length
                ? { label: 'Rain 24 h', grad: RAIN_HEAT_GRADIENT, lo: '0 mm', hi: `${Math.max(...rainHeat.map(g => g.mm)).toFixed(1)} mm`, hint: '', title: 'Rain-gauge heat field: daily accumulation, gauges reading in the last 48 h. Grey tick means dry.' }
                : layers.pm25 && pm25Heat.length
                  ? { label: 'Air PM2.5', grad: PM25_HEAT_GRADIENT, lo: `${Math.min(...pm25Heat.map(p => p.v)).toFixed(0)} µg/m³`, hi: `${Math.max(...pm25Heat.map(p => p.v)).toFixed(0)} µg/m³`, hint: 'lower is better', title: 'CAMS model PM2.5 on its native ~0.4° grid. Regional picture only, valleys not resolved.' }
                  : null
            return (
              <div style={{ marginTop: '.5rem', paddingTop: '.45rem', borderTop: '1px solid var(--border-light)', display: 'flex', alignItems: 'flex-end', gap: '.8rem' }}>
                {wash && (
                  <div title={wash.title} style={{ flex: 1, minWidth: 0, display: 'grid', gap: 2 }}>
                    <span style={{ fontSize: '.58rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '.03em', lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {wash.label}{wash.hint ? <span className="text-tertiary" style={{ fontWeight: 600 }}> · {wash.hint}</span> : null}
                    </span>
                    <div style={{ width: '100%', height: 6, borderRadius: 99, background: wash.grad }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.55rem', color: 'var(--text-tertiary)', fontWeight: 700, lineHeight: 1 }}>
                      <span>{wash.lo}</span><span>{wash.hi}</span>
                    </div>
                  </div>
                )}
                <div style={{ display: 'grid', gap: 3, flexShrink: 0, marginLeft: wash ? undefined : 'auto' }}>
                  <span style={{ fontSize: '.58rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '.03em', lineHeight: 1 }}>{scaleLabel}</span>
                  <div
                    title={`Scale bar · ${scaleLabel}`}
                    style={{
                      width: widthPx,
                      height: 5,
                      border: '1px solid var(--text-tertiary)',
                      borderRadius: 2,
                      background: 'repeating-linear-gradient(90deg, var(--text) 0, var(--text) 25%, var(--bg-elevated) 25%, var(--bg-elevated) 50%)',
                    }}
                  />
                </div>
              </div>
            )
          })()}
        </div>
      </div>

      {/* Bottom Right Controls: Basemap Toggle + Zoom Stack + GPS */}
      <div className="atlas-bottom-controls">
        {/* Map title & coords badge */}
        <div className="atlas-title-badge">
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <strong style={{ fontSize: '.74rem', color: 'var(--text)', lineHeight: 1.2 }}>Nepal, plotted.</strong>
            <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#16a34a', flexShrink: 0 }} />
              {centerCoord.lat.toFixed(3)}°N · {centerCoord.lng.toFixed(3)}°E
            </span>
          </div>
        </div>

        {/* Basemap toggle + Zoom row */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          <div className="atlas-basemap-picker">
            <button className="atlas-basemap-trigger" type="button" onClick={() => setIsBasemapMenuOpen(open => !open)} aria-expanded={isBasemapMenuOpen} aria-haspopup="dialog" aria-label={`Basemap: ${BASEMAPS[basemap].name}`}>
              <BasemapPreview kind={basemap} className="atlas-basemap-trigger-preview" />
              <span className="atlas-basemap-trigger-copy"><span>Map style</span><strong>{BASEMAPS[basemap].name}</strong></span>
              <LayersIcon size={15} aria-hidden="true" />
            </button>
            {isBasemapMenuOpen && <div className="atlas-basemap-menu" role="dialog" aria-label="Choose map style">
              <div className="atlas-basemap-menu-heading"><span>Map style</span><button type="button" onClick={() => setIsBasemapMenuOpen(false)} aria-label="Close map style menu"><X size={15} /></button></div>
              <div className="atlas-basemap-options">{BASEMAP_KEYS.map(key => <button key={key} type="button" className={`atlas-basemap-option${basemap === key ? ' is-selected' : ''}`} aria-pressed={basemap === key} onClick={() => { setBasemap(key); if (key !== 'satellite') { setHistoryYear(null); setHistoryOpen(false) }; setIsBasemapMenuOpen(false) }}>
                <BasemapPreview kind={key} />
                <span>{BASEMAPS[key].name}</span>
                {basemap === key && <Check size={14} aria-hidden="true" />}
              </button>)}</div>
            </div>}
          </div>

          {/* Zoom stack + GPS button */}
          <div className="atlas-zoom-pill">
            <button onClick={() => { autoZoomPending.current = true; window.setTimeout(() => { autoZoomPending.current = false }, 1500); mapInstance?.zoomIn(); map3dRef.current?.zoomIn() }} className="atlas-zoom-btn" title="Zoom In (+)" aria-label="Zoom in"><Plus size={16} /></button>
            <div className="atlas-zoom-badge">Z{zoomLevel}</div>
            <button onClick={() => { autoZoomPending.current = true; window.setTimeout(() => { autoZoomPending.current = false }, 1500); mapInstance?.zoomOut(); map3dRef.current?.zoomOut() }} className="atlas-zoom-btn" title="Zoom Out (−)" aria-label="Zoom out"><Minus size={16} /></button>
            <button onClick={() => { selectProvince(null); mapInstance?.flyToBounds(NEPAL_BBOX, { padding: [40, 40], duration: 0.8 }); map3dRef.current?.fitBounds([[80.2, 26.2], [88.3, 30.4]], { padding: 40, duration: 800 }) }} className="atlas-zoom-btn" title="Reset view" aria-label="Fit Nepal" style={{ borderTop: '1px solid var(--border-light)' }}><RotateCcw size={14} /></button>
            <button
              onClick={locateMe}
              className={`atlas-zoom-btn${gpsPosition ? ' gps-active' : ''}`}
              title={gpsLoading ? 'Locating…' : gpsPosition ? 'Clear location' : 'Show my location'}
              aria-label="My location"
              style={{ borderTop: '1px solid var(--border-light)', color: gpsLoading ? '#d97706' : gpsPosition ? '#2563eb' : 'var(--text)' }}
            >
              {gpsLoading ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.9s linear infinite' }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
              ) : (
                <Navigation size={14} style={{ color: gpsPosition ? '#2563eb' : 'var(--text)' }} />
              )}
            </button>
          </div>

        </div>

        {/* GPS error snackbar */}
        {gpsError && (
          <div
            style={{
              background: 'rgba(220,38,38,.95)',
              color: '#fff',
              borderRadius: 10,
              padding: '.45rem .7rem',
              fontSize: '.64rem',
              fontWeight: 600,
              maxWidth: 230,
              lineHeight: 1.4,
              boxShadow: '0 4px 12px rgba(220,38,38,.3)',
              animation: 'inspectorIn .22s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <span style={{ flexShrink: 0 }}>📍</span>
              <span>{gpsError}</span>
              <button onClick={() => setGpsError(null)} style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', fontWeight: 800, marginLeft: 4, flexShrink: 0 }}>✕</button>
            </div>
          </div>
        )}

        {/* GPS active indicator */}
        {gpsPosition && !gpsError && (
          <div
            style={{
              background: 'rgba(37,99,235,.92)',
              backdropFilter: 'blur(10px)',
              color: '#fff',
              borderRadius: 10,
              padding: '.4rem .7rem',
              fontSize: '.62rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 3px 12px rgba(37,99,235,.35)',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', animation: 'gpsPulse 1.8s ease-out infinite' }} />
            <span>
              {gpsPosition.lat.toFixed(4)}°N, {gpsPosition.lng.toFixed(4)}°E
              <span style={{ opacity: .75, marginLeft: 4 }}>±{Math.round(gpsPosition.accuracy)}m</span>
            </span>
            <button onClick={() => { setGpsPosition(null); setGpsError(null) }} style={{ border: 'none', background: 'transparent', color: '#fff', cursor: 'pointer', opacity: .75, fontWeight: 700, marginLeft: 2, padding: 0 }}>✕</button>
          </div>
        )}
      </div>

      {/* Measure controls: side panel (right) while measuring */}
      {measureMode !== 'off' && (
        <div className="atlas-measure-panel" role="toolbar" aria-label="Measure tools">
          <div className="atlas-measure-panel-head">
            <span className="atlas-measure-panel-title"><Ruler size={14} /> Measure</span>
            <button type="button" onClick={stopMeasure} className="atlas-measure-panel-close" title="Stop measuring (Esc)" aria-label="Stop measuring"><X size={14} /></button>
          </div>
          <div className="atlas-measure-panel-modes">
            <button type="button" onClick={() => { if (measureMode !== 'distance') { setMeasureMode('distance'); setMeasureDone(false) } }} aria-pressed={measureMode === 'distance'} className={measureMode === 'distance' ? 'is-on' : ''}>Distance</button>
            <button type="button" onClick={() => { if (measureMode !== 'area') { setMeasureMode('area'); setMeasurePoints([]); setMeasureCursor(null); setMeasureDone(false) } }} aria-pressed={measureMode === 'area'} className={measureMode === 'area' ? 'is-on' : ''}>Area</button>
          </div>
          <div className="atlas-measure-panel-readout" aria-live="polite">
            {measureMode === 'distance'
              ? (measurePoints.length === 0 ? '0 m' : fmtDistance(measureDistance))
              : (measurePoints.length < 3 ? '0 m²' : fmtArea(measureArea))}
          </div>
          <div className="atlas-measure-panel-hint">
            {measureDone
              ? 'Finished. Undo to keep going, or Clear to start again.'
              : measureMode === 'distance'
                ? (measurePoints.length === 0 ? 'Click the map to set the first point.' : 'Click to add points. Double-click to finish.')
                : (measurePoints.length < 3 ? `Click ${3 - measurePoints.length} more point${3 - measurePoints.length === 1 ? '' : 's'} to close the shape.` : 'Tap the first point again to close, or double-click to finish.')}
          </div>
          <div className="atlas-measure-panel-actions">
            <button type="button" onClick={undoMeasurePoint} disabled={measurePoints.length === 0} className="atlas-measure-action" title="Undo last point (Ctrl+Z)"><Undo2 size={13} /> Undo</button>
            <button type="button" onClick={clearMeasure} disabled={measurePoints.length === 0} className="atlas-measure-action" title="Clear all points"><Eraser size={13} /> Clear</button>
            <button type="button" onClick={finishMeasure} disabled={measureMode === 'distance' ? measurePoints.length < 2 : measurePoints.length < 3} className="atlas-measure-action is-done" title="Finish (double-click also works)"><Check size={13} /> Done</button>
          </div>
        </div>
      )}

      {/* Satellite history timeline: opens quiet on live imagery, switches only
          when dragged. Dots exist only for years with fresh imagery here, and
          a spot with no dotted year at all shows no timeline. */}
      {basemap === 'satellite' && historyOpen && historyAvail?.length !== 0 && (
        <div className="atlas-history-bar" role="group" aria-label="Satellite image year">
          <span className="atlas-history-label"><Clock3 size={13} /> Satellite</span>
          <span className="atlas-history-end">{WAYBACK_YEARS[0]}</span>
          <div className="atlas-history-track">
            <input
              type="range"
              min={WAYBACK_YEARS[0]}
              max={WAYBACK_YEARS[WAYBACK_YEARS.length - 1]}
              step={1}
              value={historySliderYear}
              onChange={e => {
                historyTouchedRef.current = true
                const v = Number(e.target.value)
                if (historyAvail?.length) {
                  const nearest = historyAvail.reduce((best, y) => (Math.abs(y - v) < Math.abs(best - v) ? y : best), historyAvail[0])
                  setHistoryYear(nearest)
                } else setHistoryYear(v)
              }}
              aria-label="Imagery year"
            />
            <div className="atlas-history-dots" aria-hidden="true">
              {(historyAvail ?? []).map(year => {
                const p = ((year - WAYBACK_YEARS[0]) / (WAYBACK_YEARS[WAYBACK_YEARS.length - 1] - WAYBACK_YEARS[0])) * 100
                return <span key={year} className="atlas-history-dot" style={{ left: `${p}%` }} />
              })}
            </div>
          </div>
          <span className="atlas-history-end">{WAYBACK_YEARS[WAYBACK_YEARS.length - 1]}</span>
          <span className="atlas-history-yearwrap">
            <span className="atlas-history-year" aria-live="polite">{historySliderYear}</span>
            <span className="atlas-history-date">{historyYear == null ? 'live imagery' : WAYBACK_DATES[historyYear]}</span>
          </span>
          <button type="button" className="atlas-history-live" onClick={() => { setHistoryYear(null); historyTouchedRef.current = false }} title="Back to live satellite imagery">Live</button>
        </div>
      )}

      {/* Attribution bar */}
      <div className="atlas-attribution">
        {BASEMAPS[basemap].attribution} · Drishti v2 · BIPAD · DHM · USGS{mapMode === '3d' ? ' · Terrain: Mapzen / SRTM (USGS), AWS Open Data' : ''}{mapMode === '3d' && layers.roads ? ' · Roads: OpenFreeMap / OpenStreetMap' : ''}
      </div>

      {/* Slide-over Inspector Drawer for Hydro capacity & Projects List */}
      {isInspectorOpen && (
        <aside className="atlas-inspector">
          <div style={{ padding: '.9rem 1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>DATA</p>
              <strong style={{ fontSize: '1.05rem', display: 'block', marginTop: 2 }}>
                {district ? `${district} District` : province ? `${province} Province` : 'Nepal Overview'}
              </strong>
              <p style={{ margin: '2px 0 0', fontSize: '.64rem' }} className="text-secondary">
                {dataMetric ? `Shading: ${dataMetric.label}` : 'Census, police and wellbeing snapshots'}
              </p>
              {(() => {
                const href = district
                  ? (districtSlugOf(district) ? `/districts/${districtSlugOf(district)}` : null)
                  : province
                    ? (provinceSlugOf(province) ? `/provinces/${provinceSlugOf(province)}` : null)
                    : null
                if (!href) return null
                return (
                  <Link href={href} style={{ display: 'inline-block', marginTop: 4, fontSize: '.66rem', fontWeight: 800, color: 'var(--accent)' }}>
                    Open {district ? 'district' : 'province'} page →
                  </Link>
                )
              })()}
            </div>
            <button
              onClick={() => setIsInspectorOpen(false)}
              aria-label="Close inspector"
              style={{ fontSize: '.9rem', fontWeight: 700, border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-tertiary)', padding: 4 }}
            >
              ✕
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Data maps: shade every district by one snapshot statistic.
                Folders group datasets; a metric row toggles its wash. */}
            <div className="panel" style={{ padding: '.8rem', margin: 0 }}>
              <span style={{ fontSize: '.56rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                Data maps · shade the map
              </span>
              <div style={{ position: 'relative', marginTop: '.5rem' }}>
                <Search size={13} className="text-tertiary" style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input value={dataQuery} onChange={e => setDataQuery(e.target.value)} placeholder="Search datasets, e.g. literacy, suicide, HDI"
                  aria-label="Search datasets"
                  style={{ width: '100%', boxSizing: 'border-box', padding: '.42rem .6rem .42rem 1.7rem', fontSize: '.68rem', fontWeight: 600, color: 'var(--text)', background: 'var(--bg-sunken, #f5f5f4)', border: '1px solid var(--border-light, #e7e5e4)', borderRadius: 8, outline: 'none' }} />
              </div>
              <div style={{ marginTop: '.45rem', display: 'flex', flexDirection: 'column', gap: '.25rem' }}>
                {(() => {
                  const q = dataQuery.trim().toLowerCase()
                  const folders = DATA_FOLDERS.map(folder => ({
                    folder,
                    metrics: q ? folder.metrics.filter(m => `${m.label} ${m.unit} ${m.keywords ?? ''} ${folder.title} ${folder.years.join(' ')}`.toLowerCase().includes(q)) : folder.metrics,
                  })).filter(x => x.metrics.length > 0)
                  if (!folders.length) return <p className="muted" style={{ fontSize: '.66rem', margin: '.2rem 0' }}>No dataset matches “{dataQuery}”.</p>
                  const total = folders.reduce((n, x) => n + x.metrics.length, 0)
                  return (<>
                    {q && <p className="muted" style={{ fontSize: '.6rem', fontWeight: 700, margin: '.15rem 0 .1rem' }}>{total} dataset{total === 1 ? '' : 's'} found</p>}
                    {folders.map(({ folder, metrics }) => {
                    const open = q ? true : (dataFolderOpen[folder.id] ?? true)
                    return (
                    <div key={folder.id}>
                      <button type="button" onClick={() => setDataFolderOpen(cur => ({ ...cur, [folder.id]: !open }))}
                        aria-expanded={open}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: '.35rem .2rem', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                        {open ? <ChevronDown size={13} className="text-tertiary" /> : <ChevronRight size={13} className="text-tertiary" />}
                        <span style={{ fontSize: '.74rem', fontWeight: 800, color: 'var(--text)' }}>{folder.title}</span>
                        <span className="muted" style={{ fontSize: '.58rem', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folder.sub}</span>
                        <span style={{ fontSize: '.55rem', fontWeight: 800, padding: '1px 5px', borderRadius: 99, background: 'var(--bg-sunken)', color: 'var(--text-tertiary)', flexShrink: 0 }}>{folder.metrics.length}</span>
                      </button>
                      {open && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: '.9rem', paddingBottom: '.3rem', flexWrap: 'wrap' }}>
                          <span className="muted" style={{ fontSize: '.55rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Year</span>
                          {folder.years.map(y => {
                            const activeYear = yearForFolder(folder.id) === y
                            return (
                              <button key={y} type="button" onClick={() => setDataYearByFolder(cur => ({ ...cur, [folder.id]: y }))}
                                aria-pressed={activeYear}
                                title={folder.years.length > 1 ? `Show ${folder.title} data for ${y}` : `${folder.title} data year`}
                                style={{ fontSize: '.6rem', fontWeight: activeYear ? 800 : 600, padding: '2px 8px', borderRadius: 99, cursor: folder.years.length > 1 ? 'pointer' : 'default', border: activeYear ? '1px solid var(--accent)' : '1px solid var(--border-light)', background: activeYear ? 'var(--accent)' : 'transparent', color: activeYear ? '#fff' : 'var(--text-secondary)' }}>
                                {folder.id.startsWith('police') ? `FY ${y}` : y}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {open && folder.sourceHref && (
                        <a href={folder.sourceHref} target="_blank" rel="noreferrer" style={{ display: 'inline-block', margin: '0 0 .25rem 1rem', fontSize: '.56rem', color: 'var(--accent)' }}>
                          Source: {folder.sourceLabel ?? 'Open source ↗'}
                        </a>
                      )}
                      {open && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: '.9rem' }}>
                          {metrics.map(m => {
                            const active = dataMetricId === m.id
                            return (
                              <button key={m.id} type="button" onClick={() => { pickDataMetric(m.id); setIsInspectorOpen(false) }}
                                aria-pressed={active}
                                title={active ? `Turn off ${m.label}` : `Shade by ${m.label} (${yearForFolder(folder.id)})`}
                                style={{ display: 'flex', alignItems: 'center', gap: 7, width: '100%', padding: '.4rem .5rem', borderRadius: 8, border: active ? '1px solid var(--accent)' : '1px solid transparent', background: active ? 'var(--accent-light, rgba(13,124,95,.1))' : 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                                <span style={{ width: 9, height: 9, borderRadius: 99, flexShrink: 0, background: active ? 'var(--accent)' : 'transparent', border: active ? 'none' : '1.5px solid var(--text-tertiary)' }} />
                                <span style={{ flex: 1, fontSize: '.7rem', fontWeight: active ? 800 : 600, color: 'var(--text)' }}>{m.label}</span>
                                {m.level === 'province' && <span style={{ fontSize: '.52rem', fontWeight: 800, padding: '1px 5px', borderRadius: 99, background: 'var(--bg-sunken)', color: 'var(--text-tertiary)', flexShrink: 0 }}>province</span>}
                                <span className="muted" style={{ fontSize: '.58rem' }}>{m.unit}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                    )
                  })}
                  </>)
                })()}
              </div>
              {dataMetric && (
                <button type="button" onClick={() => { setDataMetricId(null); setYearMenuOpen(false) }}
                  style={{ marginTop: '.5rem', padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: '.62rem', fontWeight: 800, color: 'var(--accent)' }}>
                  Clear {dataMetric.label} map
                </button>
              )}
              <p className="muted" style={{ fontSize: '.58rem', margin: '.45rem 0 0' }}>
                Census and wellbeing shade districts; police datasets shade provinces where the source publishes province-level figures. Click a shaded area for its card.
              </p>
            </div>
            {district && (() => {
              const prof = districtId != null ? profiles[districtId] : undefined
              const risk = districtId != null ? quakeRisk[districtId] : undefined
              if (!prof && !risk) return null
              return (
                <div className="panel" style={{ padding: '.8rem', margin: 0 }}>
                  <span style={{ fontSize: '.56rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
                    District profile{prof ? ` · census ${prof.censusYear}` : ''}
                  </span>
                  <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
                    {[
                      ['Population', prof ? prof.population.toLocaleString('en-US') : 'N/A'],
                      ['Households', prof ? prof.households.toLocaleString('en-US') : 'N/A'],
                      ['Literate (5+)', prof?.literacy != null ? `${prof.literacy.toFixed(0)}%` : 'N/A'],
                      ['Seismic risk score', risk ? `${risk.riskScore.toFixed(1)} (national rank ${risk.rank})` : 'N/A'],
                    ].map(([label, val]) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'baseline', gap: '.4rem', fontSize: '.68rem' }}>
                        <span style={{ flex: 1 }} className="text-secondary">{label}</span>
                        <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{val}</strong>
                      </div>
                    ))}
                  </div>
                  {prof && (
                    <p className="muted" style={{ fontSize: '.58rem', margin: '.45rem 0 0' }}>
                      {prof.units} palika rows summed here, Census {prof.censusYear}, computed, not published. NDRRMA seismic ranking.
                    </p>
                  )}
                </div>
              )
            })()}
          </div>
        </aside>
      )}
    </>
  )
}
