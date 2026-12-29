import { describe, expect, test } from 'bun:test'
import { fitAtlasRegion } from '../components/map/region-fit'

const dhankuta = [[26.79, 87.15], [27.25, 87.56]]
const other = [[27.3, 87.0], [27.5, 87.3]]
const mockMap = () => {
  const calls = []
  return { calls, map: { fitBounds(...args) { calls.push(args) } } }
}

describe('MapLibre delayed regional camera fit', () => {
  test('bounds received before renderer startup are not mistaken for an applied fit', () => {
    const { map, calls } = mockMap()
    const key = { current: null }
    fitAtlasRegion(null, dhankuta, key)
    expect(key.current).toBeNull()
    fitAtlasRegion(map, dhankuta, key)
    expect(calls).toEqual([[[[87.15, 26.79], [87.56, 27.25]], { padding: 70, maxZoom: 12, duration: 900 }]])
    fitAtlasRegion(map, dhankuta, key)
    expect(calls).toHaveLength(1)
  })
  test('a remount with carried camera consumes skip and later region changes fit normally', () => {
    const { map, calls } = mockMap()
    const key = { current: null }
    const skip = { current: true }
    fitAtlasRegion(null, dhankuta, key, skip)
    expect(skip.current).toBeTrue()
    fitAtlasRegion(map, dhankuta, key, skip)
    expect(skip.current).toBeFalse()
    expect(calls).toHaveLength(0)
    fitAtlasRegion(map, dhankuta, key, skip)
    expect(calls).toHaveLength(0)
    fitAtlasRegion(map, other, key, skip)
    expect(calls).toHaveLength(1)
  })
  test('camera-only share link has no regional fit; clearing selection resets key', () => {
    const { map, calls } = mockMap()
    const key = { current: null }
    fitAtlasRegion(map, null, key)
    expect(calls).toHaveLength(0)
    fitAtlasRegion(map, dhankuta, key)
    fitAtlasRegion(map, null, key)
    expect(key.current).toBeNull()
    fitAtlasRegion(map, dhankuta, key)
    expect(calls).toHaveLength(2)
  })
})

test('3D regional navigation explicitly frames a north-up overview',()=>{
  const {map,calls}=mockMap()
  fitAtlasRegion(map,dhankuta,{current:null},undefined,true)
  expect(calls[0][1]).toMatchObject({pitch:0,bearing:0,padding:70})
})
