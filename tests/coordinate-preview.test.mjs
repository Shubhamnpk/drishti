import { describe, expect, test } from 'bun:test'
import { planCoordinatePreview, PREVIEW_WIDTH, PREVIEW_HEIGHT, PREVIEW_ZOOM } from '../components/map/coordinate-preview'

describe('exact coordinate satellite preview', () => {
  test('tiles fully cover the framed coordinate with the center at the precise Mercator pixel', () => {
    const lat = 27.7013378, lng = 85.3015532
    const tiles = planCoordinatePreview(lat, lng)
    const world = 256 * 2 ** PREVIEW_ZOOM
    const worldX = (lng + 180) / 360 * world
    const worldY = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * world
    const middle = tiles.find(t => t.x === Math.floor(worldX / 256) && t.y === Math.floor(worldY / 256))
    expect(middle).toBeDefined()
    expect(middle.left + worldX % 256).toBeCloseTo(PREVIEW_WIDTH / 2, 8)
    expect(middle.top + worldY % 256).toBeCloseTo(PREVIEW_HEIGHT / 2, 8)
    expect(tiles.length).toBeLessThanOrEqual(6)
    expect(Math.min(...tiles.map(t => t.left))).toBeLessThanOrEqual(0)
    expect(Math.max(...tiles.map(t => t.left + 256))).toBeGreaterThanOrEqual(PREVIEW_WIDTH)
    expect(Math.min(...tiles.map(t => t.top))).toBeLessThanOrEqual(0)
    expect(Math.max(...tiles.map(t => t.top + 256))).toBeGreaterThanOrEqual(PREVIEW_HEIGHT)
  })

  test('wraps imagery across the antimeridian and declines unrenderable coordinates', () => {
    const tiles = planCoordinatePreview(0, 179.99999)
    expect(tiles.some(t => t.x === 0)).toBe(true)
    expect(tiles.some(t => t.x === 2 ** PREVIEW_ZOOM - 1)).toBe(true)
    expect(planCoordinatePreview(90, 0)).toEqual([])
    expect(planCoordinatePreview(0, 181)).toEqual([])
    expect(planCoordinatePreview(NaN, 0)).toEqual([])
  })
})
