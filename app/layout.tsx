import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Inter, Noto_Sans_Devanagari } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { THEME_BOOTSTRAP_SCRIPT } from '@/lib/theme'
import { LanguageProvider } from '@/components/language-provider'
import { AccessibilityProvider } from '@/components/accessibility'
import { DocumentProvider } from '@/components/documents/provider'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { WebsiteStructuredData } from '@/components/seo/website-json-ld'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import { OG_IMAGE } from '@/lib/seo'
import { DEFAULT_LOCALE, LANGUAGE_BOOTSTRAP_SCRIPT } from '@/lib/i18n'
import { STN, SITE_URL } from '@/lib/site'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: 'variable', variable: '--font-devanagari' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${STN} Nepal · Public Data, NEPSE, Parliament Bills & Maps`,
    template: `%s | ${STN}`,
  },
  description:
    'Drishti Nepal brings official Nepal public data together: NEPSE market, parliament bills tracker, Census 2021 profiles, government agencies, infrastructure projects, tenders, weather and maps.',
  keywords: [
    'Drishti Nepal',
    'Nepal public data',
    'Nepal open data',
    'NEPSE live market',
    'Nepal parliament bills',
    'Nepal Census 2021',
    'Nepal government agencies',
    'Nepal districts and palikas',
    'Nepal interactive map',
    'Nepal economy GDP inflation',
    'नेपाल खुला तथ्याङ्क',
  ],
  applicationName: STN,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: STN,
    statusBarStyle: 'black-translucent',
  },
  other: {
    // Next emits the standard mobile-web-app-capable meta; older Safari only
    // honours the Apple-prefixed one, so send both.
    'apple-mobile-web-app-capable': 'yes',
  },
  category: 'public data',
  verification: {
    google: 'EFpFXOWm0uDbsHZn9Zx68YEIj2kVVUUNQ_idK3tzPr0',
    ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION } }
      : {}),
  },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    locale: 'en_NP',
    siteName: STN,
    title: {
      default: `${STN} Nepal · Public Data, NEPSE, Parliament Bills & Maps`,
      template: `%s | ${STN}`,
    },
    description:
      'Explore Nepal public data in one place: NEPSE market, parliament bills, Census 2021, government agencies, infrastructure projects, tenders and live environment feeds.',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: {
      default: `${STN} Nepal · Public Data, NEPSE, Parliament Bills & Maps`,
      template: `%s | ${STN}`,
    },
    description:
      'Explore Nepal public data in one place: NEPSE market, parliament bills, Census 2021, government agencies, infrastructure projects, tenders and live environment feeds.',
    images: [OG_IMAGE.url],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-96.png', type: 'image/png', sizes: '96x96' },
      { url: '/icon-48.png', type: 'image/png', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f14' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={DEFAULT_LOCALE} className={`${inter.variable} ${devanagari.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Script id="a11y-preferences" strategy="beforeInteractive">
          {`try{var p=JSON.parse(localStorage.getItem('drishti:a11y:v1')||'null');if(p){var d=document.documentElement;if(p.textScale&&p.textScale!==100)d.setAttribute('data-a11y-scale',p.textScale);if(p.lineSpacing&&p.lineSpacing!=='normal')d.setAttribute('data-a11y-line',p.lineSpacing);if(p.letterSpacingWide)d.setAttribute('data-a11y-tracking','wide');if(p.highContrast)d.setAttribute('data-a11y-contrast','high');if(p.underlineLinks)d.setAttribute('data-a11y-links','underline');if(p.reduceMotion)d.setAttribute('data-a11y-motion','reduce');if(p.enhancedFocus)d.setAttribute('data-a11y-focus','enhanced');}}catch(e){}`}
        </Script>
        <WebsiteStructuredData />
        <ServiceWorkerRegister />
        <LanguageProvider>
          <AccessibilityProvider>
            <ThemeProvider>
              <DocumentProvider>
                <div className="app-shell">
                  <Header />
                {children}
                  <Footer />
                </div>
              </DocumentProvider>
            </ThemeProvider>
          </AccessibilityProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
