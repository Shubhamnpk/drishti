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
        className={`grid place-items-center shrink-0 ${
          isProfit === undefined
            ? 'bg-sunken text-tertiary'
            : isProfit
              ? 'bg-primary-50 text-primary'
              : 'bg-danger-light text-danger'
        }`}
        style={{
          width: size,
          height: size,
          borderRadius: rounded,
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
      className="grid place-items-center shrink-0 overflow-hidden relative p-1 border border-line-light bg-white"
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
      }}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="relative w-full h-full object-contain"
        // Some hosts serve a file with an image extension that no decoder can
        // read. The browser reports a load with no intrinsic size instead of an
        // error, so the broken glyph and its alt text would sit beside the name.
        onLoad={event => { if (!event.currentTarget.naturalWidth) setFailed(true) }}
        onError={() => setFailed(true)}
      />
    </span>
  )
}
