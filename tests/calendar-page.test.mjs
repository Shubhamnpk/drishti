import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import CalendarPage from '../app/calendar/page'

describe('public calendar responsive entry point', () => {
  const html = renderToStaticMarkup(createElement(CalendarPage))

  test('renders both detail views and mobile switches that reference the panels', () => {
    expect(html).toContain('aria-label="Calendar details"')
    expect(html).toContain('aria-pressed="true" aria-controls="calendar-day-panel"')
    expect(html).toContain('aria-pressed="false" aria-controls="calendar-upcoming-panel"')
    expect(html).toContain('id="calendar-day-panel"')
    expect(html).toContain('id="calendar-upcoming-panel"')
  })

  test('exposes calendar system, navigation, and date selection to keyboard and screen readers', () => {
    expect(html).toContain('aria-label="Calendar system"')
    expect(html).toContain('aria-label="Previous month"')
    expect(html).toContain('aria-label="Next month"')
    expect(html).toContain('aria-label="Jump to today"')
    const calendarGrid = html.split('data-calendar-grid="true"')[1]
    expect(calendarGrid).toBeTruthy()
    expect(calendarGrid).toContain('aria-current="date"')
    expect(calendarGrid).toContain('BS')
    expect(calendarGrid.match(/aria-label="[^"]+" aria-(?:current="date" )?pressed="(?:true|false)"/g)?.length).toBeGreaterThanOrEqual(28)
  })
})
