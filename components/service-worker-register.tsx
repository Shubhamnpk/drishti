'use client'

import { useEffect } from 'react'

/** Registers the service worker in production only, so dev never serves
 *  stale chunks. The worker (`public/sw.js`) caches boundary geojson and
 *  static assets stale-while-revalidate: instant repeat loads, and changed
 *  files update themselves in the background on the next visit. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return
    if (!('serviceWorker' in navigator)) return
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])
  return null
}

export default ServiceWorkerRegister
