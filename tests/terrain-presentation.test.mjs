import { describe, expect, test } from 'bun:test'
import { chooseTerrainPresentation, TERRAIN_SKY, terrainHillshadePaint, terrainHillshadeVisible, terrainShouldBeActive, terrainImageryLod } from '../components/map/terrain-presentation'

describe('atlas terrain realism settings', () => {
  test('prioritizes native DEM and bounded visible tile budgets', () => {
    expect(chooseTerrainPresentation({memoryGiB:8, cores:8}).demMaxZoom).toBe(13)
    expect(chooseTerrainPresentation({memoryGiB:8, cores:8}).separateHillshade).toBeFalse()
    expect(chooseTerrainPresentation({cores:8}).demMaxZoom).toBe(13)
    expect(chooseTerrainPresentation({memoryGiB:8, cores:8}).imageryLod[1]).toBeGreaterThan(chooseTerrainPresentation({cores:8}).imageryLod[1])
    expect(chooseTerrainPresentation({cores:8}).pixelRatio).toBe(1.5)
    for (const device of [{memoryGiB:2, cores:8}, {memoryGiB:8, cores:4}, {memoryGiB:8,cores:8, saveData:true}, {memoryGiB:8,cores:8,connectionType:'3g'}]) {
      const p = chooseTerrainPresentation(device)
      expect(p.quality).toBe('economy')
      expect(p.demMaxZoom).toBe(13)
      expect(p.imageryLod[1]).toBeLessThan(4)
      expect(p.separateHillshade).toBeFalse()
      expect(p.pixelRatio).toBe(1.25)
      expect(p.cacheZoomLevels).toBe(4)
    }
  })
  test('only Terrain and Topo have lower pitched-view tile budgets', () => {
    const p=chooseTerrainPresentation({memoryGiB:8,cores:8})
    expect(terrainImageryLod(p,'terrain')[1]).toBe(1.5)
    expect(terrainImageryLod(p,'topo')[1]).toBe(1.75)
    expect(terrainImageryLod(p,'satellite')).toEqual(p.imageryLod)
    expect(terrainImageryLod(p,'osm')).toEqual(p.imageryLod)
  })
  test('keeps lighting fixed to geography, not camera; no double-shading topographic maps', () => {
    expect(terrainHillshadePaint('satellite')['hillshade-illumination-anchor']).toBe('map')
    expect(terrainHillshadePaint('satellite')['hillshade-exaggeration']).toBeLessThan(terrainHillshadePaint('osm')['hillshade-exaggeration'])
    expect(terrainHillshadeVisible('satellite',true)).toBeTrue()
    expect(terrainHillshadeVisible('satellite',false)).toBeFalse()
    expect(terrainHillshadeVisible('terrain',true)).toBeFalse()
    expect(terrainHillshadeVisible('topo',true)).toBeFalse()
    expect(TERRAIN_SKY['fog-ground-blend']).toBeGreaterThan(.5)
  })
  test('terrain does not oscillate when tilt crosses the threshold', () => {
    expect(terrainShouldBeActive(9,false)).toBeFalse()
    expect(terrainShouldBeActive(10,false)).toBeTrue()
    expect(terrainShouldBeActive(9,true)).toBeTrue()
    expect(terrainShouldBeActive(4,true)).toBeFalse()
  })
})
