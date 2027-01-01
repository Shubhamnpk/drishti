'use client'

import { useState } from 'react'
import { Building2 } from 'lucide-react'

const FALLBACK_PALETTES = [
  'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
  'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60',
  'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
]

function paletteFor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length]!
}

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
  const [failedSrc, setFailedSrc] = useState<string>()
  if (!src || failedSrc === src) {
    const tone =
      isProfit === undefined
        ? paletteFor(alt)
        : isProfit
          ? 'bg-primary-50 text-primary border-primary/20'
          : 'bg-danger-light text-danger border-danger/20'
    const iconSize = Math.max(12, Math.round(size * 0.52))
    return (
      <span
        aria-hidden="true"
        title={alt}
        className={`inline-flex box-border shrink-0 items-center justify-center border select-none ${tone}`}
        style={{
          width: size,
          height: size,
          borderRadius: rounded,
        }}
      >
        <Building2 size={iconSize} strokeWidth={1.75} className="block shrink-0" aria-hidden="true" />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      title={alt}
      className="relative inline-flex box-border shrink-0 items-center justify-center overflow-hidden border border-line-light bg-white p-1"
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
        className="block h-full w-full object-contain object-center"
        // Some hosts serve a file with an image extension that no decoder can
        // read. The browser reports a load with no intrinsic size instead of an
        // error, so the broken glyph and its alt text would sit beside the name.
        onLoad={event => {
          if (!event.currentTarget.naturalWidth) setFailedSrc(src)
        }}
        onError={() => setFailedSrc(src)}
      />
    </span>
  )
}
