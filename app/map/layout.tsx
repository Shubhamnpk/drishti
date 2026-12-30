import type { ReactNode } from 'react'
import { AtlasViewportLock } from '@/components/map/atlas-viewport-lock'

export default function MapLayout({ children }: { children: ReactNode }) {
  return <><AtlasViewportLock />{children}</>
}
