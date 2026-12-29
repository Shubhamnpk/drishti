import { describe, expect, test } from 'bun:test'
import { panGlideMotion } from '../components/map/pan-glide'
describe('pan release motion',()=>{
  test('recent quick drag produces bounded glide opposite drag direction',()=>{
    const result=panGlideMotion([{x:0,y:0,time:0},{x:70,y:0,time:60},{x:130,y:0,time:120}],125)
    expect(result.x).toBeLessThan(-20);expect(result.x).toBeGreaterThanOrEqual(-190)
    expect(result.y).toBe(0);expect(result.duration).toBeLessThanOrEqual(520)
  })
  test('stationary releases, clicks, slow motion do not animate',()=>{
    expect(panGlideMotion([{x:0,y:0,time:0},{x:5,y:0,time:100}],250)).toBeNull()
    expect(panGlideMotion([{x:0,y:0,time:20},{x:1,y:0,time:120}],125)).toBeNull()
    expect(panGlideMotion([{x:0,y:0,time:120}],125)).toBeNull()
  })
})
