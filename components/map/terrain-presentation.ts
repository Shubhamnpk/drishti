import type { HillshadeLayerSpecification, SkySpecification } from 'maplibre-gl'

export const TERRAIN_SOURCE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
export type TerrainBasemap = 'osm' | 'terrain' | 'topo' | 'satellite' | 'nepal'
type TerrainDevice = { memoryGiB?: number; cores?: number; saveData?: boolean; connectionType?: string }
type TerrainPresentation = {
  quality: 'economy' | 'balanced' | 'enhanced'
  demMaxZoom: 13
  imageryLod: [number, number]
  demLod: [number, number]
  separateHillshade: boolean
  pixelRatio: number
  cacheZoomLevels: number
}

/** Cap network/detail costs on low-memory devices and data-saving connections.
 * Prioritize the visible viewport over interpolated DEM detail. */
export function chooseTerrainPresentation(device: TerrainDevice): TerrainPresentation {
  const slow = /(^|-)2g$|^3g$/i.test(device.connectionType ?? '')
  if (device.saveData || slow || (device.memoryGiB != null && device.memoryGiB <= 4) || (device.cores != null && device.cores <= 4)) {
    return { quality: 'economy', demMaxZoom: 13, imageryLod: [6, 2], demLod: [6, 1.7], separateHillshade: false, pixelRatio: 1.25, cacheZoomLevels: 4 }
  }
  if ((device.memoryGiB ?? 0) >= 8 && (device.cores ?? 0) >= 6) {
    return { quality: 'enhanced', demMaxZoom: 13, imageryLod: [7, 3], demLod: [7, 2.2], separateHillshade: false, pixelRatio: 1.75, cacheZoomLevels: 8 }
  }
  return { quality: 'balanced', demMaxZoom: 13, imageryLod: [7, 2.5], demLod: [7, 2], separateHillshade: false, pixelRatio: 1.5, cacheZoomLevels: 6 }
}

/** Limit distant tilted-view raster tile demand only for slow cartographic
 * providers. Near-level detail and native zoom ceilings remain available. */
export function terrainImageryLod(presentation: TerrainPresentation, basemap: TerrainBasemap): [number, number] {
  if (basemap === 'terrain') return [presentation.imageryLod[0], Math.min(presentation.imageryLod[1], 1.5)]
  if (basemap === 'topo') return [presentation.imageryLod[0], Math.min(presentation.imageryLod[1], 1.75)]
  return presentation.imageryLod
}

export function readTerrainDevice(): TerrainDevice {
  if (typeof navigator === 'undefined') return {}
  const browser = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } }
  return { memoryGiB: browser.deviceMemory, cores: browser.hardwareConcurrency || undefined, saveData: browser.connection?.saveData, connectionType: browser.connection?.effectiveType }
}

/** Haze starts toward the far horizon, leaving the foreground untinted.
 * Fade globe atmosphere on close approaches rather than bleaching the hills. */
export const TERRAIN_SKY: SkySpecification = {
  'sky-color': '#8cb8db',
  'sky-horizon-blend': 0.48,
  'horizon-color': '#e5eaf0',
  'horizon-fog-blend': 0.7,
  'fog-color': '#d6dee6',
  'fog-ground-blend': 0.62,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.95, 8, 0.8, 12, 0.15, 15, 0],
}

/** Real satellite imagery already contains sunlight; only modest supplemental
 * relief is needed. Map-fixed illumination prevents shadows rotating while
 * orbiting. Topographic imagery already has its own baked hillshade. */
export function terrainHillshadePaint(basemap: TerrainBasemap): NonNullable<HillshadeLayerSpecification['paint']> {
  return {
    'hillshade-method': 'standard',
    'hillshade-exaggeration': basemap === 'satellite' ? 0.14 : 0.24,
    'hillshade-shadow-color': '#20242a',
    'hillshade-highlight-color': '#f2f1ed',
    'hillshade-accent-color': '#33363b',
    'hillshade-illumination-direction': 315,
    'hillshade-illumination-anchor': 'map',
  }
}

export function terrainHillshadeVisible(basemap: TerrainBasemap, terrainActive: boolean) {
  return terrainActive && basemap !== 'terrain' && basemap !== 'topo'
}

/** Hysteresis avoids rebuilding the terrain repeatedly at the tilt boundary. */
export function terrainShouldBeActive(pitch: number, terrainActive: boolean) {
  return terrainActive ? pitch >= 5 : pitch >= 10
}
