---
title: "A tour of the Drishti Atlas: Nepal's live map, explained"
subtitle: "From hydropower stages and live earthquakes to 2014–2026 satellite history and district-level data maps, here is what sits inside /map and how to use it."
excerpt: "Drishti's National Atlas combines 12 toggleable live and reference layers, a choropleth Data Catalog covering 77 districts, a 2D/3D switcher, a measure tool, and historical satellite imagery back to 2014."
date: "2026-12-24"
author: "Shubham & contributors"
authorRole: "Drishti maintainers"
category: "Atlas"
tags: ["atlas", "map", "layers", "data catalog", "satellite", "nepal"]
coverImage: "/images/blog/map.webp"
coverAlt: "Drishti National Atlas showing Nepal in satellite view with province outlines and project markers"
coverCaption: "The full-screen National Atlas at /map with province boundaries, project pins, and the layer toolbar."
featured: true
relatedRoutes:
  - href: "/map"
    label: "Open National Atlas"
    desc: "Full-screen 2D/3D map with layers, catalog, and imagery slider"
  - href: "/places"
    label: "Provinces & districts"
    desc: "Read the full profile pages behind every map boundary"
  - href: "/disasters"
    label: "Disaster ledger"
    desc: "Live BIPAD incident feed with losses and relief records"
---

Most maps of Nepal give you one thing: roads, or borders, or weather radar. When you want to compare where the rain is falling against which highway is blocked, or see which districts have the highest literacy rate next to their hydropower plants, you usually end up switching between three apps and squinting.

We built the **National Atlas** at **[/map](/map)** so those questions live on one full-screen canvas. ==There is no account needed and no plugin to install.== Here is what is actually inside it and how to get the most out of it.

## Start with the three main controls

When you open `/map`, the screen drops the usual site header so the map gets the whole viewport. The floating bar at the side holds three everyday tools:

- **Layers** opens the toggle panel with 12 live and reference overlays you can stack on top of each other.
- **Satellite history** (the clock icon) opens a timeline slider that scrubs Esri satellite imagery from **2014 to 2026**. It is handy for checking how a road corridor, riverbed, or town changed over a decade.
- **Measure** (the ruler icon) lets you click points directly on the map to read distance or area without guessing from a scale bar.

You can also search any province, district, or palika name to fly straight there, and switch between **2D (Leaflet)** and **3D (MapLibre)** views with satellite, terrain, or street basemaps.

## What each of the 12 layers shows

Every layer can be turned on alone or combined with others. The chip panel shows live counts next to the layers that pull fresh feeds.

| Layer | What it draws | Where the data comes from |
| :--- | :--- | :--- |
| **Hydro** | Hydropower projects split by stage: operation, generation, and survey | Public hydropower registry |
| **Projects** | National infrastructure projects colored by status (Completed, On track, At risk, Delayed) | Drishti project records |
| **Earthquake** | Recent earthquakes inside the Nepal bounding box | USGS earthquake catalogue |
| **History** | Older seismic events for regional context | USGS historical feed |
| **Incidents** | Disaster incidents with detail drawers for losses and place info | BIPAD (Ministry of Home Affairs) |
| **Rain 24 h** | Rainfall stations across the country | BIPAD / DHM stations |
| **Air PM2.5** | Fine-particle air quality readings across a Nepal grid | Open-Meteo air quality API |
| **Rivers** | River flood gauges flagged as normal, warning, or danger level | BIPAD river monitoring |
| **Weather** | Live sky conditions and forecasts | Open-Meteo & DHM MFD |
| **Roads** | Reported roadblocks alongside OpenStreetMap road context | BIPAD & OSM |
| **Protected** | National parks, wildlife reserves, and conservation areas | Bundled boundary GeoJSON |
| **Capitals** | Province and district headquarters | Bundled place constants |

> [!TIP]
> On the **Hydro** layer, use the sub-filters inside the panel to isolate just operational plants, projects under generation, or sites still in survey stage.

## Drilling from province down to your palika

Clicking a province highlights its districts. Clicking a district opens up its **local units (palikas)**, drawn with borders only so the terrain and satellite imagery underneath stay readable.

We color-coded the palika outlines by type so you can tell urban and rural areas apart at a glance:
- **Purple** for *Mahanagarpalika* (metropolitan cities)
- **Blue** for *Upamahanagarpalika* (sub-metropolitan cities)
- **Teal** for *Nagarpalika* (municipalities)
- **Green** for *Gaunpalika* (rural municipalities)

Click any district or palika to pull up its summary panel, census snapshot, and direct link to its full profile page on Drishti.

## The Data Catalog: shading all 77 districts

One feature many first-time visitors miss is the **Data Catalog** inside the atlas. Instead of dropping pins, it ==shades Nepal's 7 provinces or 77 districts like a choropleth map== using official multi-year tables.

Right now the catalog organizes datasets into six folders:

1. **Women’s safety** — Province-level perceived safety after dark from the NSO and UNICEF MICS 2024–25 survey.
2. **Census** — 2011 and 2021 district history covering population, density, literacy (total, female, and male), households, population share, growth rate, sex ratio, birth registration, and age brackets.
3. **Wellbeing** — Census 2021 vulnerability aggregates via BIPAD, including HDI, life expectancy, and household amenities.
4. **Economy** — District economic activity from Census 2021 alongside per-capita income figures from BIPAD.
5. **Agriculture** — Ministry of Agriculture and Livestock Development (MoALD) tables for crops (going back to FY 2060/61), livestock and products (from FY 2073/74), fruit, and fish through FY 2081/82.
6. **Police and safety** — Province-level Nepal Police figures via OpenDataNepal and CID Magazine, including crime cases for FY 2079/80 and 2080/81.

Each shaded map shows the active unit, year selector, and source link directly in the panel. Metrics where higher is better shade green, metrics where higher is worse shade red, and neutral counts use amber. Skewed totals (where Kathmandu dwarfs smaller districts) switch to a log scale so the rest of the country does not flatten into one color.

> [!NOTE]
> Large Census JSON files load only when you pick that metric, so opening `/map` stays fast even on a slow mobile connection.

## Four practical ways to use it

- **Check a monsoon travel corridor:** Turn on **Rain 24 h**, **Rivers**, and **Roads** together to see where heavy rainfall lines up with river warning gauges and roadblocks.
- **Inspect a decade of land change:** Zoom into your hometown, open **Satellite history**, and drag between 2014 and 2026.
- **Compare districts for a report:** Open the **Data Catalog**, pick **Literacy rate → Female**, switch between **2011** and **2021**, and watch which districts moved the fastest.
- **Plan around air quality:** Toggle **Air PM2.5** and **Weather** together before a hike or morning run across the valley.

Whenever a live feed goes quiet, the atlas leaves that layer empty instead of inventing placeholder markers. If you notice a project pin sitting slightly off its real site or a dataset missing a note, send the coordinates and source link through our [GitHub issue tracker](https://github.com/Shubhamnpk/drishti/issues).
