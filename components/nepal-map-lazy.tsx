'use client'

import dynamic from 'next/dynamic'
import type { NepalMapAttraction, NepalMapDistrict } from '@/components/nepal-map'

export type { NepalMapAttraction, NepalMapDistrict }

// The national map page is a Server Component, and `ssr: false` is only
// allowed from a Client Component, so the lazy load lives here.
const NepalMapImpl = dynamic(() => import('@/components/nepal-map').then(m => m.NepalMap), { ssr: false })

export function NepalMap(props: {
  geoSlugs: string[]
  capital: { name: string; lat: number; lon: number }
  districts: NepalMapDistrict[]
  attractions?: NepalMapAttraction[]
}) {
  return <NepalMapImpl {...props} />
}

export default NepalMap
