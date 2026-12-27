import type { LngLat, Map as MapLibreMap } from 'maplibre-gl'

const TRACKPAD_EASE = 'atlas-trackpad'
const BURST_GAP_MS = 155
const EASE_MS = 115

export function enableTrackpadZoom(map: MapLibreMap) {
  const container = map.getCanvasContainer()
  let frame = 0
  let lastInput = -Infinity
  let precision = false
  let pending = 0
  let target = map.getZoom()
  let anchor: LngLat | null = null
  let originalEvent: WheelEvent | undefined

  const flush = () => {
    frame = 0
    if (!anchor || pending === 0) return
    const current = map.getZoom()
    // Drop the old animation's remaining travel when the fingers reverse.
    if ((target - current) * pending < 0) target = current
    target = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), target + pending))
    pending = 0
    if (Math.abs(target - current) < 0.0001) return
    map.easeTo({
      zoom: target,
      around: anchor,
      duration: EASE_MS,
      easing: t => 1 - (1 - t) ** 3,
      // MapLibre 6 keeps adjacent segments in a single camera gesture.
      easeId: TRACKPAD_EASE,
    }, { originalEvent })
  }

  const wheel = (event: WheelEvent) => {
    if (event.defaultPrevented || !event.cancelable || !map.scrollZoom.isEnabled()) return
    if (event.deltaY === 0 || !Number.isFinite(event.deltaY)) return
    if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    const now = performance.now()
    const startsBurst = now - lastInput > BURST_GAP_MS
    if (startsBurst) {
      const magnitude = Math.abs(event.deltaY)
      // Keep line-based wheels and common detents on MapLibre's native path.
      precision = event.deltaMode === 0 && (event.ctrlKey ||
        (magnitude < 60 && magnitude % 4.000244140625 !== 0))
      anchor = null
      target = map.getZoom()
    }
    lastInput = now
    if (!precision) return

    event.preventDefault()
    event.stopImmediatePropagation()
    if (!anchor) {
      const bounds = map.getCanvas().getBoundingClientRect()
      anchor = map.unproject([event.clientX - bounds.left, event.clientY - bounds.top])
    }
    originalEvent = event
    const gain = (event.ctrlKey ? 0.008 : 0.0055) * (event.shiftKey ? 0.25 : 1)
    pending += Math.max(-0.42, Math.min(0.42, -event.deltaY * gain))
    if (!frame) frame = requestAnimationFrame(flush)
  }

  container.addEventListener('wheel', wheel, { capture: true, passive: false })
  return () => {
    container.removeEventListener('wheel', wheel, true)
    if (frame) cancelAnimationFrame(frame)
  }
}
