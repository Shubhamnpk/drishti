'use client'

import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'
import { useLanguage } from '@/components/language-provider'
import { shellMessages as m } from '@/lib/i18n-shell'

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
  const { t } = useLanguage()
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
        {t(m['Download the app'])}
      </button>
      {showHelp && !deferred && (
        <div
          role="dialog"
          aria-label={t(m['Install Drishti app'])}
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
              <p className="text-ink font-semibold m-0">{t(m['Install Drishti'])}</p>
              {ios ? (
                <p className="text-secondary mt-[0.3rem] mb-0 text-type-support leading-normal">
                  {t(m.Tap)} <Share size={13} className="inline align-[-2px]" aria-hidden /> {t(m['Share, then “Add to Home Screen” to install the app.'])}
                </p>
              ) : (
                <p className="text-secondary mt-[0.3rem] mb-0 text-type-support leading-normal">
                  {t(m['Open your browser menu and choose “Install app” or “Add to Home screen”.'])}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label={t(m['Close install instructions'])}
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
