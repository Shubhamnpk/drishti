// District geography for the national atlas.
// - Centroids + bboxes: BIPAD DRR API (tiny, keyless, verified live).
// - Polygons: `public/geo/districts-dissolved.geojson` first (palika-dissolved,
//   53k vertices, built by scripts/build-district-outlines.ts), then the
//   DataNepal place_boundaries payload as a fallback (5.5k vertices, visibly
//   faceted). geometry_geojson there is a STRING per row, parsed once, cached.
// Joined by normalized district name; districts without a matched polygon
// still work via centroid markers (never drop a district for geometry reasons).

const HEADERS = {
  'User-Agent': 'Drishti-Nepal-Accountability-Dashboard/1.0',
  Accept: 'application/json',
}

/** The bundled boundary shards sit east of the OSM basemap (measured against
 *  the OSM Nepal outline). Nudge every outline ~250 m west once, here, so the
 *  correction scales with zoom instead of drifting at a single zoom level. */
const BOUNDARY_DLON = -0.00255

function shiftGeometry(geom: { coordinates?: unknown } | undefined) {
  const walk = (c: unknown) => {
    if (!Array.isArray(c)) return
    if (typeof c[0] === 'number' && typeof c[1] === 'number') {
      c[0] += BOUNDARY_DLON
      return
    }
    for (const child of c) walk(child)
  }
  walk(geom?.coordinates)
  return geom
}

/** Same nudge, for a whole raw FeatureCollection. Client maps that fetch a
 *  `/geo/*.geojson` shard directly (district, province and Nepal locators) must
 *  run their payload through this or their outlines sit ~250 m east of the
 *  OSM basemap and of every marker on it. Mutates in place. */
export function shiftCollection<T extends { features?: { geometry?: { coordinates?: unknown } }[] }>(json: T | null): T | null {
  for (const feature of json?.features ?? []) shiftGeometry(feature.geometry)
  return json
}

/** fetch that gives up instead of hanging forever (stalled hosts = blank map). */
async function fetchWithTimeout(url: string, ms = 12000, init?: RequestInit): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } finally {
    clearTimeout(t)
  }
}

export const PROVINCE_NUM_TO_NAME: Record<number, string> = {
  1: 'Koshi',
  2: 'Madhesh',
  3: 'Bagmati',
  4: 'Gandaki',
  5: 'Lumbini',
  6: 'Karnali',
  7: 'Sudurpashchim',
}

export type BipadDistrict = {
  id: number
  name: string
  province: string
  lat: number
  lon: number
  bbox: [number, number, number, number] | null // [minLon, minLat, maxLon, maxLat]
}

type BipadDistrictRow = {
  id?: number
  title_en?: string
  title?: string
  province?: number
  centroid?: { coordinates?: [number, number] }
  bbox?: [number, number, number, number]
}

export async function fetchBipadDistricts(): Promise<BipadDistrict[]> {
  if (!districtCache) {
    districtCache = (async () => {
      const out: BipadDistrict[] = []
  let url: string | null = 'https://bipadportal.gov.np/api/v1/district/?limit=100'
  try {
    while (url) {
      const res: Response = await fetchWithTimeout(url, 12000, { headers: HEADERS, next: { revalidate: 86400 } })
      if (!res.ok) break
      const json: any = await res.json()
      const rows: BipadDistrictRow[] = json?.results ?? []
      for (const r of rows) {
        const [lon, lat] = r.centroid?.coordinates ?? []
        if (typeof lat !== 'number' || typeof lon !== 'number') continue
        out.push({
          id: Number(r.id ?? 0),
          name: String(r.title_en ?? r.title ?? ''),
          province: PROVINCE_NUM_TO_NAME[Number(r.province)] ?? '',
          lat,
          lon,
          bbox: Array.isArray(r.bbox) && r.bbox.length === 4 ? (r.bbox as [number, number, number, number]) : null,
        })
      }
      // `count` is a sentinel (9.2e18) on BIPAD, so `next` never goes null once the
      // 77 real rows are exhausted — stop on a short/empty page instead.
      url = rows.length < 100 ? null : (json?.next ?? null)
      if (out.length > 200) break
    }
  } catch {
    // partial list still usable
  }
  return out.filter(d => d.name && d.province)
    })()
  }
  return districtCache
}

