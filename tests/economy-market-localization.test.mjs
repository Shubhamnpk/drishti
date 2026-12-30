import { describe, expect, test } from 'bun:test'
import { economyMessages, economyLabel, economyNumber, economyDate } from '../lib/economy-messages'
import { marketMessages, marketLabel, marketNumber, marketDate } from '../lib/market-messages'

describe('Economy and Market bilingual copy', () => {
  test('all curated labels have valid Nepali text and matching substitution fields', () => {
    const fields = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    for (const dictionary of [economyMessages, marketMessages]) {
      for (const message of Object.values(dictionary)) {
        expect(message.ne.trim().length).toBeGreaterThan(0)
        expect(fields(message.ne)).toEqual(fields(message.en))
      }
    }
  })
  test('preserves official names, symbols and missing labels', () => {
    expect(marketLabel('NABIL', 'ne')).toBe('NABIL')
    expect(marketLabel('NABIL Bank Limited', 'ne')).toBe('NABIL Bank Limited')
    expect(economyLabel('World Bank Open Data API', 'ne')).toBe('World Bank Open Data API')
    expect(marketLabel('Symbol', 'en')).toBe('Symbol')
    expect(marketLabel('Symbol', 'ne')).toBe('सङ्केत')
    expect(economyLabel('of GDP · 2026', 'ne')).toBe('कुल गार्हस्थ्य उत्पादनको · २०२६')
  })
  test('keeps number values and Gregorian date semantics while matching locale', () => {
    expect(marketNumber('1,23,456.78', 'ne')).toBe('१,२३,४५६.७८')
    expect(economyNumber('-8.25%', 'ne')).toBe('-८.२५%')
    expect(economyDate('29 Dec 2026', 'ne')).toBe('२९ डिसे २०२६')
    expect(marketDate('29 Dec 2026', 'en')).toBe('29 Dec 2026')
    expect(marketLabel('Showing {visible} of {total} securities', 'ne', { visible: '६०', total: '२५०' })).toBe('२५० मध्ये ६० धितोपत्र देखाइँदै')
    expect(marketLabel('1Y', 'ne')).toBe('१ वर्ष')
  })
})

test('domestic Market compact labels localize without changing international Economy abbreviations', () => {
  expect(marketNumber('रु 45.5 Arba', 'ne')).toBe('रु ४५.५ अर्ब')
  expect(marketNumber('-रु 12 Crore', 'ne')).toBe('-रु १२ करोड')
  expect(marketNumber('रु 2.5 Lakh', 'ne')).toBe('रु २.५ लाख')
  expect(marketNumber('रु 3.25 Kharab', 'ne')).toBe('रु ३.२५ खर्ब')
  expect(marketNumber('42.6 K', 'ne')).toBe('४२.६ हजार')
  expect(marketNumber('42.6K', 'ne')).toBe('४२.६ हजार')
  expect(marketNumber('रु 45.5 Arba', 'en')).toBe('रु 45.5 Arba')
  expect(marketNumber('42.6 K', 'en')).toBe('42.6 K')
  expect(marketNumber('45.5 B', 'ne')).toBe('४५.५ B')
  expect(economyNumber('$45.5 B', 'ne')).toBe('$४५.५ B')
  expect(economyNumber('$950 M', 'ne')).toBe('$९५० M')
  expect(economyNumber('$1.25 T', 'ne')).toBe('$१.२५ T')
  expect(economyNumber('$45.5 B', 'en')).toBe('$45.5 B')
})
