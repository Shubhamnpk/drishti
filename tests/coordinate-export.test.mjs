import { describe, expect, test } from 'bun:test'
import { coordinateImageDetails, coordinateImageLayout, paintCoordinateImage, COORDINATE_EXPORT_FRAME } from '../components/map/coordinate-export'
import { planCoordinatePreview } from '../components/map/coordinate-preview'

const point={id:'p1',name:'सल्लेरी मगर चोक',createdAt:'2026-12-29T00:00:00Z',lat:26.985123456,lng:87.342983456,place:'Dhankuta',district:'Dhankuta',province:'Koshi',elevationM:1190.7}

describe('saved coordinate PNG', () => {
  test('uses native z17 imagery and centers the exact coordinate',()=>{
    const {width,height,zoom}=COORDINATE_EXPORT_FRAME
    const tiles=planCoordinatePreview(point.lat,point.lng,COORDINATE_EXPORT_FRAME)
    const world=256*2**zoom
    const x=(point.lng+180)/360*world
    const y=(1-Math.asinh(Math.tan(point.lat*Math.PI/180))/Math.PI)/2*world
    const center=tiles.find(t=>t.x===Math.floor(x/256)&&t.y===Math.floor(y/256))
    expect(center.left+x%256).toBeCloseTo(width/2,8)
    expect(center.top+y%256).toBeCloseTo(height/2,8)
    expect(tiles.length).toBeLessThanOrEqual(15)
    const layout=coordinateImageLayout()
    expect(layout.pin).toEqual({x:layout.map.x+width/2,y:layout.map.y+height/2})
  })
  test('preserves decimal coordinates and removes repeated locality names',()=>{
    const data=coordinateImageDetails(point)
    expect(data.name).toBe(point.name)
    expect(data.latitude).toBe('26.985123456')
    expect(data.longitude).toBe('87.342983456')
    expect(data.locality).toBe('Dhankuta · Koshi')
    expect(data.elevation).toContain('1,191 m')
    expect(coordinateImageDetails({...point,elevationM:null}).elevation).toBe('Elevation unavailable')
  })
  test('renders the imagery, exact marker, coordinate labels and source attribution',()=>{
    const arcs=[],text=[],images=[]
    const image={}
    const ctx={fillRect(){},measureText(content){return {width:content.length*9}},fillText(content){text.push(content)},drawImage(...args){images.push(args)},save(){},restore(){},beginPath(){},closePath(){},arc(...args){arcs.push(args)},fill(){},stroke(){},moveTo(){},lineTo(){}}
    paintCoordinateImage(ctx,image,point)
    const {map,pin}=coordinateImageLayout()
    expect(images[0]).toEqual([image,map.x,map.y,map.width,map.height])
    expect(arcs.every(([x,y])=>x===pin.x&&y===pin.y)).toBeTrue()
    expect(text).toContain(point.name)
    expect(text).toContain(String(point.lat)+'°')
    expect(text).toContain(String(point.lng)+'°')
    expect(text.some(t=>t.includes('Esri, Maxar'))).toBeTrue()
  })
})
