'use client'

import { useLayoutEffect } from 'react'

/**
 * Modern browsers lock the atlas viewport immediately with :has(). This route
 * marker also supports older mobile browsers without relational selectors.
 * It is removed synchronously when the route unmounts so normal pages scroll.
 */
export function AtlasViewportLock() {
  useLayoutEffect(() => {
    const root = document.documentElement
    const attr = 'data-atlas-viewport'
    const previous = root.getAttribute(attr)
    root.setAttribute(attr, 'true')
    return () => {
      if (root.getAttribute(attr) !== 'true') return
      if (previous === null) root.removeAttribute(attr)
      else root.setAttribute(attr, previous)
    }
  }, [])

  return null
}
