# Drishti MapLibre map: rendering research report 2 and applied fix plan

Date: 2026-12-12 · Scope per owner correction: the MapLibre component
(`components/national-map-3d.tsx`) **is** the normal map. Flat at pitch 0 it is the
2D-like cartographic view; tilting is what makes it 3D. The Leaflet renderer is a
separate view and is explicitly out of scope for this round. Report 1
(`docs/map-performance-report-2026-12-12.md`) covered the audit and first benchmarks;
this report adds internet research on newer data sources and tile technologies, fresh
benchmarks of the alternatives from the Nepal network, the chosen stack, and what was
then applied in code.

Method note: web search was quota-blocked (HTTP 402) on 2026-12-12, so research went
straight to primary documentation (MapLibre docs and style spec, Protomaps PMTiles,
AWS Open Data registry, Overture Maps, Microsoft Global Building Footprints, Google
Open Buildings, OpenFreeMap live TileJSON/styles). Every load-bearing claim below that
could be tested was tested with curl from Shubham's PC.

## 1. What the research changed

### 1.1 Buildings: three sourced datasets, one clear winner for later

- **Overture Maps Buildings** (docs.overturemaps.org/guides/buildings): monthly
  releases, GeoParquet on S3 (`s3://overturemaps-us-west-2/release/<date>/theme=buildings/type=building/`)
  and Azure. Conflated from OpenStreetMap first, then Esri Community Maps, national
  datasets, and ML roofprints (Microsoft, Google Open Buildings). Carries `height` and
  `num_floors` where known. This is the best long-term source for a self-hosted Nepal
  buildings PMTiles: one DuckDB bbox query over the parquet, then tippecanoe.
- **Microsoft Global Building Footprints**: ~1.4B footprints, CDLA Permissive 2.0.
  The 2024-03-26 release added 7M footprints for Nepal (with heights for only a subset;
  unmeasured heights now read `null`). Distribution is quadkey-partitioned `.csv.gz`
  GeoJSONL via `dataset-links.csv`. Good raw material, but Nepal heights coverage is
  thin and files need stitching.
- **Google Open Buildings v3**: covers Nepal (also Bhutan, Bangladesh, India, etc.),
  polygons plus confidence, no heights at all, CSV shards by S2 cell, CC-BY or ODbL.
  Footprints only; extrusion heights would have to be invented.

Verdict: Overture is the pipeline source when we build the Nepal PMTiles (Phase 2,
§4). Microsoft Nepal tiles are the fallback if Overture heights disappoint locally.

### 1.2 DEM: the EU replica is not public, us-east terrarium stays

AWS Terrain Tiles (Mapzen, registry.opendata.aws/terrain-tiles) lists two buckets:
`elevation-tiles-prod` (us-east-1, current) and a replication
`elevation-tiles-prod-eu` (eu-central-1). Tested 2026-12-12 from Nepal in three URL
forms (virtual-hosted eu-central, path-style eu-central, global endpoint): **403 on
every public form**. The replica exists but is not publicly readable here, so no
Frankfurt shortcut. Also tested:

- `demotiles.maplibre.org/terrain/...`: 404 outside its demo area. Not a global host.
- MapTiler terrain tiles: 403 without a key.

Copernicus DEM GLO-30/GLO-90 sits on AWS **eu-central-1** as Cloud Optimized GeoTIFFs
(registry.opendata.aws/copernicus-dem, Sinergise). GLO-30 is a 30 m **surface** model
(surface includes buildings and vegetation, vintage 2011-2015 imagery). It is the
right raw material for a self-hosted Nepal DEM PMTiles later, but generating
terrarium PNG tiles nationwide to z14+ is thousands of tiles and hundreds of MB to GB
(z12 alone is roughly 5,000 tiles for the Nepal bbox); that is a deliberate Phase 2
project, not a quick config change. The felt problem today (first tilt waits ~1 s per
tile) is solved cheaper by prefetch warm-up plus tile-cache sizing (§3).

### 1.3 Imagery: Esri stays, EOX and GIBS are not drop-in replacements

- **EOX s2cloudless-2020** (`s2maps-tiles.eu` WMTS): 403 from this network with and
  without a browser Referer; the alternate host `tiles.s2maps.eu` does not resolve.
  Whatever its former openness, it is not hotlinkable from here today. Its native
  resolution (Sentinel-2, 10 m) would cap around z14-15 anyway.
- **NASA GIBS** Blue Marble: 400 on the tested matrix set; GIBS layers are date-named
  and low native zoom. Not suitable as a street-level base.
