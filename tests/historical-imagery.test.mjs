import { describe, expect, test } from 'bun:test'
import { LANDSAT_HISTORY_YEARS, LANDSAT_MAX_NATIVE_ZOOM, LANDSAT_TILE_SIZE, LANDSAT_HISTORY_ATTRIBUTION, LANDSAT_HISTORY_DESCRIPTION, historicalImageryTileUrl, historicalImageryTile, isLandsatHistoryYear } from '../components/map/historical-imagery'

const root='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/'

describe('historical NASA Landsat imagery',()=>{
  test('advertises only years with textured imagery verified at both Nepal sample cities',()=>{
    expect([...LANDSAT_HISTORY_YEARS]).toEqual([1988,1989,1990,1998,1999,2000])
    for(const year of [1983,1984,1985,1986,1991,1997,2001,2009,2013,2014,NaN]) {
      expect(isLandsatHistoryYear(year)).toBeFalse()
      expect(historicalImageryTileUrl(year)).toBeNull()
    }
    expect(LANDSAT_HISTORY_ATTRIBUTION).toContain('NASA GIBS')
    expect(LANDSAT_HISTORY_DESCRIPTION).toContain('composite')
    expect(LANDSAT_HISTORY_DESCRIPTION).toContain('30 m')
  })
  test('preserves NASA annual time identifiers and WMTS row before column',()=>{
    expect(historicalImageryTileUrl(1990)).toBe(root+'1990-12-01/GoogleMapsCompatible_Level12/{z}/{y}/{x}.jpeg')
    expect(historicalImageryTile(1988,12,3041,1728)).toBe(root+'1988-12-01/GoogleMapsCompatible_Level12/12/1728/3041.jpeg')
    expect(historicalImageryTile(2000,12,3018,1719)).toBe(root+'2000-12-01/GoogleMapsCompatible_Level12/12/1719/3018.jpeg')
  })
  test('native tile requests cannot exceed provider zoom or geographic grid',()=>{
    expect(LANDSAT_MAX_NATIVE_ZOOM).toBe(12)
    expect(LANDSAT_TILE_SIZE).toBe(256)
    for(const [z,x,y] of [[13,3041,1728],[12,4096,0],[12,0,4096],[12,-1,0],[12,0,-1],[12,1.5,2],[-1,0,0]]) expect(historicalImageryTile(1998,z,x,y)).toBeNull()
    expect(historicalImageryTile(1998,0,0,0)).toContain('/0/0/0.jpeg')
  })
})
