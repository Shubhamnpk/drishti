'use client'

import { useId, useRef, useState } from 'react'
import { useLanguage } from '@/components/language-provider'
import { ChartTooltip, chartElementAnchor, chartPointerAnchor, type ChartTooltipAnchor } from '@/components/chart-tooltip'
import { ChartModal } from '@/components/census/top-chart'
import { ChartAnalysisSplit } from '@/components/chart-analysis-dialog'
import { companyLabel, companyValue } from '@/lib/companies/messages'
import { csvCell, downloadBlob } from '@/lib/client-file-export'
import { exportChartCard } from '@/lib/chart-export'
import type { OwnershipSlice } from '@/lib/types'

const palette = { government: ['#0d7c5f'], public: ['#4387d8', '#7c3aed', '#008c95', '#ca8a04'], other: ['#75869a', '#d97706', '#db2777'] }
const colors = (slices: OwnershipSlice[]) => {
  const counts = { government: 0, public: 0, other: 0 }
  return slices.map(({ kind }) => palette[kind][counts[kind]++ % palette[kind].length])
}

function Donut({ slices, selected, onSelect, className }: { slices: OwnershipSlice[]; selected?: number; onSelect: (index: number) => void; className: string }) {
  const { locale, t } = useLanguage()
  const [active, setActive] = useState<number | null>(null)
  const [anchor, setAnchor] = useState<ChartTooltipAnchor | null>(null)
  const tip = useId()
  const palette = colors(slices)
  return <>
    <svg viewBox="0 0 120 120" className={className} role="group" aria-label={t({ en: 'Interactive ownership chart', ne: 'अन्तरक्रियात्मक स्वामित्व चार्ट' })}>
      {slices.map((slice, index) => {
        const offset = slices.slice(0, index).reduce((total, item) => total + item.percent, 0)
        const label = companyLabel(slice.label, locale) + ': ' + companyValue(slice.percent, locale) + '%'
        return <g key={slice.label} role="button" tabIndex={0} aria-label={label} aria-describedby={active === index ? tip : undefined}
          className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-[var(--text)]"
          onFocus={e => { setActive(index); setAnchor(chartElementAnchor(e.currentTarget)) }}
          onBlur={() => setActive(null)}
          onPointerEnter={e => { if (e.pointerType !== 'touch') { setActive(index); setAnchor(chartPointerAnchor(e)) } }}
          onPointerMove={e => { if (e.pointerType !== 'touch') setAnchor(chartPointerAnchor(e)) }}
          onPointerLeave={() => setActive(null)}
          onClick={() => { setActive(null); onSelect(index) }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(null); onSelect(index) } }}>
          <circle cx="60" cy="60" r="43" fill="none" pathLength="100" stroke={palette[index]}
            strokeWidth={active === index || selected === index ? 23 : 20} strokeDasharray={slice.percent + ' ' + (100 - slice.percent)}
            strokeDashoffset={-offset} transform="rotate(-90 60 60)" pointerEvents="visibleStroke" />
        </g>
      })}
    </svg>
    {active !== null && anchor && <ChartTooltip id={tip} anchor={anchor}><div className="max-w-[min(18rem,calc(100vw-36px))] text-type-label [overflow-wrap:anywhere]">{companyLabel(slices[active].label, locale)}: <strong>{companyValue(slices[active].percent, locale)}%</strong></div></ChartTooltip>}
  </>
}

