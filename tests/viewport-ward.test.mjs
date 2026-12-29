import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { shiftCollection } from '../lib/district-geo'
import { pointInGeometry, resolveViewportWard, WARD_VIEWPORT_MIN_ZOOM } from '../lib/viewport-geography'

const polygon = (west, east) => ({ type: 'Polygon', coordinates: [[[west, 27], [east, 27], [east, 28], [west, 28], [west, 27]]] })
const shard = { district: 'dhading', features: [
  { properties: { palika: 'thakre', ward: 3 }, geometry: polygon(85, 85.1) },
  { properties: { palika: 'thakre', ward: 4 }, geometry: polygon(85.1, 85.2) },
  { properties: { palika: 'other', ward: 3 }, geometry: polygon(85.2, 85.3) },
] }
describe('camera-driven ward breadcrumb', () => {
  test('panning changes the ward without a click', () => {
    expect(resolveViewportWard(shard, 'dhading', 'thakre', 85.05, 27.5, 15)).toBe(3)
    expect(resolveViewportWard(shard, 'dhading', 'thakre', 85.15, 27.5, 15)).toBe(4)
  })
  test('zooming out, leaving the palika, or crossing districts clears stale ward', () => {
    expect(resolveViewportWard(shard, 'dhading', 'thakre', 85.05, 27.5, WARD_VIEWPORT_MIN_ZOOM - 0.1)).toBeNull()
    expect(resolveViewportWard(shard, 'dhading', 'thakre', 85.25, 27.5, 15)).toBeNull()
    expect(resolveViewportWard(shard, 'kathmandu', 'thakre', 85.05, 27.5, 15)).toBeNull()
    expect(resolveViewportWard(null, 'dhading', 'thakre', 85.05, 27.5, 15)).toBeNull()
  })
  test('uses real shifted Thakre ward geometry', () => {
    const real = { district: 'dhading', features: shiftCollection(JSON.parse(readFileSync('public/geo/wards/dhading.geojson','utf8'))).features }
    for (const number of [3, 4]) {
      const target = real.features.find(f => f.properties.palika === 'thakre' && Number(f.properties.ward) === number)
      expect(target).toBeDefined()
      const ring = target.geometry.type === 'MultiPolygon' ? target.geometry.coordinates[0][0] : target.geometry.coordinates[0]
      const xs = ring.map(p => p[0]), ys = ring.map(p => p[1])
      let inside
      for (let i=1; i<30 && !inside; i++) for (let j=1; j<30 && !inside; j++) {
        const lng = Math.min(...xs) + (Math.max(...xs)-Math.min(...xs))*i/30
        const lat = Math.min(...ys) + (Math.max(...ys)-Math.min(...ys))*j/30
        if (pointInGeometry(lng, lat, target.geometry)) inside = [lng, lat]
      }
      expect(inside).toBeDefined()
      expect(resolveViewportWard(real,'dhading','thakre',...inside,15)).toBe(number)
    }
  })
})
