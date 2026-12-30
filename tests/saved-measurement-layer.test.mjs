import { describe, expect, test } from 'bun:test'
import { savedMeasurementFeatures } from '../components/map/saved-measurement-layer'
const base={id:'home',name:'Home',createdAt:'2026-12-29T00:00:00Z',areaM2:100,perimeterM:40,unit:'m2',points:[{lat:27.7,lng:85.3},{lat:27.701,lng:85.3},{lat:27.701,lng:85.301}]}
describe('persistent 3D saved measurements',()=>{
 test('saved areas and lines produce labeled geographic geometry',()=>{
  const line={...base,id:'route',name:'Route',kind:'line',points:base.points.slice(0,2)}
  const f=savedMeasurementFeatures([base,line],null).features
  expect(f.map(x=>x.geometry.type)).toEqual(['Polygon','Point','LineString','Point'])
  expect(f.filter(x=>x.geometry.type==='Point').map(x=>x.properties.name)).toEqual(['Home','Route'])
  expect(f.every(x=>x.properties.id==='home'||x.properties.id==='route')).toBeTrue()
 })
 test('active selection does not double-draw and deleting removes saved geometry',()=>{
  const f=savedMeasurementFeatures([base],'home').features
  expect(f).toHaveLength(1);expect(f[0].properties.name).toBe('Home');expect(f[0].properties.selected).toBeTrue()
  expect(savedMeasurementFeatures([],null).features).toHaveLength(0)
 })
})

test('unselected shapes stay hidden at distant zoom, but selected name remains',()=>{
  expect(savedMeasurementFeatures([base],null,false).features).toHaveLength(0)
  const active=savedMeasurementFeatures([base],'home',false).features
  expect(active).toHaveLength(1);expect(active[0].properties.name).toBe('Home')
})