- **Esri World Imagery** remains the fastest free source from Nepal (0.2 s tiles,
  report 1) with a place-dependent native ceiling (KTM z19, Jomsom z18; grey
  2,521-byte placeholder beyond). Google stays sharpest to z20 at ~0.8 s TTFB but is
  an unsupported endpoint (terms grey area); using it needs an explicit owner decision
  and is **not** applied here.

### 1.4 PMTiles: the Phase 2 shape for both buildings and DEM

PMTiles (protomaps.com/docs/pmtiles) is a single-file tile archive served over HTTP
Range Requests from dumb static storage (S3, R2, any static host). For Drishti that
means: one `nepal-buildings.pmtiles` (vector, maxzoom 16) and eventually one
`nepal-dem.pmtiles` (terrarium PNG tiles), both immutable-cached at Cloudflare,
fetched only for the tiles in view, no tile server to run on the 1 GB VM. Creation is
`tippecanoe` (GeoJSON to MBTiles/PMTiles directly) and `pmtiles convert`. Consumption
in MapLibre is the `pmtiles` JS protocol plugin. This is the architecture to build
next; it is not needed to fix today's felt bugs.

### 1.5 OpenFreeMap facts verified live (settles the buildings question)

- Planet TileJSON: `minzoom 0, maxzoom 14`, tiles carry
  `Cache-Control: max-age=315360000` (10 years). Vector tiles are effectively
  immutable web cache citizens.
- TileJSON `building` layer fields: `colour`, `hide_3d`, `render_height`,
  `render_min_height`. Exactly the properties the kept Drishti graft paints.
- Kathmandu z14 tile (current snapshot template): 395,230 B gz, raw bytes contain
  both `building` and `render_height`. Jomsom z14: 25,346 B gz, also contains them.
- OpenFreeMap's own **liberty** style defines `building-3d` as fill-extrusion with
  `minzoom: 14`, filter `!has hide_3d`, base `render_min_height`, height
  `render_height`, opacity 0.8. That is the authoritative confirmation that the fix
  for our inert layer is `minzoom: 14` (vector overzoom above 14), matching their
  production style.
- Glyphs: liberty style uses `https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf`.
  Tested: `Noto Sans Regular` and `Noto Sans Bold` return 200 in ~0.1 s;
  `Open Sans Regular` 404s there. So the missing-glyphs fix is that URL plus Noto
  Sans font stacks on our three symbol layers.

### 1.6 MapLibre platform notes used

- Style spec sky: `atmosphere-blend` supports a zoom interpolate expression and is
  documented as best interpolated with zoom (the spec example fades it out by z12).
  That gives a horizon sky on wide tilted views with no fog veil at street level.
  An early draft of this pass switched to Mercator on the theory that curvature
  is invisible at Nepal's extent; the owner rejected that (flat earth look), so
  globe projection is kept and the sky atmosphere sells the limb.
- Map options verified in the installed v6 types: `pixelRatio`, `maxTileCacheSize`,
  `maxTileCacheZoomLevels`, `refreshExpiredTiles`, `fadeDuration` (symbol-label fade
  only, default 300), `setMaxZoom`, raster paint `raster-fade-duration` (default 300).

## 2. Fresh benchmarks (2026-12-12, Nepal network, curl)

DEM terrarium tiles, 2 runs each, `code bytes ttfb total`:

| Host | KTM z12 | KTM z14 | JOM z12 | JOM z14 |
|---|---|---|---|---|
| us-east S3 (current) | 200 · 41,848 B · 0.92 s / 1.07 s | 200 · 96,718 B · 0.92-0.96 s | 200 · 60,143 B · 0.95 s | 200 · 114,854 B · 0.92-0.99 s |
| eu-central replica | 403 (all URL forms) | 403 | 403 | 403 |
| demotiles.maplibre.org | 404 | 404 | 404 | 404 |

Imagery alternatives: EOX s2cloudless 403 at z14/z15 (KTM and Jomson, with and
without Referer), `tiles.s2maps.eu` DNS 000; GIBS Blue Marble 400. Neither is a
drop-in today. Esri and Google numbers are in report 1 §2.1 and unchanged.

Conclusion: there is no faster free public terrarium host reachable from Nepal right
now. The win is warming the browser cache before the user tilts, and keeping decoded
tiles around when zooming back out.

## 3. Applied in this pass (MapLibre map only)

Renderer (`components/national-map-3d.tsx`):

1. **Buildings live**: `atlas-buildings` minzoom 15 to 14 (OpenFreeMap liberty
   parity), visibility by pitch latch (on at 25 or above, off at 15 or below).
   The latch reconciles against the layers' actual visibility on pitch, zoom-end,
   move-end, load, and idle events (writes only on mismatch): a transitions-only
   latch was verified in-browser to miss a deep-linked `?pitch=45` entirely
   (pitch events fired while the style was still loading are skipped), leaving
   buildings and terrain off at 45 degrees. Colour is sanitised too: only hex
   OSM `colour` values are used, pure named colours (`blue` on a 43 m tower,
   `black` on a 44 m tower) fall back to muted concrete over satellite.
