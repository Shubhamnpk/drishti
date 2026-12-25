'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import districtFacts from '@/lib/district-facts.json'
import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'

type Position = [number, number, ...number[]]
type ProvinceGeometry =
  | { type: 'Polygon'; coordinates: Position[][] }
  | { type: 'MultiPolygon'; coordinates: Position[][][] }
type ProvinceBoundary = { slug: string; geometry: ProvinceGeometry }
type BoundaryCollection = { features?: { geometry?: ProvinceGeometry | null }[] }

const VIEW_WIDTH = 640
const VIEW_HEIGHT = 360
const MAP_PADDING = 28
const longitudeScale = Math.cos(28 * Math.PI / 180)
const populationFormat = new Intl.NumberFormat('en-IN')

const populationByDistrict = new Map(districtFacts.map(district => [district.name, district.population]))

const provinceStats = PROVINCES.map(province => {
  const districts = DISTRICTS.filter(district => district.province === province.name)
  const districtPopulations = districts.map(district => populationByDistrict.get(district.name))
  const population = districtPopulations.every((value): value is number => typeof value === 'number')
    ? districtPopulations.reduce((total, value) => total + value, 0)
    : null

  return {
    ...province,
    districtCount: districts.length,
    localUnitCount: LOCAL_UNITS.filter(unit => unit.province === province.name).length,
    population,
  }
})

function ringsFor(geometry: ProvinceGeometry): Position[][] {
  return geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
}

function createMap(boundaries: ProvinceBoundary[]) {
  const allPositions = boundaries.flatMap(boundary => ringsFor(boundary.geometry).flat())
  if (!allPositions.length) return null

  const projectedPositions = allPositions.map(([longitude, latitude]) => [longitude * longitudeScale, latitude] as const)
  const minX = Math.min(...projectedPositions.map(([x]) => x))
  const maxX = Math.max(...projectedPositions.map(([x]) => x))
  const minY = Math.min(...projectedPositions.map(([, y]) => y))
  const maxY = Math.max(...projectedPositions.map(([, y]) => y))
  const width = maxX - minX
  const height = maxY - minY
  const scale = Math.min(
    (VIEW_WIDTH - MAP_PADDING * 2) / width,
    (VIEW_HEIGHT - MAP_PADDING * 2) / height,
  )
  const offsetX = (VIEW_WIDTH - width * scale) / 2
  const offsetY = (VIEW_HEIGHT - height * scale) / 2
  const project = ([longitude, latitude]: Position): [number, number] => [
    offsetX + (longitude * longitudeScale - minX) * scale,
    offsetY + (maxY - latitude) * scale,
  ]

  const paths = boundaries.map(boundary => ({
    slug: boundary.slug,
    d: ringsFor(boundary.geometry).map(ring => {
      const points = ring.map(position => project(position))
      return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ' Z'
    }).join(' '),
  }))

  return { paths }
}

export function HomeProvinceMap() {
  const [boundaries, setBoundaries] = useState<ProvinceBoundary[]>([])
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false

    Promise.all(PROVINCES.map(async province => {
      const response = await fetch(`/geo/provinces/${province.slug}.geojson`)
      if (!response.ok) throw new Error(`Could not load ${province.name} boundaries`)

      const collection = await response.json() as BoundaryCollection
      const geometry = collection.features?.[0]?.geometry
      if (!geometry) throw new Error(`Missing ${province.name} boundary geometry`)

      return { slug: province.slug, geometry }
    }))
      .then(result => {
        if (!cancelled) setBoundaries(result)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const map = useMemo(() => createMap(boundaries), [boundaries])

  return (
    <div className="home-map-sheet home-province-sheet">
      <div className="home-map-caption home-province-caption">
        <div>
          <span>NEPAL · PROVINCE MAP</span>
          <strong>{PROVINCES.length} provinces <i /> {DISTRICTS.length} districts <i /> {LOCAL_UNITS.length} local units</strong>
        </div>
        <small><span className="home-province-live-dot" /> SELECT A PROVINCE</small>
      </div>

      <div className="home-province-map-stage">
        {loadError ? (
          <div className="home-province-map-message">
            <p>Province boundaries are unavailable right now.</p>
            <Link href="/places">Open the places map <ArrowUpRight size={13} /></Link>
          </div>
        ) : map ? (
          <svg
            className="home-province-map"
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            role="group"
            aria-label="Interactive map of Nepal's seven provinces"
          >
            {map.paths.map(({ slug, d }) => {
              const province = provinceStats.find(item => item.slug === slug)
              if (!province) return null
              const population = province.population == null
                ? 'Population unavailable'
                : `Population ${populationFormat.format(province.population)} (2021 census)`
              const description = `${province.name} Province: ${population}, ${province.districtCount} districts, ${province.localUnitCount} local units. Open province profile.`

              return (
                <Link
                  key={slug}
                  href={`/provinces/${slug}`}
                  className="home-province-region"
                  aria-label={description}
                  title={description}
                >
                  <path d={d} className="home-province-shape" fillRule="evenodd" />
                  <title>{province.name} Province</title>
                </Link>
              )
            })}
          </svg>
        ) : (
          <div className="home-province-map-loading" aria-label="Loading province boundaries">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>
    </div>
  )
}
