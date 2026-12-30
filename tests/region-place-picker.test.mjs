import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { RegionPlacePicker, initialRegionPickerBranch, wardsForPicker } from '../components/map/region-place-picker'
const noop = () => {}
const current = { province: null, district: null, palika: null, ward: null }
const markup = loc => renderToStaticMarkup(createElement(RegionPlacePicker, { current: { ...current, ...loc }, onProvince: noop, onDistrict: noop, onPalika: noop, onWard: noop, onReset: noop, onClose: noop }))

describe('progressive administrative place picker', () => {
  test('country view exposes only provinces and overview', () => {
    const html = markup({})
    expect(html).toContain('All Nepal (Overview)')
    expect(html).toContain('Koshi Province')
    expect(html).not.toContain('Dhankuta')
  })
  test('province view contains only its districts', () => {
    const html = markup({ province: 'Koshi' })
    expect(html).toContain('Dhankuta')
    expect(html).toContain('Back to provinces')
    expect(html).not.toContain('Kathmandu')
    expect(html).not.toContain('Pakhribas')
  })
  test('district view contains only its palikas', () => {
    const html = markup({ province: 'Koshi', district: 'Dhankuta' })
    expect(html).toContain('Pakhribas')
    expect(html).toContain('Rural municipality')
    expect(html).toContain('Back to districts')
    expect(html).not.toContain('Dharan')
    expect(html).not.toContain('Ward 1')
  })
  test('canonicalises district aliases and retains the viewport palika', () => {
    const branch = initialRegionPickerBranch({ province: 'Bagmati', district: 'Chitwan', palika: 'Bharatpur', ward: 1 })
    expect(branch.district?.slug).toBe('chitawan')
    expect(branch.palika?.slug).toBe('bharatpur')
    expect(initialRegionPickerBranch({ province: 'Koshi', district: 'Dhankuta', palika: 'Dharan', ward: 1 }).palika).toBeNull()
  })
  test('uses only actual mapped wards of the selected palika', () => {
    const real = JSON.parse(readFileSync('public/geo/wards/dhankuta.geojson', 'utf8')).features
    expect(wardsForPicker(real, 'dhankuta')).toEqual([1,2,3,4,5,6,7,8,9,10])
    expect(wardsForPicker(real, 'pakhribas')).toEqual([1,2,3,4,5,6,7,8,9,10])
    expect(wardsForPicker(real, 'not-a-palika')).toEqual([])
    const html = markup({ province: 'Koshi', district: 'Dhankuta', palika: 'Dhankuta', ward: 5 })
    expect(html).toContain('Loading ward boundaries...')
    expect(html).toContain('Back to palikas')
    expect(html).not.toContain('Pakhribas')
  })
})
