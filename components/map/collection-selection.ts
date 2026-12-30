import type { SavedMeasureArea } from './saved-measures'
import type { SavedMapPoint } from './saved-points'
export function selectionKey(kind: 'area'|'point', id: string) { return kind + ':' + id }
export function collectionSelection(areas: SavedMeasureArea[], points: SavedMapPoint[], keys: ReadonlySet<string>) {
  return { selectedAreas: areas.filter(a => keys.has(selectionKey('area', a.id))), selectedPoints: points.filter(p => keys.has(selectionKey('point', p.id))) }
}
export function toggleVisibleSelection(keys: ReadonlySet<string>, visible: string[]) {
  const next = new Set(keys)
  const selected = visible.length > 0 && visible.every(key => next.has(key))
  for (const key of visible) if (selected) next.delete(key); else next.add(key)
  return next
}
