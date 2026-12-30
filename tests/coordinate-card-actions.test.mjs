import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CoordinateCard } from '../components/map/coordinate-card'

const noop=()=>{}
const props={point:{lat:27.701,lng:85.301,place:'Kathmandu',district:'Kathmandu',province:'Bagmati',elevationM:1350},name:'Home location',onNameChange:noop,onSave:noop,onShare:noop,onClose:noop,onOpenCollection:noop}

describe('coordinate card actions',()=>{
  test('puts share, bookmark and close in the header and hides the initial naming form',()=>{
    const html=renderToStaticMarkup(createElement(CoordinateCard,props))
    const header=html.match(/<header[^>]*>(.*?)<\/header>/s)[1]
    expect(header).toContain('aria-label="Share link"')
    expect(header).toContain('aria-label="Save location"')
    expect(header).toContain('aria-label="Close location"')
    expect(header).toContain('aria-expanded="false"')
    expect(html).not.toContain('atlas-coordinate-save-form')
    expect(html).not.toContain('Name in your collection')
    expect(html).toContain('Copy coordinates')
    expect(html).toContain('Your map collection')
    expect(html).toContain('Satellite preview of the selected location')
  })
  test('saved state shows completed bookmark, preserves share and displays status or error',()=>{
    const html=renderToStaticMarkup(createElement(CoordinateCard,{...props,saved:true,status:'Saved in your map collection'}))
    expect(html).toContain('aria-label="Saved location"')
    expect(html).toContain('disabled=""')
    expect(html).toContain('aria-label="Share link"')
    expect(html).toContain('Saved in your map collection')
    expect(html).not.toContain('Name in your collection')
    expect(renderToStaticMarkup(createElement(CoordinateCard,{...props,error:'Could not save to this browser.'}))).toContain('Could not save to this browser.')
  })
})