let districtCache: Promise<BipadDistrict[]> | null = null

export function normName(s: string): string {
  return s.toLowerCase().replace(/[^a-z]/g, '')
}

type BoundaryRow = {
  admin_level?: number
  name_en?: string
  geometry_geojson?: string
}

export type DistrictPolygons = {
  /** GeoJSON FeatureCollection of matched district polygons */
  geojson: { type: string; features: Record<string, unknown>[] }
  /** district name → matched (for diagnostics) */
  matched: string[]
  unmatched: string[]
  /** district name → province (from DataNepal parent's sibling rows is unreliable — caller joins via BIPAD) */
  byName: Record<string, Record<string, unknown>>
}

let polyCache: Promise<DistrictPolygons> | null = null
/** All district polygons, keyed for name-joining. Prefers the palika-dissolved
 *  outlines (`/geo/districts-dissolved.geojson`, built by
 *  `scripts/build-district-outlines.ts`): 53,388 vertices across the 77
 *  districts against 5,520 in the third-party payload, so district edges follow
 *  every palika edge instead of reading as faceted polygons. The API payload
 *  stays as the fallback. One request either way, cached. */
export function fetchDistrictPolygons(): Promise<DistrictPolygons> {
  if (!polyCache) {
    polyCache = (async () => {
      const empty: DistrictPolygons = { geojson: { type: 'FeatureCollection', features: [] }, matched: [], unmatched: [], byName: {} }
      try {
        const local = await fetch('/geo/districts-dissolved.geojson', { next: { revalidate: 86400 } })
        if (local.ok) {
          const json = (await local.json()) as { features?: Record<string, unknown>[] }
          const features = (json.features ?? []).filter(f => {
            const geom = (f as { geometry?: { type?: string } }).geometry
            return geom?.type === 'Polygon' || geom?.type === 'MultiPolygon'
          })
          if (features.length >= 70) {
            const byName: Record<string, Record<string, unknown>> = {}
            for (const f of features) {
              // Same nudge as every other layer (palikas, okf districts,
              // provinces). Without it the dissolved rings render ~250 m east
              // of the palika edges they were built from.
              shiftGeometry((f as { geometry?: { coordinates?: unknown } }).geometry)
              const name = (f as { properties?: { name?: string } }).properties?.name
              if (name) byName[normName(name)] = f
            }
            return { geojson: { type: 'FeatureCollection', features }, matched: Object.keys(byName), unmatched: [], byName }
          }
        }
      } catch {
        // fall through to the third-party payload
      }
      try {
        const res = await fetch('https://datanepal.org/data/place_boundaries.json', {
          headers: HEADERS,
          next: { revalidate: 86400 },
        })
        if (!res.ok) return empty
        const rows = (await res.json()) as BoundaryRow[]
        const features: Record<string, unknown>[] = []
        const byName: Record<string, Record<string, unknown>> = {}
        for (const r of rows) {
          if (Number(r.admin_level) !== 2 || !r.name_en || !r.geometry_geojson) continue
          try {
            const geom = JSON.parse(r.geometry_geojson) as Record<string, unknown>
            if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue
            const feat = { type: 'Feature', properties: { name: r.name_en }, geometry: shiftGeometry(geom) }
            features.push(feat)
            byName[normName(r.name_en)] = feat
          } catch {
            // skip malformed geometry, keep the district usable via centroid
          }
        }
        return { geojson: { type: 'FeatureCollection', features }, matched: [], unmatched: [], byName }
      } catch {
        return empty
      }
    })()
  }
  return polyCache
}

/** Fallback districts derived from bundled polygons when the API is unreachable:
 *  bbox is exact (from geometry), centroid is the bbox center — good enough
 *  for pins, zoom and filtering. Drill-down never depends on the network. */
