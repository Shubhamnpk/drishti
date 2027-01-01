---
title: "Measure land area in ropani or bigha on the Nepal Atlas"
excerpt: "Trace a boundary in 2D, read the area in ropani, bigha or metric units, and export a GeoJSON polygon or PNG map. Includes the steps for finishing a distance line."
date: "2026-12-27"
author: "Drishti"
authorRole: "Drishti maintainers"
category: "Atlas & maps"
coverImage: "/blog/guides/measure-area-in-nepal-atlas.webp"
coverAlt: "A schematic aerial map with a closed polygon and corner points, beside ropani, bigha and square metre unit choices."
coverCaption: "Illustrative land trace, not a real parcel or legal survey; the same boundary can be read in different units."
tags: ["Nepal area measurement map","measure land area","measure distance","GeoJSON export","saved areas","Nepal Atlas"]
exercise:
  question: "Draw the outline of a familiar school ground. What happens if you move the final corner inward and close the shape again?"
  answer: "The area changes because the measurement comes from the boundary you drew. Undo reopens a closed area so you can adjust it. If your two attempts differ, make a note of which edge was hardest to see."
relatedRoutes:
  - href: "/map"
    label: "Open the Atlas ruler"
    desc: "Select the Measure icon in 2D"
  - href: "/blog/nepal-satellite-imagery-history"
    label: "Check an older image"
    desc: "Understand which imagery you are tracing"
---

To measure a visible outline on the [Nepal Atlas](/map), switch to **2D**, open **Measure** (the ruler), and trace the outside edge. Return to the corner where you started and click that first point to close the shape. Once the area appears, choose the unit you want. The panel shows metric, imperial, hills (ropani, aana and paisa) and Terai (bigha, kattha and dhur) readouts for the same shape.

## Trace a ground you can recognise

A school ground with four clear corners is a good first shape. Zoom until you can see each corner, decide whether you mean the playing surface or the whole grounds, then place the points around that single boundary. Add a point at each bend. If a corner is under a tree, mark where you think it is and describe the result as an estimate.

For a distance, leave the line open and press **Enter** or double-click to finish. Click along the bends if you mean the distance along a path. Two clicks at the ends measure the direct distance between them.

## Fix a misplaced point or change the unit

Click **Undo** to remove the last point from a line. On a closed area, the first Undo opens the shape, so you can adjust it before closing again. Click **Clear** when you want to start a new trace. Switching the unit changes the readout for the existing shape.

## Keep the shape or send someone a map

| You need | Choose |
| --- | --- |
| An outline you can reopen in this browser | **Save**, then reopen it in **Saved areas** |
| A polygon another person can open in a mapping app | **GeoJSON polygon** |
| A picture for a report | **Area map (PNG)**, which includes the traced outline, scale and attribution |
| The recorded area and available elevation information | The measurement report from the export menu |

If you move to another device, take the GeoJSON with you. The saved library lives in the browser you used to draw it. For a legally defined parcel, get the official cadastral record and use the satellite trace to describe only the visible edge you followed.
