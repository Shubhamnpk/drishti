---
title: "Reading NEPSE without ten browser tabs open"
subtitle: "A plain-English tour of the market board, sector heatmap, broker directory, and open-end mutual fund NAVs on Drishti."
excerpt: "How everyday Nepali investors can scan NEPSE breadth, spot where turnover is actually sitting, and check mutual funds or brokers from one clean screen."
date: "2026-12-12"
author: "Shubham & contributors"
authorRole: "Drishti maintainers"
category: "Markets"
tags: ["nepse", "investing", "mutual funds", "brokers"]
coverImage: "/images/blog/market.webp"
coverAlt: "Drishti NEPSE market pulse page with index chart, turnover, and sector heatmap"
coverCaption: "The NEPSE market board at /market with the turnover-sized sector heatmap and 1-year index chart."
featured: false
relatedRoutes:
  - href: "/market"
    label: "NEPSE Market"
    desc: "Live index hero, 1-year chart, sector heatmap, and sortable board"
  - href: "/market/brokers"
    label: "Broker directory"
    desc: "Turnover, branch info, and contact records for NEPSE brokers"
  - href: "/market/open-end-funds"
    label: "Open-end funds"
    desc: "NAV board for funds that do not trade on the exchange"
---

Checking the Nepal Stock Exchange (NEPSE) usually means bouncing between a sluggish chart page, a screenshot of today's gainers on social media, and a separate site just to remember which broker handles what.

We built **[/market](/market)** to keep the useful parts of a trading day on one calm screen, with zero pop-up ads and no "hot tip" noise.

## Start with the heatmap, not the ticker

The main NEPSE index number can hide what happened inside a session. A few heavy commercial banks can drag the index red while hydropower and microfinance quietly trade briskly.

On `/market`, ==the squarified sector heatmap sizes every box by turnover across 583 symbols in 16 sectors.== One glance tells you:

- Which sectors actually pulled the money today
- Where the green and red are concentrated
- Whether a big move came from one stock or a broad sector swing

If you want to go deeper, click any sector to open its dedicated page with only its constituents.

## Three quiet quirks we cleaned up for you

Working with raw market data in Nepal comes with a few traps that trip up new investors (and plenty of developers). We fixed these directly in our pipeline so you do not have to guess:

- **Mixed units on market cap.** Equities in the upstream feed quote market cap in Rs millions, while open-end funds quote in plain rupees. Comparing them raw makes a mutual fund look a million times larger than it is. We normalize them before sorting.
- **Flipped index signs.** Upstream `change` and `perChange` fields on indices occasionally carry the wrong sign. We compute the move directly from `close - previousClose` so green really means up.
- **Separate fund boards.** Open-end mutual funds do not trade on the exchange order book, so lumping them into the equity table confuses people. They live on their own board at **[/market/open-end-funds](/market/open-end-funds)**, covering 14 schemes and 19 managers.

> [!IMPORTANT]
> Drishti is a public data reader, not a brokerage or investment advisor. Market numbers come from public NEPSE mirrors with a short cache delay, so always confirm order prices inside your broker TMS before trading.

## Beyond daily prices: brokers and floor sheet

Two pages under `/market` do not get as much attention as the main board, but they are handy once you start paying closer attention:

1. **[/market/brokers](/market/brokers)** rebuilds a member directory from the daily floor sheet, giving each broker a profile with turnover, branches, and contact details.
2. **[/market/floor-sheet](/market/floor-sheet)** gives you the raw session contract feed when you want to see actual trade flow instead of just closing prints.

And if you are researching a state-owned giant like Nepal Telecom or Rastriya Banijya Bank alongside listed peers, jump over to **[/companies](/companies)** to read their audited and quarterly figures side by side with the Ministry of Finance's annual review.
