---
title: "How to use the Nepal Atlas on Drishti"
excerpt: "Find a district, ward or road on Nepal’s interactive map. Learn when to use Layers and Data, and how to switch map styles, satellite years and measurement tools."
date: "2026-12-24"
updated: "2026-12-27"
author: "Drishti"
authorRole: "Drishti maintainers"
category: "Atlas & maps"
tags: ["Nepal Atlas", "Nepal map", "map layers", "data catalog", "satellite imagery"]
coverImage: "/images/blog/map.webp"
coverAlt: "Drishti National Atlas showing Nepal in satellite view with province outlines and project markers"
coverCaption: "The full-screen National Atlas at /map with province boundaries, project pins, and the layer toolbar."
exercise:
  question: "You want to see both the location of a hydropower project and how many people live in its district. Which control would you use for each?"
  answer: "Turn on Hydro under Layers for the project marker. Open Data and pick Census → Population for a shaded view of the districts. The marker describes a site, while the population figure describes the whole district."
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

Type "Lalitpur" in the [Nepal Atlas](/map) search box. Check the result’s type before you select it. If you want data for the whole district, choose the district match. For a ward, find the municipality first and open its ward controls. There’s a [separate guide to ward and district profiles](/blog/check-your-own-ward-and-district) if those are the pages you came for.

## Use Layers to put a feature on the map

Open **Layers** for things with a location or an outline. **Hydro** shows hydropower sites, with filters for operating, generation and survey stages. **Projects** shows records from the [national projects tracker](/projects). **Roads** adds the road network and reported blockages. **Protected** draws the park and reserve footprints where available. **Capitals** helps you locate province and district headquarters.

For earthquakes, **Earthquake** shows recent events and **History** shows older ones. The **Satellite history** clock is a separate control for archived imagery. Weather, rain, rivers, air quality and incidents also have their own toggles. Open the marker to read the source information and timestamp where the feed provides them.

The earthquake maps use USGS. BIPAD supplies incidents, river gauges and reported roadblocks. Weather and air layers use feeds from sources such as DHM and Open-Meteo. If an overlay is empty, check which feed and time window it uses before drawing a conclusion. [Drishti source registry](/sources).

## Use Data to compare whole districts or provinces

Open **Data** for statistical maps. Try searching for **Literacy rate**, choose **Female**, and then choose the census year. The district shading represents a rate for the people covered by that indicator. Its legend gives the range and unit. For a report, select the two districts you care about and record the values as well as the map colours.

| Folder | One question it can help answer |
| --- | --- |
| Census | How did reported literacy in a district change between censuses? |
| Agriculture | How much paddy did a district harvest in a selected fiscal year? |
| Economy | What share of employed people work in agriculture? |
| Wellbeing | What life expectancy estimate does the district snapshot show? |
| Women’s safety | What share of women aged 15 to 49 reported feeling safe walking alone after dark in the NSO and UNICEF survey? |
| Police | Which province and fiscal year does a reported case count refer to? |

Data also contains the **Highways** and **Protected areas** directories. Searching "NH03" or a park name there lets you select the route or footprint directly. Choosing a statistical map switches the Atlas to 2D and turns off the rain and PM2.5 surfaces so the district shading can be read.

The color ramp depends on the indicator. Neutral quantities such as population use amber. For a measure such as literacy, the scale uses green. A large district can dominate a totals map, so some totals use a logarithmic scale to make smaller values distinguishable. Look at the legend before comparing two screenshots.

## Change the view or take a measurement

Use **Map style** to switch between satellite, terrain and street views. Keep **2D** for tracing an area. The ruler starts a line or polygon, and the folder reopens saved areas. The clock opens the satellite timeline when the satellite basemap is selected.

There are walkthroughs for [measuring in ropani and bigha](/blog/measure-area-in-nepal-atlas), [comparing satellite imagery](/blog/nepal-satellite-imagery-history), and [checking park and buffer-zone boundaries](/blog/nepal-protected-areas-map).
