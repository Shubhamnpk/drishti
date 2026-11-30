# Project Image Research Workflow

Use this workflow whenever project photos need a gap check, refresh, or gallery expansion. The goal is to give every project a useful and trustworthy visual record while preserving the complete image history already in the app.

## Rules that must hold

- **Additive only.** Never remove, replace, or silently rewrite a photo already in `lib/project-photos.ts`, a project's `photos`/`gallery`, or `project.image`. If a newer image should lead, change display selection while retaining the previous image in the gallery.
- **Match the actual project.** Check the named project, location, phase, package, and current status. A nearby road, a different project phase, a concept rendering, or a ceremony must not be captioned as active construction.
- **Use source metadata, not guesses.** Store the article's publication date in `publishedAt`. Set `capturedAt` only when the source explicitly identifies the date the photograph was taken. Leave unavailable dates as an empty `publishedAt`; never infer a capture date from an upload filename.
- **Give credit and a source link.** Prefer named photographers and agencies. If a source gives no photographer, credit the publisher and say so. `sourceUrl` should open the story or original record, not a search result.
- **Respect source terms.** Check the source's attribution/license requirements and do not use an image whose reuse terms prohibit the intended display. Use government, project-owner, public-domain, or appropriately licensed material when available.
- **Verify every image URL.** Confirm the asset returns an image response, not a 404, HTML error page, challenge, or redirect to an unrelated image. Recheck source pages if the asset is blocked or unclear. A failed automated HEAD request is inconclusive; verify with a normal GET or browser view before calling it broken.
- **Use specific, factual captions.** Describe what can be seen and identify stage/section when supported. Do not convert a reported progress figure into a visual claim.
- **Do not run tests unless the user asks.** For an image-only update, inspect the diff and validate the metadata and URLs. If page logic changes, follow the repo's Next.js 16 agent guidance before editing and report whether a build was requested/run.

## Repeatable run

1. **Read the workspace instructions first.** Read the repo `AGENTS.md`, `docs/apis.md` if any data source is being added, the `ProjectPhoto` type, the project gallery, the project detail page, and `lib/project-photos.ts`. Read the relevant Next.js guide from `node_modules/next/dist/docs/` before changing app code.
2. **Build the inventory from data, not memory.** Enumerate every `projects` entry in `lib/data.ts`. For each one, count distinct URLs across `image`, `gallery`, `photos`, and `PROJECT_PHOTOS`; note generic placeholders, duplicates, missing credit/source/date, last known publication/capture date, and whether the project is active, completed, delayed, proposed, or only in study/procurement.
3. **Classify the visual gap.** Use one or more labels: no project-specific photo, generic placeholder, one image only, stale dated image, phase/status mismatch, or URLs needing a load check. A photo count alone is not a reason to add weak images.
4. **Research the highest-priority gaps.** Start with the project owner's official site, responsible ministry/department, contractor or lender reports, then reputable Nepali news photo features, then properly attributed Wikimedia Commons. Search with the exact project name, project phase, district/section, and current year. Use a different source for confirmation when identity or status is ambiguous.
5. **Make an evidence record for each candidate.** Record direct image URL, story/source URL, publisher, photographer/agency credit, publication date, capture date if explicitly reported, caption grounded in the source, project/phase match, and reuse terms. Keep at least one source note for the status claim where it differs from an assumed construction stage.
6. **Screen the candidates.** Reject duplicates, unrelated stock imagery, old images presented as new, misleading concept art, imagery from another project phase, uncited social uploads, and anything with unclear attribution or reuse. A current story can still carry an old file photo; label that correctly or choose another image.
7. **Check the assets before editing.** Probe each URL and inspect a sample visually where possible. Compare the image against the source article and project's exact location. For blocked image hosts, record the URL as unverified and do not claim it was checked.
8. **Add records without deleting history.** Add verified objects under the exact `Project.name` key in `lib/project-photos.ts`. Preserve all current objects and all images from `project.image`, `gallery`, and `photos`. Keep entries newest-first so the project listing and metadata preview use the recent image.
9. **Keep the detail hero current and archival.** If page code chooses a featured photo, select the newest dated, verified project image for the hero while retaining the prior hero and every gallery URL among the gallery entries. Never change the underlying project record merely to hide an older photo.
10. **Reconcile every project.** Recount distinct URLs against the initial inventory. Verify added-image count, removed-image count (must be zero), duplicate count, and which projects remain unresolved. Check that each photo has a source, meaningful credit, factual caption, and honest date fields.
11. **Update this audit ledger.** Record the review date, project names changed, number of photos added, any old images preserved, outstanding gaps, and source/URL checks. Update the unresolved list when evidence changes.
12. **Report plainly.** Summarize what changed, what was preserved, which projects still lack suitable photos, any inaccessible sources, and the limits of what the photo dates mean. Link to the files changed and cite web sources used for current claims.

## Audit snapshot — 29 November 2026

The project directory contains **34 projects**. This pass added **21 curated images across 13 projects** and removed **0 existing images**. The detail-page hero now selects the newest dated curated image; the previous hero remains available in the gallery. New records are in `lib/project-photos.ts`.

