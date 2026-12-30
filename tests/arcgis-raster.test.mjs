import { describe, expect, test } from 'bun:test'
import { ARCGIS_NATIVE_MAX_ZOOM, arcgisRasterTemplate, createArcgisRasterLoader, parseArcgisRasterTile, rasterAncestor } from '../lib/arcgis-raster'

const topo = 'drishti-raster://topo/19/389332/221307'
const image = () => new Response(new Blob(['tile'], { type: 'image/jpeg' }), { status: 200 })
const availability = (url, present) => {
  const [, z, top, left, width, height] = /\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\?f=json$/.exec(url).map(Number)
  return Response.json({ valid: true, data: Array(width * height).fill(present(z) ? 1 : 0), location: { top, left, width, height } })
}

describe('resilient ArcGIS raster tiles', () => {
  test('keeps the camera overzoom independent of the provider native ceiling, rejects bad tile coordinates', () => {
    expect(ARCGIS_NATIVE_MAX_ZOOM).toBe(19)
    expect(arcgisRasterTemplate('satellite', 5844)).toBe('drishti-raster://wayback-5844/{z}/{x}/{y}')
    expect(() => parseArcgisRasterTile('drishti-raster://topo/20/0/0')).toThrow()
    expect(() => parseArcgisRasterTile('drishti-raster://topo/19/524288/0')).toThrow()
  })
  test('uses the native tile unchanged when coverage says it exists', async () => {
    const requests = []
    const load = createArcgisRasterLoader(async url => {
      requests.push(url)
      return url.includes('/tilemap/') ? availability(url, () => true) : image()
    })
    const result = await load(topo, new AbortController().signal)
    expect(result.nativeZoom).toBe(19)
    expect(result.crop).toEqual({ x: 0, y: 0, size: 1 })
    expect(requests.filter(x => x.includes('/tile/')).length).toBe(1)
    expect(requests.at(-1)).toContain('/tile/19/221307/389332?blankTile=false')
  })
  test('skips missing z19 and z18 topo tiles, crops z17 parent precisely', async () => {
    const requests = []
    const load = createArcgisRasterLoader(async url => {
      requests.push(url)
      return url.includes('/tilemap/') ? availability(url, z => z === 17) : image()
    })
    const result = await load(topo, new AbortController().signal)
    expect(result.nativeZoom).toBe(17)
    expect(result.crop).toEqual({ x: 0, y: .75, size: .25 })
    expect(requests.filter(x => x.includes('/tile/')).length).toBe(1)
    expect(requests.at(-1)).toContain('/tile/17/55326/97333?blankTile=false')
    expect(rasterAncestor(parseArcgisRasterTile(topo), 17).tile).toEqual({provider:'topo',z:17,x:97333,y:55326})
  })
  test('404 after a stale or unavailable coverage response uses the same archive release', async () => {
    const requests = []
    const load = createArcgisRasterLoader(async url => {
      requests.push(url)
      if (url.includes('/tilemap/')) return new Response('{}', { status: 500 })
      return url.includes('/5844/19/') ? new Response('', {status:404}) : image()
    })
    const result = await load('drishti-raster://wayback-5844/19/389332/221307', new AbortController().signal)
    expect(result.nativeZoom).toBe(18)
    expect(requests.filter(x => x.includes('/tile/')).every(x => x.includes('/5844/'))).toBe(true)
  })
  test('shares one parent download for concurrent children; aborting one does not cancel the other', async () => {
    let downloads = 0, release, start
    const started = new Promise(resolve => { start=resolve })
    const finished = new Promise(resolve => { release=resolve })
    const load = createArcgisRasterLoader(async url => {
      if(url.includes('/tilemap/')) return availability(url,z=>z===17)
      downloads++; start(); await finished; return image()
    })
    const canceled = new AbortController()
    const a = load(topo, canceled.signal)
    const b = load('drishti-raster://topo/19/389333/221307',new AbortController().signal)
    const rejection = a.then(() => null, error => error)
    await started; await new Promise(resolve => setTimeout(resolve, 0))
    canceled.abort(); release()
    expect((await rejection)?.message).toBe('Tile request cancelled')
    expect((await b).nativeZoom).toBe(17)
    expect(downloads).toBe(1)
  })
  test('3D satellite imagery bypasses coverage metadata and still crops missing tiles', async () => {
    const requests=[]
    const load=createArcgisRasterLoader(async url => {
      requests.push(url)
      if(url.includes('/tilemap/')) throw new Error('unexpected metadata request')
      return url.includes('/tile/19/') || url.includes('/tile/18/') ? new Response('', {status:404}) : image()
    })
    const result=await load(topo.replace('/topo/','/satellite/'),new AbortController().signal,true)
    expect(result.nativeZoom).toBe(17)
    expect(result.crop).toEqual({x:0,y:.75,size:.25})
    expect(requests.length).toBe(3)
    expect(requests.every(url=>url.includes('/tile/'))).toBeTrue()
  })
  test('3D Topo learns confirmed missing blocks without waiting for metadata', async () => {
    const requests=[]
    let release
    const metadataGate=new Promise(resolve=>{release=resolve})
    const load=createArcgisRasterLoader(async url => {
      requests.push(url)
      if(url.includes('/tilemap/')) { await metadataGate; return availability(url,()=>false) }
      return url.includes('/tile/19/') || url.includes('/tile/18/') ? new Response('',{status:404}) : image()
    })
    const first=await load(topo,new AbortController().signal,true)
    expect(first.nativeZoom).toBe(17)
    expect(requests.filter(url=>url.includes('/tilemap/')).length).toBe(2)
    release(); await new Promise(resolve=>setTimeout(resolve,0))
    const count=requests.length
    const other=await load('drishti-raster://topo/19/389333/221307',new AbortController().signal,true)
    expect(other.nativeZoom).toBe(17)
    expect(other.crop).toEqual({x:.25,y:.75,size:.25})
    expect(requests.length).toBe(count)
  })
  test('bounds fallback attempts for outages', async () => {
    const requests = []
    const load = createArcgisRasterLoader(async url => {
      requests.push(url)
      return url.includes('/tilemap/') ? availability(url, () => false) : new Response('', {status:404})
    })
    await expect(load(topo, new AbortController().signal)).rejects.toThrow('No available basemap')
    expect(requests.some(url => url.includes('/tile/14/'))).toBe(true)
    expect(requests.some(url => url.includes('/tile/13/'))).toBe(false)
  })
})