2. **Glyphs**: style now declares the OpenFreeMap fonts URL; symbol layers use
   `Noto Sans Regular` (point and admin labels) and `Noto Sans Bold` (cluster
   counts). Labels render instead of silently vanishing.
3. **Terrain latch + zoom-shaped exaggeration**: terrain on at pitch 15 or above, off
   at 8 or below (no flapping while orbiting near the threshold); exaggeration roofs
   by zoom (1.3 below z9, 1.15 below z11, 1.05 below z13, 1.0 above) so street-level
   relief is photographic, not rubbery. Hillshade tied to the same latch.
4. **DEM warm-up**: 4 s after load, on pitch start, and debounced after
   move-end, the viewport's terrarium tiles at the terrain zoom level (clamped z5-z12,
   hard-capped at 24 new tiles per burst, deduped per session) are fetched into the HTTP cache ahead
   of the tilt. First tilt stops waiting on S3 us-east. The delayed, capped burst
   keeps prefetch from competing with the imagery tiles on screen.
5. **Projection and sky**: globe projection kept (round-earth limb when orbiting
   wide); sky kept but `atmosphere-blend` fades from 0.9 at country zooms to 0 by
   z14. Crisp distance, still a sky at the horizon.
6. **Zoom feel**: wheel rate 1/420 to 1/250; map `fadeDuration: 0` removed (label
   fades back to the 300 ms default); raster layer fade set to 150 ms so new tiles
   settle fast without a hard pop; per-basemap map maxZoom is now source maxzoom + 2
   (satellite 18 to z20 overzoom max, instead of inviting 4x overstretched mush to
   z22), updated on basemap switch. A `?pitch=` URL param (0-85, alongside lat/lng)
   opens a pre-tilted view with the terrain/buildings latches engaged on load.
7. **Tile cache**: `maxTileCacheZoomLevels: 8` (default 5) and
   `refreshExpiredTiles: false`, so zooming back out reuses warm tiles instead of
   revalidating over the network.
8. **Retina spend**: `pixelRatio` capped at 2 (DPR 3 phones stop burning fill rate on
   a third scale step that 256 px imagery cannot use); antialias kept for building
   edges, powerPreference high-performance requested.
9. **Gesture hygiene**: shift-drag tilt throttled through rAF; compass sync returns
   the previous state when rounded pitch/bearing are unchanged; heat layers hide
   during camera movement and return on settle; popups are tracked in one ref and
   removed before the next opens (they used to accumulate); the WebGL2 probe canvas
   now loses its context.

Shell (`components/national-map.tsx`, only where it was sabotaging the 3D view):

10. **Layer toggles no longer destroy the renderer**: `toggle()` and the non-geo
    branch of `selectAtlasFeature()` both forced `setMapMode('2d')`, remounting
    MapLibre/Leaflet on every layer tap and feature click. Both calls are gone; the
    3D map stays put (rain/PM2.5 native heat layers already exist in 3D, and detail
    panels render over either renderer). The explicit 2D/3D buttons and the WebGL
    fallback switch are untouched.
11. **3D move sync guarded**: the inline unguarded `onMove` at the mount site now
    reuses the existing `handleMapMove` (epsilon-guarded center, exact-zoom bail-out),
    the same handler Leaflet uses.
12. **Admin labels by zoom band**: `atlasAdminLabels` recomputes on band
    (below 7.5 / 7.5-11.5 / above) and primitive place keys, not on every
    continuous zoom float or object identity, so ordinary zooming no longer
    re-uploads label GeoJSON into MapLibre.

Loading and caching:

13. `/geo/*` gets `Cache-Control: public, max-age=604800,
    stale-while-revalidate=86400` via `headers()` in `next.config.mjs` (province
    shards stop revalidating on every visit; data changes still land within a week,
    and ETag revalidation remains as backstop).
14. `fetchDistrictPolygons` now goes through the existing `fetchWithTimeout` (12 s)
    instead of the one unbounded mount-time fetch, and reads a **self-hosted
    snapshot** at `/geo/place_boundaries.json` (downloaded from DataNepal
    2026-12-12: 859 rows, 77 districts at admin_level 2) instead of
    `datanepal.org` at runtime. Same-origin plus the week cache in item 13
    removes a third-party hop from the mount path; refresh is a manual
    re-download when DataNepal updates boundaries.
15. `/map` server shell emits preconnect hints for the five hot origins
    (OpenFreeMap tiles and fonts are one host, Esri, S3 elevation, datanepal.org,
    bipadportal.gov.np).

