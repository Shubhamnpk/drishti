'use client'

import { Building2 } from 'lucide-react'
import { useState } from 'react'

export function CompanyLogo({
  src,
  alt,
  size = 36,
  isProfit,
  rounded = 8,
}: {
  src?: string
  alt: string
  size?: number
  isProfit?: boolean
  rounded?: number
}) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        title={alt}
        style={{
          display: 'grid',
          placeItems: 'center',
          width: size,
          height: size,
          borderRadius: rounded,
          background: isProfit === undefined ? 'var(--bg-sunken)' : isProfit ? 'var(--primary-50)' : 'var(--danger-light)',
          color: isProfit === undefined ? 'var(--text-tertiary)' : isProfit ? 'var(--primary)' : 'var(--danger)',
          flexShrink: 0,
        }}
      >
        <Building2 size={size * 0.5} />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      title={alt}
      className="border border-line-light bg-white"
      style={{
        display: 'grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: rounded,
        overflow: 'hidden',
        flexShrink: 0,
        position: 'relative',
        padding: 4,
      }}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ position: 'relative', width: '100%', height: '100%', objectFit: 'contain' }}
        // Some hosts serve a file with an image extension that no decoder can
        // read. The browser reports a load with no intrinsic size instead of an
        // error, so the broken glyph and its alt text would sit beside the name.
        onLoad={event => { if (!event.currentTarget.naturalWidth) setFailed(true) }}
        onError={() => setFailed(true)}
      />
    </span>
  )
}