export function OwnershipChart({ companyName, slices, asOf, sourceName, sourceUrl }: { companyName: string; slices: OwnershipSlice[]; asOf: string; sourceName: string; sourceUrl: string }) {
  const { locale, t } = useLanguage()
  const [selected, setSelected] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const chartRef = useRef<HTMLDivElement>(null)
  const palette = colors(slices)
  const title = t({ en: 'Ownership structure', ne: 'स्वामित्व संरचना' })
  const shareholder = t({ en: 'Shareholder', ne: 'सेयरधनी' })
  const share = t({ en: 'Share (%)', ne: 'सेयर (%)' })
  const filename = 'drishti-ownership-' + companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  function open(index: number) { setSelected(index); setError(''); setCopied(false) }
  const csv = () => downloadBlob(new Blob([[[shareholder, share, 'As of', 'Source'].map(csvCell).join(','), ...slices.map(s => [s.label, s.percent, asOf, sourceUrl].map(csvCell).join(','))].join('\r\n')], { type: 'text/csv;charset=utf-8' }), filename + '.csv')
  const image = async (format: 'png' | 'svg') => {
    const svg = chartRef.current?.querySelector('svg')
    if (!svg) return
    try {
      await exportChartCard({ sourceSvg: svg, format, filenameBase: filename, title, subtitle: companyName + ' | ' + asOf,
        headlineValue: '100%', accentColor: '#0d7c5f', observationsLabel: asOf, stats: slices.map((s, i) => ({ label: s.label, value: s.percent + '%', color: palette[i] })),
        sourceName, footerRight: 'drishti.bitnepal.net', sectionLabel: 'DRISHTI | COMPANY OWNERSHIP' })
    } catch { setError(t({ en: 'Could not export the chart. Try CSV instead.', ne: 'चार्ट निर्यात भएन। CSV प्रयोग गर्नुहोस्।' })) }
  }
  const citation = async () => {
    try { await navigator.clipboard.writeText(companyName + ': ' + title + ', ' + asOf + '. ' + sourceName + ', ' + sourceUrl); setCopied(true) }
    catch { setError(t({ en: 'Could not copy citation.', ne: 'स्रोत प्रतिलिपि गर्न सकिएन।' })) }
  }
  const legend = (modal: boolean) => <div className="grid min-w-0 flex-1 gap-[0.42rem]">
    {slices.map((slice, i) => <button type="button" key={slice.label} className={'flex min-w-0 items-center gap-[0.45rem] rounded px-1 py-0.5 text-left text-type-label hover:bg-elevated focus-visible:ring-2 focus-visible:ring-accent ' + (modal && selected === i ? 'bg-sunken' : '')} onClick={() => modal ? setSelected(i) : open(i)} aria-pressed={modal ? selected === i : undefined}>
      <span aria-hidden className="size-[9px] shrink-0 rounded-full" style={{ background: palette[i] }} />
      <span className="min-w-0 text-secondary [overflow-wrap:anywhere]">{companyLabel(slice.label, locale)}</span>
      <strong className="ml-auto shrink-0">{companyValue(slice.percent, locale)}%</strong>
    </button>)}
  </div>
  return <>
    <div className="mt-[0.85rem] flex min-w-0 flex-wrap items-center gap-4">
      <Donut slices={slices} onSelect={open} className="size-28 shrink-0" />{legend(false)}
    </div>
    {selected !== null && <ChartModal analysis={{ title, subtitle: companyName + ' · ' + companyValue(asOf, locale), summary: companyValue(slices.length, locale) + ' ' + t({ en: 'shareholder categories', ne: 'सेयरधनी वर्ग' }), sourceName, sourceUrl, onCsv: csv, onImage: format => void image(format), onCopyCitation: () => void citation(), citationCopied: copied, onClose: () => setSelected(null), children: <>
      {error && <p role="alert" className="mb-2 text-type-label text-warning">{error}</p>}
      <ChartAnalysisSplit>
        <div className="min-w-0 rounded-xl border border-line-light bg-elevated p-3">
          <div ref={chartRef} className="mx-auto max-w-[340px]"><Donut slices={slices} selected={selected} onSelect={setSelected} className="h-auto w-full" /></div>
          <div className="rounded bg-sunken p-3 text-center text-type-support" aria-live="polite">{companyLabel(slices[selected].label, locale)} <strong>{companyValue(slices[selected].percent, locale)}%</strong></div>
        </div>
        <div className="min-w-0 rounded-xl border border-line-light bg-elevated p-3">
          <div className="mb-3 flex justify-between gap-2 text-type-caption font-semibold text-secondary"><span>{shareholder}</span><span>{share}</span></div>{legend(true)}
        </div>
      </ChartAnalysisSplit>
      <p className="mt-4 text-type-caption text-secondary [overflow-wrap:anywhere]">{t({ en: 'Reported ownership percentages as of', ne: 'प्रकाशित स्वामित्व प्रतिशतको मिति' })} {companyValue(asOf, locale)} · <a href={sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">{sourceName}</a></p>
    </> }} />}
  </>
}
