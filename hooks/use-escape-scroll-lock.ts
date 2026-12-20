'use client'

import { useEffect, useRef } from 'react'

/**
 * Locks `document.body` scroll and invokes `onEscape` on Escape key presses
 * while `active` is true. Restores the previous `overflow` value on cleanup.
 */
export function useEscapeScrollLock(active: boolean, onEscape: () => void) {
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    if (!active) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscapeRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [active])
}