export function districtsFromPolygons(local: LocalDistrict[]): BipadDistrict[] {
  return local.map((d, i) => {
    const geom = d.feature.geometry as { type?: string; coordinates?: number[][][] | number[][][][] } | undefined
    const rings: number[][][] = []
    if (geom?.type === 'Polygon') rings.push(...(geom.coordinates as number[][][]))
    else if (geom?.type === 'MultiPolygon') {
      for (const poly of geom.coordinates as number[][][][]) {
        let biggest = poly[0] ?? []
        for (const ring of poly) if (ring.length > biggest.length) biggest = ring
        rings.push(biggest)
      }
    }
    const pts = rings.flat()
    const lons = pts.map(p => p[0])
    const lats = pts.map(p => p[1])
    const bbox: [number, number, number, number] | null =
      lons.length ? [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)] : null
    return {
      id: 1000 + i,
      name: d.name,
      province: d.province,
      lat: bbox ? (bbox[1] + bbox[3]) / 2 : 28.4,
      lon: bbox ? (bbox[0] + bbox[2]) / 2 : 84.2,
      bbox,
    }
  })
}
export function provinceBbox(districts: BipadDistrict[]): [[number, number], [number, number]] | null {
  const boxes = districts.map(d => d.bbox).filter((b): b is [number, number, number, number] => !!b)
  if (!boxes.length) return null
  return [
    [Math.min(...boxes.map(b => b[1])), Math.min(...boxes.map(b => b[0]))],
    [Math.max(...boxes.map(b => b[3])), Math.max(...boxes.map(b => b[2]))],
  ]
}

export type LocalDistrict = {
  /** Title-case display name, e.g. "Panchthar" */
  name: string
  /** District headquarters, e.g. "Phidim" */
  hq: string
  /** App province display name */
  province: string
  feature: Record<string, unknown>
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
}

let provinceCache: Promise<{ type: string; features: Record<string, unknown>[] }> | null = null

/** All 7 province outlines from the okfnepal shards
 *  (`/public/geo/provinces/<slug>.geojson`, 46-73KB each after dissolving) —
 *  dissolved from the same districts, which are dissolved from the same
 *  municipality boundaries, so province, district and palika edges share
 *  vertices (sub-metre, measured). Properties normalized to
 *  `{ id: <1-7>, name: <app name> }` to match existing numeric-id consumers.
 *  Fetched once in parallel, cached. */
export function fetchProvinceShapes(): Promise<{ type: string; features: Record<string, unknown>[] }> {
  if (!provinceCache) {
    provinceCache = (async () => {
      const empty = { type: 'FeatureCollection', features: [] as Record<string, unknown>[] }
      try {
        const slugs = ['koshi', 'madhesh', 'bagmati', 'gandaki', 'lumbini', 'karnali', 'sudurpashchim']
        const parts = await Promise.all(
          slugs.map(s => fetch(`/geo/provinces/${s}.geojson`, { next: { revalidate: 86400 } }).then(r => (r.ok ? r.json() : null)).catch(() => null)),
        )
        const features: Record<string, unknown>[] = []
        for (const part of parts) {
          const feats: { properties?: { PROVINCE?: number; PR_NAME?: string }; geometry?: { type?: string; coordinates?: unknown } }[] = part?.features ?? []
          for (const f of feats) {
            const num = Number(f?.properties?.PROVINCE)
            if (!num || (f.geometry?.type !== 'Polygon' && f.geometry?.type !== 'MultiPolygon')) continue
            features.push({
              type: 'Feature',
              properties: { id: num, name: PROVINCE_NUM_TO_NAME[num] ?? String(f.properties?.PR_NAME ?? '') },
              geometry: shiftGeometry(f.geometry),
            })
          }
        }
        return features.length ? { type: 'FeatureCollection', features } : empty
      } catch {
        return empty
      }
    })()
  }
  return provinceCache
}

let localCache: Map<number, Promise<LocalDistrict[]>> | null = null

