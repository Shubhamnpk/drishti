'use client'

import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'

export function ShareButton({ title, url }: { title: string; url: string }) {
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
    <div className="blog-share-group">
      <button type="button" className="blog-share-btn" onClick={copyLink} aria-label="Copy article link">
        {copied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
        <span>{copied ? 'Link copied' : 'Copy link'}</span>
      </button>
      <button type="button" className="blog-share-btn icon-only" onClick={nativeShare} aria-label="Share article" title="Share">
        <Share2 size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
