# Search discovery and geographic profiles

The geography templates are the primary entry points for place-related web search.
Metadata identifies the administrative type and useful facts, using canonical
province, district and local-unit IDs. The visible summary uses published census
facts, not an SEO-only keyword paragraph. Existing English/Nepali preferences
and canonical URLs are unchanged.

The national atlas includes a useful HTML fallback for visitors who cannot run
the map renderer. Its public-data links also remain available in the interactive
map's legend. This does not attempt to make a full WebGL map crawlable.

The sitemap includes source-backed federal, National Assembly, provincial and
local head/deputy profiles with actual existing route IDs. The complete ward
directory remains accessible; do not add tens of thousands of near-identical
ward URLs merely to increase the sitemap count. Election and term information
must retain its provenance and avoid labeling historical results as a live roster.

## Review and measure

- Check the raw response for canonical geography titles, visible census facts,
  readable summaries, individual leader anchors, and a self-canonical URL.
- Confirm obsolete aliases redirect permanently and unknown place URLs return a
  real 404. Check that the map's fallback links work without JavaScript and that
  the interactive map still works on mobile with JavaScript.
- Submit the existing sitemap URL in Search Console only after a verified deploy.
  Inspect representative URLs and compare country/device-specific CTR, position
  and impressions across complete, comparable periods. Titles and descriptions
  may be rewritten by Google; ranking and traffic improvements are not guaranteed.
- Distinct Nepali crawlable routes with translated metadata, language alternates
  and reciprocal hreflang remain a separate localization feature. Do not add
  hreflang until the actual alternate pages exist.