/** Municipalities (palikas) of ONE province from its bundled shard
 *  (`/public/geo/municipalities/<slug>.geojson`, 0.8–1.2MB, from
 *  openknowledgenp/localboundaries on GitHub). Fetched only when a district is
 *  opened, cached per province — never re-downloaded while navigating. */
export type LocalMunicipality = {
  /** Display name, e.g. "Dudhouli" */
  name: string
  /** Municipality type: Nagarpalika | Gaunpalika | Mahanagarpalika | Upamahanagarpalika */
  type: string
  /** Normalized app district key (normName'd), e.g. "sindhuli" */
  district: string
  feature: Record<string, unknown>
}

// Every source spells a few districts differently (BIPAD "Chitwan" vs DataNepal
// "Chitawan", okfnepal "MAKAWANPUR" vs "Makwanpur", ...). Canonicalize BOTH
// sides — municipality rows and queried district names — to one key space so
// a selected district always finds its palikas.
const CANON_DISTRICT: Record<string, string> = {
  chitwan: 'chitawan',
  dhanusha: 'dhanusa',
  kabhrepalanchok: 'kavrepalanchok',
  kavrepalanchowk: 'kavrepalanchok',
  makawanpur: 'makwanpur',
  nawalparasie: 'nawalparasieast',
  nawalparasiw: 'nawalparasiwest',
  rukume: 'rukumeast',
  rukumw: 'rukumwest',
  sindhupalchowk: 'sindhupalchok',
  tehrathum: 'terhathum',
  kapilvastu: 'kapilbastu',
  parasi: 'nawalparasiwest',
  easternrukum: 'rukumeast',
}

export function canonDistrictKey(name: string): string {
  const n = normName(name)
  return CANON_DISTRICT[n] ?? n
}

const MUNI_PROVINCE_SLUG: Record<string, string> = {
  Koshi: 'koshi',
  Madhesh: 'madhesh',
  Bagmati: 'bagmati',
  Gandaki: 'gandaki',
  Lumbini: 'lumbini',
  Karnali: 'karnali',
  Sudurpashchim: 'sudurpashchim',
}

type RawLocalFeat = {
  properties?: { DISTRICT?: string; GaPa_NaPa?: string; Type_GN?: string }
  geometry?: { type?: string; coordinates?: unknown }
}

const MUNI_TYPES = new Set(['Nagarpalika', 'Gaunpalika', 'Mahanagarpalika', 'Upamahanagarpalika'])
// Everything in the local-boundary shards that is NOT a palika is a protected
// area. The shards carry: National Park, Wildlife Reserve, Watershed and
// Wildlife Reserve, Hunting Reserve, Development Area.
const PROTECTED_TYPES = new Set([
  'National Park',
  'Wildlife Reserve',
  'Wildlife Sanctuary',
  'Watershed and Wildlife Reserve',
  'Hunting Reserve',
  'Conservation Area',
  'Buffer Zone',
  'Development Area',
])

let localRawCache: Map<string, Promise<RawLocalFeat[]>> | null = null

/** Raw local-level features of ONE province shard, shared by the palika +
 *  protected-area fetchers so the file downloads once. */
