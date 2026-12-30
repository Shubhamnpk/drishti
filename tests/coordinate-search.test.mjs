import { describe, expect, test } from 'bun:test'
import { coordinateMapHref, isCoordinateQuery, parseCoordinateQuery } from '../lib/coordinate-search'

describe('coordinate queries', () => {
  test('decimal pairs, optional punctuation and signs', () => {
    for (const q of ['27.7172, 85.3240','27.7172 85.3240','(27.7172,85.3240)','map of 27.7172,85.3240','GPS coordinates: 27.7172 85.3240']) {
      expect(parseCoordinateQuery(q)).toEqual({ lat: 27.7172, lng: 85.324 })
      expect(isCoordinateQuery(q)).toBe(true)
    }
    expect(parseCoordinateQuery('-27.7172, −85.3240')).toEqual({ lat: -27.7172, lng: -85.324 })
    expect(parseCoordinateQuery('27, 85')).toEqual({ lat: 27, lng: 85 })
    expect(parseCoordinateQuery('coordinates 27 85')).toEqual({ lat: 27, lng: 85 })
  })
  test('compass directions and labelled axes are explicit and safe', () => {
    expect(parseCoordinateQuery('27.7172° N, 85.3240° E')).toEqual({ lat: 27.7172, lng: 85.324 })
    expect(parseCoordinateQuery('27.7172 S, 85.3240 W')).toEqual({ lat: -27.7172, lng: -85.324 })
    expect(parseCoordinateQuery('85.3240E 27.7172N')).toEqual({ lat: 27.7172, lng: 85.324 })
    expect(parseCoordinateQuery('longitude: 85.324 latitude: 27.7172')).toEqual({ lat: 27.7172, lng: 85.324 })
  })
  test('reject overflow and conflicting or malformed inputs without swapping axes', () => {
    for (const q of ['91,85','27,181','85.0512,0','100,20','-27N,85E','27N,85N','27,85,1','27,N/A','27.5.4,85.0','27N,85W+']) {
      expect(parseCoordinateQuery(q)).toBeNull()
      expect(isCoordinateQuery(q)).toBe(true)
    }
    expect(parseCoordinateQuery('85.0511,-180')).toEqual({ lat: 85.0511, lng: -180 })
  })
  test('normal text and unlabelled integer space pairs are not coordinates', () => {
    for (const q of ['Thakre','map of Dhankuta','NABIL','2024 2025','27 85','Kathmandu population 2021']) {
      expect(parseCoordinateQuery(q)).toBeNull()
      expect(isCoordinateQuery(q)).toBe(false)
    }
  })
  test('Nepali digits and explicit Nepali axes preserve the exact same point', () => {
    for (const query of [
      '२७.७१७२, ८५.३२४०',
      'निर्देशाङ्क २७.७१७२ ८५.३२४०',
      'अक्षांश: २७.७१७२, देशान्तर: ८५.३२४०',
      'देशान्तर: ८५.३२४० अक्षांश: २७.७१७२',
      '२७.७१७२ उत्तर, ८५.३२४० पूर्व',
    ]) {
      const point = parseCoordinateQuery(query)
      expect(point).toEqual({ lat: 27.7172, lng: 85.324 })
      expect(isCoordinateQuery(query)).toBe(true)
      expect(coordinateMapHref(point)).toBe('/map?lat=27.7172&lng=85.324&zoom=17&point=1')
    }
    expect(parseCoordinateQuery('−२७.७१७२, -८५.३२४०')).toEqual({ lat: -27.7172, lng: -85.324 })
    expect(parseCoordinateQuery('९१, ८५')).toBeNull()
    expect(isCoordinateQuery('९१, ८५')).toBe(true)
    expect(isCoordinateQuery('२०२४ २०२५')).toBe(false)
  })
  test('deep link points to the requested coordinate with coordinate-card flag', () => {
    expect(coordinateMapHref({ lat: -27.7172, lng: 85.324 })).toBe('/map?lat=-27.7172&lng=85.324&zoom=17&point=1')
  })
})
