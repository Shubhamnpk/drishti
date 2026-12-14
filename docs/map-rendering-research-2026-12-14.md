# Why Google Earth feels instant, and what Drishti can actually copy

Research pass, 2026-12-14. Answers the open question left in `CONTEXT.md` after the 2026-12-11 and 2026-12-12 studies: how to make zoom in and out feel instant, with terrain and buildings, without waiting for the new zone to render.

Scope: mechanisms, not code. Everything here is either from a primary source (MapLibre docs and changelog, Cesium specs, Protomaps docs, Google Maps docs) or from the earlier benchmarks on this repo. Where Google's actual pipeline is closed, it says so instead of guessing.

Current stack facts used below: `maplibre-gl ^6.16.0`, Next 16.3.3, React 19, globe projection with terrain at `?pitch`, OpenFreeMap planet vector tiles for roads and buildings, terrarium DEM from the us-east host, Esri satellite with a Google fallback, all of the `/geo` boundaries self-hosted under `public/geo/`.

---

## 1. "No loading" is three different things, and only one of them is speed

It helps to separate what the eye is reacting to:

1. **Never blank.** There is always something drawn at the right place, even if it is the wrong resolution. Google Earth never shows you a grey hole; it shows you yesterday's coarse tile, then replaces it while you are still looking at it.
2. **Never wait at the new zoom.** The data for where you are going is already on the machine, or already in flight, before you ask for it.
3. **Never stall the frame.** Even with all the data in the world, a long decode or a shader compile on the main thread produces a stutter, and stutter reads as "loading" to a person.

Drishti's problem is mostly 1 and 2. The 2026-12-11 measurements say fetch time is not the villain (TTFB 6 ms locally, geometry bytes from CacheStorage) and that the perception problem shows up as the map catching up after a gesture: tile decode, DEM mesh build, `setData`, React re-render. That is 1 and 2, not 3.

---

## 2. How Google Earth actually does it

Honest split, because this matters more than a tidy answer.

**Verifiable from the outside:**

- Earth Web is WebGL with a planetary pyramid of **3D mesh terrain plus imagery**, streamed as you move, with discrete levels of detail per tile. This is the same shape as OGC **3D Tiles**, the open spec Cesium publishes and Google now serves their own photorealistic mesh through (`tile.googleapis.com/v1/3dtiles/root.json`, rendered by CesiumJS). The tiles are glTF, quadtree-indexed, geometrically simplified down the hierarchy, and compressed.
- **Every tile has an ancestor already.** The renderer draws the coarse parent immediately, and swaps in the child when it arrives. There is never an empty gap, and the swap happens between two fully drawn frames.
- **The whole planet is pre-baked.** Their imagery and mesh are already tiled, compressed and sitting on servers in every region. Nothing is computed at request time. A request for z19 in Nepal resolves to an object that already exists.
- **The client is a cache, not a viewer.** Browsers keep those tiles for a long time, so panning back over your own tracks is genuinely free. Second visits are basically instant because almost nothing is fetched.
- **Culling and streaming are hierarchical.** 3D Tiles tiles carry bounding spheres and horizon occlusion points specifically so the client can skip anything behind the globe or off screen. Only the visible wedge of the planet is ever considered.
- **Progressive refinement.** When you zoom, you get an upscaled lower level and then the sharp one. The system is allowed to look slightly soft for 200 ms, which is far better than looking empty for 2 seconds.

**Closed, and not worth pretending otherwise:** their mesh builder, their compression, their prediction of where you will look next, and the fact that they can afford a global re-bake. You will not match their data pipeline. You can match their *behaviour*, which is the part people actually notice.

**The one-line version:** they are not faster at fetching. They are faster at never showing you nothing, and their data is already warm everywhere.

---

## 3. What MapLibre already does for you, and what you are not using

### 3.1 Behaviour you get for free (verify on 6.16)

- Overzoomed ancestors: going past a source `maxzoom`, MapLibre draws the parent scaled up rather than blank, which is exactly Google's trick, one level at a time.
- Cross-fading on tile arrival, `fadeDuration` (default 300 ms). This is why the map feels calm instead of patching.
- Raster and vector tile cache, dynamic size, `maxTileCacheZoomLevels` (you set 8) and `maxTileCacheSize`.
- Worker-based tile parsing and mesh building, off the main thread.
- Globe culling of back-facing tiles.

