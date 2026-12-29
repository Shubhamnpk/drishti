export type CollectionGeometry = 'area' | 'line' | 'point'
export type CollectionCategory = CollectionGeometry | 'water' | 'hill' | 'junction'
export type CollectionType = CollectionCategory | 'all'

/** Display category inferred only from the user-given name; never changes map data. */
export function collectionCategory(name: string, geometry: CollectionGeometry): CollectionCategory {
  const text = name.normalize('NFKC').toLowerCase()
  if (/चोक|चौक|चौबाटो|दोबाटो|(?:^|[^a-z])(?:chowk|chok|junction|crossing)(?:[^a-z]|$)/u.test(text)) return 'junction'
  if (/खोला|नदी|झरना|पोखरी|ताल|(?:^|[^a-z])(?:khola|river|stream|lake|waterfall|pond)(?:[^a-z]|$)/u.test(text)) return 'water'
  if (/डाँडा|डांडा|डाडा|पहाड|टाकुरा|(?:^|[^a-z])(?:danda|hill|peak|ridge)(?:[^a-z]|$)/u.test(text)) return 'hill'
  return geometry
}
export function matchesCollectionType(name: string, geometry: CollectionGeometry, type: CollectionType) {
  return type === 'all' || type === geometry || type === collectionCategory(name, geometry)
}
