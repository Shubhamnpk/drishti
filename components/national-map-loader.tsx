'use client'

import dynamic from 'next/dynamic'

const NationalMap = dynamic(() => import('@/components/national-map').then(m => m.NationalMap), {
  ssr: false,
  loading: () => null,
})

export function NationalMapLoader() {
  return <NationalMap />
}