### 3.2 Behaviour added since 6.16, in the changelog, relevant to you

- **6.17**: experimental **`sparse`** vector source option, where a missing tile is sliced from an ancestor instead of leaving a hole. This is the closest thing to Google's "never blank" as a switch you can flip.
- **6.19**: terrain tile selection caches each tile's min and max elevation, speeding up what to draw at pitch.
- **6.21**: **"Fill gaps with cached parent tiles while zooming out"** (`#9090`). The zoom-out catch-up is exactly one of your complaints, and this is the upstream fix.
- **6.22**: several DEM and terrain memory wins, fog on globe without terrain, cheaper terrain coordinate allocation.

You are on `^6.16.0` and current is `6.22.0`. All of the above are minor-version bumps inside 6.x. This is the single cheapest improvement available: upgrade, turn on `sparse` for the boundary and road sources, and re-measure.

### 3.3 Knobs almost nobody uses

- **`map.setSourceTileLodParams(maxZoomLevels, tileCountRatio)`** changes how many zoom levels are allowed on screen at once at high pitch. At pitch 60 with a globe you are currently drawing a lot more tiles than the screen can distinguish, especially at the horizon. Fewer tiles, same look, lower first-paint cost. MapLibre's own LOD example ships this as sliders, default `9` levels and `3.0` ratio.
- **`map.prewarm()`** spins up the worker pool before the first tile arrives, so the first parse is not paying worker startup. Pairs with the existing preconnect work.
- **`setMaxParallelImageRequests`** and **`setWorkerCount`**: the defaults are conservative. On a workstation you can go higher, on a phone lower. Worth a per-device setting rather than one number.
- **`fadeDuration: 0` for the satellite layer only.** Fades make vectors beautiful and rasters feel like they are loading. Dropping the fade on satellite makes imagery appear instantly, which is the Google Earth feeling, while keeping the fade on lines and polygons.
- **Pixel ratio during gestures.** Drop `setPixelRatio(1)` on `movestart`, restore on `moveend` above a threshold. It is a real trick used on mobile, and it converts a slow GPU frame into a slightly soft frame, which nobody notices mid-drag.
- **`createTileMesh` / `TileMesh`** (newer API): custom mesh terrain, the hook the quantized-mesh plugin builds on.

---

## 4. The missing piece: prefetch

MapLibre has no built-in "fetch the next zoom level while the user is still looking at this one". I checked the whole `MapOptions` surface: `maxTileCacheZoomLevels`, `maxTileCacheSize`, `refreshExpiredTiles`, `fadeDuration`, `maxCanvasSize`, `crossSourceCollisions` are all there, and no prefetch option is. Mapbox GL has one (`prefetchZoomDelta`); MapLibre does not.

So prefetch has to be built, and it is the highest-leverage thing in this whole document. Design that fits this codebase:

1. **Idle trigger.** On `idle` (not on every move), wait 400 to 600 ms, then predict.
2. **Predict the next view, not the whole world.** Two candidates only: the current viewport one zoom level in (the most common gesture after a pause is zoom in), and a one-tile ring around the current viewport at the current zoom (the most common gesture is a small pan).
3. **Fetch into the HTTP cache, not into the map.** Preload the predicted raster tiles (satellite, DEM) with `fetch()` or `new Image()`. They land in the browser cache and the map's later request is a cache hit. Use the same `Cache-Control` and viewport as the real tile URL so the key matches exactly.
4. **Bound it hard.** The 2026-12-12 DEM warm-up already proved this lesson: uncapped prefetch fired about 300 requests at country zoom. Cap at something like 12 to 24 tiles per burst, cancel on `movestart`, and never prefetch above the source's real `maxzoom` (OpenFreeMap planet stops at 14, Esri saturates around 18/19 in Nepal).
5. **Persist across visits.** A small CacheStorage tier keyed by tile URL, with a TTL and an LRU eviction, so the second visit to Kathmandu is not a cold start. This is the piece of Google's behaviour a web app can actually reproduce, and it is cheap because it lives in the browser.
6. **Skip it on metered or slow connections.** `navigator.connection.saveData` and `effectiveType` are there for exactly this.

Expected effect: the second zoom into the same place, and any pan back over territory already seen, goes from "tile pop" to "already there". That is most of what people describe as Google Earth being instant.

