'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import { Check, Copy, Download, Image as ImageIcon, Maximize2, Share2, X } from 'lucide-react'
import type { NsoTopItem } from '@/lib/nso-census'
import { SITE_URL } from '@/lib/site'
import { BarChart } from '@/components/charts'

const nf = new Intl.NumberFormat('en-IN')
const SOURCE_NAME = 'National Statistics Office (NSO)'
const SOURCE_URL = 'https://censusresults.nsonepal.gov.np/'

// Stable colours per group, so the same community is the same slice colour
// in every chart and on every page. Unknown groups hash into the palette.
const GROUP_COLORS: Record<string, string> = {
  hindu: '#e87722', buddhist: '#991b1b', islam: '#15803d', musalman: '#15803d',
  christian: '#2563eb', kirat: '#0891b2', prakriti: '#65a30d', bon: '#7c3aed',
  jain: '#0f766e', bahai: '#0284c7', sikh: '#d97706',
  brahmanhill: '#b45309', kshetri: '#dc2626', newanewar: '#be185d', newar: '#be185d',
  tamang: '#059669', magar: '#2563eb', magardhut: '#15803d', gurung: '#7c3aed',
  rai: '#0891b2', sherpa: '#0284c7', tharu: '#65a30d', limbu: '#0f766e',
  bishwokarma: '#92400e', chepang: '#9333ea', sunuwar: '#0e7490',
  nepali: '#dc2626', nepalbhashanewari: '#b45309', maithili: '#059669', bhojpuri: '#7c3aed',
  foreigner: '#6b7280',
}
const PALETTE = ['#0d7c5f', '#2563eb', '#b45309', '#7c3aed', '#be185d', '#0891b2', '#65a30d', '#dc2626']

export function colorFor(label: string): string {
  const key = label.toLowerCase().replace(/[^a-z]/g, '')
  if (GROUP_COLORS[key]) return GROUP_COLORS[key]
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

const pc = (v: number) => `${Math.round(v * 10) / 10}%`

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
}

