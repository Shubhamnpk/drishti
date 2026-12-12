# Drishti national map: benchmark + rendering audit

Date: 2026-12-12 · Scope: `/map` — Leaflet 2D (`components/national-map.tsx`, ~220 KB source) and MapLibre 3D (`components/national-map-3d.tsx`, ~38 KB source). Owner's verdict going in: "2D is nice, 3D is bad" — zoom waits on tiles/zones, distant mountains/imagery blurry.

## Executive verdict

The 3D renderer's architecture is actually sound (canvas layers, one DOM marker, deferred terrain, dynamic import, thorough cleanup). It feels bad because of configuration and churn, not the core design:

1. **Everyone launches in 3D.** Default mode is 3D and the `?view=2d` escape hatch only works when `lat`/`lng` params are also present (`national-map.tsx:1190-1201`). Every visitor pays for MapLibre JS (~300 KB gz) + worker (551 KB raw) + CSS before first paint, even people who only ever see the flat view.
2. **Layer toggles destroy the renderer.** `toggle()` calls `setMapMode('2d')` on every toggle (`national-map.tsx:1948`), and non-geographic 3D clicks force 2D too (`:2145`). Switching remounts MapLibre or Leaflet from scratch — worker respawn, TileJSON refetch, style rebuild. That is the single most "broken" feeling interaction on the page.
3. **The new buildings layer can never draw.** It is grafted at `minzoom: 15` on the OpenFreeMap planet source, whose TileJSON declares `maxzoom: 14`. Zoom 15+ requests return HTTP 200 with **0 bytes** (verified below). One-line fix (`minzoom: 14`, tiles then overzoom crisply as vectors) — but it must be eyeballed in a real browser.
4. **First tilt waits seconds for terrain.** DEM tiles (Mapzen terrarium on S3) take 0.9–2.1 s each from Nepal before the terrain mesh can build. There is no warm-up, no edge caching, and no hysteresis around the pitch-15 threshold.
5. **Zooming past native imagery resolution is blur by construction.** Both renderers allow zoom 22 while sources cap out at 17–19 (place-dependent for Esri). Past the cap, a 256 px tile is stretched over 2×/4× the pixels. On retina phones it gets worse: the canvas renders at devicePixelRatio but raster textures stay 256 px.
6. **Zoom itself is geared slow and then re-renders everything.** Wheel zoom rate is `1/420` (`national-map-3d.tsx:385`), and every `moveend` fires an unguarded `onMove` into the giant parent, which recomputes labels and re-uploads full GeoJSON collections into MapLibre (`national-map-3d.tsx:442-459`). The 2D path already has the guarded handler — 3D just doesn't use it.

Nothing here needs a rewrite to get fast. The fix list in §6 is mostly configuration, caching headers, and removing the mode-switch death spiral. The one strategic decision is whether to keep two renderers at all (§6.3).

## Method and caveats

- **Code audits:** two parallel deep reads (2D shell + data layer; 3D renderer), then every load-bearing claim re-verified by hand against the files and the installed `maplibre-gl` v6 types (`node_modules/maplibre-gl/dist/maplibre-gl.d.ts`).
- **Network bench:** `curl` from Shubham's PC (Nepal network) on 2026-12-12, correct slippy-tile math for Kathmandu (27.7172, 85.324) and Jomsom (28.78, 83.72). TTFB here includes Nepal→CDN geography — exactly what users in Nepal feel.
- **Browser bench:** headless Edge (SwiftShader software GL) against local `next start` (:3100) and production, resource-timing entries. Network timing is representative; FPS in software rendering is not — treat fps numbers as "page was idle-alive", nothing more.
- Production is `drishti.bitnepal.net` behind Cloudflare; local server was the 2026-12-12 build of HEAD `00b76e9` plus the uncommitted buildings graft.

## 1. Browser first-load (headless Edge, resource timing)

Two local runs + one production run, default URL (which lands in 3D):

| Metric | Local run 1 | Local run 2 | Production |
|---|---|---|---|
| HTML TTFB | 11 ms | 13 ms | 168 ms |
| DOMContentLoaded | 110 ms | 276 ms | 265 ms |
| Resources fetched | 69 | 42 | 42 |
| Same-origin transfer | 1.84 MB | 1.83 MB | 1.83 MB |
| First satellite tile starts | 630 ms | 1,589 ms | 1,161 ms |
| Last tile of first screen ends | 2,201 ms | 2,119 ms | 1,770 ms |
| GeoJSON transfer (`/geo/*`) | 778,269 B | 778,269 B | 778,269 B |
| Renderer mounted | MapLibre (3D) | MapLibre (3D) | MapLibre (3D) |

Readings:

