'use client'

import { useState } from 'react'

const MONOGRAM_PALETTES = [
  'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
  'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60',
  'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
]

const SKIP_WORDS = new Set(['of', 'and', 'the', 'for', 'in', 'ltd', 'limited', 'pvt', 'private'])

function initialsFor(name: string): string {
  const words = name
    .replace(/[().,/&-]/g, ' ')
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 0 && !SKIP_WORDS.has(w.toLowerCase()))

  if (words.length === 0) return name.slice(0, 2).toUpperCase() || '?'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return `${words[0]![0] ?? ''}${words[1]![0] ?? ''}`.toUpperCase()
}

function paletteFor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length]!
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
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    const tone =
      isProfit === undefined
        ? paletteFor(alt)
        : isProfit
          ? 'bg-primary-50 text-primary border-primary/20'
          : 'bg-danger-light text-danger border-danger/20'
    const fontSize = Math.max(10, Math.round(size * 0.36))
    return (
      <span
        aria-hidden="true"
        title={alt}
        className={`grid shrink-0 place-items-center border font-bold tracking-[-0.02em] select-none ${tone}`}
        style={{
          width: size,
          height: size,
          borderRadius: rounded,
          fontSize,
        }}
      >
        {initialsFor(alt)}
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      title={alt}
      className="relative grid shrink-0 place-items-center overflow-hidden border border-line-light bg-white p-1"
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
        className="relative h-full w-full object-contain"
        // Some hosts serve a file with an image extension that no decoder can
        // read. The browser reports a load with no intrinsic size instead of an
        // error, so the broken glyph and its alt text would sit beside the name.
        onLoad={event => {
          if (!event.currentTarget.naturalWidth) setFailed(true)
        }}
        onError={() => setFailed(true)}
      />
    </span>
  )
}
