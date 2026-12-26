import { ImageResponse } from 'next/og'
import { SITE_URL, STN } from '@/lib/site'

export const runtime = 'edge'

function clean(value: string | null, max: number): string {
  if (!value) return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const title = clean(searchParams.get('title'), 95) || 'Nepal Public Data & Accountability'
  const sub =
    clean(searchParams.get('sub'), 140) ||
    'NEPSE market, parliament bills, Census 2021, agencies, projects and interactive maps'
  const kicker = clean(searchParams.get('kicker'), 36).toUpperCase() || 'DRISHTI NEPAL'
  const host = new URL(SITE_URL).host

  const titleSize = title.length > 68 ? 44 : title.length > 42 ? 52 : 60

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0a0f14 0%, #0f2027 65%, #12343b 100%)',
          padding: '56px 68px',
          color: '#f8fafc',
          borderTop: '8px solid #14b8a6',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: '#0f766e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 800,
                color: '#ffffff',
              }}
            >
              D
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '0.1em', color: '#2dd4bf' }}>
                {kicker}
              </span>
              <span style={{ fontSize: '15px', color: '#94a3b8' }}>{host}</span>
            </div>
          </div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#cbd5e1',
              border: '1px solid rgba(20, 184, 166, 0.45)',
              background: 'rgba(15, 118, 110, 0.18)',
              padding: '8px 16px',
              borderRadius: '999px',
            }}
          >
            Open Public Data
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '1040px' }}>
          <div
            style={{
              fontSize: `${titleSize}px`,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.025em',
              color: '#f8fafc',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '24px',
              lineHeight: 1.4,
              color: '#cbd5e1',
              maxWidth: '960px',
            }}
          >
            {sub}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '16px', color: '#94a3b8' }}>
          <span>{STN} Nepal</span>
          <span>·</span>
          <span>7 Provinces</span>
          <span>·</span>
          <span>77 Districts</span>
          <span>·</span>
          <span>753 Local Units</span>
          <span>·</span>
          <span>Verified Sources</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    },
  )
}