- Even on localhost, where HTML/JS are instant, the **first complete satellite screen lands at ~2.1 s**: chunk parse + worker spawn + TileJSON + parallel tile downloads (browser-observed Esri tile durations averaged 300–500 ms under 6-connection-per-host contention, worst ~0.8 s) + the mount-time `fitBounds` flight (`national-map-3d.tsx:461-464`, 900 ms).
- Production adds ~150 ms TTFB but the same ~1.8 MB same-origin payload. The 778 KB of geo is the seven province shards, revalidated every visit (see §2.3).
- One synthetic wheel-zoom during benchmarking (first session) took **5.0 s to settle** with the slowest tile at 2.3 s. Synthetic wheel events are imperfect, but the direction matches the feel: a zoom gesture is a network-bound event here, not a rendering one.

## 2. Benchmarks

### 2.1 Raster tile providers (single-tile curl, Nepal network)

Kathmandu:

| Provider | z15 | z17 | z18 | z19 | z20 | Notes |
|---|---|---|---|---|---|---|
| Esri World Imagery | 200 · 21.5 KB · 0.36 s | 200 · 16.8 KB · 0.20 s | 200 · 15.2 KB · 0.19 s | 200 · 12.3 KB · 0.22 s | **2,521 B placeholder** · 0.21 s | Fast. Real photo at z19 in KTM, grey placeholder at z20. |
| Google `lyrs=s` | 200 · 20.5 KB · 0.78 s | 200 · 16.6 KB · 0.78 s | 200 · 17.9 KB · 0.80 s | 200 · 14.1 KB · 0.80 s | 200 · 9.6 KB · 0.81 s | Real imagery to z20, but TTFB ~0.8 s on every tile. |
| Esri World Topo | — | 200 · 5.5 KB · 0.34 s | 200 · 5.1 KB · 0.50 s | 200 · 4.5 KB · 0.48 s | 2,521 B placeholder | Same 2,521-byte placeholder tile past its ceiling. |
| OpenTopoMap | 200 · 44.7 KB · 0.95 s | 200 · 21.5 KB · 0.89 s | 200 · **4.3 KB** · 0.68 s | — | — | Slowest raster. Size collapse at z18 = past native 17. |
| OSM standard | 200 · 40.2 KB · 0.16 s | 200 · 19.0 KB · 0.16 s | — | 200 · 7.4 KB · 0.14 s | **HTTP 400** | Fast + real to z19. z20 request errors (see finding F5). |

Jomsom (mountains): Esri is already serving the 2,521-byte placeholder at **z19** (x/y verified; z18 real at 12.2 KB), while Google serves real 14.7 KB imagery at z19 and 11.5 KB at z20, still ~0.8 s TTFB.

Key conclusions:

- **Esri's native ceiling is place-dependent** (KTM: z19 real / z20 placeholder; Jomsom: z18 real / z19 placeholder). The placeholder is a constant 2,521-byte tile — when users zoom into a valley and the mountains turn flat grey/blurry, this is literally a grey tile being upscaled. Hash-checked: z20 KTM, z19/z20 Jomsom, and Esri Topo z20 are the same size class of dead tile.
- **Google is sharp but slow**: ~0.8 s TTFB per tile from Nepal, every tile, no variance. With 6 parallel connections the first screen still takes ≥0.8 s of pure waiting, and zooming feels like wading. (Also a terms-of-service grey area — `mt1.google.com/vt` is not a supported public API. Decision needed before any use; see §6.4.)
- **Current defaults already chose the fast-but-capped option**: 3D satellite `maxzoom: 18` (`national-map-3d.tsx:50`), 2D `maxNativeZoom: 18` (`national-map.tsx:732`). Everything past z18 in satellite is an upscaled z18 tile → the "blurry far mountains" complaint at street level.

### 2.2 Vector + DEM tiles

| Source | Result |
|---|---|
| OpenFreeMap planet TileJSON | `minzoom 0, maxzoom 14`. Template `…/planet/20261122_124456_pt/{z}/{x}/{y}.pbf`, tiles cached ~10 years at CDN. |
| OFM KTM z13 / z14 / z15 / z16 | 200 · 107 KB (gz) · 0.11 s / 200 · **395 KB (gz)** · 0.10 s / **200 · 0 bytes** / **200 · 0 bytes** |
| OFM Jomsom z14 / z15 | 200 · 25 KB · 0.31 s / **0 bytes** |
| DEM terrarium KTM z10/z12/z14/z15 | 79 KB · 0.91 s TTFB / 42 KB · 0.91 s / 97 KB · 1.11 s / 86 KB · 1.02 s (totals 1.2–1.7 s) |
| DEM terrarium Jomsom z12/z14/z15 | 60 KB · 0.92 s / 115 KB · 0.92 s / 102 KB · 1.45 s (totals to 2.13 s) |
| DEM z16 | HTTP 404 (source `maxzoom: 15` is correct) |

