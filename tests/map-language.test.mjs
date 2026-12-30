import { describe, expect, test } from 'bun:test'
import { mapLabel } from '../components/map/map-language'
import { MAP_MESSAGES } from '../components/map/map-messages'
import { localizeDigits, translate } from '../lib/i18n'
import { provinceNameNe, districtNameNe, palikaNameNe } from '../lib/place-names-ne'

describe('Nepali atlas display labels', () => {
  test('preserves default English and translates core controls', () => {
    expect(mapLabel('Layers', 'en')).toBe('Layers')
    expect(mapLabel('Layers', 'ne')).toBe('तहहरू')
    expect(mapLabel('Your map collection', 'ne')).toBe('तपाईंको नक्सा सङ्ग्रह')
    expect(mapLabel('GeoJSON line', 'ne')).toBe('GeoJSON रेखा')
    expect(mapLabel('Literacy rate · Female', 'ne')).toBe('साक्षरता दर · महिला')
    expect(mapLabel('Literacy rate · Female', 'en')).toBe('Literacy rate · Female')
  })
  test('unknown official payload names and exact coordinates remain unmodified', () => {
    expect(mapLabel('BIPAD / USGS source record', 'ne')).toBe('BIPAD / USGS source record')
    expect(mapLabel('27.717200, 85.324000', 'ne')).toBe('27.717200, 85.324000')
    expect(mapLabel('NH17', 'ne')).toBe('NH17')
  })
  test('shared geographic name index supplies region breadcrumb display', () => {
    expect(provinceNameNe('Bagmati')).toContain('बागमती')
    expect(districtNameNe('Dhading')).toContain('धादिङ')
    expect(palikaNameNe('Dhading','thakre')).toContain('थाक्रे')
    expect(translate(MAP_MESSAGES.Ward, 'ne') + ' ' + localizeDigits(3, 'ne')).toBe('वडा ३')
  })
})

