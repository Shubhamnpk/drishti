'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

type Props = {
  code: string
  title?: string
  prefix?: string
}

export function PostalCodeTag({ code, title, prefix = 'Postal' }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={title ?? `Click to copy postal code ${code}`}
      aria-label={`Copy postal code ${code}`}
      className="place-tag cursor-pointer border-0 bg-sunken transition-colors hover:text-accent"
      style={copied ? { color: 'var(--accent)' } : undefined}
    >
      <span className="font-semibold tabular-nums">
        {copied ? `Copied ${code}` : `${prefix} ${code}`}
      </span>
      {copied ? <Check size={12} aria-hidden /> : <Copy size={12} className="text-tertiary" aria-hidden />}
    </button>
  )
}