---

## 5. Terrain: the 0.9 to 2.1 second problem

Your measurement: terrarium DEM tiles take 0.9 to 2.1 s each from Nepal, so the first tilt waits. Two separate problems hide in that number.

**Problem A, the host.** Tiles come from a us-east bucket, so every tile crosses an ocean. Fixes, in order of cost:

- **Mapterhorn** (`tiles.mapterhorn.com/tilejson.json`) is a free, open, no-key DEM tile host that MapLibre's own 3D terrain example now uses by default. Worth a latency test from Nepal before anything else. It may simply be faster than what you have.
- **Self-host as a static file.** A Nepal-only DEM at z0 to z11 is not big. Terrarium PNGs at 256 px, roughly 2 to 6 KB each, a few thousand tiles for the country. That is a `public/dem/` pyramid of tens of megabytes, served with a week cache from the same origin that already serves `public/geo/`. Slightly larger repo, near-zero latency, no third party, and it fits the "self-host the boundaries" precedent you already set.
- Do not put a tile server on the Oracle micro VM. It has 1 GB of RAM and 390 MB available. Static files or nothing.

**Problem B, the format.** Terrarium is a raster heightmap; MapLibre decodes it and builds a mesh in a worker every time. That decode plus mesh build is CPU, and it is the part that does not shrink when the network gets faster.

Two alternatives exist now:

