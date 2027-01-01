# Editorial stories and existing guides

The `content/blog/*.md` format now supports two editorial formats: `kind: story`
for Nepal, Explained articles and `kind: guide` (the default for existing
guides and notes). The category remains separate: the existing guide
categories, routes, search and related links are retained. The simplified search
and collapsible category, sort and featured-only controls remain. The featured
story appears once above the list when the default filters are active, and is
included in the result count.

For an original explainer, include a clear title and excerpt, publication date,
author, topic tags, descriptive cover alt text and caption, sources inline
next to claims, and relevant internal links. Use a 1200×630 cover, tables with
units/dates, and `##` section headings. `editorialOrder` orders stories written
on the same date; the article's publication date still takes precedence.
The original SVG cover sources are kept next to the PNG review assets.

## Companion video

Optional frontmatter is deliberately structured, not raw iframe HTML:

```yaml
video:
  provider: "youtube"
  id: "PUBLIC_ID"
  title: "The actual published title"
  orientation: "portrait"
```

Use a verified public YouTube ID (11 characters) or public Facebook Reel ID
(numeric). No player is loaded until a reader chooses to load it, and the
official video link works independently. Do not guess an ID for a scheduled
or unpublished video. Episodes 1–3 link to the corresponding published Bit Nepal Facebook Reels;
actual provider playback must still be checked independently. Each article
remains complete with the player closed.

The postal-code explainer compares the verified current official Nepal Post
municipality and ward codes with the legacy office codes. The existing
Drishti postal lookup dataset remains historical; the place and map labels
explicitly mark those office codes as legacy, and municipal search metadata
omits them. Readers are directed to the official table rather than promised
current data from the legacy lookup.

## Verification

Run `bun test tests`, `bun run build` and check `/blog`, each new detail
route, `/sitemap.xml`, filters and search at mobile width and desktop. Check
the full cover (not a cropped thumbnail) and article source links. The
existing site language preference still localizes the UI; article body copy
remains in its original language.

The ten illustrated guide covers live in `public/blog/guides/`: original
1200×630 SVGs with optimized WebP counterparts, each linked in frontmatter
with useful alt text and a caption. Charts reuse the guide's dated source
figures; schematic maps and infrastructure drawings are not photographic or
legal-boundary evidence. The Blog list, related cards and article lightbox
contain these covers without cropping the artwork. Existing photos and
editorial covers are unchanged.
