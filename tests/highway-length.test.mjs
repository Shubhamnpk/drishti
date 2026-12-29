import { describe, expect, test } from 'bun:test'
import { mappedHighwayLengthM } from '../lib/prebuilt-highways'
describe('mapped highway estimate', () => {
  test('uses mapped segments without bridging gaps or double counting reverse segments', () => {
    const g = {type:'MultiLineString',coordinates:[[[85,27],[85.01,27]],[[85.01,27],[85,27]],[[86,28],[86.01,28]]]}
    const m = mappedHighwayLengthM({geometry:g})
    expect(m).toBeGreaterThan(1900)
    expect(m).toBeLessThan(2100)
  })
  test('no valid route geometry does not invent a length', () => {
    expect(mappedHighwayLengthM({geometry:{type:'MultiLineString',coordinates:[[[85,27],[85,27]],[[0,99],[1,99]]]}})).toBeNull()
  })
})