function fetchProvinceLocalRaw(slug: string): Promise<RawLocalFeat[]> {
  if (!localRawCache) localRawCache = new Map()
  const hit = localRawCache.get(slug)
  if (hit) return hit
  const p = (async () => {
    try {
      const res = await fetch(`/geo/municipalities/${slug}.geojson`, { next: { revalidate: 86400 } })
      if (!res.ok) return []
      const json = await res.json()
      const feats: RawLocalFeat[] = json?.features ?? []
      for (const f of feats) if (f.geometry) shiftGeometry(f.geometry)
      return feats.filter(f => f?.properties?.DISTRICT && f?.properties?.GaPa_NaPa && (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'))
    } catch {
      return []
    }
  })()
  localRawCache.set(slug, p)
  return p
}

function toLocalArea(f: RawLocalFeat): LocalMunicipality {
          return {
            name: String(f.properties!.GaPa_NaPa).trim(),
            type: String(f.properties!.Type_GN ?? ''),
            district: canonDistrictKey(String(f.properties!.DISTRICT)),
    feature: {
      type: 'Feature',
      properties: { name: String(f.properties!.GaPa_NaPa).trim(), type: String(f.properties!.Type_GN ?? '') },
      geometry: f.geometry,
    },
  }
}

export function fetchLocalMunicipalities(province: string): Promise<LocalMunicipality[]> {
  const slug = MUNI_PROVINCE_SLUG[province]
  if (!slug) return Promise.resolve([])
  return fetchProvinceLocalRaw(slug).then(feats => feats.filter(f => MUNI_TYPES.has(String(f.properties?.Type_GN ?? ''))).map(toLocalArea))
}

/** National parks, wildlife reserves and conservation areas (same shard —
 *  no extra download). Same LocalMunicipality shape; `type` carries the
 *  protected-area class. */
export function fetchLocalProtected(province: string): Promise<LocalMunicipality[]> {
  const slug = MUNI_PROVINCE_SLUG[province]
  if (!slug) return Promise.resolve([])
  return fetchProvinceLocalRaw(slug).then(feats => feats.filter(f => PROTECTED_TYPES.has(String(f.properties?.Type_GN ?? ''))).map(toLocalArea))
}

/** Municipalities of one district (either side's spelling resolves via the
 *  canonical key, so BIPAD "Chitwan" finds okfnepal "CHITAWAN" rows). */
export function municipalitiesOfDistrict(all: LocalMunicipality[], district: string): LocalMunicipality[] {
  const key = canonDistrictKey(district)
  return all.filter(m => m.district === key)
}

const OKF_PROVINCE_NUM_TO_SLUG: Record<number, string> = {
  1: 'koshi', 2: 'madhesh', 3: 'bagmati', 4: 'gandaki', 5: 'lumbini', 6: 'karnali', 7: 'sudurpashchim',
}

/** District HQ locality by canonical district key, extracted from the legacy
 *  bundled shards (`/geo/districts/<n>`, the only source that carried HQ).
 *  Baking the 77 names in here means the map no longer downloads that whole
 *  shard (about 226 KB per province) on every load just for HQ tooltips. */
const DISTRICT_HQ: Record<string, string> = {
  jhapa: 'Bhadrapur', ilam: 'Ilam', panchthar: 'Phidim', taplejung: 'Taplejung',
  morang: 'Biratnagar', sunsari: 'Inaruwa', bhojpur: 'Bhojpur', dhankuta: 'Dhankuta',
  terhathum: 'Myanglung', sankhuwasabha: 'Khandbari', udayapur: 'Triyuga', khotang: 'Diktel',
  okhaldhunga: 'Siddhicharan', solukhumbu: 'Dudhkunda', saptari: 'Rajbiraj', siraha: 'Siraha',
  dhanusa: 'Janakpur', mahottari: 'Jaleshwar', sarlahi: 'Malangwa', bara: 'Kalaiya',
  parsa: 'Birganj', rautahat: 'Gaur', sindhuli: 'Kamalamai', ramechhap: 'Manthali',
  dolakha: 'Bhimeshwar', bhaktapur: 'Bhaktapur', dhading: 'Nilkantha', kathmandu: 'Kathmandu',
  kavrepalanchok: 'Dhulikhel', lalitpur: 'Lalitpur', nuwakot: 'Bidur', rasuwa: 'Dhunche',
  sindhupalchok: 'Chautara', chitawan: 'Bharatpur', makwanpur: 'Hetauda', gorkha: 'Gorkha',
  kaski: 'Pokhara', lamjung: 'Besisahar', syangja: 'Putalibazar', tanahu: 'Byas',
  manang: 'Chame', nawalpur: 'Kawasoti', baglung: 'Baglung', myagdi: 'Beni',
  parbat: 'Kusma', mustang: 'Jomsom', kapilbastu: 'Kapilvastu', nawalparasiwest: 'Parasi',
  rupandehi: 'Siddharthanagar', arghakhanchi: 'Sandhikharka', gulmi: 'Resunga', palpa: 'Tansen',
  dang: 'Tribhuwannagar', pyuthan: 'Pyuthan', rolpa: 'Liwang', rukumeast: 'Rukumkot',
  rukumwest: 'Musikot',
  banke: 'Nepalganj', bardiya: 'Gulariya', westernrukum: 'Musikot', salyan: 'Salyan',
  dolpa: 'Dunai', humla: 'Simikot', jumla: 'Chandannath', kalikot: 'Manma',
  mugu: 'Gamghadi', surkhet: 'Birendranagar', dailekh: 'Narayan', jajarkot: 'Khalanga',
  kailali: 'Dhangadhi', achham: 'Mangalsen', doti: 'Dipayal Silgadhi', bajhang: 'Jayaprithvi',
  bajura: 'Martadi', kanchanpur: 'Bhimdatta', dadeldhura: 'Amargadhi', baitadi: 'Dasharathchand',
  darchula: 'Darchula',
}

/** Districts of ONE province. Shapes come from the okfnepal district shard
 *  (`/public/geo/districts-okf/<slug>.geojson`) — dissolved from the SAME
 *  municipality boundaries, so district outlines always match palika fills.
 *  HQ names come from `DISTRICT_HQ` above. The legacy bundled shard
 *  (`/geo/districts/<n>`) is fetched ONLY as a fallback when the okf shard
 *  cannot be loaded. Fetched only when the province is opened, cached per
 *  province. */
export function fetchLocalDistricts(provinceNum: number): Promise<LocalDistrict[]> {
  if (!localCache) localCache = new Map()
  const hit = localCache.get(provinceNum)
  if (hit) return hit
  const p = (async () => {
    try {
      const slug = OKF_PROVINCE_NUM_TO_SLUG[provinceNum]
      const okfRes = await fetch(`/geo/districts-okf/${slug}.geojson`, { next: { revalidate: 86400 } })
      if (okfRes.ok) {
        const json = await okfRes.json()
        const feats: { properties?: { DISTRICT?: string; STATE_CODE?: number }; geometry?: { type?: string; coordinates?: unknown } }[] =
          json?.features ?? []
        const districts = feats
          .filter(f => f?.properties?.DISTRICT && (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'))
          .map(f => {
            const districtName = String(f.properties!.DISTRICT)
            return {
              name: titleCase(districtName),
              hq: DISTRICT_HQ[canonDistrictKey(districtName)] ?? '',
              province: PROVINCE_NUM_TO_NAME[Number(f.properties!.STATE_CODE)] ?? PROVINCE_NUM_TO_NAME[provinceNum] ?? '',
              feature: { type: 'Feature', properties: { name: titleCase(districtName) }, geometry: shiftGeometry(f.geometry) },
            }
          })
          .filter(d => d.name && d.province)
        if (districts.length) return districts
      }
    } catch {
      // okf shard unavailable: fall through to the legacy bundled shard
    }
    try {
      const oldRes = await fetch(`/geo/districts/${provinceNum}.geojson`, { next: { revalidate: 86400 } })
      if (!oldRes.ok) return []
      const oldJson = await oldRes.json()
      const oldFeats: { properties?: { DISTRICT?: string; HQ?: string }; geometry?: { type?: string; coordinates?: unknown } }[] =
        oldJson?.features ?? []
      return oldFeats
        .filter(f => f?.properties?.DISTRICT && (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'))
        .map(f => {
          const districtName = String(f.properties!.DISTRICT)
          return {
            name: titleCase(districtName),
            hq: DISTRICT_HQ[canonDistrictKey(districtName)] ?? titleCase(String(f.properties?.HQ ?? '')),
            province: PROVINCE_NUM_TO_NAME[provinceNum] ?? '',
            feature: { type: 'Feature', properties: { name: titleCase(districtName) }, geometry: shiftGeometry(f.geometry) },
          }
        })
        .filter(d => d.name && d.province)
    } catch {
      return []
    }
  })()
  localCache.set(provinceNum, p)
  return p
}

