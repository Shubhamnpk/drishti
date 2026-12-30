import type { Metadata } from 'next'
import { LocalizedText } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { referenceMessage } from '@/lib/reference-i18n'

export const metadata: Metadata = {
  title: 'Offline',
  description: 'You are offline. Reconnect to load Drishti.',
  robots: { index: false, follow: false },
}

export default function OfflinePage() {
  return (
    <main className="content-wrap" style={{ paddingTop: '5rem', paddingBottom: '5rem', textAlign: 'center' }}>
      <h1><LocalizedText message={referenceMessage("You are offline")} /></h1>
      <p style={{ marginTop: '1rem', lineHeight: 1.7 }}>
        <LocalizedText message={referenceMessage("Drishti needs a connection to load fresh data. Pages you already visited may still be available from the app cache.")} />
      </p>
      <p style={{ marginTop: '1.5rem' }}>
        <a href="/" style={{ color: 'var(--accent)', fontWeight: 600 }}>
          <LocalizedText message={referenceMessage("Go to the home page")} />
        </a>
      </p>
    </main>
  )
}
