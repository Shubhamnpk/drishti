import { describe, expect, test } from 'bun:test'
import { collectionSelection, selectionKey, toggleVisibleSelection } from '../components/map/collection-selection'
import { mapCollectionFeature } from '../components/map/saved-points'
const area={id:'same',name:'Home',createdAt:'2026-12-29',areaM2:100,perimeterM:40,unit:'m2',points:[{lat:27.7,lng:85.3},{lat:27.701,lng:85.3},{lat:27.701,lng:85.301}]}
const point={id:'same',name:'Pin',lat:27.71,lng:85.31,createdAt:'2026-12-29'}
describe('bulk saved collection selection',()=>{
 test('selection keys avoid collisions between geometry and location',()=>{
   const selection=collectionSelection([area],[point],new Set([selectionKey('point','same')]))
   expect(selection.selectedAreas).toHaveLength(0);expect(selection.selectedPoints).toEqual([point])
 })
 test('select all visible retains hidden selection; toggling clears visible only',()=>{
   const keys=new Set(['point:other'])
   const all=toggleVisibleSelection(keys,['area:same','point:same'])
   expect([...all]).toEqual(['point:other','area:same','point:same'])
   expect([...toggleVisibleSelection(all,['area:same','point:same'])]).toEqual(['point:other'])
 })
 test('selected export includes mixed real GeoJSON types only',()=>{
   const selected=collectionSelection([area],[point],new Set(['area:same','point:same']))
   expect(mapCollectionFeature(selected.selectedAreas,selected.selectedPoints).features.map(f=>f.geometry.type)).toEqual(['Polygon','Point'])
 })
})
