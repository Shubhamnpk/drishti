'use client'

import { LocalizedText } from '@/components/language-provider'
import dynamic from 'next/dynamic'

const NationalMap = dynamic(() => import('@/components/national-map').then(m => m.NationalMap), {
  ssr: false,
  loading: () => (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg, #0a0f14)',
        color: 'var(--text, #dce3e8)',
        zIndex: 9999,
      }}
    >
      <div style={{ position: 'relative', width: 64, height: 64, marginBottom: 16 }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '2.5px solid var(--accent, #34c99a)',
            opacity: 0.25,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '2.5px solid transparent',
            borderTopColor: 'var(--accent, #34c99a)',
            animation: 'spin 0.9s linear infinite',
          }}
        />
      </div>
      <strong style={{ fontSize: 'var(--type-copy)', letterSpacing: '-0.02em', fontWeight: 600 }}>
        <LocalizedText message={{ en: "Loading Nepal National Atlas…", ne: "नेपालको राष्ट्रिय नक्सा लोड हुँदै…" }} />
      </strong>
      <p style={{ fontSize: 'var(--type-label)', opacity: 0.6, margin: '6px 0 0' }}>
        <LocalizedText message={{ en: "Streaming projects, hydro registers, Earthquake and hydrological sensors", ne: "आयोजना, जलविद्युत् दर्ता, भूकम्प र जलविज्ञान सेन्सरका तथ्याङ्क ल्याउँदै" }} />
      </p>
    </div>
  ),
})

export function NationalMapLoader() {
  return <NationalMap />
}
