import { describe, expect, test, setSystemTime } from 'bun:test'
import { heatTint } from '../lib/treemap'
import { deadlineDaysUntil, formatNepalDate, kathmanduTodayIso } from '../lib/time'

describe('shared market heatmap color scale', () => {
  test('flat/invalid values and changes rounded to zero remain neutral', () => {
    for (const move of [0, 0.0049, -0.0049, NaN, Infinity]) {
      expect(heatTint(move)).toEqual({
        background: 'var(--heat-flat)',
        color: 'var(--text)',
        boxShadow: 'inset 0 0 0 1px var(--heat-flat-border)',
      })
    }
  })
  test('positive/negative signs and strongest moves retain the original color mix', () => {
    expect(heatTint(6).background).toBe('color-mix(in oklab, var(--accent) 60%, var(--bg-elevated))')
    expect(heatTint(-6).background).toBe('color-mix(in oklab, var(--danger) 60%, var(--bg-elevated))')
    expect(heatTint(20)).toEqual(heatTint(6))
    expect(heatTint(1.5).background).toBe('color-mix(in oklab, var(--accent) 34%, var(--bg-elevated))')
  })
})

describe('shared Nepal date helpers', () => {
  test('procurement missing or invalid dates retain the established fallback', () => {
    expect(formatNepalDate(undefined)).toBe('Date not listed')
    expect(formatNepalDate(null)).toBe('Date not listed')
    expect(formatNepalDate('not-a-date')).toBe('Date not listed')
    expect(deadlineDaysUntil(null)).toBeNull()
    expect(deadlineDaysUntil('not-a-date')).toBeNull()
  })
  test('procurement display uses Nepal time on the local date boundary', () => {
    const value = formatNepalDate('2026-12-28T18:30:00Z')
    expect(value).toContain('29 Dec 2026')
    expect(value).toMatch(/0{1,2}:15/)
  })
  test('Kathmandu today crosses midnight at 18:15 UTC and deadline days round up', () => {
    try {
      setSystemTime(new Date('2026-12-28T18:14:59Z'))
      expect(kathmanduTodayIso()).toBe('2026-12-28')
      setSystemTime(new Date('2026-12-28T18:15:00Z'))
      expect(kathmanduTodayIso()).toBe('2026-12-29')
      expect(deadlineDaysUntil('2026-12-28T18:15:00Z')).toBe(0)
      expect(deadlineDaysUntil('2026-12-28T19:15:00Z')).toBe(1)
      expect(deadlineDaysUntil('2026-12-30T18:15:00Z')).toBe(2)
      expect(deadlineDaysUntil('2026-12-27T18:00:00Z')).toBe(-1)
    } finally {
      setSystemTime()
    }
  })
})
