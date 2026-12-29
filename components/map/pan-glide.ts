type Sample = { x: number; y: number; time: number }
type Center = { lat: number; lng: number }
type PanAdapter = {
  enabled: () => boolean
  moving: () => boolean
  center: () => Center
  glide: (x: number, y: number, duration: number) => void
}

/** Mouse-only fallback: slow or stationary releases never drift. The map
 * engines retain their native touch and mouse inertia whenever it works. */
export function panGlideMotion(samples: Sample[], released: number) {
  const last = samples.at(-1)
  if (!last || released - last.time > 130) return null
  const first = samples.find(s => last.time - s.time <= 180 && last.time - s.time >= 25)
    ?? samples.at(-2)
  if (!first) return null
  const dt = Math.max(25, released - first.time)
  if (dt > 300) return null
  const dx = last.x - first.x, dy = last.y - first.y
  const speed = Math.hypot(dx, dy) / dt
  if (speed < 0.08 || Math.hypot(dx, dy) < 5) return null
  const duration = Math.min(520, Math.max(280, 250 + speed * 105))
  const distance = Math.min(190, Math.max(12, speed * duration * 0.48))
  const norm = Math.hypot(dx, dy)
  return { x: dx === 0 ? 0 : -dx / norm * distance, y: dy === 0 ? 0 : -dy / norm * distance, duration }
}

export function installPanGlide(container: HTMLElement, adapter: PanAdapter) {
  let samples: Sample[] = [], pointer: number | null = null
  let generation = 0, totalTravel = 0
  let previous: Sample | null = null
  let firstFrame = 0, secondFrame = 0
  const allowed = () => adapter.enabled() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const clearPending = () => { generation++; cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); pointer = null; samples = []; previous = null; totalTravel = 0 }
  const down = (e: PointerEvent) => {
    clearPending()
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || !allowed()) return
    if ((e.target as HTMLElement | null)?.closest('button,a,input,select,textarea,[role="button"]')) return
    pointer = e.pointerId
    previous = {x:e.clientX,y:e.clientY,time:performance.now()}
    samples = [previous]
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointer || !previous) return
    const next = {x:e.clientX,y:e.clientY,time:performance.now()}
    totalTravel += Math.hypot(next.x-previous.x,next.y-previous.y)
    if (next.x !== previous.x || next.y !== previous.y) {
      samples.push(next)
      samples = samples.filter(s=>next.time-s.time<=260).slice(-16)
    }
    previous = next
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    const motion = totalTravel >= 8 && allowed() ? panGlideMotion(samples, performance.now()) : null
    pointer = null; samples = []; previous = null
    if (!motion) return
    const ticket = ++generation
    // The engine gets two rendering frames to start native inertia. Only
    // supplement it when the camera is actually stationary; never stack glides.
    firstFrame = requestAnimationFrame(() => {
      if (ticket !== generation || !allowed()) return
      secondFrame = requestAnimationFrame(() => {
        if (ticket !== generation || !allowed()) return
        const center = adapter.center()
        const deadline = performance.now() + 160
        const check = () => {
          if (ticket !== generation || !allowed()) return
          const next = adapter.center()
          // An actual change after release indicates native inertia or another
          // camera action; let that animation own the camera.
          if (Math.abs(next.lat-center.lat)>1e-8 || Math.abs(next.lng-center.lng)>1e-8) return
          if (adapter.moving()) {
            if (performance.now() < deadline) secondFrame = requestAnimationFrame(check)
            return
          }
          adapter.glide(motion.x,motion.y,motion.duration)
        }
        secondFrame = requestAnimationFrame(check)
      })
    })
  }
  container.addEventListener('pointerdown', down, true)
  window.addEventListener('pointermove', move, true)
  window.addEventListener('pointerup', up, true)
  window.addEventListener('pointercancel', clearPending)
  container.addEventListener('wheel', clearPending, {passive:true})
  return () => {
    clearPending()
    container.removeEventListener('pointerdown', down, true)
    window.removeEventListener('pointermove', move, true)
    window.removeEventListener('pointerup', up, true)
    window.removeEventListener('pointercancel', clearPending)
    container.removeEventListener('wheel', clearPending)
  }
}
