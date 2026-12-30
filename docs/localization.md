# Drishti language support

Drishti has a shared English/Nepali interface language. English remains the static server-rendered default. The browser remembers a user's language choice. A small inline head script validates the saved preference before the application bundle loads, recording it in `data-language-preference` without relabeling English content. The provider checks storage again and updates the interface in a layout effect during hydration, then sets the document’s `lang` to the committed language. Existing routes, links, static rendering, metadata and cache behavior are preserved. English HTML remains readable while JavaScript is delayed or disabled; this temporary client-side improvement reduces the language flash at hydration but cannot guarantee Nepali on the first paint before JavaScript loads. The language preference falls back safely when its stored value is invalid or unavailable, and changes synchronize across tabs. This does not change the existing separate theme and accessibility providers’ storage handling. No external translation API or extra runtime dependency is used.

## Adding a localized interface

- Use the `Locale` and `Message` types from `lib/i18n.ts`. A message has `en` and `ne` values. Keep message dictionaries scoped to the feature that consumes them; do not import every route's messages into the root layout.
- In client components use `const { locale, t } = useLanguage()`. Translate labels with `t(message, values)`; template keys use named placeholders such as `{count}`. Use `LocalizedText` for text leaves in Server Components, rather than converting whole pages into client components.
- Use the shared `LanguageSwitcher` when a route has its own navigation (for example full-screen maps). Do not introduce an independent language preference.
- Use `localizeDigits`, `formatLocaleNumber` and `formatLocaleDate` for presentation, and `normalizeNepaliDigits` when parsing user input. Dates that are already official B.S. fiscal periods stay B.S.; do not relabel a Gregorian date as B.S.
- Keep canonical English route slugs, IDs, enum values, coordinates, search URLs, raw CSV fields and citation/source records unchanged. Use authoritative Nepali names where provided and retain the source wording when no verified Nepali version exists. Never machine-translate legal records into an apparently official translation.
- Use the shared geographic name lookup in `lib/place-names-ne.ts`; it is generated from the existing canonical geography dependency and contains names only, not duplicated geometry. Municipality names are district-scoped.

## Readable typography and changing records

- All ordinary UI typography uses reusable relative-size roles in `app/typography.css` (`text-type-caption`, `text-type-label`, `text-type-support`, `text-type-copy`, `text-type-body` and shared heading sizes), with larger Nepali supporting roles. Apply these instead of page-specific numeric `text-[…rem]` classes or inline `fontSize` values. Standard Tailwind text utilities remain supported. `tests/typography.test.mjs` prevents new fixed UI text sizes from bypassing the system.
- Accessibility changes the root font size, so rem-based roles grow once, including the Nepali base body size. Preserve reflow rather than hiding overflow. The footer wraps at elevated accessibility settings and the Companies table keeps its horizontal scroll inside the table.
- Use Inter first for Latin characters, Noto Sans Devanagari as the Devanagari fallback, and the same serif stack in both modes. Mark source text known to be Nepali with `lang="ne"` (for example original bill titles); explicit Nepali text regions receive the same roles in either locale. Geometry-bound map/diagram labels and preserved compact controls use documented precise shared tokens; canvas/export sizing is separate.
- For our own changing explanatory records, keep original facts, IDs and citations. Localize the display projection using source-text guards and shared templates; if the source wording changes, fall back to the original until its translation is updated. Do not duplicate source facts or fetch translations on every view.

## Verification

Test English and Nepali through the actual page, including keyboard/touch interactions, filtering/sorting, mobile layout, reload and navigation persistence, and exact source URLs/values. Run `bun test tests --timeout 30000` and `bun run typecheck --incremental false`. In particular, bilingual place search must resolve both Nepali and Romanized/English labels to the same canonical record.

This rollout does not introduce separate language-specific SEO routes or per-request cookie rendering. Those can be evaluated once localized page coverage is comprehensive.
