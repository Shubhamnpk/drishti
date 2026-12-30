import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SavedAreaExportOptions } from '../components/map/saved-area-library'

const area = { id:'field',name:'Field',createdAt:'2026-12-29',areaM2:100,perimeterM:40,unit:'m2',points:[] }
describe('saved area export choices', () => {
  test('shows all three formats in the collection download menu', () => {
    const html=renderToStaticMarkup(createElement(SavedAreaExportOptions,{area,canExportImage:true,onSelect:()=>{}}))
    expect(html).toContain('Export formats for Field')
    expect(html).toContain('GeoJSON polygon')
    expect(html).toContain('Measurement and elevation (JSON)')
    expect(html).toContain('Area map (PNG)')
    expect(html).not.toContain('disabled=""')
  })
  test('compatibility mode explains why only PNG is disabled', () => {
    const html=renderToStaticMarkup(createElement(SavedAreaExportOptions,{area,canExportImage:false,onSelect:()=>{}}))
    expect(html).toContain('PNG export requires MapLibre')
    expect(html.match(/disabled=""/g)).toHaveLength(1)
    expect(html).toContain('Measurement and elevation (JSON)')
  })
})
