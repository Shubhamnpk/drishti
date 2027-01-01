# Editorial stories and existing guides

The `content/blog/*.md` format now supports two editorial formats: `kind: story`
for Nepal, Explained articles and `kind: guide` (the default for existing
guides and notes). The category remains separate: the existing guide
categories, routes, search and related links are unchanged. The blog's format
filter and its featured story are selected from the same records, including
the hero in the result count.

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
or unpublished video. The Episode 1 article links to the public Bit Nepal
reel; add the Episode 2 and 3 companion links when the official URLs have
been confirmed. Each article remains complete with the player closed.

The postal-code explainer compares the verified current official Nepal Post
municipality and ward codes with the legacy office codes. The existing
Drishti postal lookup remains unchanged in this content PR, and readers are
directed to the official table rather than promised current data from it.

## Verification

Run `bun test tests`, `bun run build` and check `/blog`, each new detail
route, `/sitemap.xml`, filters and search at mobile width and desktop. Check
the full cover (not a cropped thumbnail) and article source links. The
existing site language preference still localizes the UI; article body copy
remains in its original language.
