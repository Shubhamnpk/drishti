
import { describe, expect, test } from 'bun:test'
import { highwayRegister, highwayMetadata, highwayPresentation, highwayListTitle, matchesHighway, highwayMapHref } from '../lib/highway-register'
describe('DoR national highway identity register', () => {
  test('80 NH codes, unique, with distinct name or route and official source', () => {
    expect(highwayRegister).toHaveLength(80)
    expect(new Set(highwayRegister.map(h => h.ref)).size).toBe(80)
    for (const h of highwayRegister) {
      expect(Boolean(h.name || h.route)).toBe(true)
      expect(h.sourceUrl).toContain('dor.gov.np')
    }
  })
  test('NH17 uses verified name and keeps exact reported route', () => {
    const route = 'Naubise-Mugling-Pokhara (Prithvi Rajmarg)'
    const h = highwayPresentation('NH17',route)
    expect(h.title).toBe('Prithvi Highway')
    expect(h.route).toBe(route)
    expect(matchesHighway('Prithvi Rajmarg','NH17',route)).toBe(true)
    expect(matchesHighway('पृथ्वी राजमार्ग','NH17',route)).toBe(true)
    expect(highwayMapHref('NH-017')).toBe('/map?highway=NH17')
  })
  test('unknown proper names retain reported route and do not invent a corridor name', () => {
    const h = highwayPresentation('NH48','Tinpiple–Kholahar','Mapped Segment')
    expect(h.name).toBeNull()
    expect(h.title).toBe('Tinpiple–Kholahar')
    expect(h.route).toBe('Tinpiple–Kholahar')
    expect(matchesHighway('tinpiple','NH48','Tinpiple–Kholahar')).toBe(true)
  })
  test('compact list prefers verified proper name or full register route, not report subtitle', () => {
    expect(highwayListTitle('NH41', 'Hetauda-Naubise')).toBe('Tribhuvan Highway')
    expect(highwayListTitle('NH17', 'Naubise-Mugling-Pokhara')).toBe('Prithvi Highway')
    expect(highwayListTitle('NH48', 'Tinpiple–Kholahar')).toBe('Tansen-Ridi-Korla')
    expect(highwayPresentation('NH48', 'Tinpiple–Kholahar').route).toBe('Tinpiple–Kholahar')
    expect(matchesHighway('Tinpiple', 'NH48', 'Tinpiple–Kholahar')).toBe(true)
    expect(highwayMetadata('NH64').name).toBe('Jayaprithvi Highway')
    expect(highwayMetadata('NH66').name).toBe('Mahakali Highway')
  })
  test('legacy H codes remain distinct; code filtering exact', () => {
    expect(highwayMetadata('H17')).toBeUndefined()
    expect(highwayMapHref('H17')).toBeNull()
    expect(matchesHighway('NH01','NH10')).toBe(false)
    expect(matchesHighway('NH1','NH01')).toBe(true)
    expect(matchesHighway('NH-017','NH17')).toBe(true)
  })
})

import { mappedHighwayLengthM } from '../lib/prebuilt-highways'
describe('mapped highway estimate', () => {
  test('uses mapped segments without bridging gaps or double counting reverse segments', () => {
    const g = {type:'MultiLineString',coordinates:[[[85,27],[85.01,27]],[[85.01,27],[85,27]],[[86,28],[86.01,28]]]}
    const m = mappedHighwayLengthM({geometry:g})
    expect(m).toBeGreaterThan(1900)
    expect(m).toBeLessThan(2100)
  })
  test('no valid route geometry does not invent a length', () => {
    expect(mappedHighwayLengthM({geometry:{type:'MultiLineString',coordinates:[[[85,27],[85,27]],[[0,99],[1,99]]]}})).toBeNull()
  })
})
