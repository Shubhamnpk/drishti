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
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        className="footer-report bg-transparent border-0 p-0 cursor-pointer"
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
          className="absolute top-[calc(100%+10px)] left-0 w-[min(320px,86vw)] z-40 rounded-xl border border-line bg-card p-4 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <img
              src="/icon-192.png"
              alt=""
              width={40}
              height={40}
              className="rounded-[9px] shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-ink font-semibold m-0">Install Drishti</p>
              {ios ? (
                <p className="text-secondary mt-[0.3rem] mb-0 text-[0.85rem] leading-normal">
                  Tap <Share size={13} className="inline align-[-2px]" aria-hidden /> Share,
                  then &ldquo;Add to Home Screen&rdquo; to install the app.
                </p>
              ) : (
                <p className="text-secondary mt-[0.3rem] mb-0 text-[0.85rem] leading-normal">
                  Open your browser menu and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label="Close install instructions"
              className="text-tertiary bg-transparent border-0 cursor-pointer p-0.5 shrink-0 hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
