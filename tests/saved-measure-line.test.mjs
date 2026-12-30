import { describe, expect, test } from 'bun:test'
import { readSavedMeasureAreas, writeSavedMeasureAreas, areaFeature } from '../components/map/saved-measures'
import { mapCollectionFeature } from '../components/map/saved-points'
import { measurePath } from '../lib/measure-geometry'
import { SavedAreaExportOptions } from '../components/map/saved-area-library'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
const base={id:'line-1',name:'Route',createdAt:'2026-12-29T00:00:00Z',areaM2:0,perimeterM:0,unit:'m2',points:[{lat:27.7,lng:85.3},{lat:27.701,lng:85.3}]}
describe('saved open measurement lines',()=>{
 test('line stores and reloads with distance, not perimeter of a closed ring',()=>{
   const data=new Map();const old=globalThis.localStorage
   Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}})
   try{
     const line={...base,kind:'line'}
     const polygon={...base,id:'old-area',points:[...base.points,{lat:27.701,lng:85.301}]}
     expect(writeSavedMeasureAreas([line,polygon])).toBeTrue()
     const [a,b]=readSavedMeasureAreas()
     expect(a.kind).toBe('line');expect(a.areaM2).toBe(0)
     expect(a.perimeterM).toBeCloseTo(measurePath(base.points,false).lengthM,6)
     expect(b.areaM2).toBeGreaterThan(0)
     expect(areaFeature(a).geometry.type).toBe('LineString')
     expect(areaFeature(b).geometry.type).toBe('Polygon')
     expect(mapCollectionFeature([a,b],[]).features.map(f=>f.geometry.type)).toEqual(['LineString','Polygon'])
   }finally{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old})}
 })
 test('line dropdown offers correct export choices',()=>{
   const html=renderToStaticMarkup(createElement(SavedAreaExportOptions,{area:{...base,kind:'line'},canExportImage:true,onSelect:()=>{}}))
   expect(html).toContain('GeoJSON line');expect(html).toContain('Line map (PNG)');expect(html).toContain('Measurement and elevation (JSON)')
 })
})
