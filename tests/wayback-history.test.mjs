import { describe, expect, test } from 'bun:test'
import { historyTileAt, queryWaybackChanges } from '../lib/wayback-history'
describe('Wayback timeline metadata',()=>{
 test('cache key follows exact tile and handles bounds',()=>{
  expect(historyTileAt(27.701,85.301,16)).not.toBe(historyTileAt(27.701,85.312,16))
  expect(historyTileAt(90,180,30)).toBe('16/65535/0')
 })
 test('bounded parallel requests retain unchanged years and do not treat failures as changes',async()=>{
  let active=0,max=0
  const fetcher=async url=>{
    active++;max=Math.max(active,max)
    await new Promise(r=>setTimeout(r,10));active--
    const value=Number(url)
    if(value===2016)return new Response('',{status:503})
    return Response.json({select:[value===2014||value===2015||value===2017 ? 4 : 8]})
  }
  const result=await queryWaybackChanges([2014,2015,2016,2017,2018],String,new AbortController().signal,fetcher,2)
  expect(max).toBe(2);expect(result).toEqual({years:[2014,2018],checked:4})
 })
 test('aborted viewport starts no further requests',async()=>{
   const controller=new AbortController();controller.abort()
   const result=await queryWaybackChanges([2014,2015],String,controller.signal,()=>{throw Error('unexpected request')})
   expect(result).toEqual({years:[],checked:0})
 })
})