- **Buildings layer is dead on arrival**: `atlas-buildings` needs z15 tiles (`national-map-3d.tsx:201`) that this source does not have at any coordinate. Roads work because their layers start at minzoom 5 and z14 tiles exist — but note a single dense KTM z14 vector tile is **395 KB gzipped**, parsed in a web worker. Toggling roads on in Kathmandu at z14 downloads several such tiles.
- **Terrain is network-bound**: every DEM tile is a ~1 s TTFB S3 (us-east) round trip from Nepal. At country zoom the mesh needs dozens of tiles; the first tilt cannot draw relief until they land. This, not GPU, is the "3D waits" experience.

### 2.3 Geo payloads and caching

Raw sizes under `public/geo/`:

- Provinces (7 shards): 313 + 401 + 335 + 420 + 432 + 589 + 314 KB = **2.80 MB raw, 776 KB gzipped** — fetched in parallel on every cold `/map` mount (`lib/district-geo.ts:225-254`, called from `national-map.tsx:1406`).
- Municipalities (7 shards): **7.03 MB raw** (~0.8–1.24 MB each, ~250–300 KB gz each). The parks layer fans out to all seven shards (`national-map.tsx:1470-1477`) ≈ **1.8 MB gz** the first time parks is switched on.
- Districts-okf shards: ~110–116 KB gz each, fetched per opened province (`lib/district-geo.ts:404-414`, plus the legacy HQ shard in parallel).
- `place_boundaries.json` (DataNepal): **393 KB gz**, fetched at mount (`lib/district-geo.ts:131-163`) — geometry strings parsed client-side — even though its polygons are only a fallback when BIPAD is unreachable.

Caching behaviour (verified headers, prod and local identical):

```
Cache-Control: public, max-age=0
ETag: W/"4c592-…"      cf-cache-status: DYNAMIC
```

Every visit revalidates all seven province shards (conditional GETs — cheap bytes, seven round trips, and on a cold Cloudflare edge the origin is hit because `max-age=0` + DYNAMIC means nothing is cached). The `next: { revalidate: 86400 }` options in browser fetches (`district-geo.ts:77,138,232,338,412`) are **no-ops in client code** — Next data-cache only applies server-side. There is no `headers()` config for `/geo/*` in `next.config.mjs` (it has only redirects/typescript/images).

### 2.4 Bundle (what `/map` actually ships)

