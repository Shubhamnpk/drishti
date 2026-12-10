'use client'

import { useState } from 'react'
import { Clipboard, ExternalLink, FileText } from 'lucide-react'
import { sources } from '@/lib/data'
import { prompt } from '@/lib/data'

export default function SourcesPage() {
  const [copied, setCopied] = useState(false)

  const copyPrompt = async () => {
    await navigator.clipboard?.writeText(prompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="content-wrap">
      <section className="full-panel panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">EVIDENCE FIRST</p>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 500, letterSpacing: '-.04em', margin: '.3rem 0 .4rem', lineHeight: 1.05 }}>Nepal public source registry</h1>
          </div>
        </div>
        <p className="section-intro">Every public source behind this site, from election results and live market feeds to boundaries, weather and disasters. Election data is stored as verified snapshots; most other feeds are fetched live and cached by how fast they change. A source being listed does not mean every document it publishes is machine-readable.</p>

        <div className="source-table">
          {sources.map(s => (
            <a className="source-registry-row" key={s.title} href={s.url} target="_blank" rel="noreferrer">
              <div className="file-icon"><FileText size={17} /></div>
              <div className="source-main"><strong>{s.title}</strong><span>{s.publisher}</span></div>
              <span className="source-type">{s.type}</span>
              <span>{s.date}</span>
              <span className="status-badge status-good"><span className="status-dot" />Verified</span>
              <ExternalLink size={15} />
            </a>
          ))}
        </div>

        <div className="scraper-panel">
          <div>
            <p className="eyebrow">NO STABLE API? BUILD AN ADAPTER.</p>
            <h3>Daily data pipeline brief</h3>
            <p className="muted">Copy this brief when adding a new feed. It describes the pipeline this site actually uses, from fetch caching and snapshot scripts to the never-guess rules.</p>
          </div>
          <button className="outline-button" onClick={copyPrompt}>
            <Clipboard size={16} /> {copied ? 'Copied' : 'Copy prompt'}
          </button>
          <pre>{prompt}</pre>
        </div>
      </section>
    </div>
  )
}
