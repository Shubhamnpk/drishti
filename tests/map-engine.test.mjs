import { describe, expect, test } from 'bun:test'
import { chooseMapEngine, resolveMapPlace } from '../components/map/map-engine'
describe('atlas renderer compatibility', () => {
  test('manual compatibility mode avoids probing WebGL', () => {
    expect(chooseMapEngine('?engine=leaflet', () => { throw new Error('no probe') })).toBe('leaflet')
  })
  test('missing WebGL2 uses Leaflet', () => {
    expect(chooseMapEngine('', () => ({ getContext: () => null }))).toBe('leaflet')
    expect(chooseMapEngine('', () => { throw new Error('GPU blocked') })).toBe('leaflet')
  })
  test('available WebGL2 keeps MapLibre and releases the probe context', () => {
    let released = false
    const canvas = { getContext: type => type === 'webgl2' ? { getExtension: () => ({ loseContext: () => { released = true } }) } : null }
    expect(chooseMapEngine('', () => canvas)).toBe('maplibre')
    expect(released).toBe(true)
  })
  test('Thakre same canonical target on either renderer', () => {
    const expected = { province: 'Bagmati', district: 'Dhading', palika: 'Thakre' }
    expect(resolveMapPlace('?province=Bagmati&district=Dhading&palika=Thakre')).toEqual(expected)
    expect(resolveMapPlace('?engine=leaflet&province=Bagmati&district=Dhading&palika=Thakre')).toEqual(expected)
  })
  test('Dhankuta district and city are distinct', () => {
    expect(resolveMapPlace('?district=Dhankuta')).toEqual({ province: 'Koshi', district: 'Dhankuta', palika: null })
    expect(resolveMapPlace('?province=Koshi&district=Dhankuta&palika=Dhankuta')).toEqual({ province: 'Koshi', district: 'Dhankuta', palika: 'Dhankuta' })
  })
  test('rejects invalid hierarchy and ignores unrecognized targets', () => {
    expect(resolveMapPlace('?province=Bagmati&district=Dhankuta&palika=Thakre')).toEqual({ province: 'Bagmati', district: null, palika: null })
    expect(resolveMapPlace('?province=Invalid&district=Invalid')).toBe(null)
  })
})