function slicePath(cx: number, cy: number, rOuter: number, rInner: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, rOuter, a0)
  const [x1, y1] = polar(cx, cy, rOuter, a1)
  const [x2, y2] = polar(cx, cy, rInner, a1)
  const [x3, y3] = polar(cx, cy, rInner, a0)
  const large = a1 - a0 > 180 ? 1 : 0
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rOuter} ${rOuter} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${rInner} ${rInner} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`
}

type Segment = { label: string; pct: number; count: number | null; color: string }

function segmentsFor(items: NsoTopItem[]): Segment[] {
  const sorted = [...items].sort((a, b) => b.pct - a.pct || (b.count ?? 0) - (a.count ?? 0))
  return sorted.map(it => ({ label: it.label, pct: it.pct, count: it.count, color: colorFor(it.label) }))
}

function spansFor(segments: Segment[]) {
  const total = segments.reduce((s, seg) => s + seg.pct, 0) || 100
  let angle = -90
  return segments.map(seg => {
    const from = angle
    angle += (seg.pct / total) * 360
    return { from, to: angle }
  })
}

function Donut({
  segments,
  size,
  activeIndex,
  onHover,
  onSelect,
  accessibleLabel,
  countUnit = 'people',
  showCount = false,
}: {
  segments: Segment[]
  size: number
  activeIndex: number | null
  onHover?: (index: number | null) => void
  onSelect?: (index: number) => void
  accessibleLabel?: string
  countUnit?: string
  showCount?: boolean
}) {
  const spans = spansFor(segments)
  const active: Segment = segments[activeIndex ?? 0]
  const large = size > 180
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto', flex: 'none' }}>
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        role={accessibleLabel ? 'img' : undefined}
        aria-label={accessibleLabel}
        aria-hidden={accessibleLabel ? undefined : true}
      >
        {segments.length === 1 ? (
          <circle cx="50" cy="50" r="39" fill="none" stroke={segments[0].color} strokeWidth="18" />
        ) : (
          segments.map((seg, i) => (
            <path
              key={seg.label}
              d={slicePath(50, 50, 48, 30, spans[i].from, spans[i].to)}
              fill={seg.color}
              stroke="var(--card)"
              strokeWidth="1.5"
              opacity={activeIndex == null || activeIndex === i ? 1 : 0.4}
              style={{ cursor: onSelect ? 'pointer' : undefined, transition: 'opacity .15s ease' }}
              onMouseEnter={() => onHover?.(i)}
              onClick={e => { e.stopPropagation(); onSelect?.(i) }}
            />
          ))
        )}
      </svg>
      <div
        aria-live="polite"
        style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', padding: `0 ${Math.round(size * 0.24)}px`, textAlign: 'center' }}
      >
        <span style={{ fontSize: large ? '.82rem' : '.66rem', fontWeight: 700, lineHeight: 1.25 }}>{active.label}</span>
        <strong style={{ fontSize: large ? '1.55rem' : '1.05rem', lineHeight: 1.3 }}>{pc(active.pct)}</strong>
        {showCount && active.count != null && <span className="muted" style={{ fontSize: large ? '.68rem' : '.6rem', lineHeight: 1.3 }}>{nf.format(active.count)} {countUnit}</span>}
      </div>
    </div>
  )
}

function csvCell(value: string | number): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function fileSlug(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nso-census-data'
}

function xmlEscape(value: string): string {
  return value.replace(/[<>&"']/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[ch] ?? ch))
}

export function NsoChartModal({
  title,
  placeLabel,
  countUnit,
  segments,
  initialIndex,
  onClose,
  chartKind = 'donut',
  barColor = 'var(--accent)',
  sexRows,
}: {
  title: string
  placeLabel: string
  countUnit: string
  segments: Segment[]
  initialIndex: number
  onClose: () => void
  /** Chart shown in the modal matches the chart that opened it. */
  chartKind?: 'donut' | 'bars' | 'columns' | 'sex'
  barColor?: string
  sexRows?: { label: string; male: number; female: number }[]
}) {
  const titleId = useId()
  const [activeIndex, setActiveIndex] = useState(initialIndex)
  const [exportOpen, setExportOpen] = useState(false)
  const [citationCopied, setCitationCopied] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  const published = segments
  const largest = published[0] ?? segments[0]
  const publishedShare = published.reduce((sum, seg) => sum + seg.pct, 0)
  const counted = published.reduce((sum, seg) => sum + (seg.count ?? 0), 0)
  const hasCounts = published.some(seg => seg.count != null)
  const maxPct = Math.max(...segments.map(seg => seg.pct), 0)
  const sexMax = Math.max(1, ...(sexRows ?? []).flatMap(row => [row.male, row.female]))
  const active: Segment = segments[activeIndex] ?? segments[0]

  const accessed = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  const pageUrl = typeof window === 'undefined' ? SITE_URL : window.location.href
  const citation = `Drishti. “${placeLabel}: ${title}, Census 2021.” Census figures, National Statistics Office (NSO). ${pageUrl}. Accessed ${accessed}. Source: ${SOURCE_URL}`
  const filenameBase = `${fileSlug(`${placeLabel} ${title} census 2021`)}`

  useEscapeScrollLock(true, () => {
    if (exportOpen) setExportOpen(false)
    else onClose()
  })

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!exportOpen) return
    const dismissOutside = (event: PointerEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) setExportOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside, true)
    return () => document.removeEventListener('pointerdown', dismissOutside, true)
  }, [exportOpen])

  const downloadCsv = () => {
    const rows: (string | number)[][] = chartKind === 'sex' && sexRows ? [
      ['group', 'men_percent', 'women_percent', 'place', 'indicator', 'census_year', 'source', 'source_url', 'citation'],
      ...sexRows.map(row => [
        row.label,
        Math.round(row.male * 10) / 10,
        Math.round(row.female * 10) / 10,
        placeLabel,
        title,
        2021,
        SOURCE_NAME,
        SOURCE_URL,
        citation,
      ]),
    ] : [
      ['group', 'share_percent', countUnit.toLowerCase(), 'group_type', 'place', 'indicator', 'census_year', 'source', 'source_url', 'citation'],
      ...segments.map(seg => [
        seg.label,
        Math.round(seg.pct * 10) / 10,
        seg.count ?? '',
        'published_group',
        placeLabel,
        title,
        2021,
        SOURCE_NAME,
        SOURCE_URL,
        citation,
      ]),
    ]
    const csv = `\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}`
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${filenameBase}.csv`)
  }

  const standaloneSvg = () => {
    const width = 980
    const height = 700
    const cx = 245
    const cy = 385
    const spans = spansFor(segments)
    const donut = segments.length === 1
      ? `<circle cx="${cx}" cy="${cy}" r="140" fill="none" stroke="${segments[0].color}" stroke-width="64"/>`
      : segments.map((seg, i) => `<path d="${slicePath(cx, cy, 175, 110, spans[i].from, spans[i].to)}" fill="${seg.color}" stroke="#ffffff" stroke-width="3"/>`).join('')
    const legend = segments.map((seg, i) => {
      const y = 168 + i * 44
      const countText = seg.count != null ? `${nf.format(seg.count)} ${countUnit}` : 'Count not published'
      return `
        <rect x="500" y="${y - 15}" width="15" height="15" rx="4" fill="${seg.color}"/>
        <text x="528" y="${y}" font-size="19" font-weight="650" fill="#111827">${xmlEscape(seg.label)}</text>
        <text x="528" y="${y + 19}" font-size="13" fill="#6b7280">${xmlEscape(countText)}</text>
        <text x="925" y="${y}" text-anchor="end" font-size="19" font-weight="700" fill="#111827">${pc(seg.pct)}</text>`
    }).join('')
    const brandDomain = SITE_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff"/><g font-family="Arial, Helvetica, sans-serif"><rect x="48" y="28" width="884" height="4" rx="2" fill="#0d7c5f"/><text x="48" y="72" font-size="34" font-weight="700" fill="#111827">${xmlEscape(title)}, Census 2021</text><text x="48" y="100" font-size="17" fill="#4b5563">${xmlEscape(placeLabel)} · Official NSO figures</text><text x="925" y="72" text-anchor="end" font-size="28" font-weight="700" fill="#0d7c5f">Drishti</text><text x="925" y="100" text-anchor="end" font-size="14" fill="#6b7280">${xmlEscape(brandDomain)}</text>${donut}${legend}<text x="48" y="660" font-size="13" fill="#6b7280">Source: ${xmlEscape(SOURCE_NAME)} · Percentages may not sum to 100%.</text><text x="925" y="660" text-anchor="end" font-size="13" font-weight="650" fill="#0d7c5f">${xmlEscape(brandDomain)}</text></g></svg>`
  }

  const standaloneBarsSvg = () => {
    const width = 980
    const height = 700
    const brandDomain = SITE_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    const header = `<rect x="48" y="28" width="884" height="4" rx="2" fill="#0d7c5f"/><text x="48" y="72" font-size="34" font-weight="700" fill="#111827">${xmlEscape(title)}, Census 2021</text><text x="48" y="100" font-size="17" fill="#4b5563">${xmlEscape(placeLabel)} · Official NSO figures</text><text x="925" y="72" text-anchor="end" font-size="28" font-weight="700" fill="#0d7c5f">Drishti</text><text x="925" y="100" text-anchor="end" font-size="14" fill="#6b7280">${xmlEscape(brandDomain)}</text>`
    const footer = `<text x="48" y="660" font-size="13" fill="#6b7280">Source: ${xmlEscape(SOURCE_NAME)}</text><text x="925" y="660" text-anchor="end" font-size="13" font-weight="650" fill="#0d7c5f">${xmlEscape(brandDomain)}</text>`
    const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
    let body = ''
    if (chartKind === 'sex' && sexRows) {
      const rowH = Math.min(52, 460 / Math.max(1, sexRows.length))
      const cx = 600
      const sexMaxSvg = Math.max(1, ...sexRows.flatMap(row => [row.male, row.female]))
      body = sexRows.map(row => {
        const y = 150 + sexRows.indexOf(row) * rowH
        const maleW = (row.male / sexMaxSvg) * 220
        const femaleW = (row.female / sexMaxSvg) * 220
        return `<text x="48" y="${y + rowH / 2 + 5}" font-size="16" font-weight="600" fill="#111827">${xmlEscape(short(row.label, 34))}</text><rect x="${cx - maleW}" y="${y + 6}" width="${maleW}" height="${rowH - 14}" fill="#2563eb"/><rect x="${cx}" y="${y + 6}" width="${femaleW}" height="${rowH - 14}" fill="#db2777"/><text x="${cx - maleW - 10}" y="${y + rowH / 2 + 5}" text-anchor="end" font-size="15" font-weight="700" fill="#2563eb">${row.male.toFixed(1)}%</text><text x="${cx + femaleW + 10}" y="${y + rowH / 2 + 5}" font-size="15" font-weight="700" fill="#db2777">${row.female.toFixed(1)}%</text>`
      }).join('')
    } else if (chartKind === 'columns') {
      const maxCount = Math.max(...segments.map(seg => seg.count ?? 0), 1)
      const baseline = 560
      const plotH = 380
      const slotW = 860 / Math.max(1, segments.length)
      const barW = Math.min(96, slotW * 0.62)
      const fill = barColor.startsWith('var(') ? '#0d7c5f' : barColor
      body = segments.map((seg, i) => {
        const h = ((seg.count ?? 0) / maxCount) * plotH
        const x = 90 + i * slotW + (slotW - barW) / 2
        const cx = x + barW / 2
        return `<rect x="${x}" y="${baseline - h}" width="${barW}" height="${h}" fill="${fill}"/><text x="${cx}" y="${baseline - h - 10}" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">${pc(seg.pct)}</text><text x="${cx}" y="${baseline + 22}" text-anchor="end" font-size="13" fill="#4b5563" transform="rotate(-25 ${cx} ${baseline + 22})">${xmlEscape(short(seg.label, 18))}</text>`
      }).join('') + `<line x1="90" y1="${baseline}" x2="950" y2="${baseline}" stroke="#d1d5db" stroke-width="2"/>`
    } else {
      const maxCount = Math.max(...segments.map(seg => seg.count ?? 0), 1)
      const rowH = Math.min(52, 460 / Math.max(1, segments.length))
      body = segments.map((seg, i) => {
        const y = 150 + i * rowH
        const w = ((seg.count ?? 0) / maxCount) * 470
        const countText = seg.count != null ? `${nf.format(seg.count)} ${countUnit}` : 'Count not published'
        return `<text x="48" y="${y + rowH / 2 + 5}" font-size="16" font-weight="600" fill="#111827">${xmlEscape(short(seg.label, 36))}</text><rect x="350" y="${y + 6}" width="${w}" height="${rowH - 14}" rx="4" fill="${seg.color}"/><text x="925" y="${y + rowH / 2 + 5}" text-anchor="end" font-size="15" font-weight="700" fill="#111827">${pc(seg.pct)} · ${xmlEscape(countText)}</text>`
      }).join('')
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff"/><g font-family="Arial, Helvetica, sans-serif">${header}${body}${footer}</g></svg>`
  }

  const standaloneChartSvg = () => (chartKind === 'donut' ? standaloneSvg() : standaloneBarsSvg())

  const downloadSvg = () => {
    downloadBlob(new Blob([standaloneChartSvg()], { type: 'image/svg+xml;charset=utf-8' }), `${filenameBase}.svg`)
  }

  const downloadPng = async () => {
    const svg = standaloneChartSvg()
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    try {
      const image = new Image()
      image.src = objectUrl
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1960
      canvas.height = 1400
      const context = canvas.getContext('2d')
      if (!context) return
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
      if (png) downloadBlob(png, `${filenameBase}.png`)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation)
      setCitationCopied(true)
      window.setTimeout(() => setCitationCopied(false), 1800)
    } catch {
      setCitationCopied(false)
    }
  }

  const exportItemStyle = {
    display: 'flex',
    width: '100%',
    alignItems: 'center',
    gap: '.55rem',
    padding: '.52rem',
    border: 0,
    borderRadius: 7,
    color: 'var(--text)',
    textAlign: 'left' as const,
    fontSize: '.68rem',
    cursor: 'pointer',
    background: 'transparent',
  }

  const activeSex = sexRows?.[activeIndex] ?? sexRows?.[0]
  const sexLargest = sexRows ? [...sexRows].sort((a, b) => (b.male + b.female) - (a.male + a.female))[0] : undefined
  const sexTopMen = sexRows ? [...sexRows].sort((a, b) => b.male - a.male)[0] : undefined
  const sexTopWomen = sexRows ? [...sexRows].sort((a, b) => b.female - a.female)[0] : undefined
  const stats: [string, string, string][] = chartKind === 'sex' && sexRows ? [
    ['Groups published', String(sexRows.length), 'NSO Census 2021'],
    ['Largest group', sexLargest ? sexLargest.label : 'N/A', sexLargest ? `Men ${sexLargest.male.toFixed(1)}% · Women ${sexLargest.female.toFixed(1)}%` : ''],
    ['Highest men share', sexTopMen ? `${sexTopMen.label} · ${sexTopMen.male.toFixed(1)}%` : 'N/A', ''],
    ['Highest women share', sexTopWomen ? `${sexTopWomen.label} · ${sexTopWomen.female.toFixed(1)}%` : 'N/A', ''],
  ] : [
    ['Groups published', String(published.length), 'NSO largest-groups feed'],
    ['Largest group', largest ? `${largest.label} · ${pc(largest.pct)}` : 'N/A', largest?.count != null ? `${nf.format(largest.count)} ${countUnit}` : ''],
    ['Published share', pc(publishedShare), 'May not sum to 100%'],
    [`${countUnit[0].toUpperCase()}${countUnit.slice(1)} in shown groups`, hasCounts ? nf.format(counted) : 'N/A', hasCounts ? 'Sum of published counts' : 'Counts not published'],
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, .48)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(.75rem, 3vw, 1.5rem)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg)',
          border: '1px solid var(--border-light)',
          borderRadius: 20,
          width: '100%',
          maxWidth: 1020,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0, 0, 0, .24)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            padding: '1.1rem 1.4rem',
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId} style={{ fontFamily: 'var(--font-serif)', fontSize: '1.18rem', fontWeight: 500, margin: 0, lineHeight: 1.2 }}>
              {title}
            </h3>
            <span style={{ display: 'block', marginTop: '.18rem', fontSize: '.66rem', color: 'var(--text-tertiary)' }}>
              {placeLabel} · Census 2021 · Official NSO figures
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', marginLeft: 'auto' }}>
            <div ref={exportMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Share and export"
                aria-expanded={exportOpen}
                onClick={e => { e.stopPropagation(); setExportOpen(value => !value) }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '.35rem',
                  padding: '.44rem .68rem',
                  border: '1px solid var(--border-light)',
                  borderRadius: 9,
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  fontSize: '.66rem',
                  fontWeight: 650,
                  cursor: 'pointer',
                }}
              >
                <Share2 size={14} /> <span>Share</span>
              </button>

              {exportOpen && (
                <div
                  role="group"
                  aria-label="Share and export options"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + .45rem)',
                    right: 0,
                    zIndex: 10,
                    width: 248,
                    padding: '.45rem',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    background: 'var(--bg-elevated)',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div style={{ padding: '.45rem .55rem .55rem', borderBottom: '1px solid var(--border-light)', marginBottom: '.25rem' }}>
                    <strong style={{ display: 'block', fontSize: '.7rem', color: 'var(--text)' }}>Share &amp; export</strong>
                    <span style={{ display: 'block', marginTop: '.12rem', fontSize: '.58rem', color: 'var(--text-tertiary)' }}>
                      {segments.length} chart rows · Census 2021
                    </span>
                  </div>
                  <button className="eco-export-item" type="button" onClick={() => { downloadCsv(); setExportOpen(false) }} style={exportItemStyle}>
                    <Download size={14} style={{ color: 'var(--primary)' }} /> Download data (CSV)
                  </button>
                  <button className="eco-export-item" type="button" onClick={() => { void downloadPng(); setExportOpen(false) }} style={exportItemStyle}>
                    <ImageIcon size={14} style={{ color: 'var(--primary)' }} /> Export chart as PNG
                  </button>
                  <button className="eco-export-item" type="button" onClick={() => { downloadSvg(); setExportOpen(false) }} style={exportItemStyle}>
                    <Download size={14} style={{ color: 'var(--primary)' }} /> Export chart as SVG
                  </button>
                  <button className="eco-export-item" type="button" onClick={() => void copyCitation()} style={exportItemStyle}>
                    {citationCopied ? <Check size={14} style={{ color: 'var(--primary)' }} /> : <Copy size={14} style={{ color: 'var(--primary)' }} />} {citationCopied ? 'Citation copied' : 'Copy citation'}
                  </button>
                  <div style={{ margin: '.25rem .55rem .3rem', paddingTop: '.42rem', borderTop: '1px solid var(--border-light)', fontSize: '.58rem', color: 'var(--text-tertiary)', lineHeight: 1.45 }}>
                    Source: <a href={SOURCE_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>{SOURCE_NAME}</a>
                  </div>
                </div>
              )}
            </div>

            <button
              ref={closeRef}
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              style={{
                background: 'var(--bg-sunken)',
                border: '1px solid var(--border-light)',
                borderRadius: 9,
                width: 32,
                height: 32,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ padding: '1.1rem 1.4rem 1.25rem', overflowY: 'auto', minHeight: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '.55rem' }}>
            {stats.map(([label, value, note]) => (
              <div key={label} style={{ padding: '.68rem .85rem', background: 'var(--bg-sunken)', borderRadius: 11, border: '1px solid var(--border-light)', minWidth: 0 }}>
                <span style={{ fontSize: '.56rem', color: 'var(--text-tertiary)', fontWeight: 650, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</span>
                <strong style={{ display: 'block', fontSize: '1rem', marginTop: '.2rem', color: 'var(--text)', fontVariantNumeric: 'tabular-nums', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</strong>
                {note && <span style={{ display: 'block', fontSize: '.54rem', color: 'var(--text-tertiary)', marginTop: '.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{note}</span>}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', marginTop: '1rem', alignItems: 'start' }}>
            {chartKind === 'donut' ? (
            <div style={{ padding: '1rem', borderRadius: 14, border: '1px solid var(--border-light)', background: 'var(--bg-elevated)' }} onMouseLeave={() => setActiveIndex(initialIndex)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.58rem', color: 'var(--text-tertiary)', marginBottom: '.7rem' }}>
                <span>{segments.length} slices · hover or tap a slice</span>
                <span>{active.label}: {pc(active.pct)}</span>
              </div>
              <Donut
                segments={segments}
                size={280}
                activeIndex={activeIndex}
                onHover={i => { if (i != null) setActiveIndex(i) }}
                onSelect={setActiveIndex}
                accessibleLabel={`${title}: ${segments.map(seg => `${seg.label} ${pc(seg.pct)}`).join(', ')}`}
                countUnit={countUnit}
                showCount
              />
            </div>
            ) : chartKind === 'bars' ? (
            <div style={{ padding: '1rem', borderRadius: 14, border: '1px solid var(--border-light)', background: 'var(--bg-elevated)', maxHeight: 470, overflowY: 'auto' }} onMouseLeave={() => setActiveIndex(initialIndex)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.58rem', color: 'var(--text-tertiary)', marginBottom: '.7rem' }}>
                <span>{segments.length} bars · hover or tap a row</span>
                <span>{active.label}: {pc(active.pct)}</span>
              </div>
              <div style={{ display: 'grid', gap: '.45rem' }}>
                {segments.map((seg, i) => (
                  <div key={seg.label} onMouseEnter={() => setActiveIndex(i)} onClick={() => setActiveIndex(i)} style={{ display: 'grid', gridTemplateColumns: '160px minmax(0, 1fr) auto', gap: '.6rem', alignItems: 'center', cursor: 'pointer', opacity: activeIndex === i ? 1 : 0.72 }}>
                    <span title={seg.label} style={{ fontSize: '.72rem', fontWeight: activeIndex === i ? 700 : 550, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label}</span>
                    <span style={{ display: 'block', height: 14, borderRadius: 4, background: 'var(--bg-sunken)', overflow: 'hidden' }}>
                      <span style={{ display: 'block', height: '100%', width: `${maxPct > 0 ? (seg.pct / maxPct) * 100 : 0}%`, background: seg.color }} />
                    </span>
                    <span style={{ fontSize: '.72rem', whiteSpace: 'nowrap' }}><strong>{pc(seg.pct)}</strong>{seg.count != null && <span style={{ color: 'var(--text-tertiary)' }}> · {nf.format(seg.count)}</span>}</span>
                  </div>
                ))}
              </div>
            </div>
            ) : chartKind === 'columns' ? (
            <div style={{ padding: '1rem', borderRadius: 14, border: '1px solid var(--border-light)', background: 'var(--bg-elevated)' }} onMouseLeave={() => setActiveIndex(initialIndex)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.58rem', color: 'var(--text-tertiary)', marginBottom: '.7rem' }}>
                <span>{segments.length} bars · hover or tap a bar</span>
                <span>{active.label}: {pc(active.pct)}</span>
              </div>
              <BarChart data={segments.map(seg => ({ year: '', label: seg.label, value: seg.count ?? 0 }))} height={280} color={barColor} formatValue={v => nf.format(v)} onBarClick={i => setActiveIndex(i)} />
            </div>
            ) : (
            <div style={{ padding: '1rem', borderRadius: 14, border: '1px solid var(--border-light)', background: 'var(--bg-elevated)', maxHeight: 470, overflowY: 'auto' }} onMouseLeave={() => setActiveIndex(initialIndex)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', fontSize: '.58rem', color: 'var(--text-tertiary)', marginBottom: '.7rem' }}>
                <span>{sexRows?.length ?? 0} groups · hover or tap a row</span>
                <span>{activeSex ? `${activeSex.label}: Men ${activeSex.male.toFixed(1)}% · Women ${activeSex.female.toFixed(1)}%` : ''}</span>
              </div>
              <div style={{ display: 'grid', gap: '.45rem' }}>
                {(sexRows ?? []).map((row, i) => (
                  <div key={row.label} onMouseEnter={() => setActiveIndex(i)} onClick={() => setActiveIndex(i)} style={{ display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr)', gap: '.6rem', alignItems: 'center', cursor: 'pointer', opacity: activeIndex === i ? 1 : 0.72 }}>
                    <span title={row.label} style={{ fontSize: '.72rem', fontWeight: activeIndex === i ? 700 : 550, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.label}</span>
                    <span style={{ position: 'relative', display: 'block', height: 18, borderRadius: 4, background: 'var(--bg-sunken)', overflow: 'hidden' }}>
                      <span style={{ position: 'absolute', insetBlock: 0, right: '50%', width: `${(row.male / sexMax) * 50}%`, background: '#2563eb' }} />
                      <span style={{ position: 'absolute', insetBlock: 0, left: '50%', width: `${(row.female / sexMax) * 50}%`, background: '#db2777' }} />
                      <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', fontSize: '9px', fontWeight: 700, color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,.42)', pointerEvents: 'none' }}>
                        <span style={{ width: '50%', textAlign: 'right', paddingRight: 4 }}>M {row.male.toFixed(1)}%</span>
                        <span style={{ width: '50%', paddingLeft: 4 }}>F {row.female.toFixed(1)}%</span>
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            )}

            {chartKind === 'sex' && sexRows ? (
            <div style={{ overflow: 'auto', maxHeight: 470, border: '1px solid var(--border-light)', borderRadius: 14, background: 'var(--bg-elevated)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.72rem', textAlign: 'left' }}>
                <caption style={{ padding: '.65rem .85rem', color: 'var(--text-secondary)', textAlign: 'left', fontSize: '.64rem' }}>
                  All published groups for {placeLabel}, shown as shares within men and within women.
                </caption>
                <thead>
                  <tr style={{ background: 'var(--bg-sunken)', color: 'var(--text-secondary)', position: 'sticky', top: 0 }}>
                    <th scope="col" style={{ padding: '.55rem .85rem', background: 'var(--bg-sunken)' }}>Group</th>
                    <th scope="col" style={{ padding: '.55rem .85rem', textAlign: 'right', background: 'var(--bg-sunken)' }}>Men</th>
                    <th scope="col" style={{ padding: '.55rem .85rem', textAlign: 'right', background: 'var(--bg-sunken)' }}>Women</th>
                  </tr>
                </thead>
                <tbody>
                  {sexRows.map((row, i) => (
                    <tr key={row.label} onMouseEnter={() => setActiveIndex(i)} onClick={() => setActiveIndex(i)} style={{ borderTop: '1px solid var(--border-light)', cursor: 'pointer', background: activeIndex === i ? 'var(--bg-sunken)' : 'transparent', opacity: activeIndex === i ? 1 : 0.72 }}>
                      <td style={{ padding: '.55rem .85rem', fontWeight: activeIndex === i ? 700 : 550 }}>{row.label}</td>
                      <td style={{ padding: '.55rem .85rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: '#2563eb', fontWeight: 700 }}>{row.male.toFixed(1)}%</td>
                      <td style={{ padding: '.55rem .85rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: '#db2777', fontWeight: 700 }}>{row.female.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            ) : (
            <div style={{ overflow: 'auto', maxHeight: 470, border: '1px solid var(--border-light)', borderRadius: 14, background: 'var(--bg-elevated)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.72rem', textAlign: 'left' }}>
                <caption style={{ padding: '.65rem .85rem', color: 'var(--text-secondary)', textAlign: 'left', fontSize: '.64rem' }}>
                  All published groups for {placeLabel}. Percentages may not sum to 100% due to rounding or omitted categories.
                </caption>
                <thead>
                  <tr style={{ background: 'var(--bg-sunken)', color: 'var(--text-secondary)', position: 'sticky', top: 0 }}>
                    <th scope="col" style={{ padding: '.55rem .85rem', background: 'var(--bg-sunken)' }}>Group</th>
                    <th scope="col" style={{ padding: '.55rem .85rem', textAlign: 'right', background: 'var(--bg-sunken)' }}>Share</th>
                    <th scope="col" style={{ padding: '.55rem .85rem', textAlign: 'right', background: 'var(--bg-sunken)' }}>{countUnit[0].toUpperCase()}{countUnit.slice(1)}</th>
                  </tr>
                </thead>
                <tbody>
                  {segments.map((seg, i) => (
                    <tr
                      key={seg.label}
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => setActiveIndex(i)}
                      style={{
                        borderTop: '1px solid var(--border-light)',
                        cursor: 'pointer',
                        background: activeIndex === i ? 'var(--bg-sunken)' : 'transparent',
                        opacity: activeIndex == null || activeIndex === i ? 1 : 0.72,
                      }}
                    >
                      <td style={{ padding: '.55rem .85rem', fontWeight: activeIndex === i ? 700 : 550 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.45rem', minWidth: 0 }}>
                          <i style={{ width: 9, height: 9, borderRadius: 3, background: seg.color, flex: 'none' }} />
                          <span>{seg.label}</span>
                        </span>
                      </td>
                      <td style={{ padding: '.55rem .85rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        <strong>{pc(seg.pct)}</strong>
                        <span style={{ display: 'block', height: 4, borderRadius: 999, background: 'var(--bg-sunken)', marginTop: '.28rem', overflow: 'hidden' }}>
                          <span style={{ display: 'block', height: '100%', width: `${maxPct > 0 ? (seg.pct / maxPct) * 100 : 0}%`, background: seg.color }} />
                        </span>
                      </td>
                      <td style={{ padding: '.55rem .85rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>
                        {seg.count != null ? nf.format(seg.count) : 'Not published'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', marginTop: '.85rem', fontSize: '.58rem', color: 'var(--text-tertiary)' }}>
            <span>
              Source: <a href={SOURCE_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>{SOURCE_NAME}</a> · Census 2021
            </span>
            <span>Press Esc to close · Use Share to export</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Donut pie preview for an NSO largest-groups list. The collapsed chart
 * shows only the top five groups beside it (colour dot, name, share).
 * Hovering a slice or list row shows that group's share and count in the
 * centre. Clicking the chart or a row opens a modal with every published
 * group, plus CSV, PNG, SVG and citation export.
 */
export function NsoTopChart({ title, items, placeLabel = 'Nepal', countUnit = 'people', size = 132, showSummary = true, showCount = false }: { title: string; items: NsoTopItem[]; placeLabel?: string; countUnit?: string; size?: number; showSummary?: boolean; showCount?: boolean }) {
  const [hover, setHover] = useState<number | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  if (!items.length) return null

  const segments = segmentsFor(items)
  const previewSegments = segments.slice(0, 5)
  const active: Segment = previewSegments[hover ?? 0]
  const openModal = (index: number) => {
    setHover(index)
    setOpenIndex(index)
  }

  return (
    <div style={{ minWidth: 0 }} onMouseLeave={() => setHover(null)}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.6rem' }}>
        <span style={{ fontSize: '.66rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{title}{segments.length > 5 ? ' · Top 5' : ''}</span>
        <button
          type="button"
          onClick={() => openModal(hover ?? 0)}
          className="muted"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '.28rem', background: 'transparent', border: 0, padding: 0, fontSize: '.62rem', fontWeight: 650, cursor: 'pointer' }}
          title={`Open full ${title} table`}
        >
          <Maximize2 size={11} /> View all
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '.85rem', marginTop: '.45rem' }}>
        <button
          type="button"
          onClick={() => openModal(hover ?? 0)}
          aria-label={`Open full ${title} chart and table`}
          title={`Click to open full ${title} table`}
          style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', flex: 'none', lineHeight: 0 }}
        >
          <Donut segments={previewSegments} size={size} activeIndex={hover} onHover={setHover} onSelect={openModal} accessibleLabel={undefined} countUnit={countUnit} showCount={showCount} />
        </button>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '.14rem' }}>
          {previewSegments.map((seg, i) => (
            <button
              key={seg.label}
              type="button"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => openModal(i)}
              title={`${seg.label}: ${pc(seg.pct)}${seg.count != null ? ` · ${nf.format(seg.count)} ${countUnit}` : ''}. Click for full table.`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '.55rem',
                width: '100%',
                padding: '.08rem 0',
                background: 'transparent',
                border: 0,
                color: 'inherit',
                font: 'inherit',
                fontSize: '.74rem',
                textAlign: 'left',
                opacity: hover == null || hover === i ? 1 : 0.45,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', minWidth: 0 }}>
                <i style={{ width: 8, height: 8, borderRadius: 2, background: seg.color, flex: 'none' }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label}</span>
              </span>
              <strong style={{ flex: 'none' }}>{pc(seg.pct)}</strong>
            </button>
          ))}
        </div>
      </div>
      {showSummary && <span className="muted" style={{ display: 'block', marginTop: '.35rem', fontSize: '.62rem' }}>
        {active.label}: {pc(active.pct)}{showCount && active.count != null ? ` · ${nf.format(active.count)} ${countUnit}` : ''} · Click chart for more details
      </span>}
      {openIndex != null && (
        <NsoChartModal
          title={title}
          placeLabel={placeLabel}
          countUnit={countUnit}
          segments={segments}
          initialIndex={openIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </div>
  )
}
