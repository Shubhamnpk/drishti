export type WaybackAvailability = { years: number[]; checked: number }

/** Exact Web Mercator tile key used by local imagery-change metadata. */
export function historyTileAt(lat: number, lng: number, zoom: number): string {
  const z = Math.min(16, Math.max(10, Math.round(zoom)))
  const n = 2 ** z
  const safeLat = Math.max(-85.05112878, Math.min(85.05112878, lat))
  const radians = safeLat * Math.PI / 180
  const x = Math.max(0, Math.min(n - 1, Math.floor((lng + 180) / 360 * n)))
  const y = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2 * n)))
  return [z, x, y].join('/')
}

/** Parallel, bounded, abortable release metadata. Failed checks are unknown,
 * not proof that a year is missing or changed. */
export async function queryWaybackChanges(years: number[], url: (year:number)=>string, signal: AbortSignal, fetcher: typeof fetch = fetch, limit = 4): Promise<WaybackAvailability> {
  const values: (number | null)[] = years.map(() => null)
  let cursor = 0
  async function worker() {
    while (!signal.aborted && cursor < years.length) {
      const i = cursor++
      const controller = new AbortController()
      const cancel = () => controller.abort()
      signal.addEventListener('abort', cancel, { once: true })
      if (signal.aborted) controller.abort()
      const timeout = setTimeout(cancel, 4500)
      try {
        const response = await fetcher(url(years[i]), { signal: controller.signal })
        if (!response.ok) continue
        const json = await response.json() as { select?: unknown[] }
        const value = json.select?.[0]
        if (typeof value === 'number' && Number.isFinite(value)) values[i] = value
      } catch { /* Unknown metadata; requested imagery remains usable. */ }
      finally { clearTimeout(timeout); signal.removeEventListener('abort', cancel) }
    }
  }
  await Promise.all(Array.from({length: Math.max(1,Math.min(limit, years.length))}, worker))
  const changes: number[] = []
  let previous: number | null = null, checked = 0
  values.forEach((value,i) => {
    if (value == null) return
    checked++
    if (previous == null || previous !== value) changes.push(years[i])
    previous = value
  })
  return { years: changes, checked }
}
