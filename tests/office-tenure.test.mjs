import { describe, expect, test } from 'bun:test'
import { officeTenureMessage, officeSinceMessage, officeMetaMessage } from '../lib/office-tenure.ts'

const en = (start, now) => officeTenureMessage(start, new Date(now))?.en

describe('Nepal office tenure', () => {
  test('days change at Nepal midnight and switch to months after 29 days', () => {
    expect(en('1 January 2026', '2025-12-31T18:14:59Z')).toBeUndefined()
    expect(en('1 January 2026', '2025-12-31T18:15:00Z')).toBe('Less than a day')
    expect(en('1 January 2026', '2026-01-01T18:15:00Z')).toBe('1 day')
    expect(en('1 January 2026', '2026-01-30T18:14:59Z')).toBe('29 days')
    expect(en('1 January 2026', '2026-01-30T18:15:00Z')).toBe('1 month')
  })

  test('formats the current published start dates with completed calendar months', () => {
    const now = '2027-01-01T11:30:00Z'
    expect(en('27 March 2026', now)).toBe('9 months')
    expect(en('13 March 2023', now)).toBe('3 years 9 months')
    expect(en('20 March 2023', now)).toBe('3 years 9 months')
    expect(en('10 September 2026', now)).toBe('3 months')
  })

  test('does not round up a year and handles month-end anniversaries', () => {
    expect(en('2025-01-31', '2026-01-30T00:00:00Z')).toBe('11 months')
    expect(en('2025-01-31', '2026-01-31T00:00:00Z')).toBe('1 year')
    expect(en('2024-02-29', '2025-02-28T00:00:00Z')).toBe('1 year')
    expect(en('2025-01-31', '2026-02-28T00:00:00Z')).toBe('1 year 1 month')
  })

  test('rejects invalid and future dates rather than showing invented tenure', () => {
    for (const date of [null, undefined, '', 'N/A', '2025-02-29', '32 January 2025', '30 February 2025', '2026-13-01', '2027-01-02']) {
      expect(officeTenureMessage(date, new Date('2027-01-01T00:00:00Z'))).toBeNull()
    }
    expect(officeTenureMessage('2026-01-01', new Date('invalid'))).toBeNull()
    expect(officeSinceMessage('2025-02-29')).toBeNull()
  })

  test('localizes the display without altering the appointed date', () => {
    const now = new Date('2027-01-01T11:30:00Z')
    expect(officeTenureMessage('27 March 2026', now)?.ne).toBe('\u096f \u092e\u0939\u093f\u0928\u093e')
    expect(officeTenureMessage('13 March 2023', now)?.ne).toBe('\u0969 \u0935\u0930\u094d\u0937 \u096f \u092e\u0939\u093f\u0928\u093e')
    expect(officeSinceMessage('27 March 2026')?.en).toBe('Since 27 March 2026')
    expect(officeMetaMessage('27 March 2026', now, 'Federal').en).toBe('Federal \u00b7 Since 27 March 2026 \u00b7 9 months')
    expect(officeMetaMessage('27 March 2026', now).ne).toContain('\u096f \u092e\u0939\u093f\u0928\u093e')
  })
})
