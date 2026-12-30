import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DataCatalogPanel } from '../components/map/data-catalog'
import { highwayRegister, highwayListTitle } from '../lib/highway-register'
import inventory from '../lib/prebuilt-highways.json'

const options = [
  { ref: 'NH41', name: highwayListTitle('NH41'), active: 1, events: 2 },
  { ref: 'NH64', name: highwayListTitle('NH64'), active: 0, events: 0 },
  { ref: 'NH66', name: highwayListTitle('NH66'), active: 0, events: 1 },
  { ref: 'NH48', name: highwayListTitle('NH48'), reportTitle: 'Tinpiple-Kholahar', active: 0, events: 2 },
  { ref: 'H17', name: 'Legacy road', active: 0, events: 0 },
]
function render(query = '', loading = false) {
  return renderToStaticMarkup(createElement(DataCatalogPanel, {
    folders: [], dataMetric: null, dataQuery: query, folderOpen: {highways:true},
    highways: options, highwaysLoading: loading,
    onQueryChange() {}, onToggleFolder() {}, yearForFolder() {return ''},
  }))
}

describe('Data Maps highway catalog', () => {
  test('geometry inventory covers every official named national highway', () => {
    for (const row of highwayRegister.filter(r => r.name)) {
      expect(Object.values(inventory).some(g => g.ref === row.ref)).toBe(true)
    }
  })
  test('shared names and honest report statuses render', () => {
    const html = render()
    for (const title of ['Tribhuvan Highway', 'Jayaprithvi Highway', 'Mahakali Highway', 'Tansen-Ridi-Korla', 'Legacy road', '1 live', 'No reports', 'No active report'])
      expect(html).toContain(title)
    expect(render('',true)).toContain('Loading reports')
  })
  test('search keeps official route, alias and reported-segment matches', () => {
    expect(render('Khodpe')).toContain('Jayaprithvi Highway')
    expect(render('Tribhuvan Rajpath')).toContain('Tribhuvan Highway')
    expect(render('Tinpiple')).toContain('Tansen-Ridi-Korla')
    expect(render('NH-064')).toContain('Jayaprithvi Highway')
    expect(render('NH-064')).not.toContain('Mahakali Highway')
  })
})