16. **Label legibility** (follow-up pass): symbol labels switched to Noto Sans Bold
    sized so the halo frames the glyphs instead of drowning them (admin labels
    interpolate 11px at z6 to 14px at z12+, halo 1.7px/0.5 blur, letter-spacing
    0.03; point labels 11px bold, halo 1.6px). Selected-area text is burnt orange
    `#7c2d12` instead of dark teal, which vanished on satellite green.
17. **Rotation decoupling**: `dragRotate` movement circular to linear. Circular
    follows the pointer like a wheel (opposite spin above vs below center) and
    couples pitch into spins — measured in-browser: a sideways arc swung pitch
    0 to 78 degrees, orbiting while tilted collapsed pitch 85 to 21. Linear maps
    horizontal drag to bearing and vertical to pitch anywhere on screen
    (verified: horizontal drag now changes bearing only, pitch untouched).
18. **Click pin no longer hijacks the camera**: `handleAnchorClick` used to ease
    to pitch 70 / zoom+1 on every plain map click (measured: pitch 21 to 63,
    center and zoom moved). Pinning now only drops the anchor marker; the Camera
    panel presets/sliders pivot around it on request. Rotation slider/readout
    normalised to 0-360 (the continuous bearing state could run past +/-360
    during long spins, overflowing the slider range).

Deliberately not touched: Leaflet 2D view, default mode selection, Esri as satellite
source (Google decision stays with the owner), boundary `setData` on selection
changes (feature-state selection is Phase 2), parks single-file extract (already
documented, rebuild with the PMTiles pass).

## 4. Phase 2 pipeline (next, needs a dedicated build session)

1. **Nepal buildings PMTiles from Overture**: DuckDB with `spatial` and `httpfs`,
   read the buildings parquet release, filter to the Nepal bbox
   (80.0-88.3 E, 26.3-30.2 N), select footprint, `height`, `num_floors`, deref
   `building_part` optional. Emit GeoJSON, run
   `tippecanoe -zg -Z14 -z16 -l building --output-to-directory` or straight PMTiles,
   properties renamed to MapLibre paint expectations (`render_height` from
   `height` coalesce `num_floors * 3.2` coalesce 5). Host on R2 or same-origin
   `public/geo/nepal-buildings.pmtiles` with immutable cache; register the pmtiles
   protocol in the 3D component; layer minzoom 14 maxzoom 16 source. Compare against
   today's OpenFreeMap extrusion in Kathmandu screenshots; keep whichever reads
   better, or blend (OFM where OSM-sourced, Overture fill elsewhere is automatic in
   conflation).
2. **Nepal DEM PMTiles from Copernicus GLO-30**: download the 1x1 degree COGs
   covering Nepal from `s3://copernicus-dem-30m` (eu-central-1), mosaic, then emit
   terrarium-encoded PNG tiles. Nationwide to z12 is about 5,000 tiles (manageable,
   a few hundred MB in PMTiles); z13-15 nationwide multiplies past 80k tiles and is
   not worth it. Practical shape: PMTiles z7-z12 nationwide plus overzoom above 12
   (terrain mesh at street zoom in flat valleys barely notices; Himalayan mesh at
   regional zooms is where DEM resolution shows, and there z12 at 30 m source pixels
   is honest). Tooling: `rio-pmtiles` or GDAL plus a terrarium encoder script.
   Alternative cheaper win first: a Cloudflare-cached DEM proxy route so the ~1 s S3
   fetch is paid once per edge region, not once per user. Decide after measuring
   warm-up effectiveness in §5.
3. **Imagery**: stay Esri. If street-level sharpness in Kathmandu/Pokhara is ever
   worth paying for, the legal route is a licensed tile service (Mapbox, MapTiler,
   Bing) clipped or proxied, not the Google `vt` endpoint. Owner decision.

## 5. Verification checklist for this pass

1. `npx tsc --noEmit` clean; `bun run build` exit 0.
2. Local server + headless Edge screenshots: flat satellite country view (no terrain
   tiles fetched), Kathmandu z16 pitch 45 (buildings extruded, labels drawn, no
   glyph errors in console), basemap switch to topo (maxZoom follows), layer toggle
   in 3D **stays** in 3D with the camera kept.
3. Network tab on repeat visit: `/geo/*` served from cache (no revalidation storm);
   DEM prefetch requests appear after idle, before any tilt.
4. Real Chrome/phone pass when available: tilt timing cold vs warmed, wheel-rate
   feel at 1/250, DPR cap on the Samsung (SM-M025F), cluster labels at country zoom.

*Report 1 numbers still stand; this report supersedes its Phase 0 list where the
owner's scope correction applies (default mode and Leaflet findings parked by
decision, not forgotten).*
