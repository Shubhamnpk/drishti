'use client'

import { useContentLanguage } from '@/components/content-language'
import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'

export function ShareButton({ title, url }: { title: string; url: string }) {
  const { contentT } = useContentLanguage()
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // User cancelled or share failed; fall back silently.
      }
    }
    await copyLink()
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={copyLink}
        aria-label={contentT("Copy article link")}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-secondary transition-colors hover:border-accent hover:text-accent"
      >
        {copied ? <Check className="size-3.5 text-accent" aria-hidden="true" /> : <Link2 className="size-3.5" aria-hidden="true" />}
        <span>{copied ? contentT("Link copied") : contentT("Copy link")}</span>
      </button>
      <button
        type="button"
        onClick={nativeShare}
        aria-label={contentT("Share article")}
        title={contentT("Share")}
        className="inline-flex items-center justify-center rounded-full border border-border bg-bg-elevated p-1.5 text-text-secondary transition-colors hover:border-accent hover:text-accent"
      >
        <Share2 className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
