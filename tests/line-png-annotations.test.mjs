import { describe, expect, test } from 'bun:test'
import { drawLineMapAnnotations, lineMeasurementAnchors } from '../components/map/measure-export'
import { measureDistanceM, measurePath } from '../lib/measure-geometry'

describe('line PNG annotations', () => {
  test('uses measured WGS84 length and exact endpoints; midpoint follows route distance', () => {
    const points = [{lat:27.7,lng:85.3},{lat:27.7,lng:85.301},{lat:27.71,lng:85.301}]
    const result = lineMeasurementAnchors(points)
    expect(result.start).toEqual(points[0])
    expect(result.end).toEqual(points[2])
    expect(result.length).toBeCloseTo(measurePath(points,false).lengthM, 7)
    expect(measureDistanceM(points[0],points[1]) + measureDistanceM(points[1],result.midpoint)).toBeCloseTo(result.length/2, 4)
    expect(lineMeasurementAnchors([points[0],points[0]])).toBeNull()
  })

  test('draws professional endpoint labels and a clear two-tier total-distance plate at projected route anchors', () => {
    const text = [], circles = [], segments = [], moves = []
    const ctx = {
      save(){}, restore(){}, beginPath(){}, closePath(){}, moveTo(x,y){moves.push([x,y])}, lineTo(x,y){segments.push([x,y])}, stroke(){}, fill(){},
      roundRect(){}, measureText(value){return {width:value.length*12}},
      fillText(value,x,y){text.push({value,x,y})},
      arc(x,y,r){circles.push([x,y,r])},
    }
    const points = [{lat:27.7,lng:85.3},{lat:27.71,lng:85.3},{lat:27.710001,lng:85.300001}]
    const project = p => ({x:1000*(p.lng-85.3)+500,y:1000*(p.lat-27.7)+300})
    drawLineMapAnnotations(ctx,points,project,1400,830)
    expect(text.map(a=>a.value)).toEqual(['Start','End','TOTAL DISTANCE','1.11 km'])
    const start=project(points[0]),end=project(points[2])
    expect(circles[0].slice(0,2)).toEqual([start.x,start.y])
    // The four vertices of the end diamond surround its exact destination.
    expect(moves.at(-1)).toEqual([end.x,end.y-5])
    expect(segments.slice(-3)).toEqual([[end.x+5,end.y],[end.x,end.y+5],[end.x-5,end.y]])
    expect(text.every(label=>label.x>10&&label.x<1390&&label.y>10&&label.y<820)).toBeTrue()
  })
})
