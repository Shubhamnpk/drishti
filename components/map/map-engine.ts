import { DISTRICTS, LOCAL_UNITS, PROVINCES } from '@/lib/geo-constants'

/** Prefer WebGL2, with a deterministic opt-in for compatibility testing. */
export function chooseMapEngine(search: string, makeCanvas: () => HTMLCanvasElement): 'maplibre' | 'leaflet' {
  if (new URLSearchParams(search).get('engine') === 'leaflet') return 'leaflet'
  try {
    const gl = makeCanvas().getContext('webgl2')
    if (!gl) return 'leaflet'
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return 'maplibre'
  } catch {
    return 'leaflet'
  }
}

/** Resolve only canonical administrative targets, never inconsistent hierarchy parameters. */
export function resolveMapPlace(search: string) {
  const p = new URLSearchParams(search)
  const province = PROVINCES.find(item => item.name === p.get('province'))
  const district = DISTRICTS.find(item => item.name === p.get('district') && (!province || item.province === province.name))
  const palika = LOCAL_UNITS.find(item => item.name === p.get('palika') && item.district === district?.name && item.province === district?.province)
  return province || district ? { province: district?.province ?? province?.name ?? null, district: district?.name ?? null, palika: palika?.name ?? null } : null
}
