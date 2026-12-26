import { ImageResponse } from 'next/og'
import { SITE_URL, STN } from '@/lib/site'

export const runtime = 'edge'

function clean(value: string | null, max: number): string {
  if (!value) return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

const STARS = [
  { x: 140, y: 78, s: 2, o: 0.45 },
  { x: 265, y: 112, s: 1.5, o: 0.3 },
  { x: 420, y: 64, s: 2, o: 0.4 },
  { x: 560, y: 98, s: 1.5, o: 0.32 },
  { x: 690, y: 58, s: 2.2, o: 0.5 },
  { x: 830, y: 102, s: 1.6, o: 0.38 },
  { x: 960, y: 72, s: 2, o: 0.48 },
  { x: 1085, y: 118, s: 1.8, o: 0.35 },
  { x: 760, y: 150, s: 1.5, o: 0.25 },
  { x: 1020, y: 168, s: 1.5, o: 0.26 },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const title = clean(searchParams.get('title'), 95) || 'Nepal Public Data & Accountability'
  const sub =
    clean(searchParams.get('sub'), 140) ||
    'NEPSE market, parliament bills, Census 2021, agriculture, agencies and interactive maps'
  const kicker = clean(searchParams.get('kicker'), 36).toUpperCase() || 'DRISHTI NEPAL'
  const host = new URL(SITE_URL).host

  const titleSize = title.length > 68 ? 44 : title.length > 42 ? 52 : 60

  return new ImageResponse(
    (
      <div
        style={{
          position: 'relative',
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background:
            'linear-gradient(155deg, #06121c 0%, #0b2030 40%, #123344 70%, #244554 88%, #5c4638 100%)',
          padding: '54px 68px 46px',
          color: '#f8fafc',
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
        }}
      >
        {/* Subtle twilight stars in the upper Himalayan sky */}
        <svg
          width="1200"
          height="240"
          viewBox="0 0 1200 240"
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          {STARS.map((star, idx) => (
            <circle key={idx} cx={star.x} cy={star.y} r={star.s} fill="#e0f2fe" opacity={star.o} />
          ))}
        </svg>

        {/* Warm Himalayan alpenglow sunrise behind the eastern peaks */}
        <div
          style={{
            position: 'absolute',
            right: '-40px',
            bottom: '18px',
            width: '640px',
            height: '440px',
            borderRadius: '999px',
            background:
              'radial-gradient(circle, rgba(251, 191, 36, 0.34) 0%, rgba(244, 114, 182, 0.13) 40%, rgba(6, 18, 28, 0) 72%)',
          }}
        />

        {/* Soft dawn sun disc peeking over the ridge */}
        <div
          style={{
            position: 'absolute',
            right: '170px',
            bottom: '178px',
            width: '124px',
            height: '124px',
            borderRadius: '999px',
            background:
              'radial-gradient(circle, rgba(254, 243, 199, 0.55) 0%, rgba(251, 191, 36, 0.2) 52%, rgba(251, 191, 36, 0) 75%)',
          }}
        />

        {/* Soft teal atmospheric glow top-left */}
        <div
          style={{
            position: 'absolute',
            left: '-140px',
            top: '-140px',
            width: '540px',
            height: '540px',
            borderRadius: '999px',
            background:
              'radial-gradient(circle, rgba(45, 212, 191, 0.2) 0%, rgba(6, 18, 28, 0) 70%)',
          }}
        />

        {/* Subtle large watermarked Drishti logo behind right sky */}
        <svg
          width="360"
          height="360"
          viewBox="0 0 48 48"
          fill="none"
          style={{
            position: 'absolute',
            right: '48px',
            top: '56px',
            opacity: 0.045,
          }}
        >
          <path
            d="M24 12C17 12 12 19 12 24C12 29 17 36 24 36C31 36 36 29 36 24C36 19 31 12 24 12Z"
            stroke="#ffffff"
            strokeWidth="2.2"
          />
          <circle cx="24" cy="24" r="6.5" stroke="#ffffff" strokeWidth="2" />
          <path
            d="M14 31L19 24.5L22.5 27.5L27.5 21.5L34 31"
            stroke="#fde68a"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Layered Himalayan mountain range silhouette */}
        <svg
          width="1200"
          height="330"
          viewBox="0 0 1200 330"
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
          }}
        >
          {/* Distant peaks in morning mist */}
          <path
            d="M0 248 L110 182 L215 220 L345 146 L460 202 L595 128 L712 188 L850 82 L942 146 L1038 60 L1142 158 L1200 132 L1200 330 L0 330 Z"
            fill="rgba(186, 230, 253, 0.13)"
          />
          {/* Snow-cap alpenglow highlights on tallest Himalayan peaks */}
          <path d="M1038 60 L998 112 L1034 99 L1068 118 Z" fill="rgba(254, 215, 170, 0.62)" />
          <path d="M850 82 L821 118 L847 110 L875 122 Z" fill="rgba(254, 243, 199, 0.52)" />
          <path d="M595 128 L568 158 L592 151 L616 164 Z" fill="rgba(224, 242, 254, 0.36)" />
          <path d="M345 146 L323 171 L344 166 L363 176 Z" fill="rgba(224, 242, 254, 0.24)" />
          {/* Mid Himalayan ridge */}
          <path
            d="M0 272 L145 212 L270 244 L400 184 L532 234 L672 168 L802 218 L948 152 L1082 202 L1200 174 L1200 330 L0 330 Z"
            fill="rgba(10, 28, 42, 0.74)"
          />
          {/* Subtle golden rim highlight on mid ridge */}
          <path
            d="M672 168 L802 218 L948 152 L1082 202"
            stroke="rgba(253, 230, 138, 0.22)"
            strokeWidth="1.5"
            fill="none"
          />
          {/* Foreground foothills */}
          <path
            d="M0 294 L185 254 L360 280 L550 238 L730 274 L922 230 L1108 268 L1200 250 L1200 330 L0 330 Z"
            fill="rgba(5, 14, 22, 0.96)"
          />
        </svg>

        {/* Top Nepal crimson -> teal -> gold accent bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '6px',
            display: 'flex',
          }}
        >
          <div style={{ flex: 2, background: '#dc2626' }} />
          <div style={{ flex: 3, background: '#0d9488' }} />
          <div style={{ flex: 2, background: '#f59e0b' }} />
        </div>

        {/* Crisp inner hairline frame */}
        <div
          style={{
            position: 'absolute',
            top: '22px',
            left: '22px',
            right: '22px',
            bottom: '22px',
            borderRadius: '18px',
            border: '1px solid rgba(255, 255, 255, 0.11)',
          }}
        />

        {/* Top header row with the real Drishti logo */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                background: '#0d7c5f',
                border: '1.5px solid rgba(242, 200, 121, 0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                <path
                  d="M24 12C17 12 12 19 12 24C12 29 17 36 24 36C31 36 36 29 36 24C36 19 31 12 24 12Z"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  fill="rgba(255,255,255,0.14)"
                />
                <circle cx="24" cy="24" r="6.5" fill="#ffffff" />
                <circle cx="24" cy="24" r="2.8" fill="#0d7c5f" />
                <circle cx="21.8" cy="21.8" r="1.3" fill="#ffffff" opacity="0.9" />
                <path
                  d="M14 31L19 24.5L22.5 27.5L27.5 21.5L34 31"
                  stroke="#F2C879"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.95"
                />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.13em', color: '#5eead4' }}>
                {kicker}
              </span>
              <span style={{ fontSize: '14px', color: '#cbd5e1', letterSpacing: '0.02em' }}>{host}</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              fontSize: '14px',
              fontWeight: 600,
              color: '#f1f5f9',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              background: 'rgba(10, 24, 36, 0.52)',
              padding: '8px 18px',
              borderRadius: '999px',
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '999px',
                background: '#2dd4bf',
              }}
            />
            Open Public Data
          </div>
        </div>

        {/* Center editorial content */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxWidth: '940px',
            marginTop: '-22px',
          }}
        >
          <div
            style={{
              fontSize: `${titleSize}px`,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.028em',
              color: '#ffffff',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '23px',
              lineHeight: 1.42,
              color: '#dbeafe',
              maxWidth: '850px',
              fontWeight: 400,
            }}
          >
            {sub}
          </div>
        </div>

        {/* Bottom metadata bar resting cleanly over the foothills */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            paddingTop: '16px',
            fontSize: '15px',
            color: '#cbd5e1',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 500 }}>
            <span style={{ color: '#f8fafc', fontWeight: 700 }}>{STN} Nepal</span>
            <span style={{ color: 'rgba(255,255,255,0.35)' }}>|</span>
            <span>7 Provinces</span>
            <span style={{ color: 'rgba(255,255,255,0.35)' }}>|</span>
            <span>77 Districts</span>
            <span style={{ color: 'rgba(255,255,255,0.35)' }}>|</span>
            <span>753 Local Units</span>
          </div>
          <span style={{ color: '#fde68a', fontWeight: 600, fontSize: '14px', letterSpacing: '0.04em' }}>
            Nepal · Verified Sources
          </span>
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
