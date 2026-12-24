---
title: "Why we show 'not available' instead of zero"
subtitle: "What goes wrong when you pull data from thirty-eight public sources in Nepal, and how we try to keep the page honest."
excerpt: "Government PDFs arrive late, portals time out, and APIs silently change units. Here are the ground rules we follow so missing data never looks like a fact."
date: "2026-12-08"
author: "Shubham & contributors"
authorRole: "Drishti maintainers"
category: "Data Notes"
tags: ["engineering", "methodology", "apis", "data quality"]
coverImage: "/images/projects/east-west-railway-mechi-mahakali-01.webp"
coverAlt: "Railway track alignment work in the Terai plains"
coverCaption: "Tracking long-running public works means dealing honestly with partial and outdated reports."
featured: false
relatedRoutes:
  - href: "/sources"
    label: "Source registry"
    desc: "Inspect every endpoint, category, and verification status"
  - href: "/datasets"
    label: "Open datasets"
    desc: "Search ~630 Open Data Nepal CKAN datasets and static mirrors"
  - href: "/releases"
    label: "Release history"
    desc: "See what changed in each Drishti version"
---

When a public portal stops responding, the easiest thing for a web app to do is catch the error, return `0` or an empty array, and hope the chart still looks nice.

That is also the fastest way to mislead a reader.

==A zero means "we checked and nothing was there." An outage means "we could not check."== Those two statements are completely different, especially when someone is looking at disaster casualties, earthquake feeds, or a company's profit.

## What breaks in the real world

If you build anything on top of Nepal's open public data, you run into the same handful of headaches pretty quickly:

1. **Key-gated or gone endpoints.** Several global APIs people recommend in tutorials (like CoinGecko, REST Countries, or OpenAQ v3) either block server requests or require paid tokens now. Official Nepal portals like PPMO/bolpatra occasionally block automated fetches with 403s.
2. **Mixed reporting periods.** One ministry table publishes FY 2081/82 audited figures while a company's own PDF already shows provisional FY 2082/83 totals. Putting both in the same trend line without a label makes a normal jump look like a scandal.
3. **Colliding place names.** In Nepal, several districts share an exact slug with their headquarters municipality. If you do not filter by `place_type`, you accidentally show a city's population as a whole district's population.
4. **Slow updates.** Census data moves once a decade. Treating a 2021 census page like a "live daily" feed confuses users and wastes crawler budget.

## Four rules we hold ourselves to

Over a few versions of Drishti, we settled on four simple habits that keep the codebase boring and the numbers trustworthy:

- **One record per company.** On `/companies/[slug]`, the hero metric, the annual table, and the filings list all read from one resolved record. They cannot disagree with each other.
- **Label partial years clearly.** If a fiscal year is built from unaudited quarters or preliminary estimates, the note sits right next to the number.
- **Fail soft, never fake.** Every live client catches network failures and returns an explicit unavailable state. Charts show gaps where data is missing instead of drawing a line down to zero.
- **Document dead ends.** Our source list in the repository tracks not just what works, but what failed and why, so nobody wastes a Saturday trying to re-integrate a dead endpoint.

> [!NOTE]
> If you are a developer building a Nepal-focused app, browse our [Open Datasets](/datasets) page or check `docs/apis.md` in the GitHub repo. It lists the public endpoints we actually got working, along with their quirks and cache times.

## Open to correction

We are a small open-source project, not a newsroom with a fact-checking desk. We will occasionally miss a new PDF or misread a footnote.

That is why every page tries to hand you the exit door back to the primary source. If you catch something off, send us the page URL and the official document it should match. Fixing a number in public is a feature, not an embarrassment.
