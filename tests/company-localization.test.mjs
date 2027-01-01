import { describe, expect, test } from 'bun:test'
import { companyMessages, companyLabel, companyValue, companyDate } from '../lib/companies/messages'
import { COMPANY_CATEGORIES } from '../lib/companies/categories'
import { parseMoney, formatMoney, fyLabel } from '../lib/financials'

describe('Nepali Companies UI labels', () => {
  test('all curated messages have matching tokens and Nepali text', () => {
    const fields = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    for (const entry of Object.values(companyMessages)) {
      expect(entry.ne.trim()).not.toBe('')
      expect(fields(entry.ne)).toEqual(fields(entry.en))
    }
  })
  test('all directory categories are translated while source classifications remain original', () => {
    expect(COMPANY_CATEGORIES).toContain('Finance & Investment')
    for (const category of COMPANY_CATEGORIES) {
      expect(companyLabel(category, 'en')).toBe(category)
      expect(companyLabel(category, 'ne')).toMatch(/[\u0900-\u097F]/)
    }
    expect(companyLabel('Nepal Telecom', 'ne')).toBe('Nepal Telecom')
    expect(companyLabel('NTC', 'ne')).toBe('NTC')
    expect(companyLabel('From quarterly filings · partial year', 'ne')).toBe('त्रैमासिक विवरणबाट · आंशिक वर्ष')
    expect(companyLabel('{visible} of {total} companies', 'ne', {visible:'५',total:'३९'})).toBe('३९ मध्ये ५ कम्पनी')
  })
  test('display money and dates without altering numeric financial metrics', () => {
    const raw = -1200000000
    const original = formatMoney(raw)
    expect(parseMoney(original)).toBe(raw)
    expect(companyValue(original, 'ne')).toMatch(/अर्ब/)
    expect(companyValue('FY 2082/83', 'ne')).toBe('आर्थिक वर्ष २०८२/८३')
    expect(companyValue(fyLabel('2082/83'), 'ne')).toMatch(/२०८२\/८३/)
    expect(companyDate('29 Dec 2026', 'ne')).toBe('२९ डिसे २०२६')
    expect(companyValue('N/A', 'ne')).toBe('उपलब्ध छैन')
  })
})
