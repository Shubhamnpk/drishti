/**
 * Squarified treemap layout.
 *
 * Shared by the market heatmap and the open-end fund heatmap so both use the
 * same stable geometry. Items must carry a positive `weight`; the layout is
 * computed for a width x height box in arbitrary units (pixels work fine).
 */

import type { CSSProperties } from 'react'

export type TreemapItem = { weight: number }

export type TreemapRect<T> = T & { x: number; y: number; w: number; h: number }

function worstRatio(areas: number[], side: number): number {
  const sum = areas.reduce((total, area) => total + area, 0)
  const max = Math.max(...areas)
  const min = Math.min(...areas)
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
}

export function squarify<T extends TreemapItem>(items: T[], width: number, height: number): TreemapRect<T>[] {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  if (!total || width <= 0 || height <= 0) return []
  const queue = items.map(item => ({ ...item, area: (Math.max(0, item.weight) / total) * width * height }))
  const placed: TreemapRect<T>[] = []
  let x = 0
  let y = 0
  let w = width
  let h = height
  let start = 0
  while (start < queue.length && w > 0 && h > 0) {
    const side = Math.min(w, h)
    const row = [queue[start]]
    let rowArea = queue[start].area
    let best = worstRatio([rowArea], side)
    let end = start + 1
    while (end < queue.length) {
      const areas = [...row.map(item => item.area), queue[end].area]
      const ratio = worstRatio(areas, side)
      if (ratio > best) break
      row.push(queue[end])
      rowArea += queue[end].area
      best = ratio
      end += 1
    }
    if (w >= h) {
      const rowWidth = rowArea / h
      let cursor = y
      for (const item of row) {
        const tileHeight = h * (item.area / rowArea)
        placed.push({ ...item, x, y: cursor, w: rowWidth, h: tileHeight })
        cursor += tileHeight
      }
      x += rowWidth
      w -= rowWidth
    } else {
      const rowHeight = rowArea / w
      let cursor = x
      for (const item of row) {
        const tileWidth = w * (item.area / rowArea)
        placed.push({ ...item, x: cursor, y, w: tileWidth, h: rowHeight })
        cursor += tileWidth
      }
      y += rowHeight
      h -= rowHeight
    }
    start = end
  }
  return placed
}

/** Shared market/fund heatmap tint; flat and sign thresholds stay consistent. */
export function heatTint(pct: number): CSSProperties {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.005) {
    return {
      background: 'var(--heat-flat)',
      color: 'var(--text)',
      boxShadow: 'inset 0 0 0 1px var(--heat-flat-border)',
    }
  }
  const t = Math.min(Math.sqrt(Math.abs(pct) / 6), 1)
  const mix = Math.round(8 + t * 52)
  const tone = pct > 0 ? 'var(--accent)' : 'var(--danger)'
  return {
    background: `color-mix(in oklab, ${tone} ${mix}%, var(--bg-elevated))`,
    color: 'var(--text)',
    boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tone} ${18 + t * 55}%, transparent)`,
  }
}
