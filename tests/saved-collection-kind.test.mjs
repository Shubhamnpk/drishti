import { describe, expect, test } from 'bun:test'
import { collectionCategory, matchesCollectionType } from '../components/map/saved-collection-kind'
import { SavedPointExportOptions } from '../components/map/saved-area-library'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
describe('saved collection organization',()=>{
  test('recognizes the Nepali locality labels without changing their geometry',()=>{
    for(const n of ['टाढाको खोला','माया खोला','मार्गिस खोला']) expect(collectionCategory(n,'point')).toBe('water')
    expect(collectionCategory('बतासे डाँडा','point')).toBe('hill')
    expect(collectionCategory('सल्लेरी मगर चोक','point')).toBe('junction')
    expect(collectionCategory('Salleri Magar Chowk','point')).toBe('junction')
    expect(collectionCategory('Salleri','point')).toBe('point')
    expect(collectionCategory('Unnamed field','area')).toBe('area')
    expect(collectionCategory('Route','line')).toBe('line')
    expect(matchesCollectionType('माया खोला','line','water')).toBeTrue()
    expect(matchesCollectionType('माया खोला','line','line')).toBeTrue()
    expect(matchesCollectionType('माया खोला','point','hill')).toBeFalse()
  })
  test('point offers PNG first and retains GeoJSON for GIS use',()=>{
    const html=renderToStaticMarkup(createElement(SavedPointExportOptions,{point:{id:'p1',name:'Hill',lat:27.7,lng:85.3},onSelect:()=>{}}))
    expect(html).toContain('Location map (PNG)')
    expect(html).toContain('GeoJSON point')
    expect(html.indexOf('Location map (PNG)')).toBeLessThan(html.indexOf('GeoJSON point'))
  })
})
