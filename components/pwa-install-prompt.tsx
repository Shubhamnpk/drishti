'use client'

import { useEffect, useState } from 'react'
import { Share, X } from 'lucide-react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'drishti-pwa-install-dismissed'

function isStandalone() {
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true
}

/** Install prompt for the PWA. Chrome, Edge and Android fire
 *  `beforeinstallprompt` once the app is installable; iOS never does, so iOS
 *  gets the manual Share, Add to Home Screen instructions instead. Shown at
 *  most once per visitor: dismissal and a successful install both stick in
 *  localStorage, and it never appears inside the installed app. */
export function PwaInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isStandalone()) return
    let dismissed = false
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      dismissed = false
    }
    if (dismissed) return

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
      setVisible(true)
    }
    const onInstalled = () => {
      setVisible(false)
      try {
        localStorage.setItem(DISMISS_KEY, '1')
      } catch {
        // storage unavailable: banner simply stays quiet for this session
      }
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    const nav = navigator as Navigator & { MSStream?: unknown }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !nav.MSStream
    let timer: number | undefined
    if (isIos) {
      setIos(true)
      timer = window.setTimeout(() => setVisible(true), 2500)
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      if (timer) window.clearTimeout(timer)
    }
  }, [])

  const dismiss = () => {
    setVisible(false)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // ignore: banner stays hidden for this session either way
    }
  }

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' as const }))
    setDeferred(null)
    if (choice.outcome === 'accepted') setVisible(false)
    else dismiss()
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Install Drishti app"
      className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:w-96"
    >
      <div className="flex items-start gap-3 rounded-xl border border-line bg-card p-4 shadow-lg">
        <img
          src="/icon-192.png"
          alt=""
          width={44}
          height={44}
          style={{ borderRadius: 10, flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="text-ink" style={{ fontWeight: 650, margin: 0 }}>Install Drishti</p>
          {ios ? (
            <p className="text-secondary" style={{ margin: '0.3rem 0 0', fontSize: '0.85rem', lineHeight: 1.5 }}>
              Tap <Share size={13} style={{ display: 'inline', verticalAlign: '-2px' }} aria-hidden /> Share,
              then &ldquo;Add to Home Screen&rdquo; to install the app.
            </p>
          ) : (
            <p className="text-secondary" style={{ margin: '0.3rem 0 0.7rem', fontSize: '0.85rem', lineHeight: 1.5 }}>
              Full-screen access to Nepal data and maps, with boundaries cached for fast offline loads.
            </p>
          )}
          {!ios && (
            <button
              type="button"
              onClick={install}
              className="rounded-full"
              style={{
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                padding: '0.45rem 1.1rem',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Install app
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="text-tertiary"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}

export default PwaInstallPrompt
