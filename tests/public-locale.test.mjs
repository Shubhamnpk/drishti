import { describe, expect, test } from 'bun:test'
import { translate, normalizeNepaliDigits, localizeDigits } from '../lib/i18n'
import { statusMessage, categoryMessage, provinceMessage, sortMessage } from '../lib/i18n-projects'
import { agencyLevelMessage, agencyCategoryMessage, tierName } from '../lib/i18n-agencies'
import { projects, slugify } from '../lib/data'

describe('project and government display localization', () => {
  test('known status and category codes translate without modifying the source', () => {
    expect(translate(statusMessage('On track'), 'ne')).toBe('लक्ष्यअनुसार')
    expect(translate(statusMessage('On track'), 'en')).toBe('On track')
    expect(translate(categoryMessage('Highway'), 'ne')).toBe('राजमार्ग')
    expect(translate(provinceMessage('Koshi'), 'ne')).toBe('कोशी')
    expect(translate(sortMessage('Newest'), 'en')).toBe('Latest first')
    expect(translate(statusMessage('Unverified source status'), 'ne')).toBe('Unverified source status')
    for (const project of projects) {
      expect(translate(statusMessage(project.status), 'en')).toBe(project.status)
      expect(slugify(project.name)).toMatch(/^[a-z0-9-]+$/)
    }
  })
  test('government categories and tier labels retain stable English values', () => {
    expect(translate(agencyCategoryMessage('judiciary'), 'ne')).toBe('अदालत र न्यायपालिका')
    expect(translate(agencyLevelMessage('federal'), 'ne')).toBe('संघीय')
    expect(translate(tierName('palika', 'Local'), 'en')).toBe('Local')
    expect(normalizeNepaliDigits(localizeDigits('2082/83', 'ne'))).toBe('2082/83')
  })
})
