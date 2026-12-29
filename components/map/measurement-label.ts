import type { MeasurePoint } from '@/lib/measure-geometry'

/** Stable polygon center in local coordinates. Taking the shoelace products
 * around Nepal's absolute longitudes loses precision on five-metre plots. */
export function measurementAreaLabelPoint(points: MeasurePoint[]): MeasurePoint {
  if (!points.length) return { lat: 0, lng: 0 }
  const origin = points[0]
  const local = points.map(p => ({ x: ((p.lng - origin.lng + 540) % 360) - 180, y: p.lat - origin.lat }))
  let area = 0, sx = 0, sy = 0
  for (let i = 0; i < local.length; i++) {
    const p = local[i], q = local[(i + 1) % local.length]
    const cross = p.x * q.y - q.x * p.y
    area += cross; sx += (p.x + q.x) * cross; sy += (p.y + q.y) * cross
  }
  const avg = { x: local.reduce((s,p) => s+p.x,0)/local.length, y: local.reduce((s,p) => s+p.y,0)/local.length }
  const center = Math.abs(area) > Number.EPSILON * Math.max(...local.map(p => Math.abs(p.x)+Math.abs(p.y)), 1e-12) ** 2
    ? { x: sx / (3 * area), y: sy / (3 * area) } : avg
  const intersections = (y: number) => {
    const xs: number[] = []
    for (let i = 0; i < local.length; i++) {
      const a = local[i], b = local[(i+1) % local.length]
      if ((a.y > y) !== (b.y > y)) xs.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))
    }
    return xs.sort((a,b)=>a-b)
  }
  const inside = (x: number, y: number) => {
    const xs = intersections(y)
    for(let i=0;i+1<xs.length;i+=2) if(x>=xs[i] && x<=xs[i+1]) return true
    return false
  }
  let chosen = center
  if (!inside(center.x, center.y)) {
    // Concave polygons can have a centroid outside; pick the nearest interior
    // midpoint, preferring a real central spot to a detached bounding-box label.
    const low = Math.min(...local.map(p=>p.y)), high = Math.max(...local.map(p=>p.y))
    let best = Infinity
    for (const y of [center.y, ...Array.from({length:15},(_,i)=>low+(high-low)*(i+1)/16)]) {
      const xs = intersections(y)
      for(let i=0;i+1<xs.length;i+=2) {
        const x = (xs[i]+xs[i+1])/2, d=(x-center.x)**2+(y-center.y)**2
        if(d<best) { best=d; chosen={x,y} }
      }
    }
  }
  return { lat: origin.lat + chosen.y, lng: ((origin.lng + chosen.x + 540) % 360) - 180 }
}
