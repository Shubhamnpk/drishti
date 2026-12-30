import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CoordinateCard } from '../components/map/coordinate-card'
import { SavedAreaLibrary } from '../components/map/saved-area-library'
import { SAVED_MAP_POINTS_KEY, filterSavedMapPoints, formatMapPoint, mapCollectionFeature, readSavedMapPoints, savedMapPointFeature, writeSavedMapPoints } from '../components/map/saved-points'

const point = { id: 'p1', name: 'Home location', createdAt: '2026-12-29T00:00:00.000Z', lat: 27.701, lng: 85.301, place: 'Kathmandu', district: 'Kathmandu', province: 'Bagmati', elevationM: 1350 }
const second = { ...point, id: 'p2', name: 'Trailhead', createdAt: '2026-12-29T01:00:00.000Z', lat: 28.2102, lng: 83.9856, place: 'Pokhara' }
const area = { id:'a1', name:'Field', createdAt:point.createdAt, areaM2:1000, perimeterM:200, unit:'sqm', points:[{lat:27.7,lng:85.3},{lat:27.701,lng:85.3},{lat:27.701,lng:85.301}] }
const noop = () => {}

describe('saved coordinate storage and export', () => {
  test('points round trip using a separate key; existing areas stay unchanged', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    const values = new Map([['drishti:map:saved-areas:v1', JSON.stringify([area])]])
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key,value) => values.set(key,value),
    } })
    try {
      expect(readSavedMapPoints()).toEqual([])
      expect(writeSavedMapPoints([point])).toBe(true)
      expect(readSavedMapPoints()).toEqual([point])
      expect(values.get('drishti:map:saved-areas:v1')).toBe(JSON.stringify([area]))
      expect(writeSavedMapPoints([{...point,lat:NaN}])).toBe(false)
      expect(readSavedMapPoints()).toEqual([point])
      values.set(SAVED_MAP_POINTS_KEY, JSON.stringify([point, {...point,lng:181}, {}, null]))
      expect(readSavedMapPoints()).toEqual([point])
      values.set(SAVED_MAP_POINTS_KEY, '{invalid')
      expect(readSavedMapPoints()).toEqual([])
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
      else delete globalThis.localStorage
    }
  })
  test('GeoJSON uses longitude then latitude and preserves polygon and point geometry', () => {
    const feature = savedMapPointFeature(point)
    expect(feature.geometry).toEqual({type:'Point',coordinates:[85.301,27.701]})
    expect(feature.properties.elevation_m).toBe(1350)
    const collection = mapCollectionFeature([area],[point,second])
    expect(collection.features.map(feature=>feature.geometry.type)).toEqual(['Polygon','Point','Point'])
    expect(collection.features[0].properties.name).toBe('Field')
  })
  test('point filtering handles names, locations, coordinates and sorting', () => {
    const points = [point, second]
    expect(filterSavedMapPoints(points,'27.701, 85.301','recent')).toEqual([point])
    expect(filterSavedMapPoints(points,'Pokhara','recent')).toEqual([second])
    expect(filterSavedMapPoints(points,'Bagmati','recent')).toEqual([second,point])
    expect(filterSavedMapPoints(points,'','name')).toEqual([point,second])
    expect(formatMapPoint(point)).toBe('27.701000, 85.301000')
    expect(points).toEqual([point,second])
  })
})

describe('coordinate and unified collection UI', () => {
  test('coordinate card has exact coordinates, sourced details and save/share actions', () => {
    const html = renderToStaticMarkup(createElement(CoordinateCard,{point,name:point.name,onNameChange:noop,onSave:noop,onShare:noop,onClose:noop,onOpenCollection:noop}))
    expect(html).toContain('27.701000°')
    expect(html).toContain('85.301000°')
    expect(html).toContain('Bagmati')
    expect(html).toContain('1,350 m')
    for (const label of ['Save location','Share link','Copy coordinates','Close location','Your map collection']) expect(html).toContain(label)
  })
  test('collection renders both areas and points and their actions', () => {
    const html = renderToStaticMarkup(createElement(SavedAreaLibrary,{areas:[area],visibleAreas:[area],points:[point],selectedId:null,selectedPointId:'p1',search:'',searchRef:{current:null},sort:'recent',editingId:null,editingName:'',deletingId:null,error:'',onClose:noop,onSearch:noop,onClearSearch:noop,onSort:noop,onOpen:noop,onStartRename:noop,onRenameChange:noop,onSaveRename:noop,onCancelRename:noop,onRequestDelete:noop,renderDeleteConfirmation:noop,formatDistance:()=> '200 m',onOpenPoint:noop,onRenamePoint:noop,onDeletePoint:noop}))
    for (const label of ['Field','Home location','27.701000, 85.301000','Open Home location on map','Rename Home location','Delete Home location','Export Home location','Export all','On map']) expect(html).toContain(label)
    expect(html).not.toContain('Nothing saved yet')
  })
})
