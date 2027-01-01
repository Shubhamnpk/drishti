import { tenderDeadline } from '../lib/tender-deadline'
import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { LiveProcurementTable } from '../components/procurement/live'

const base = {
  id: 'one', title: 'Water supply works', office_name: 'Water Agency',
  reference: 'REF-1', category: 'works', category_name: 'Works',
  method: 'Open Tender', location:'Kathmandu', status:'PUBLISHED',
  publish_at: '2026-12-28T04:00:00Z', deadline: null, opens_at: null,
}
const fixtures = [base,
  {...base,id:'two',title:'Supply of tools',category:'goods',category_name:'Goods',status:'CLOSED',office_name:'Road Agency'},
]
const render = (extra={}) => renderToStaticMarkup(createElement(AppRouterContext.Provider, {value:{refresh(){}}}, createElement(LiveProcurementTable,{tenders:fixtures,total:2,updatedAt:'2026-12-29T01:00:00Z',hideTopAgencies:true,...extra})))

describe('procurement directory-style search controls', () => {
  test('one full-width search followed by all four filter selectors', () => {
    const html = render()
    expect((html.match(/aria-label="Search live procurement notices"/g)??[]).length).toBe(1)
    for(const name of ['Filter notices by category','Filter notices by deadline','Filter notices by status','Sort live procurement notices']){
      expect(html.indexOf('aria-label="'+name+'"')).toBeGreaterThan(html.indexOf('aria-label="Search live procurement notices"'))
    }
    expect(html).toContain('Works (1)')
    expect(html).toContain('Goods (1)')
    expect(html).toContain('Published')
    expect(html).toContain('Closed')
    expect(html).toContain('aria-label="Refresh procurement data"')
  })
  test('preserves all initial notices and details links', () => {
    const html=render()
    expect(html).toContain('Water supply works')
    expect(html).toContain('Supply of tools')
    expect(html).toContain('Open tender details: Water supply works')
    expect(html).toContain('2 of 2')
  })
  test('retains agency selection, count and clear filters', () => {
    const html=render({initialAgency:'Water Agency'})
    expect(html).toContain('Publishing office:')
    expect(html).toContain('Water Agency')
    expect(html).toContain('Clear filters')
    expect(html).toContain('1 of 1')
    expect(html).not.toContain('Open tender details: Supply of tools')
  })
})

test('expired tenders stay visible without urgency or upcoming counts', () => {
  const html = render({ tenders: [{ ...base, deadline: '2001-01-01T00:00:00Z' }] })
  expect(html).toContain('Expired')
  expect(html).not.toContain('d - Urgent')
  expect(html).toContain('Within 7 days (0)')
  expect(html).toContain('Within 30 days (0)')
})

test('only future active deadlines qualify, including the last millisecond', () => {
  const now = Date.parse('2026-12-29T12:00:00+05:45')
  const at = (ms, status = 'PUBLISHED') => tenderDeadline({ status, deadline: new Date(now + ms).toISOString() }, now)
  for (const item of [at(-1), at(0), at(1, 'CLOSED'), tenderDeadline(base, now)]) {
    expect(item.urgent).toBe(false)
    expect(item.soon).toBe(false)
    expect(item.sortTime).toBeGreaterThan(at(1).sortTime)
  }
  expect(at(1).urgent).toBe(true)
  expect(at(1).nextChange).toBe(now + 1)
  expect(at(7 * 86400000).urgent).toBe(false)
  expect(at(7 * 86400000).soon).toBe(true)
  expect(at(30 * 86400000).soon).toBe(false)
})
