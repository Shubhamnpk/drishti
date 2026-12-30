import { describe, expect, test } from 'bun:test'
import { PROVINCES, DISTRICTS, LOCAL_UNITS } from '../lib/geo-constants.ts'
import { provinceNameNe, districtNameNe, palikaNameNe } from '../lib/place-names-ne.ts'

describe('localized place names derived from the installed canonical name index', () => {
  test('all existing slugs have a source Nepali display name, without changing routes', () => {
    expect(PROVINCES.every(p => /[\u0900-\u097F]/.test(provinceNameNe(p.slug) ?? ''))).toBe(true)
    expect(DISTRICTS.every(d => /[\u0900-\u097F]/.test(districtNameNe(d.slug) ?? ''))).toBe(true)
    expect(LOCAL_UNITS).toHaveLength(753)
    expect(LOCAL_UNITS.every(u => /[\u0900-\u097F]/.test(palikaNameNe(u.district,u.slug) ?? ''))).toBe(true)
  })
  test('accepts existing names and canonical slug with scoped palikas and correct Manang source labels', () => {
    expect(districtNameNe('Dhankuta')).toBe('धनकुटा')
    expect(districtNameNe('dhankuta')).toBe('धनकुटा')
    expect(provinceNameNe('Koshi')).toBe('कोशी')
    expect(palikaNameNe('Dhading','Thakre')).toBe('थाक्रे')
    expect(palikaNameNe('Manang','Nason')).toBe('नासोँ')
    expect(palikaNameNe('Manang','Ngisyang')).toBe('नेस्याङ')
    expect(palikaNameNe('Dhankuta','not-a-palika')).toBeUndefined()
  })
})