- **Quantized mesh** (Cesium's terrain format, `quantized-mesh-1.0`): each tile is already a triangle mesh, with 16-bit quantised vertices, zigzag delta encoding, edge indices for skirts, per-tile bounding sphere and horizon occlusion point, gzipped. The client skips the "build a mesh" step entirely and just uploads triangles. This is what Google-shaped terrain streaming looks like, and it is open. MapLibre can consume it today through the `maplibre-gl-3dtiles-terrain` plugin plus `@here/quantized-mesh-decoder`, which registers it as a `raster-dem` source. Generating Nepal from Copernicus GLO-30 is an offline job (Cesium Terrain Builder, or a Python encoder), not a runtime cost.
- **Keep terrarium, move the decode off the critical path.** The warm-up prefetch already does this. Combined with a local host it may be enough, and it is far less work than a mesh pipeline.

Recommendation: measure Mapterhorn first, then self-hosted terrarium if the repo size is acceptable, and treat quantized mesh as the Phase 3 option if terrain still feels slow after both.

---

## 6. Imagery is the ceiling, not the engine

At z20 in Kathmandu, no amount of clever client code helps, because Esri serves a 2,521-byte grey placeholder past its ceiling and Google is the only keyless source with real detail that far in. Options, stated with their real cost:

- **Stay Esri, cap the zoom honestly.** Set the satellite `maxzoom` to where real tiles end per place, and let overzoom handle the rest. Free, correct, slightly soft at the deepest zoom. This is the honest default.
- **Google at z20.** Already in the tree behind a probe and a failure counter. Works, terms are a grey area, his call. If it stays, prefetch it aggressively, because it is also the slowest source (about 0.8 s TTFB).
- **Self-hosted low zoom.** Bake Nepal satellite z0 to z12 into a PMTiles raster archive or a static pyramid. The base view then loads from your own origin and is instant, and the third-party source only handles the deep zoom where prefetch cannot save you anyway.

**PMTiles** deserves a mention on its own: one archive file, HTTP range requests, internal dedupe that Protomaps measures at 70 percent or more for a global vector basemap, cacheable as a plain static asset. For a Nepal extract of vector basemap or raster imagery it is close to the perfect shape: no tile server, no per-tile requests to a third party, just byte ranges off a CDN. This is also the clean path to a **self-hosted vector basemap** built from Overture buildings, which is already on your Phase 2 list.

---

## 7. The 3D Tiles / Cesium route, and when it is worth it

If the goal is literally "Google Earth quality", the only honest answer is: use their tiles, or build your own equivalent, and either way the renderer is CesiumJS-grade, not MapLibre.

- **Google Photorealistic 3D Tiles** through CesiumJS: a root tileset request per session (that one request is the billable one), then the renderer streams the mesh itself for up to three hours. Requires a billing account, and CesiumJS 1.91+. This gives you a photoreal Kathmandu that looks like Earth. It also means a second renderer in the app, a second interaction model, and a dependency on a paid, regionally restricted API. For a public civic data site, I would not.
- **Own 3D Tiles** (3D Tiles 1.1: glTF content directly, implicit tiling, metadata): relevant if you ever want massing models of every city, not for a country atlas. 3D Tiles 2.0 is still in development.

For Drishti, the right call is: MapLibre, one renderer, better streaming, and a photoreal mesh only if a specific user need appears. The gap between "MapLibre with warm tiles and quantized terrain" and "Google Earth" is much smaller than the gap between "MapLibre as it is today" and "MapLibre with warm tiles".

---

## 8. What I would do, in order

**Phase 0, config, half a day, no design risk**

- Upgrade MapLibre 6.16 to 6.22.
- `sparse` on the boundary and road sources, measure whether gaps disappear.
- `setSourceTileLodParams` tuned at pitch above 45.
- `fadeDuration: 0` on satellite and DEM only.
- `prewarm()` on map load, after first paint.
- Pixel ratio drop during gestures, restore on idle.

**Phase 1, prefetch and persistence, the actual fix, two to three days**

- Predict-and-prefetch on idle as described in section 4, hard capped.
- CacheStorage tier for satellite and DEM tiles, TTL plus LRU, save-data aware.
- Respect every source's real `maxzoom` so nothing fetches placeholders.
- Instrument it: count prefetch hits versus misses on a session, log p50 zoom latency before and after.

**Phase 2, terrain host, one day**

- Latency test Mapterhorn against the current host from Nepal.
- If it wins, switch. If not, self-host the Nepal terrarium pyramid under `public/dem/` with a week cache.

**Phase 3, the longer game**

- Quantized mesh for Nepal from Copernicus GLO-30, only if terrain is still the complaint.
- PMTiles basemap (vector from Overture, optional low-zoom raster), moving the base view entirely onto your own origin.

**Do not do**

- A second renderer for a photoreal experience.
- Any tile server on the micro VM.
- Uncapped prefetch. That lesson is already paid for.

---

## 9. How to prove it, since "feels fast" is not a measurement

Same protocol as 2026-12-11, so the numbers compare:

1. Cold load, clean site data, `/map`, record TTFB, DCL, first map paint, tiles painted at 1 s and 3 s.
2. Warm reload, same, count bytes transferred and cache hits.
3. Gesture test: script a wheel zoom from z11 to z16 over Kathmandu, measure time to a fully painted frame at each zoom, and frames dropped.
4. Terrain test: tilt to pitch 50 and measure time to the first frame with real elevation.
5. Pan-back test: pan away 3 viewports and back, measure bytes and time.

The target is not "zero network". It is: at every step of 3 and 4, the screen is never empty and never stutters, and step 5 costs almost nothing.

---

## 10. Sources

- MapLibre GL JS 6.22 docs, MapOptions (`maxTileCacheZoomLevels`, `maxTileCacheSize`, `refreshExpiredTiles`, `fadeDuration`, `maxCanvasSize`), no prefetch option in MapLibre.
- MapLibre changelog: 6.17 `sparse` source, 6.19 terrain elevation range caching, 6.21 cached parent tile gap filling (`#9090`), 6.22 DEM and terrain memory work.
- MapLibre examples: Level of Detail Control (`setSourceTileLodParams`), 3D Terrain, Add 3D terrain from quantized-mesh tiles (`maplibre-gl-3dtiles-terrain`, `@here/quantized-mesh-decoder`), PMTiles source, Display Performance Metrics.
- CesiumGS `quantized-mesh` spec: quantised vertex encoding, edge indices for skirts, bounding sphere and horizon occlusion point, gzipped transport.
- CesiumGS `3d-tiles`: 3D Tiles 1.1 glTF content and implicit tiling, 2.0 in development.
- Google Maps Platform, Photorealistic 3D Tiles: CesiumJS 1.91+, root tileset request billed, three hours of streaming per root request, EEA restrictions.
- Protomaps PMTiles docs: single-file archive, HTTP range requests, dedupe 70 percent plus, CDN friendly.
- Protomaps basemap docs and the MapLibre PMTiles example.
- This repo: `docs/map-performance-report-2026-12-12.md`, `docs/map-3d-rendering-report-2026-12-12.md`, `CONTEXT.md` rounds 3 and 4.
