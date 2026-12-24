---
title: "What Drishti actually is, and why we built it"
subtitle: "Public records in Nepal are already out there. Finding two of them in the same afternoon is the hard part."
excerpt: "Drishti puts Nepal's public money, markets, infrastructure, elected reps, census numbers, and hazard feeds in one open-source place, with every figure linked back to the publisher that issued it."
date: "2026-12-20"
author: "Shubham & contributors"
authorRole: "Drishti maintainers"
category: "Inside Drishti"
tags: ["drishti", "open data", "nepal", "transparency"]
coverImage: "/images/blog/home.webp"
coverAlt: "Drishti homepage showing live NEPSE index, gold price, dollar rate, and Kathmandu air quality"
coverCaption: "The Drishti homepage brings Nepal's live indicators, economy, market, and public records into one view."
featured: false
relatedRoutes:
  - href: "/sources"
    label: "Source registry"
    desc: "All 38 public feeds and endpoints behind the site"
  - href: "/about"
    label: "Methodology"
    desc: "How fresh each dataset is and how to report a wrong number"
  - href: "/map"
    label: "National map"
    desc: "Satellite and terrain atlas with projects, rivers, and hazards"
---

If you have ever tried to look up a basic public fact about Nepal, you know how the afternoon usually goes. You want to check how much revenue Nepal Electricity Authority made last year, so you search for a Ministry of Finance PDF. Then you wonder how far along the Bheri Babai project is, which sends you to another ministry site that times out twice before opening. By the time you try to find who won your ward seat or what today's dollar fixing is at Nepal Rastra Bank, you have fourteen browser tabs open and half of them do not agree on the year.

Drishti exists because we got tired of doing that dance.

It is a free, open-source website that ==gathers Nepal's public records into one place and keeps the link back to the original source right next to the number.== No login wall, no ads, no subscription tier. The code sits on GitHub under an MIT licence.

## Who actually uses it

We built it for anyone who has a practical question about the country and wants an answer they can verify without becoming a full-time archivist.

- **Regular citizens** checking their district's census numbers, today's air quality in Kathmandu, or who holds office in their local unit.
- **Journalists and students** who need a starting number for a story or a thesis and want the exact PDF or API endpoint so they can double-check it before hitting publish.
- **Retail investors** looking at NEPSE prices, sector turnover, brokers, and open-end mutual fund NAVs without squinting through cluttered quote pages.
- **Developers** who want to see which public APIs in Nepal actually respond from a server, and borrow our client code instead of spending a weekend debugging broken endpoints.

> [!NOTE]
> Drishti is not a government website. Every figure still belongs to the body that published it: Nepal Rastra Bank, NEPSE, BIPAD, DHM, the World Bank, the IMF, the National Statistics Office, or whichever ministry issued the report.

## How it works under the hood

There is no private database behind Drishti and no paid API keys anywhere in the codebase. Everything comes from public endpoints, published PDFs compiled into clean records, and open static mirrors.

On the server side, Next.js fetches those sources on different schedules depending on how often the real world changes:

| What you are looking at | Where it comes from | How often we check |
| :--- | :--- | :--- |
| Dollar fixing & forex | Nepal Rastra Bank official API | Every hour |
| NEPSE board & indices | NEPSE data via the yonepse mirror | Every 5 min to 1 hour |
| Disasters & alerts | BIPAD portal (Ministry of Home Affairs) | Every hour |
| Weather, rain & rivers | Department of Hydrology and Meteorology | Twice a day |
| Earthquakes | USGS catalogue (Nepal bounding box) | Every 15 minutes |
| Macro series & forecasts | World Bank Open Data & IMF WEO | Once a day |
| Tenders & procurement | e-GP (bolpatra.gov.np) & OCDS archive | Once a day |
| Census & elected reps | NSO Census 2021, DataNepal & ECN snapshots | Static / on revision |

When an upstream portal is slow or goes down, ==the page does not quietly fill in a fake zero.== It says the feed is unavailable and moves on. That sounds like a small detail until you have seen a dashboard report "0 earthquakes" or "0 NPR revenue" because a server timed out.

## What you can open right now

If you are visiting for the first time, these five pages give you the fastest feel for what the site holds:

1. **[/economy](/economy)** shows 36 World Bank indicators for Nepal alongside IMF forecasts and the live NRB dollar rate.
2. **[/companies](/companies)** tracks financial records for 39 state-owned enterprises, from Nepal Electricity Authority and Nepal Telecom to Salt Trading and Nepal Airlines.
3. **[/projects](/projects)** lists national infrastructure projects with reported physical and financial progress, budgets, notes, and site photos.
4. **[/places](/places)** gives every province, all 77 districts, and all 753 local units their own profile with census breakdowns, vulnerability stats, weather, and elected leaders.
5. **[/map](/map)** drops projects, hydropower plants, rivers, earthquakes, and protected areas onto a 2D/3D satellite map with a historical imagery slider going back to 2014.

You can also press `Ctrl + K` (or tap the search icon on mobile) from anywhere on the site to jump straight to a district, company, stock symbol, dataset, or government agency.

## A quick word on trust

We do not expect anyone to quote Drishti blindly. In fact, we would rather you did not. If you find a number here that looks useful, click the source link sitting next to it and read the original record.

Public data in Nepal can be messy. Audited reports arrive late. A ministry table might use a different fiscal year than a company's quarterly filing. When we notice a gap like that, we write a note right on the page so you know what you are comparing.

> [!TIP]
> Spot a figure that is out of date or wrong? Open an issue on our [GitHub repository](https://github.com/Shubhamnpk/drishti/issues) with the page link and the official document you matched it against. Sourced corrections get fixed first.