- HTML-referenced JS+CSS for `/map`: **~1.19 MB raw** (20 chunk refs; largest single referenced JS 229 KB, app CSS chunk 338 KB raw).
- MapLibre (lazy `import()` in 3D, `national-map-3d.tsx:135`): chunk **1.09 MB raw / 300 KB gz**; worker `maplibre-gl-worker.mjs` **551 KB raw**; CSS 71.6 KB raw.
- **But** `national-map.tsx:34` statically imports `NationalMap3D` and `:36` statically imports the MapLibre CSS — so the 3D component code + 71.6 KB CSS ride in the initial atlas chunk even for a visitor who lands in 2D. Leaflet (148 KB raw) + react-leaflet ride in the same chunk. Result: **both engines ship, one is used.**
- A 12.47 MB chunk exists in the build output but is **not** referenced by `/map` (it belongs to the leaders route) — checked, not map cost.
- Serialised first-paint chain: HTML → atlas chunk (both engines' code) → (default-3D) MapLibre chunk + worker spawn + TileJSON → tiles. Geo fetches only start after the atlas chunk hydrates (`national-map.tsx:1404`). Nothing is preconnected: `app/map/page.tsx` is a bare shell, and no `preconnect` hints exist anywhere.

## 3. Why zooming waits (the chain, end to end)

Follow one fast zoom-in in 3D today:

1. **The wheel is geared down.** `scrollZoom.setWheelZoomRate(1/420)` (`national-map-3d.tsx:385`) needs several times more wheel travel than typical settings (`1/250` is the common "slower than default" example in MapLibre docs; default is faster still). Users perceive this as the map being reluctant to zoom — then they fling the wheel and overshoot into deep zoom, where everything below bites.
2. **New tiles are network requests.** Esri ~0.2–0.4 s in-browser under load, Google ~0.8 s, OpenTopoMap ~0.9 s, DEM ~1–2 s. Raster replacement has no cross-fade configured at source level (see F8 note on `fadeDuration`), so missing tiles show background/blank until they pop in.
3. **Terrain mesh rebuilds.** Crossing pitch 15 calls `setTerrain` (`national-map-3d.tsx:288`) and MapLibre must fetch DEM tiles for the whole viewport and rebuild the elevation mesh. Every zoom change while tilted re-fetches/re-meshes at the new level. The hillshade layer is tied to the same DEM (`:174`).
4. **Vector parse.** Roads/buildings come from OpenFreeMap z14 tiles (395 KB gz for one Kathmandu tile), decompressed and decoded in workers. Worker pool size in v6 is an internal static (`WorkerPool.workerCount`, installed types line 3182) with no public setter found — actual parallelism should be confirmed in a real browser before relying on it.
5. **The gesture ends by re-rendering the app.** `moveend` → inline `onMove` (`national-map.tsx:2177`) → `setCenterCoord`/`setZoomLevel` with no epsilon guard (the 2D handler at `:1872-1878` has one; 3D doesn't reuse it) → the ~3,800-line parent re-renders → `atlasAdminLabels` recomputes (walks `featureCenter` over geometries, deps include the `viewportPlace` object at `:2074`) → child effects call `setData` with full FeatureCollections for boundaries, labels, and points split into three passes (`national-map-3d.tsx:442-459`). MapLibre re-uploads and re-indexes every feature after every gesture. Zooming feels like it "computes the new zone" because, in React terms, it literally does.
6. **Labels pop.** Map `fadeDuration: 0` (`national-map-3d.tsx:153`) disables the symbol fade animation (per installed v6 types this option governs label collision fading, default 300 ms; it does not affect raster cross-fade). With zero fade, labels and clusters snap instead of settling.

In 2D the chain is shorter (Leaflet tiles + settle-guarded state), which is exactly why 2D feels nice.

## 4. Why distant places look blurry

Five separate causes, in impact order:

1. **Past-native overzoom (biggest).** Satellite maps cap at z18 in config; Esri's real-neighbourhood ceiling is place-dependent (z18–z19 over Nepal, shipped as a grey 2,521-byte tile beyond it). Zoom 19–22 stretches 256 px tiles 2–8×. Mountains around Jomsom hit the grey tile at z19; households in KTM get soft upscales from z19 on. This is a data ceiling, not a rendering bug — no setting makes a stretched 256 px texture sharp. Options are a higher-resolution imagery source (§6.4), not canvas tricks.
2. **Retina phones get 256 px textures on a DPR canvas.** Map `pixelRatio` defaults to `devicePixelRatio` (installed types, `MapOptions.pixelRatio`). The canvas backing store scales up, but the raster source is `tileSize: 256` (`national-map-3d.tsx:178`), so imagery is bilinearly stretched 2–3× on phones while vector text stays crisp — imagery looks *relatively* blurrier on the devices people actually hold. 512 px / `@2x` tile variants exist for OSM-standard tiles, not for Esri's fixed 256 px matrix.
3. **DEM ceiling + exaggerated relief.** DEM source `maxzoom: 15` overzooms past z15; combined with flat exaggeration 1.25 (`:288`) slopes look rubbery rather than photographic. Satellite-on-terrain at distance also suffers texture stretching along the tilt axis (foreshortening) — inherent to draping a raster over a mesh, softened by better DEM resolution, not more exaggeration.
4. **Globe projection + sky/fog at country scale.** `setProjection({type:'globe'})` plus sky/fog blending (`:160-169`) is tuned for planetary views; at Nepal scale the horizon/fog gradient slightly veils distant terrain. Mercator with no sky is the crisper country-scale choice.
5. **2D basemap caps missing.** In Leaflet, `osm` and `topo` have no `maxNativeZoom` (`national-map.tsx:706-734`) while `TileLayer maxZoom={22}` (`:2193`) — requests past OSM z19 return HTTP 400 (bench-verified), past OpenTopoMap z17 return mush. Leaflet then shows empty/wrong tiles instead of a clean upscale.

Note the tension: capping `pixelRatio` (an audit suggestion for low-end GPUs) trades *vector* crispness for speed. The crispness fix is tile resolution, not canvas resolution. Decide per device class (§6.2).

## 5. Findings (ranked)

### P0 — fix first, these are the felt bugs

**F1. Default mode is 3D; `?view=2d` is broken.** `initialMapView` returns `null` unless `lat`+`lng` are present (`national-map.tsx:1188-1202`), and mode initialises to `'3d'` whenever `initialMapView?.mapMode` isn't `'2d'` (`:1288`). A plain `/map?view=2d` link still opens 3D + downloads MapLibre. Fix: parse `view` independently of coordinates; default to 2D (or flat-Mercator MapLibre, §6.3).

**F2. Every layer toggle force-switches to 2D, remounting the renderer.** `toggle()` begins with `setMapMode('2d')` (`:1946-1948`) — yes, even toggling a layer *off*, even in 2D mode (no-op there). In 3D, toggling roads/rain/parks destroys the MapLibre instance (worker, sources, camera) and boots Leaflet. Same for non-geographic 3D feature clicks (`:2143-2145`). Users experience "I tapped a layer and the whole map restarted". Fix: delete both calls; make 3D interactions first-class (rain/pm25 heat layers already exist in 3D, `:214-217`).

**F3. Buildings extrusion is inert (source has no z15 tiles).** `atlas-buildings` `minzoom: 15` (`national-map-3d.tsx:201`) on a TileJSON `maxzoom: 14` source; z15 = 0 bytes (bench §2.2). Fix now: `minzoom: 14` (MapLibre overzooms the z14 vector tiles — geometry stays vector-crisp, detail is z14-simplified) and raise visibility gate from pitch ≥10 with hysteresis (§6.2). Medium-term: a Nepal-clipped buildings PMTiles (OSM extract) at maxzoom 16, same-origin or R2 (§6.4).

**F4. Terrain has no hysteresis, no warm-up, and layout writes on every pitch tick.** `applyTiltedTerrain` (`:286-295`) enables terrain at pitch ≥15 and disables below it — orbiting near 15° flaps `setTerrain` on/off. `setLayoutProperty` for hillshade/buildings runs on *every* `pitch` event even when nothing changed. First tilt waits ~1–2 s on cold DEM tiles. Fix: latch on ≥15, off ≤8; guard layout writes by current visibility; start a DEM prefetch when pitch starts rising (or idle-preload coarse z10–12 countrywide tiles once); consider exaggeration ramp down with zoom (1.25 flat is cartoonish at street level — audit suggests ~1.0).

**F5. Zoom ceilings misconfigured in 2D.** `osm`/`topo` lack `maxNativeZoom` (§4.5); MapContainer `maxZoom={22}` + `TileLayer maxZoom={22}` (`:2182,2193`). OSM z20 → HTTP 400 verified. Fix: `maxNativeZoom` for every basemap (osm 19, terrain 17 already there, topo 19 per Esri matrix, satellite 18) and map `maxZoom = native+1` per basemap. In 3D the per-source caps are right (`national-map-3d.tsx:50-62`) but map `maxZoom: 22` (`:146`) invites 4× overstretch — cap per basemap instead.

**F6. First paint waits on ~1.17 MB gz of geo + a 393 KB parse, behind the JS chunk.** Mount effect (`national-map.tsx:1404-1431`) fires province shards (776 KB gz), BIPAD districts, `place_boundaries.json` (393 KB gz, stringified geometries parsed per row), quake risk, district IDs. Geo fetch starts only after the atlas chunk downloads and hydrates; the loader (`national-map-loader.tsx:5`) just shows a spinner. Fix: kick `fetchProvinceShapes()` from the loader so downloads overlap chunk fetch (module singletons make it free); replace 7 shards for first paint with one simplified national outline (~50–100 KB pre-generated); defer `place_boundaries` until actually needed (it's a fallback); add `preconnect` for the five hot origins (Esri, OpenFreeMap, S3 DEM, datanepal.org, bipadportal.gov.np) in `app/map/page.tsx`.

**F7. `/geo/*` has no HTTP caching; client `revalidate` options are decoration.** `Cache-Control: public, max-age=0` + `cf-cache-status: DYNAMIC` (§2.3). Every visit revalidates 7–14 shard requests. Fix: `headers()` in `next.config.mjs` — `/geo/*` → `public, max-age=604800, stale-while-revalidate` (shapes change rarely; version-bust by renaming on data updates, or short max-age + ETag revalidation which already exists). Also route `fetchDistrictPolygons` through the existing `fetchWithTimeout` (12 s) — today it's the one mount-time fetch with no timeout (`district-geo.ts:136`), so a stalled datanepal.org can hang a promise forever.

**F8. 3D `onMove` loop re-renders the app and re-uploads all GeoJSON per gesture.** Inline handler (`national-map.tsx:2177`) → unguarded setState → parent render → `atlasAdminLabels` memo depends on `viewportPlace` object identity (`:2074`) and raw `zoomLevel` → child `setData` ×3 sources (`national-map-3d.tsx:442-459`). `atlasBoundaries`/`atlasPoints` memos likewise depend on broad state (`:2088,2112`) so any feed arrival rebuilds every point. Fixes: reuse the guarded 2D `handleMapMove` (`:1872`); derive labels from selected ids + zoom *bucket* (province/district/palika bands), not continuous zoom/place object; `React.memo` the 3D child ignoring dead `center`/`zoom` props (they're only consumed at construction, `national-map-3d.tsx:141-142`); diff-guard `setData`; longer-term, feature-state selection instead of geometry re-upload (the discarded-pass technique: numeric id blocks + `promoteId`, with its two known traps — shared `properties.id` collisions, and never gate `setFeatureState` on `isStyleLoaded()` right after `setData`).

### P1 — real wins, slightly more work

**F9. Symbol labels probably never render: no `glyphs` in the style.** Style object (`national-map-3d.tsx:140`) has no glyphs URL, yet three symbol layers use `text-field` (`:219` cluster counts, `:225` point labels, `:226` admin labels with `text-font: ['Arial']`). MapLibre needs a glyphs endpoint to draw any text. **Verify in real Chrome console** (expect glyph warnings); fix by pointing `glyphs` at a hosted font stack (e.g. demotiles/protomaps PBFs) or generating a tiny self-hosted glyph set for the label alphabet. This may be part of why 3D feels emptier than 2D, where Leaflet DivIcons always draw.

**F10. DPR canvas × 256 px tiles (+ MSAA) is the wrong spend on phones.** `antialias: true` (`:152`) + default `pixelRatio = devicePixelRatio` renders 4–9× the pixels of 2D Leaflet for zero extra imagery sharpness. Audit recommendation: cap pixelRatio 1–1.5 (or by `matchMedia('(pointer: coarse)')`/hardwareConcurrency) and drop antialias on low-power devices; keep full DPR on desktop where vectors/text benefit. Crispness on retina must come from 512/@2x tiles where providers offer them (OSM), not canvas scaling.

**F11. Globe + sky/fog is planetary dressing at country scale.** `setProjection(globe)` + sky/fog (`:160-169`) costs horizon math and veils distance (§4.4). Mercator suits a 300×880 km pitched country view and matches the 2D basemaps' tiling exactly (mixing globe 3D with Mercator 2D bounds is another seam). Recommend Mercator; keep sky only if orbit-to-horizon is a deliberate feature.

**F12. GeoJSON layer churn in 2D (audit).** Leaflet layers keyed by selection remount on click (`key={selected}` pattern), `parks` feature object rebuilt per render, fresh `style` closures triggering style sweeps. Memoize like `muniFeatures` already is; stabilise callbacks via refs (pattern exists at `national-map.tsx:819-824`).

**F13. 2D renders points as DOM: up to ~1,500 nodes.** Hydro DivIcons ×572 + incidents up to 1,000 (`:1465`) + rain labels, no clustering (3D clusters at `clusterMaxZoom: 11`, `:187` — better). Every settle-render and every `movestart` tooltip sweep (`:851-858`) pays for node count. If Leaflet stays, cluster/canvas-render dense layers or cap by zoom/scope. If §6.3 Option A happens, this finding evaporates.

**F14. Failures are cached forever; feeds latch once per session.** Singleton promises in `district-geo.ts` never evict on empty/error (a transient 500 bricks shapes until reload); `startFeed` (`national-map.tsx:1440-1444`) only unlatches on throw, not on empty results; no `AbortController` anywhere in feed effects; rain/river sensor layers never refresh within a session. Fix: evict singleton on empty, unlatch on empty, pass signals through, add manual refresh for live sensors.

**F15. Parks layer downloads ~1.8 MB gz of municipalities to show ~20 polygons.** (See §2.3.) The discarded single-file `parks.geojson` (74 KB) solved exactly this; rebuild it as a build-time extract — it's derived data, keep the generator next to the other geo tooling.

### P2 — polish and hygiene

- **F16. Popups accumulate.** New `Popup` per click (`national-map-3d.tsx:243,252`), never tracked/removed. Track one ref, remove before adding. Also click-handler ordering: the orbit-anchor handler (`:297-313`) runs on any map click and `easeTo`s pitch 70 — feature handlers `preventDefault` but registration order decides who wins; verify a feature click doesn't also tilt the camera.
- **F17. Compass/camera state churn.** `syncCamera` setStates on every moveend + per-rAF during rotate/pitch (`:363-383`). rAF throttle is good; add "return current if rounded values unchanged" guard, or drive the needle by ref.
- **F18. Shift-drag tilt is unthrottled.** `onShiftMove` calls `map.jumpTo` per mousemove (`:335-341`). rAF-guard like `syncCameraLive`.
- **F19. Heat layers render during camera movement.** GPU cost every frame; audit suggests hiding atlas heat layers between movestart/moveend. (MapLibre heatmap is otherwise a fine native choice vs 2D's custom canvas — and 2D's margin-anchored `HeatFieldLayer` is genuinely good work worth porting its lessons, not its code.)
- **F20. Search/inspector/legend ride the giant render cycle.** Unmemoized per-keystroke filtering over projects/hydro/districts/parks (`national-map.tsx:2703-2809`), inspector IIFEs recompute per render while open. Extract memoised leaf components fed by narrow slices.
- **F21. `hasWebGL2()` leaks a context per mount** (no `loseContext()`); `once('idle')` timeout overlay is fine (pointer-events none). Cleanup is otherwise thorough (`:392-408`) — rare and welcome.
- **F22. Explicit tile-cache sizing.** Default is dynamic (~5 zoom levels of tiles per source, installed types `MapOptions`). If zoom-back-forth re-downloads are observed on phones, raise `maxTileCacheZoomLevels` deliberately; don't cargo-cult a number.

### What already works (keep)

- 2D settle-guarded move sync (`:1872-1878`) and ref-stable bridge callbacks (`:819-824`).
- Per-province lazy munis/parks: district switch = style predicate, zero refetch (`:1527-1549`) — best pattern in the file.
- 3D: deferred DEM until tilt, hidden layers don't fetch tiles (browser showed exactly 1 OpenFreeMap request — the TileJSON), clustered points, dynamic MapLibre import, rAF-throttled camera sync, exemplary cleanup.
- Loader code-splits the whole atlas (`ssr:false` dynamic) so `/map`'s HTML stays tiny.

## 6. The fix plan

### 6.1 Phase 0 — configuration only (hours, no architecture risk)

1. Parse `?view=` independently; **default 2D** (F1). Move MapLibre CSS import into `national-map-3d.tsx`; `dynamic()` the 3D component so 2D visitors never download it (F1/§2.4).
2. Delete both `setMapMode('2d')` death calls (F2). Audit the few remaining mode switches (fallback on WebGL failure stays).
3. Buildings: `minzoom: 14`; gate visibility pitch ≥35° with hysteresis (on ≥35, off ≤25) instead of ≥10 every-tick; drop vertical-gradient (cost) or keep — A/B visually (F3).
4. Terrain latch + guarded layout writes + exaggeration ~1.0–1.1 (F4). Remove map `fadeDuration: 0` (restore default 300 for label fades); set raster source fade explicitly (~200 ms) via source option/`setRasterFadeDuration` and A/B it.
5. Per-basemap zoom caps both renderers (F5): map maxZoom = native+1; fill missing `maxNativeZoom` (osm 19, topo 19).
6. Wheel rate A/B: `1/420` → `1/250` → `1/150`, pick by feel (F§3.1). 30-second experiment, big perceived difference.
7. `headers()` cache for `/geo/*` (F7); `fetchWithTimeout` for `place_boundaries` (F7).
8. Preconnects in `app/map/page.tsx`: Esri, OpenFreeMap, S3 elevation, datanepal.org, bipadportal.gov.np (F6).
9. Mercator, drop sky/fog (F11) — one-line each, instantly comparable screenshots.
10. Popup ref tracking (F16); syncCamera unchanged-guard (F17).

### 6.2 Phase 1 — data and churn (days)

1. Kick geo fetches from the loader; generate one simplified national outline for first paint; defer `place_boundaries` (F6).
2. Guarded `onMove` reuse; zoom-bucket labels; memoised 3D child; diff-guarded `setData`; then feature-state selection (F8) — known-good from the discarded pass, rebuild deliberately.
3. Glyphs endpoint + real font stack, or remove dead symbol layers (F9) — decide after console check.
4. Pixel-ratio policy by device class (F10): full DPR desktop, capped coarse-pointer; 512/@2x tiles for OSM basemap in 2D (`detectRetina` equivalent) if Leaflet remains.
5. Singleton eviction on empty, feed unlatch/abort/refresh (F14). Dedicated parks file (F15).
6. DEM warm-up: idle-prefetch coarse z10–12 DEM tiles for the Nepal bbox once (a few dozen requests, edge-cacheable), plus pitch-start prefetch. Consider putting DEM behind our own Cloudflare-cached proxy route — first-tilt cost then amortises across all users instead of every user paying S3 us-east latency.

### 6.3 The strategic decision: one renderer

- **Option A (recommended): MapLibre everywhere.** Flat pitch-0 Mercator *is* the 2D map (the file already designs for this: "flat means no terrain — Google-Maps-like", `national-map-3d.tsx:171-172`). Retire Leaflet: −148 KB JS and react-leaflet, −DOM markers (F13), −GeoJSON remount churn (F12), −mode-switch class of bugs (F2) forever. Keep Leaflet only as the no-WebGL fallback if desired. Port needs: `HeatFieldLayer` behaviour is already covered by native heatmaps; DivIcon labels become canvas symbols (needs F9 glyphs anyway); custom panes → layer ordering.
- **Option B: keep both, default 2D, lazy-3D on intent, never destroy on toggle.** Preserves the known-nice 2D feel character-for-character, at the cost of maintaining two render paths (every future layer must be built twice — which is how the current `setMapMode('2d')` hacks happened).

Either way, F1–F11 are worth doing first; they make the decision cheaper to reverse.

### 6.4 Imagery and buildings sourcing (the crispness ceiling)

Honest framing: **sharp street-level satellite over all Nepal is a data problem.** Esri tops out place-dependently at z18–19; the grey placeholder beyond is the service saying "no imagery here". Options:

| Option | Sharp to | Speed from Nepal | Cost/risk |
|---|---|---|---|
| Esri World Imagery (current) | z18–19 (place-dependent) | Fast (0.2 s) | Free public endpoint; grey past ceiling |
| Google `vt lyrs=s` | z20 real everywhere tested | Slow (0.8 s TTFB) | **ToS grey area** — unsupported endpoint, may break/rate-limit; needs owner decision |
| Self-hosted PMTiles (Maxar/Esri archive via paid tile service, clipped to Nepal, z≤18–19) | z18–19 | Fast (R2/Cloudflare) | Paid source + storage; Nepal bbox at z18 ≈ thousands of JPEG tiles — feasible on R2, not on the 1 GB VM origin |
| Hybrid: Esri base + Google detail layer only ≥z18 (toggle "high-res") | z20 where Google has it | Slow only when zoomed | Same ToS caveat; best feel/cost if accepted |

Buildings: immediate `minzoom: 14` on OFM (z14-simplified heights, vector-crisp). Proper answer: build a Nepal buildings PMTiles from an OSM planet extract filtered to `building` (plus `render_height`/`colour`/`hide_3d` to match current paint), maxzoom 16, served same-origin/R2 with immutable cache. Extraction is a one-off pipeline; tile size for Nepal should be tens of MB total, fetched only at z14+ in towns where tiles are non-empty.

Terrain: keep terrarium encoding; the win is caching (edge proxy) + warm-up, not a new DEM. If a crisper mesh is wanted later, AWS Terrain Tiles' terrarium maxzoom 15 is the ceiling of this dataset family — a Copernicus/PMTiles DEM is a Phase-3 project.

### 6.5 Verify in a real browser (paired browser was disconnected today)

1. Console on `/map` 3D: glyph warnings? (F9) Worker errors? Tile 404s at deep zoom? (F5)
2. Kathmandu z16, pitch 45: do buildings appear after the `minzoom: 14` change? Screenshot before/after.
3. Tilt timing: record `performance.now()` at first pitch ≥15 vs terrain first frame, cold vs after warm-up.
4. Zoom-settle timing snippet (paste in console after load, then zoom):
   ```js
   (() => { const t0 = performance.now(); const seen = new Set();
     new PerformanceObserver(l => { for (const e of l.getEntries())
       if (/arcgisonline|openfreemap|elevation-tiles|google/.test(e.name)) seen.add(e.name); })
       .observe({ type: 'resource', buffered: false });
     addEventListener('pointerup', () => setTimeout(() =>
       console.log('tiles since mark:', seen.size, 'ms:', Math.round(performance.now() - t0)), 3000), { once: true }); })()
   ```
5. Repeat-visit network tab: are `/geo/*` still revalidating after the `headers()` change? (Expect 304s or instant cache hits, zero origin hits.)
6. Phone (real device or throttled emulation, Moto G / 4G): wheel-rate change, DPR cap, and cluster behaviour at 572 hydro points.

## Appendix: raw numbers used above

- Tile coords: KTM z14 = (12075, 6878); JOM z14 = (12002, 6823). (An early bench pass had an operator-precedence bug producing near-pole tiles; all numbers in §2 are from the corrected rerun.)
- Esri grey tile = 2,521 bytes at KTM z20, JOM z19/z20, Esri Topo z20.
- OFM TileJSON: `maxzoom 14`; z15/z16 → 200, `Content-Length: 0`, CDN cache ~10 y. KTM z14 tile 395,230 B gz; JOM z14 25,346 B gz.
- DEM totals: KTM z14 1.67 s, JOM z15 2.13 s (single-tile curl, cold).
- Geo gz wire sizes: provinces 109,870 / 91,747 / 88,229 / 116,301 / 119,199 / 161,507 / 89,316 B (=776 KB); munis bagmati 271,032 / koshi 300,425 / karnali 249,885 B; districts-okf ~110–116 KB each; place_boundaries 392,871 B.
- Bundle: MapLibre chunk 2kg35k5jlw939.js 1,092,482 B raw, 300,172 B gz on the wire; worker 550,754 B; MapLibre CSS 71,596 B; Leaflet 147,552 B. `/map` HTML refs total ≈1.19 MB raw.
- Browser: §1 table. Headless Edge, SwiftShader; tile counts varied between runs (first-screen completion ~1.8–2.2 s both local runs) — treat as a range, not a point estimate.

*No code was changed for this report except the pre-existing buildings graft. Phase 0 is ready to implement on your word, love.*

