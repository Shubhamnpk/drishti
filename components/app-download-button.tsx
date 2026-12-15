'use client'

import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone() {
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true
}

/** Quiet footer entry point for installing Drishti as an app. No popup ever
 *  shows on its own: the click either triggers the browser install dialog
 *  (Chrome, Edge, Android) or, only when clicked, opens manual instructions
 *  for browsers that never fire `beforeinstallprompt` (Safari, Firefox).
 *  Hidden once the app is installed. */
export function AppDownloadButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true)
      return
    }
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
      setShowHelp(false)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
      setShowHelp(false)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    const nav = navigator as Navigator & { MSStream?: unknown }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !nav.MSStream)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt()
      await deferred.userChoice.catch(() => ({ outcome: 'dismissed' as const }))
      setDeferred(null)
      return
    }
    setShowHelp(value => !value)
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={onClick}
        className="footer-report"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        aria-expanded={deferred ? undefined : showHelp}
        aria-haspopup={deferred ? undefined : 'dialog'}
      >
        <Download size={13} aria-hidden="true" />
        Download the app
      </button>
      {showHelp && !deferred && (
        <div
          role="dialog"
          aria-label="Install Drishti app"
          className="rounded-xl border border-line bg-card p-4 shadow-lg"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            left: 0,
            width: 'min(320px, 86vw)',
            zIndex: 40,
          }}
        >
          <div className="flex items-start gap-3">
            <img
              src="/icon-192.png"
              alt=""
              width={40}
              height={40}
              style={{ borderRadius: 9, flexShrink: 0 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="text-ink" style={{ fontWeight: 650, margin: 0 }}>Install Drishti</p>
              {ios ? (
                <p className="text-secondary" style={{ margin: '0.3rem 0 0', fontSize: '0.85rem', lineHeight: 1.5 }}>
                  Tap <Share size={13} style={{ display: 'inline', verticalAlign: '-2px' }} aria-hidden /> Share,
                  then &ldquo;Add to Home Screen&rdquo; to install the app.
                </p>
              ) : (
                <p className="text-secondary" style={{ margin: '0.3rem 0 0', fontSize: '0.85rem', lineHeight: 1.5 }}>
                  Open your browser menu and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label="Close install instructions"
              className="text-tertiary"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
