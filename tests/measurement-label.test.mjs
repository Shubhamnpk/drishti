import { describe, expect, test } from 'bun:test'
import { measurementAreaLabelPoint } from '../components/map/measurement-label'
import { pointInGeometry } from '../lib/viewport-geography'
describe('measurement total-area label placement',()=>{
  test('25 square metre-scale plot stays at its exact center',()=>{
    const lat=27.7012345, lng=85.3012345, dy=5/111200, dx=dy/Math.cos(lat*Math.PI/180)
    const points=[{lat,lng},{lat,lng:lng+dx},{lat:lat+dy,lng:lng+dx},{lat:lat+dy,lng}]
    const center=measurementAreaLabelPoint(points)
    expect(center.lat).toBeCloseTo(lat+dy/2,10)
    expect(center.lng).toBeCloseTo(lng+dx/2,10)
    expect(measurementAreaLabelPoint([...points].reverse()).lat).toBeCloseTo(center.lat,10)
  })
  test('concave plot has an interior label point',()=>{
    const xy=[[85,27],[85.003,27],[85.003,27.001],[85.001,27.001],[85.001,27.003],[85,27.003]]
    const p=measurementAreaLabelPoint(xy.map(([lng,lat])=>({lng,lat})))
    expect(pointInGeometry(p.lng,p.lat,{type:'Polygon',coordinates:[[...xy,xy[0]]]})).toBeTrue()
  })
})