| Project | Added | Audit note |
| --- | ---: | --- |
| East–West Railway (Mechi–Mahakali) | 3 | Nepal Photo Library feature; progress imagery, not a completed railway. |
| North–South Karnali Corridor | 1 | Recent paved Chyachhara section; complements the older corridor view. |
| Melamchi Water Supply (Phase 1) | 1 | Current headworks/flood-damage context; caption states the intake damage. |
| Gautam Buddha International Airport | 1 | New domestic-terminal arrival hall. |
| Upper Tamakoshi Hydropower | 1 | Post-repair/full-generation image; earlier construction photos remain. |
| Sikta Irrigation | 1 | Duduwa branch canal work. |
| Bheri–Babai Diversion | 1 | Current civil works and delay status. |
| Babai Irrigation | 1 | Project dam image from a progress story. |
| Rani Jamara Kulariya Irrigation | 1 | Project infrastructure image from a 2025 report. |
| Mahakali Irrigation | 1 | Phase III canal network. |
| President Chure–Terai Madhesh Conservation | 2 | Conservation-pond imagery; captions identify them as a photo feature. |
| Mulpani Cricket Stadium | 3 | Match-day pitch and ground preparation; not claimed as later stadium construction. |
| Tribhuvan University Cricket Ground | 4 | 2026 facility-upgrade photo feature. |

### Still needs stronger image research

- **Kathmandu Valley Water Supply Improvement, Phase 2:** currently has no project-specific image in the gallery and the listing uses a generic placeholder. ADB records show procurement/contract awards and ongoing package work; do not reuse Phase 1 construction photos as Phase 2 progress.
- **Girija Prasad Koirala Cricket Stadium:** no verified project-specific construction photo found; available material describes a planned/announced stadium. Keep a concept image clearly labeled if one is later used.
- **West Seti Reservoir Hydropower:** only one undated project image is recorded. Current evidence points to surveys/geotechnical investigation, not construction; find a reusable, directly viewable investigation photo before adding one.
- **Pashupati Area Development:** one contextual temple photo is recorded but there is no recent, clearly attributable image of current Trust-led development work in this pass.
- **Nijgadh International Airport:** the present visual is a proposal/concept, not a construction update. Do not present it as an active construction site.
- **Pokhara International Airport:** the recorded construction photos date to 2020–2023; seek a properly credited operational-era terminal/airside photo.
- **Lumbini Area Development:** no new image added. The recent [Mayadevi repair story](https://kathmandupost.com/province-no-5/2025/07/22/lumbini-s-mayadevi-temple-undergoes-critical-repairs) uses a Shutterstock image, and construction at other monasteries is not automatically evidence of work by this project.
- **Madan Bhandari Highway, North–South Kaligandaki Corridor, Gautam Buddha Cricket Stadium, Sunkoshi–Marin Diversion, and remaining single-image records:** check for a newer, project-specific photo at the next refresh; use only after attribution, phase, date, and URL validation.

### Sources used for this pass

- [East–West Railway photo feature — Capital Nepal](https://www.capitalnepal.com/detail/64891)
- [Karnali Corridor Chyachhara road surfacing — Gorkhapatra Online](https://gorkhapatraonline.com/news/203378)
- [Melamchi temporary intake damaged by floods — The Kathmandu Post](https://kathmandupost.com/valley/2026/07/03/melamchi-water-supply-halted-after-flood-damages-temporary-intake-dam)
- [Gautam Buddha Airport domestic arrival hall — eKantipur](https://ekantipur.com/business/2025/09/18/en/new-arrival-hall-at-domestic-terminal-of-gautam-budh-airport-48-15.html)
- [Upper Tamakoshi resumes full generation — The Kathmandu Post](https://kathmandupost.com/money/2025/06/30/upper-tamakoshi-project-resumes-full-power-generation)
- [Sikta Duduwa canal works — Gorkhapatra Online](https://gorkhapatraonline.com/news/200309)
- [Bheri–Babai civil-work progress — The Kathmandu Post](https://kathmandupost.com/karnali-province/2026/04/08/bheri-babai-diversion-project-civil-works-miss-third-deadline-only-57-percent-complete)
- [Babai Irrigation progress — The Kathmandu Post](https://kathmandupost.com/national/2025/08/16/babai-irrigation-project-brings-water-to-over-27-000-hectares)
- [Rani Jamara Kulariya project report — eKantipur](https://ekantipur.com/News-Folder/2025/02/19/en/the-cost-of-rani-jamra-kularia-irrigation-project-has-increased-significantly-19-09.html)
- [Mahakali Phase III canal report — The Kathmandu Post](https://kathmandupost.com/money/2025/06/08/it-s-mahakali-irrigation-phase-iii-and-the-canal-runs-dry)
- [Chure conservation ponds photo feature — Onlinekhabar](https://english.onlinekhabar.com/drought-stricken-madhesh-finds-hope-in-conservation-ponds-photos.html)
- [Mulpani pitch photo feature — Nepal Views](https://english.nepalviews.com/2025/04/19/mulpani-2/)
- [TU ground upgrades — The Kathmandu Post](https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season)
- [Phase 2 status and procurement — Asian Development Bank](https://www.adb.org/projects/45339-002/main)
