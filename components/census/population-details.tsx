'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages } from '@/lib/place-locale'

import { HoverTooltip } from '../chart-tooltip'
import { useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Maximize2, Search, X } from 'lucide-react'
import { ChartModal, NsoTopChart, colorFor } from '@/components/census/top-chart'
import { MiniBar, NsoStatCard, ShareBar } from '@/components/census/age-structure'
import { BarChart } from '@/components/charts'
import { fetchNsoAreaExtra, fetchNsoAreaMore, fetchNsoNationalPopulation, type NsoAreaExtra, type NsoNationalMore, type NsoNationalPopulation } from '@/lib/nso-census'
import { formatNum } from '@/lib/currency'
import { localizeDigits } from '@/lib/i18n'
import { birthplaceShares, censusMatches, isCensusComposition } from '@/lib/census-visuals'

const nf = new Intl.NumberFormat('en-IN')

// Big counts read compact in the row (20.1M, 152K); the exact figure stays
// in the hover tooltip, so scanning is easy and precision is one hover away.
function compactCount(value: number) {
  return value >= 10000 ? formatNum(value) : nf.format(value)
}

// NSO Census 2021 sex totals (population/highlight, verified), shown in the
// collapsed header split bar like the province/district/palika age panels.
// Live highlight values replace them once fetched on expand.
const CENSUS_MALE = 14253551
const CENSUS_FEMALE = 14911027

const NUM_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // NSO misspells thirtyfive as thrtyfive in the fertility age bands.
  thrtyfive: 35,
}

// Whole-label fixes for raw NSO codes and typos, applied before number words.
const LABEL_FIXES: Record<string, string> = {
  'atleast one': 'At least one',
  regurn: 'Return',
  'not std': 'Not stated',
  'lp gas': 'LPG gas',
  tv: 'TV',
  slc: 'SLC',
  'skill agriculture': 'Skilled agriculture',
  'tap piped 1': 'Piped tap 1',
  'tap piped 2': 'Piped tap 2',
}

const ACRONYMS: Record<string, string> = { saarc: 'SAARC', asean: 'ASEAN' }

function numToken(token: string): number | null {
  const t = token.toLowerCase()
  if (t in NUM_WORDS) return NUM_WORDS[t]
  for (const [word, value] of Object.entries(NUM_WORDS)) {
    if (value >= 20 && value % 10 === 0 && t.startsWith(word)) {
      const rest = t.slice(word.length)
      if (rest in NUM_WORDS && NUM_WORDS[rest] < 10) return value + NUM_WORDS[rest]
    }
  }
  return null
}

function readableKey(key: string) {
  const spaced = key.replace(/[_-]/g, ' ').replace(/([a-z])(\d)\b/gi, '$1 $2').replace(/\b\w/g, letter => letter.toUpperCase()).trim().replace(/\s{2,}/g, ' ')
  const fixed = LABEL_FIXES[spaced.toLowerCase()]
  if (fixed) return fixed
  // NSO spells age and duration bands out ("twentyfive_twentynine", "below_four"):
  // turn the words into digits first, then shorten into ranges and symbols.
  const mapped = spaced.split(' ').map(token => {
    const lower = token.toLowerCase()
    if (lower in ACRONYMS) return ACRONYMS[lower]
    const n = numToken(token)
    return n == null ? token : String(n)
  }).join(' ')
  const piped = LABEL_FIXES[mapped.toLowerCase()]
  if (piped) return piped
  return mapped
    // NSO names the first band by its top age (below_four sits before five_nine).
    .replace(/^Below (\d+)(?: Years)?$/i, (_, n) => n === '1' ? '<1' : `0-${n}`)
    .replace(/(\d+) Plus(?: Years)?$/i, '$1+')
    .replace(/^Plus (\d+)$/i, '$1+')
    .replace(/(\d+)\s+Months?\s+(?:Or|And)\s+More\b/gi, '$1+')
    .replace(/(\d+)\+?\s+(?:Or|And)\s+More(?:\s+Than\s+\w+)?\b/gi, '$1+')
    .replace(/(\d+)\+\s+Than\s+\w+\b/gi, '$1+')
    .replace(/(\d+)\s+(?:Or|And)\s+More\b/gi, '$1+')
    .replace(/(\d+)\s+Years?\s+(?:And\s+)?(?:Above|Or\s+More|And\s+More)\b/gi, '$1+')
    .replace(/\bMore\s+Than\s+(\d+)/gi, '>$1')
    .replace(/\bLess\s+Than\s+(\w+)/gi, '<$1')
    .replace(/\s+Country$/i, '')
    .replace(/^(\d+)\s+(\d+)$/, '$1-$2')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

type CensusChartBlock = { categories?: unknown[]; series?: unknown[]; countSeries?: unknown[]; totalSeries?: unknown[]; data?: { children?: unknown[] }; links?: unknown[] }

function findBlock(value: unknown, key: string, depth = 0): CensusChartBlock | null {
  if (!value || typeof value !== 'object' || depth > 5) return null
  if (Array.isArray(value)) {
    for (const child of value) {
      const found = findBlock(child, key, depth + 1)
      if (found) return found
    }
    return null
  }
  const root = value as Record<string, unknown>
  const candidate = root[key]
  if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) return candidate as CensusChartBlock
  for (const child of Object.values(root)) {
    const found = findBlock(child, key, depth + 1)
    if (found) return found
  }
  return null
}

function blockSeries(block: CensusChartBlock | null, field: 'series' | 'countSeries') {
  return Array.isArray(block?.[field]) ? block[field] as unknown[] : []
}

function chartRows(block: CensusChartBlock | null, mode: 'count' | 'sex') {
  // NSO publishes country-region breakdowns as leaf labels with a count and share.
  if (mode === 'count' && Array.isArray(block?.data?.children)) {
    const leaves = block.data.children.flatMap(child => {
      if (!child || typeof child !== 'object') return []
      const name = String((child as Record<string, unknown>).name ?? '')
      const match = /^(.+),\s*(\d+),\s*(\d+(?:\.\d+)?)$/.exec(name)
      return match ? [{ label: readableKey(match[1]), value: Number(match[2]), share: Number(match[3]), male: 0, female: 0 }] : []
    }).filter(row => row.value > 0)
    if (leaves.length) return leaves
  }
  const categories = block?.categories ?? []
  const valuesFor = (field: 'series' | 'countSeries', pattern: RegExp) => {
    const entries = blockSeries(block, field)
    const named = entries.find(item => item && typeof item === 'object' && pattern.test(String((item as Record<string, unknown>).name ?? '')))
    if (named && typeof named === 'object' && Array.isArray((named as Record<string, unknown>).data)) return (named as Record<string, unknown>).data as unknown[]
    const singlePayload = entries.length === 1 && entries[0] && typeof entries[0] === 'object' ? (entries[0] as Record<string, unknown>).data : null
    if (Array.isArray(singlePayload)) return singlePayload
    return entries.every(item => item == null || typeof item !== 'object') ? entries : []
  }
  const countEntries = blockSeries(block, 'countSeries')
  const flatCounts = countEntries.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'category' in item && 'value' in item))
  const flatSeries = blockSeries(block, 'series').filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && 'category' in item && 'value' in item))
  const summedFlat = (entries: Record<string, unknown>[], sex?: 'M' | 'F') => categories.map(category => entries.reduce((sum, item) => {
    if (String(item.category) !== String(category) || (sex && String(item.sex).toUpperCase() !== sex)) return sum
    return sum + (Number(item.value) || 0)
  }, 0))
  const values = flatCounts.length ? summedFlat(flatCounts) : valuesFor('countSeries', /total|both sexes/i).length
    ? valuesFor('countSeries', /total|both sexes/i)
    : flatSeries.length ? summedFlat(flatSeries) : valuesFor('series', /total|both sexes/i)
  const shareFlat = (sex?: 'M' | 'F') => categories.map(category => flatSeries.filter(item => String(item.category) === String(category) && (!sex || String(item.sex).toUpperCase() === sex)).reduce((sum, item) => sum + (Number(item.value) || 0), 0))
  const shares = flatSeries.length ? shareFlat() : countEntries.length ? valuesFor('series', /total|both sexes/i) : []
  const maleValues = flatSeries.length ? shareFlat('M') : valuesFor('series', /^male$|^m$/i)
  const femaleValues = flatSeries.length ? shareFlat('F') : valuesFor('series', /^female$|^f$/i)
  return categories.map((category, index) => ({
    label: readableKey(String(category)),
    value: Number((values as unknown[])[index]) || 0,
    share: Number((shares as unknown[])[index]) > 0 && Number((shares as unknown[])[index]) <= 100 ? Number((shares as unknown[])[index]) : 0,
    male: Number((maleValues as unknown[])[index]) || 0,
    female: Number((femaleValues as unknown[])[index]) || 0,
  })).filter(row => mode === 'count' ? row.value > 0 : row.male > 0 || row.female > 0)
}

/** Segments for the shared NSO modal (the pie chart's View all): published
 *  shares win, otherwise computed from counts, largest first like the pies. */
function modalSegments(rows: { label: string; value: number; share?: number }[]) {
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  return rows
    .map(row => ({ label: row.label, pct: row.share && row.share > 0 ? row.share : total > 0 ? (row.value / total) * 100 : 0, count: row.value, color: colorFor(row.label) }))
    .filter(segment => segment.pct > 0)
    .sort((a, b) => b.pct - a.pct)
}

function ViewAllButton({ label, onClick }: { label: string; onClick: () => void }) {
  const { locale, t } = useLanguage()
  return <button
    type="button"
    onClick={onClick}
    className="inline-flex shrink-0 items-center gap-1 text-type-caption font-medium text-muted-foreground hover:text-foreground"
    title={t({ en: "Open full table: ", ne: "पूरा तालिका हेर्नुहोस्: " }) + label}
  >
    <Maximize2 size={11} aria-hidden="true" /> {t(placeMessages["View all"])}
  </button>
}

function CensusBarChart({ title, block, mode = 'count', limit = 7, sortByValue = true }: { title: string; block: CensusChartBlock | null; mode?: 'count' | 'sex'; limit?: number; sortByValue?: boolean }) {
  const { locale, t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const allRows = chartRows(block, mode)
  const rows = (sortByValue
    ? [...allRows].sort((a, b) => mode === 'count' ? b.value - a.value : (b.male + b.female) - (a.male + a.female))
    : allRows).slice(0, limit)
  if (!rows.length) return null
  const max = mode === 'count' ? Math.max(...rows.map(row => row.value), 1) : Math.max(1, ...rows.flatMap(row => [row.male, row.female]))
  const segments = mode === 'count' ? modalSegments(allRows) : []
  const openForLabel = (label: string) => setOpenIndex(Math.max(0, segments.findIndex(segment => segment.label === label)))
  const sexRows = mode === 'sex' ? [...allRows].sort((a, b) => (b.male + b.female) - (a.male + a.female)).map(row => ({ label: row.label, male: row.male, female: row.female })) : []
  const openForSexLabel = (label: string) => setOpenIndex(Math.max(0, sexRows.findIndex(row => row.label === label)))
  return <section>
    <div className="flex items-baseline justify-between gap-2">
      <h4 className="text-xs font-semibold">{title}</h4>
      {mode === 'count' && segments.length >= 2 && <ViewAllButton label={title} onClick={() => setOpenIndex(0)} />}
      {mode === 'sex' && <span className="flex shrink-0 items-center gap-2.5 text-type-caption text-muted-foreground">
        <span className="inline-flex items-center gap-1"><i className="size-2 rounded-full bg-blue-600/80" aria-hidden="true" />{t(placeMessages["Men"])}</span>
        <span className="inline-flex items-center gap-1"><i className="size-2 rounded-full bg-pink-600/80" aria-hidden="true" />{t(placeMessages["Women"])}</span>
        {sexRows.length >= 2 && <ViewAllButton label={title} onClick={() => setOpenIndex(0)} />}
      </span>}
    </div>
    <div className="mt-2 grid gap-1.5">
      {rows.map(row => mode === 'count'
        ? <HoverTooltip key={row.label} content={<><strong className="block text-xs">{row.label}</strong><span className="tabular-nums">{nf.format(row.value)}{row.share > 0 && ` · ${row.share.toFixed(1)}%`}</span></>}>
          {bindings => <div {...bindings} tabIndex={0} className={`grid gap-1 ${segments.length >= 2 ? 'cursor-pointer' : 'cursor-help'}`} onClick={segments.length >= 2 ? () => openForLabel(row.label) : undefined}>
            <div className="flex items-baseline justify-between gap-2 text-type-label">
              <span className="min-w-0 [overflow-wrap:anywhere]">{row.label}</span>
              <strong className="shrink-0 tabular-nums">{row.share > 0 ? localizeDigits(row.share.toFixed(1) + "%", locale) : localizeDigits(compactCount(row.value), locale)}</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-accent" style={{ width: `${row.value / max * 100}%` }} /></div>
          </div>}
        </HoverTooltip>
        : <HoverTooltip key={row.label} content={<><strong className="block text-xs">{row.label}</strong><span className="tabular-nums"><b className="font-semibold text-blue-600">{t(placeMessages["Men"])} {row.male.toFixed(1)}%</b> <span className="text-muted-foreground">·</span> <b className="font-semibold text-pink-600">{t(placeMessages["Women"])} {row.female.toFixed(1)}%</b></span></>}>
          {bindings => <div {...bindings} tabIndex={0} className={`grid grid-cols-[minmax(4.75rem,0.85fr)_minmax(0,2.15fr)] items-center gap-2 ${sexRows.length >= 2 ? 'cursor-pointer' : 'cursor-help'}`} onClick={sexRows.length >= 2 ? () => openForSexLabel(row.label) : undefined}>
            <span className="min-w-0 text-type-label [overflow-wrap:anywhere]">{row.label}</span>
            <div className="relative h-4 overflow-hidden rounded bg-muted" aria-hidden="true">
              <span className="absolute inset-y-0 right-1/2 bg-blue-600/80" style={{ width: `${(row.male / max) * 50}%` }} />
              <span className="absolute inset-y-0 left-1/2 bg-pink-600/80" style={{ width: `${(row.female / max) * 50}%` }} />
              <span className="pointer-events-none absolute inset-0 flex items-center text-type-micro font-bold tabular-nums text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.42)]">
                <span className="w-1/2 pr-1 text-right">M {row.male.toFixed(1)}%</span>
                <span className="w-1/2 pl-1">F {row.female.toFixed(1)}%</span>
              </span>
            </div>
          </div>}
        </HoverTooltip>)}
    </div>
    {openIndex != null && segments.length >= 2 && (
      <ChartModal title={title} placeLabel={t(placeMessages.Nepal)} countUnit="people" segments={segments} chartKind="bars" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
    )}
    {openIndex != null && mode === 'sex' && sexRows.length >= 2 && (
      <ChartModal title={title} placeLabel={t(placeMessages.Nepal)} countUnit="people" segments={[]} sexRows={sexRows} chartKind="sex" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
    )}
  </section>
}

function CensusShareChart({ title, block, household = false, placeLabel = 'Nepal', overlapping = false }: { title: string; block: CensusChartBlock | null; household?: boolean; placeLabel?: string; overlapping?: boolean }) {
  const { locale, t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const rows = chartRows(block, 'count')
  const segments = modalSegments(rows)
  if (!segments.length) return null
  if (isCensusComposition(rows, overlapping)) return <NsoTopChart title={title} items={segments} placeLabel={placeLabel} countUnit={household ? 'households' : 'people'} size={132} showSummary={!household} fullComposition />
  const visible = segments.slice(0, 6)
  const percent = (n: number) => localizeDigits((n < .1 ? Number(n.toFixed(2)) : Number(n.toFixed(1))) + '%', locale)
  return <section className="min-w-0">
    <div className="flex items-start justify-between gap-2">
      <h4 className="text-xs font-semibold leading-snug">{title}</h4>
      {segments.length >= 2 && <ViewAllButton label={title} onClick={() => setOpenIndex(0)} />}
    </div>
    <div className="mt-3 grid gap-2.5">
      {visible.map((segment, index) => <HoverTooltip key={segment.label} content={<><strong className="block">{segment.label}</strong><span className="tabular-nums">{localizeDigits(nf.format(segment.count), locale)} {t(household ? placeMessages.Households : placeMessages.people)} ({percent(segment.pct)})</span></>}>
        {bindings => <button {...bindings} type="button" className="min-w-0 rounded-md text-left outline-offset-2"
          onClick={() => setOpenIndex(index)} aria-label={segment.label + ': ' + percent(segment.pct)}>
          <div className="flex min-w-0 items-baseline justify-between gap-2 text-type-label">
            <span className="min-w-0 [overflow-wrap:anywhere]">{segment.label}</span>
            <strong className="shrink-0 tabular-nums">{percent(segment.pct)}</strong>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-accent" style={{ width: Math.min(100, segment.pct) + '%' }} /></div>
        </button>}
      </HoverTooltip>)}
    </div>
    {segments.length > visible.length && <button type="button" onClick={() => setOpenIndex(visible.length)} className="mt-2 text-type-caption font-medium text-accent hover:underline">{t(placeMessages.Show)} {localizeDigits(segments.length - visible.length, locale)} {t(placeMessages.more)}</button>}
    {openIndex != null && <ChartModal title={title} placeLabel={placeLabel} countUnit={household ? 'households' : 'people'} segments={segments} chartKind="bars" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />}
  </section>
}

function findPath(value: unknown, keys: string[]): CensusChartBlock | null {
  let current = value
  for (const key of keys) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return null
    current = (current as Record<string, unknown>)[key]
  }
  return current && typeof current === 'object' && !Array.isArray(current) ? current as CensusChartBlock : null
}

function FertilityByChildrenChart({ block }: { block: CensusChartBlock | null }) {
  const { locale, t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const series = blockSeries(block, 'countSeries')
  const totals = series.map(raw => {
    const item = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
    const values = Array.isArray(item.data) ? item.data : []
    return {
      label: readableKey(String(item.name ?? '')),
      value: values.reduce<number>((sum, count) => sum + (Number(count) || 0), 0),
    }
  }).filter(item => item.value > 0)
  if (!totals.length) return null
  const segments = modalSegments(totals)
  const openForIndex = (index: number) => setOpenIndex(Math.max(0, segments.findIndex(segment => segment.label === totals[index]?.label)))
  return <section>
    <div className="flex items-start justify-between gap-2">
      <div>
        <h4 className="text-xs font-semibold">{t(placeMessages["Children ever born"])}</h4>
        <p className="mt-0.5 text-type-caption text-muted-foreground">{t(placeMessages["Ever-married women, by number of children"])}</p>
      </div>
      {segments.length >= 2 && <ViewAllButton label={t(placeMessages["Children ever born"])} onClick={() => setOpenIndex(0)} />}
    </div>
    <div className="mt-2">
      <BarChart
        data={totals.map(item => ({ year: '', label: item.label.replace(/ And More Children?/i, '+').replace(/ Children?/i, ''), value: item.value }))}
        height={150}
        color="#db2777"
        formatValue={compactCount}
        tipFormat={value => nf.format(value)}
        yAxis
        onBarClick={segments.length >= 2 ? openForIndex : undefined}
      />
    </div>
    {openIndex != null && segments.length >= 2 && (
      <ChartModal title={t(placeMessages["Children ever born"])} placeLabel={t(placeMessages.Nepal)} countUnit="women" segments={segments} chartKind="columns" barColor="#db2777" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
    )}
  </section>
}

/** Vertical bars in the economy-page style: compact axis numbers, exact hover. */
function CensusColumnChart({ title, block, ascending = false, limit }: { title: string; block: CensusChartBlock | null; ascending?: boolean; limit?: number }) {
  const { t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const rows = chartRows(block, 'count')
  if (!rows.length) return null
  const sorted = ascending
    ? [...rows].sort((a, b) => {
        const av = parseInt(a.label, 10)
        const bv = parseInt(b.label, 10)
        return (Number.isFinite(av) ? av : Infinity) - (Number.isFinite(bv) ? bv : Infinity)
      })
    : rows
  const ordered = limit ? sorted.slice(0, limit) : sorted
  const segments = modalSegments(rows)
  const openForIndex = (index: number) => setOpenIndex(Math.max(0, segments.findIndex(segment => segment.label === ordered[index]?.label)))
  return <section>
    <div className="flex items-baseline justify-between gap-2">
      <h4 className="text-xs font-semibold">{title}</h4>
      {segments.length >= 2 && <ViewAllButton label={title} onClick={() => setOpenIndex(0)} />}
    </div>
    <div className="mt-2">
      <BarChart
        data={ordered.map(row => ({ year: '', label: row.label.replace(/^Children\s+/i, ''), value: row.value }))}
        height={150}
        color="var(--accent)"
        formatValue={compactCount}
        tipFormat={value => nf.format(value)}
        yAxis
        onBarClick={segments.length >= 2 ? openForIndex : undefined}
      />
    </div>
    {openIndex != null && segments.length >= 2 && (
      <ChartModal title={title} placeLabel={t(placeMessages.Nepal)} countUnit="people" segments={segments} chartKind="columns" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />
    )}
  </section>
}

function HouseholdSummary({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object') return null
  const row = data as Record<string, unknown>
  const tiles = [
    ['Households', row.totalHouseholds == null ? null : nf.format(Number(row.totalHouseholds))],
    ['Average size', row.averageHouseholdSize == null ? null : `${Number(row.averageHouseholdSize).toFixed(2)} people`],
    ['Owned homes', row.owned == null ? null : `${Number(row.owned).toFixed(1)}%`],
    ['With toilet', row.housingWithToilet == null ? null : `${Number(row.housingWithToilet).toFixed(1)}%`],
    ['Rented homes', row.rented == null ? null : `${Number(row.rented).toFixed(1)}%`],
    ['Without toilet', row.housingWithoutToilet == null ? null : `${Number(row.housingWithoutToilet).toFixed(1)}%`],
  ].filter((tile): tile is [string, string] => tile[1] != null)
  if (!tiles.length) return null
  return <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 rounded-lg bg-sunken px-3 py-2.5 sm:col-span-2">
    {tiles.map(([label, value], index) => <div key={label} className={`min-w-0 ${index >= 3 ? 'hidden sm:block' : ''}`}><span className="text-type-caption uppercase tracking-wide text-tertiary">{label}</span><strong className="ml-1.5 text-sm tabular-nums">{value}</strong></div>)}
  </div>
}

/** Collapsed appendix inside a topic: every remaining breakdown, flat. */
function Appendix({ label, children, className = 'sm:col-span-2' }: { label: string; children: ReactNode; className?: string }) {
  return <details className={`border-t border-border pt-3 ${className}`}>
    <summary className="w-fit cursor-pointer text-xs font-semibold text-accent">{label}</summary>
    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
  </details>
}

const TOPICS = [
  { key: 'homes', label: 'Homes', hint: { en: 'How people live: ownership, toilets, water and cooking fuel.', ne: 'बसोबास, घरको स्वामित्व, शौचालय, पानी र खाना पकाउने इन्धन।' } },
  { key: 'work', label: 'Work', hint: { en: 'Who works, doing what, and in which sector.', ne: 'काम गर्ने व्यक्ति, कामको प्रकृति र क्षेत्र।' } },
  { key: 'migration', label: 'Migration', hint: { en: 'Moving within Nepal: where from, why, and how long ago.', ne: 'नेपालभित्र बसाइँसराइ: कहाँबाट, किन र कहिले।' } },
  { key: 'abroad', label: 'Abroad', hint: { en: 'People away from home: destination, reason and who they are.', ne: 'घरबाट टाढा रहेका व्यक्ति: गन्तव्य, कारण र विवरण।' } },
  { key: 'family', label: 'Family', hint: { en: 'Children ever born, by number, age and background.', ne: 'सङ्ख्या, उमेर र पृष्ठभूमिअनुसार जन्मिएका बच्चाहरू।' } },
] as const
type TopicKey = (typeof TOPICS)[number]['key']

function BirthplaceChart({ block, placeLabel }: { block: CensusChartBlock | null; placeLabel: string }) {
  const { locale, t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [activeRow, setActiveRow] = useState<string | null>(null)
  const result = birthplaceShares(block)
  if (!result) return null
  const { total, rows } = result
  const percent = (value: number) => localizeDigits((value < .1 ? Number(value.toFixed(2)) : Number(value.toFixed(1))) + '%', locale)
  const segments = rows.map(row => ({ label: t(row.label), count: row.count, pct: row.pct, color: row.color }))
  const title = t(placeMessages["Population by place of birth"])
  return <section className="min-w-0">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h4 className="text-xs font-semibold">{title}</h4>
        <p className="mt-0.5 text-type-caption text-muted-foreground">{t(placeMessages["Where people were born · Census 2021"])}</p>
      </div>
      {segments.length >= 2 && <ViewAllButton label={title} onClick={() => setOpenIndex(0)} />}
    </div>
    <div className="mt-3 rounded-xl border border-border bg-sunken p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="text-type-caption font-medium text-muted-foreground">{t({ en: 'Population covered', ne: 'समेटिएको जनसङ्ख्या' })}</span>
        <strong className="text-sm tabular-nums">{localizeDigits(nf.format(total), locale)} {t(placeMessages.people)}</strong>
      </div>
      <div className="mt-3 flex h-5 overflow-hidden rounded-md">
        {rows.filter(row => row.pct > 0).map(row => <HoverTooltip key={row.id} content={<><strong className="block">{t(row.label)}</strong><span className="tabular-nums">{localizeDigits(nf.format(row.count), locale)} {t(placeMessages.people)} ({percent(row.pct)})</span></>}>
          {bindings => <button {...bindings} type="button" aria-label={t(row.label) + ': ' + percent(row.pct)}
            className="h-full min-w-[2px] cursor-pointer transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
            style={{ width: row.pct + '%', background: row.color, opacity: activeRow === null || activeRow === row.id ? 1 : 0.42 }}
            onPointerEnter={event => { bindings.onPointerEnter?.(event); setActiveRow(row.id) }}
            onPointerLeave={event => { bindings.onPointerLeave?.(event); setActiveRow(null) }}
            onFocus={event => { bindings.onFocus?.(event); setActiveRow(row.id) }}
            onBlur={event => { bindings.onBlur?.(event); setActiveRow(null) }}
            onClick={() => { setActiveRow(null); setOpenIndex(segments.findIndex(segment => segment.label === t(row.label))) }} />}
        </HoverTooltip>)}
      </div>
      <div className="mt-3 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
        {rows.map(row => {
          const index = segments.findIndex(segment => segment.label === t(row.label))
          return <HoverTooltip key={row.id} content={<><strong className="block">{t(row.label)}</strong><span className="tabular-nums">{localizeDigits(nf.format(row.count), locale)} {t(placeMessages.people)} ({percent(row.pct)})</span></>}>
            {bindings => <button {...bindings} type="button"
              onClick={() => { if (index >= 0) { setActiveRow(null); setOpenIndex(index) } }} className="flex min-w-0 items-center gap-2 rounded-md text-left outline-offset-2"
              aria-label={t(row.label) + ': ' + percent(row.pct)}
              onPointerEnter={event => { bindings.onPointerEnter?.(event); setActiveRow(row.id) }}
              onPointerLeave={event => { bindings.onPointerLeave?.(event); setActiveRow(null) }}
              onFocus={event => { bindings.onFocus?.(event); setActiveRow(row.id) }}
              onBlur={event => { bindings.onBlur?.(event); setActiveRow(null) }}>
              <i className="size-2.5 shrink-0 rounded-sm" style={{ background: row.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1 text-type-label [overflow-wrap:anywhere]">{t(row.label)}</span>
              <strong className="shrink-0 text-right text-type-label tabular-nums">{percent(row.pct)}</strong>
            </button>}
          </HoverTooltip>
        })}
      </div>
    </div>
    {openIndex != null && openIndex >= 0 && <ChartModal title={title} placeLabel={placeLabel} countUnit="people" segments={segments} chartKind="bars" initialIndex={openIndex} onClose={() => setOpenIndex(null)} />}
  </section>
}


type CensusSearchChart = {
  topic: TopicKey
  titleKey: keyof typeof placeMessages
  matches: (query: string) => boolean
  node: ReactNode
}

function censusChart(
  topic: TopicKey,
  titleKey: keyof typeof placeMessages,
  block: CensusChartBlock | null,
  render: (block: CensusChartBlock | null) => ReactNode,
  kind: 'count' | 'sex' | 'birth' | 'fertility',
): CensusSearchChart {
  return {
    topic, titleKey, node: render(block),
    matches: query => {
      const source = TOPICS.find(item => item.key === topic)!
      const birth = kind === 'birth' ? birthplaceShares(block) : null
      const charts = kind === 'count' || kind === 'sex' ? chartRows(block, kind) : []
      const fertilityRows = kind === 'fertility' ? blockSeries(block, 'countSeries').flatMap(raw => {
        if (!raw || typeof raw !== 'object') return []
        const row = raw as Record<string, unknown>
        return Array.isArray(row.data) && row.data.some(value => Number(value) > 0)
          ? [readableKey(String(row.name ?? ''))] : []
      }) : []
      const categoryLabels = birth ? birth.rows.flatMap(row => [row.label.en, row.label.ne])
        : kind === 'fertility' ? fertilityRows : charts.map(row => row.label)
      const title = placeMessages[titleKey]
      const topicLabel = placeMessages[source.label]
      return categoryLabels.length > 0 && censusMatches(query, [title.en, title.ne, topicLabel.en, topicLabel.ne, ...categoryLabels])
    },
  }
}

function CensusTopics({ more, placeLabel }: { more: NsoNationalMore; placeLabel: string }) {
  const { locale, t } = useLanguage()
  const [topic, setTopic] = useState<TopicKey>('homes')
  const [query, setQuery] = useState('')
  const fullQuery = query.trim()
  const charts = {
    housingOwnership: censusChart("homes", "Housing ownership", findBlock(more.household, 'ownership'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Housing ownership"])} block={block} />, "count"),
    toiletFacilities: censusChart("homes", "Toilet facilities", findBlock(more.household, 'toiletUsedTypes'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Toilet facilities"])} block={block} />, "count"),
    cookingFuel: censusChart("homes", "Cooking fuel", findBlock(more.household, 'cookingFuelTypes'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Cooking fuel"])} block={block} />, "count"),
    drinkingWaterSource: censusChart("homes", "Drinking water source", findBlock(more.household, 'mainSourceOfDrinkingWater'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Drinking water source"])} block={block} />, "count"),
    lightingSource: censusChart("homes", "Lighting source", findBlock(more.household, 'sourceOfLighting'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Lighting source"])} block={block} />, "count"),
    householdAmenities: censusChart("homes", "Household amenities", findBlock(more.household, 'householdAmenities'), block => <CensusShareChart placeLabel={placeLabel} household overlapping title={t(placeMessages["Household amenities"])} block={block} />, "count"),
    foundationMaterial: censusChart("homes", "Foundation material", findBlock(more.household, 'foundationOfHouses'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Foundation material"])} block={block} />, "count"),
    outerWallMaterial: censusChart("homes", "Outer wall material", findBlock(more.household, 'outerwallOfHouse'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Outer wall material"])} block={block} />, "count"),
    roofMaterial: censusChart("homes", "Roof material", findBlock(more.household, 'roofOfHouse'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Roof material"])} block={block} />, "count"),
    floorMaterial: censusChart("homes", "Floor material", findBlock(more.household, 'floorOfHouse'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Floor material"])} block={block} />, "count"),
    womenSOwnershipOfFixedAssets: censusChart("homes", "Women's ownership of fixed assets", findBlock(more.household, 'femaleOwnershipOfFixedAsset'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Women's ownership of fixed assets"])} block={block} />, "count"),
    residentialAndOtherBuildings: censusChart("homes", "Residential and other buildings", findBlock(more.household, 'numberOfBuilding'), block => <CensusShareChart placeLabel={placeLabel} household title={t(placeMessages["Residential and other buildings"])} block={block} />, "count"),
    householdDeathsByCause: censusChart("homes", "Household deaths by cause", findBlock(more.household, 'householdDeathByCauseOfDeath'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Household deaths by cause"])} block={block} />, "count"),
    absentHouseholdMembersBySex: censusChart("homes", "Absent household members by sex", findPath(findBlock(more.household, 'abroadAbsenteePopulation'), ['bySex']), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Absent household members by sex"])} block={block} />, "count"),
    membersAbsentElsewhereInNepalBySex: censusChart("homes", "Members absent elsewhere in Nepal by sex", findPath(findBlock(more.household, 'countryAbsenteePopulation'), ['bySex']), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Members absent elsewhere in Nepal by sex"])} block={block} />, "count"),
    deathsInTheLast12MonthsBySex: censusChart("homes", "Deaths in the last 12 months, by sex", findPath(findBlock(more.household, 'numberOfDeathsInLast12Months'), ['distributionOfDeathBySex']), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Deaths in the last 12 months, by sex"])} block={block} />, "count"),
    householdsReportingADeath: censusChart("homes", "Households reporting a death", findPath(findBlock(more.household, 'numberOfDeathsInLast12Months'), ['percentHouseholdDeathAgainstTotalHouseholdDeath']), block => <CensusBarChart title={t(placeMessages["Households reporting a death"])} block={block} limit={2} />, "count"),
    employmentStatusShareBySex: censusChart("work", "Employment status · share by sex", findBlock(more.economic, 'economicActiveType'), block => <CensusBarChart title={t(placeMessages["Employment status · share by sex"])} block={block} mode="sex" />, "sex"),
    occupationGroups: censusChart("work", "Occupation groups", findBlock(more.economic, 'majorOccupation'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Occupation groups"])} block={block} />, "count"),
    economicSector: censusChart("work", "Economic sector", findBlock(more.economic, 'sector'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Economic sector"])} block={block} />, "count"),
    employmentArrangement: censusChart("work", "Employment arrangement", findBlock(more.economic, 'employmentStats'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Employment arrangement"])} block={block} />, "count"),
    monthsWorkedShareBySex: censusChart("work", "Months worked · share by sex", findBlock(more.economic, 'workMonth'), block => <CensusBarChart title={t(placeMessages["Months worked · share by sex"])} block={block} mode="sex" />, "sex"),
    industry: censusChart("work", "Industry", findBlock(more.economic, 'industry'), block => <CensusBarChart title={t(placeMessages["Industry"])} block={block} limit={8} />, "count"),
    reasonsForNotWorking: censusChart("work", "Reasons for not working", findBlock(more.economic, 'reason'), block => <CensusBarChart title={t(placeMessages["Reasons for not working"])} block={block} limit={8} />, "count"),
    economicActivity: censusChart("work", "Economic activity", findBlock(more.economic, 'economicType'), block => <CensusBarChart title={t(placeMessages["Economic activity"])} block={block} limit={5} />, "count"),
    usuallyActivePopulation: censusChart("work", "Usually active population", findBlock(more.economic, 'activeInactivePopulation'), block => <CensusBarChart title={t(placeMessages["Usually active population"])} block={block} mode="sex" />, "sex"),
    populationByPlaceOfBirth: censusChart("migration", "Population by place of birth", findBlock(more.migration, 'populationByPlaceOfBirth'), block => <BirthplaceChart block={block} placeLabel={placeLabel} />, "birth"),
    formerPlaceOfResidence: censusChart("migration", "Former place of residence", findBlock(more.migration, 'migrantPopulationByFormerPlaceOfResidence'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Former place of residence"])} block={block} />, "count"),
    reasonForMigrationShareBySex: censusChart("migration", "Reason for migration · share by sex", findBlock(more.migration, 'migrantPopulationByReason'), block => <CensusBarChart title={t(placeMessages["Reason for migration · share by sex"])} block={block} mode="sex" limit={6} />, "sex"),
    timeInCurrentLocation: censusChart("migration", "Time in current location", findBlock(more.migration, 'migrantPopulationByDurationResidingInCurrentLocation'), block => <CensusColumnChart title={t(placeMessages["Time in current location"])} block={block} ascending limit={6} />, "count"),
    foreignBornResidentsByOrigin: censusChart("migration", "Foreign-born residents by origin", findBlock(more.migration, 'foreignBornPopulationByCountryOfBirth'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Foreign-born residents by origin"])} block={block} />, "count"),
    internationalMigrationByFormerRegion: censusChart("migration", "International migration by former region", findBlock(more.migration, 'internationalMigrantPopulationByFormerRegionOfResidence'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["International migration by former region"])} block={block} />, "count"),
    destinationRegion: censusChart("abroad", "Destination region", findBlock(more.absent, 'absentPopulationByCountry'), block => <CensusShareChart placeLabel={placeLabel} title={t(placeMessages["Destination region"])} block={block} />, "count"),
    reasonForAbsenceShareBySex: censusChart("abroad", "Reason for absence · share by sex", findBlock(more.absent, 'absentPopulationByReason'), block => <CensusBarChart title={t(placeMessages["Reason for absence · share by sex"])} block={block} mode="sex" limit={7} />, "sex"),
    ageGroupsOfAbsentPeople: censusChart("abroad", "Age groups of absent people", findBlock(more.absent, 'absentAgeGroupPopulationBySex'), block => <CensusBarChart title={t(placeMessages["Age groups of absent people"])} block={block} mode="sex" limit={7} sortByValue={false} />, "sex"),
    ageAtDeparture: censusChart("abroad", "Age at departure", findBlock(more.absent, 'absentPopulationByAgeAtDeparture'), block => <CensusColumnChart title={t(placeMessages["Age at departure"])} block={block} ascending limit={7} />, "count"),
    educationLevel: censusChart("abroad", "Education level", findBlock(more.absent, 'absentPopulationByLevelOfEducation'), block => <CensusBarChart title={t(placeMessages["Education level"])} block={block} limit={7} />, "count"),
    childrenEverBorn: censusChart("family", "Children ever born", findBlock(more.fertility, 'everMarriedFemalePopulationByNumberOfChildrenEverBorn'), block => <FertilityByChildrenChart block={block} />, "fertility"),
    childrenEverBornAliveAndDeceased: censusChart("family", "Children ever born, alive and deceased", findBlock(more.fertility, 'reportedChildrenStatusBySex'), block => <CensusColumnChart title={t(placeMessages["Children ever born, alive and deceased"])} block={block} />, "count"),
    childrenBornAliveByAgeGroup: censusChart("family", "Children born alive by age group", findBlock(more.fertility, 'childrenBornAlive'), block => <CensusColumnChart title={t(placeMessages["Children born alive by age group"])} block={block} ascending />, "count"),
    childrenEverBornByLiteracy: censusChart("family", "Children ever born by literacy", findBlock(more.fertility, 'numberOfChildrenBornByLiteracyStatus'), block => <CensusBarChart title={t(placeMessages["Children ever born by literacy"])} block={block} limit={7} />, "count"),
    everBornAliveAndDiedByAgeGroup: censusChart("family", "Ever born, alive and died by age group", findBlock(more.fertility, 'childrenEverBornAliveDied'), block => <CensusColumnChart title={t(placeMessages["Ever born, alive and died by age group"])} block={block} ascending limit={7} />, "count"),
    womenWithChildrenBornAliveByAgeGroup: censusChart("family", "Women with children born alive by age group", findBlock(more.fertility, 'everMarriedFemaleWithChildrenBornAlive'), block => <CensusColumnChart title={t(placeMessages["Women with children born alive by age group"])} block={block} ascending limit={7} />, "count"),
    childrenEverBornByOccupation: censusChart("family", "Children ever born by occupation", findBlock(more.fertility, 'numberOfCebByOccupation'), block => <CensusBarChart title={t(placeMessages["Children ever born by occupation"])} block={block} limit={7} />, "count"),
    childrenDeceasedByOccupation: censusChart("family", "Children deceased by occupation", findBlock(more.fertility, 'numberOfDeadChildrenByOccupation'), block => <CensusBarChart title={t(placeMessages["Children deceased by occupation"])} block={block} limit={7} />, "count"),
    childrenAliveByOccupation: censusChart("family", "Children alive by occupation", findBlock(more.fertility, 'numberOfAliveChildrenBornByOccupation'), block => <CensusBarChart title={t(placeMessages["Children alive by occupation"])} block={block} limit={7} />, "count"),
    childrenEverBornByIndustry: censusChart("family", "Children ever born by industry", findBlock(more.fertility, 'numberOfCebByIndustry'), block => <CensusBarChart title={t(placeMessages["Children ever born by industry"])} block={block} limit={7} />, "count"),
    childrenDeceasedByIndustry: censusChart("family", "Children deceased by industry", findBlock(more.fertility, 'numberOfDeadChildrenByIndustry'), block => <CensusBarChart title={t(placeMessages["Children deceased by industry"])} block={block} limit={7} />, "count"),
    childrenAliveByIndustry: censusChart("family", "Children alive by industry", findBlock(more.fertility, 'numberOfChildrenBornAliveByIndustry'), block => <CensusBarChart title={t(placeMessages["Children alive by industry"])} block={block} limit={7} />, "count"),
    childrenEverBornByReasonInactive: censusChart("family", "Children ever born by reason inactive", findBlock(more.fertility, 'numberOfChildrenEverBornByInactiveReason'), block => <CensusBarChart title={t(placeMessages["Children ever born by reason inactive"])} block={block} limit={7} />, "count"),
    childrenDeceasedByReasonInactive: censusChart("family", "Children deceased by reason inactive", findBlock(more.fertility, 'numberOfDeadChildrenByInactiveReason'), block => <CensusBarChart title={t(placeMessages["Children deceased by reason inactive"])} block={block} limit={7} />, "count"),
    childrenAliveByReasonInactive: censusChart("family", "Children alive by reason inactive", findBlock(more.fertility, 'numberOfBornAliveChildrenByInactiveReason'), block => <CensusBarChart title={t(placeMessages["Children alive by reason inactive"])} block={block} limit={7} />, "count"),
  }
  const matches = fullQuery ? Object.values(charts).filter(chart => chart.matches(fullQuery)) : []
  return (
    <>
        {more && <section className="mt-6" aria-label={t(placeMessages["Census topics"])}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">{t(placeMessages["Living, work and movement"])}</h3>
            <div className="relative w-full sm:w-56">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery('') }}
                aria-label={t({ en: 'Search Census details', ne: 'जनगणनाका विवरण खोज्नुहोस्' })}
                placeholder={t({ en: 'Search Census details…', ne: 'जनगणना विवरण खोज्नुहोस्…' })}
                className="h-10 w-full rounded-lg border border-border bg-card pl-9 pr-9 text-type-label" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label={t({ en: 'Clear Census search', ne: 'जनगणना खोज खाली गर्नुहोस्' })} className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"><X size={14} aria-hidden="true" /></button>}
            </div>
          </div>
          {fullQuery ? (
            <div className="mt-4">
              <p aria-live="polite" className="text-type-caption text-muted-foreground">{localizeDigits(matches.length, locale)} {t({ en: 'matching Census breakdowns', ne: 'मिल्दो जनगणना विवरण' })}</p>
              {matches.length ? <div className="mt-3 grid min-w-0 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map(item => <div key={item.titleKey} className={"min-w-0 rounded-xl border border-border p-3 " + (item.titleKey === "Population by place of birth" ? 'sm:col-span-2' : '')}>
                  <span className="mb-2 block text-type-caption font-medium text-accent">{t(placeMessages[TOPICS.find(topic => topic.key === item.topic)!.label])}</span>
                  {item.node}
                </div>)}
              </div> : <div role="status" className="mt-3 rounded-lg border border-border p-4 text-type-label text-muted-foreground">{t({ en: 'No matching Census breakdowns. Try a different topic or term.', ne: 'मिल्दो जनगणना विवरण भेटिएन। अर्को विषय वा शब्द खोज्नुहोस्।' })}</div>}
            </div>
          ) : <>
            <div role="tablist" aria-label={t(placeMessages["Population topics"])} className="mt-3 inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-sunken p-1">
              {TOPICS.map(item => <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={topic === item.key}
                onClick={() => setTopic(item.key)}
                className={topic === item.key
                  ? 'rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white shadow-sm'
                  : 'rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground'}
              >{t(placeMessages[item.label])}</button>)}
            </div>
            <p className="mt-2.5 text-type-label text-muted-foreground">{t(TOPICS.find(item => item.key === topic)!.hint)}</p>

          {topic === 'homes' && <div className="mt-3">
            <HouseholdSummary data={more.household.highlight} />
            <div className="mt-4 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {charts.housingOwnership.node}
              {charts.toiletFacilities.node}
              {charts.cookingFuel.node}
              {charts.drinkingWaterSource.node}
              {charts.lightingSource.node}
              {charts.householdAmenities.node}
            </div>
            <div className="mt-5">
            <Appendix label={t(placeMessages["More housing, utilities and household indicators"])}>
              {charts.foundationMaterial.node}
              {charts.outerWallMaterial.node}
              {charts.roofMaterial.node}
              {charts.floorMaterial.node}
              {charts.womenSOwnershipOfFixedAssets.node}
              {charts.residentialAndOtherBuildings.node}
              {charts.householdDeathsByCause.node}
              {charts.absentHouseholdMembersBySex.node}
              {charts.membersAbsentElsewhereInNepalBySex.node}
              {charts.deathsInTheLast12MonthsBySex.node}
              {charts.householdsReportingADeath.node}
            </Appendix>
            </div>
          </div>}

          {topic === 'work' && <div className="mt-3">
            {charts.employmentStatusShareBySex.node}
            <div className="mt-5 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {charts.occupationGroups.node}
              {charts.economicSector.node}
              {charts.employmentArrangement.node}
            </div>
            <div className="mt-5">
            <Appendix label={t(placeMessages["More employment breakdowns"])}>
              {charts.monthsWorkedShareBySex.node}
              {charts.industry.node}
              {charts.reasonsForNotWorking.node}
              {charts.economicActivity.node}
              {charts.usuallyActivePopulation.node}
            </Appendix>
            </div>
          </div>}

          {topic === 'migration' && <div className="mt-3">
            {charts.populationByPlaceOfBirth.node}
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-3">
              {charts.formerPlaceOfResidence.node}
              <div className="lg:col-span-2">{charts.reasonForMigrationShareBySex.node}</div>
            </div>
            <div className="mt-5">
            <Appendix label={t(placeMessages["More migration breakdowns"])}>
              {charts.timeInCurrentLocation.node}
              {charts.foreignBornResidentsByOrigin.node}
              {charts.internationalMigrationByFormerRegion.node}
            </Appendix>
            </div>
          </div>}

          {topic === 'abroad' && <div className="mt-3">
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {charts.destinationRegion.node}
              {charts.reasonForAbsenceShareBySex.node}
              {charts.ageGroupsOfAbsentPeople.node}
            </div>
            <div className="mt-5">
            <Appendix label={t(placeMessages["More about people abroad"])}>
              {charts.ageAtDeparture.node}
              {charts.educationLevel.node}
            </Appendix>
            </div>
          </div>}

          {topic === 'family' && <div className="mt-3 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {charts.childrenEverBorn.node}
            {charts.childrenEverBornAliveAndDeceased.node}
            {charts.childrenBornAliveByAgeGroup.node}
            <Appendix label={t(placeMessages["More fertility breakdowns"])} className="sm:col-span-2 lg:col-span-3">
              {charts.childrenEverBornByLiteracy.node}
              {charts.everBornAliveAndDiedByAgeGroup.node}
              {charts.womenWithChildrenBornAliveByAgeGroup.node}
              {charts.childrenEverBornByOccupation.node}
              {charts.childrenDeceasedByOccupation.node}
              {charts.childrenAliveByOccupation.node}
              {charts.childrenEverBornByIndustry.node}
              {charts.childrenDeceasedByIndustry.node}
              {charts.childrenAliveByIndustry.node}
              {charts.childrenEverBornByReasonInactive.node}
              {charts.childrenDeceasedByReasonInactive.node}
              {charts.childrenAliveByReasonInactive.node}
            </Appendix>
          </div>}
          </>}
        </section>}
    </>
  )
}

export function OnDemandNsoTopics({ codes, placeLabel }: { codes: { province?: number; district?: number; municipality?: number }; placeLabel: string }) {
  const { locale, t } = useLanguage()
  const [more, setMore] = useState<NsoNationalMore | null | undefined>(undefined)
  const requested = useRef(false)
  const load = () => {
    if (requested.current) return
    requested.current = true
    void fetchNsoAreaMore(codes).then(setMore).catch(() => setMore(null))
  }
  return <details className="mt-4 rounded-xl border border-border p-3" onToggle={event => { if (event.currentTarget.open) load() }}>
    <summary className="cursor-pointer text-xs font-semibold">{t(placeMessages["Explore more Census details"])}</summary>
    <p className="mt-1 text-type-label text-muted-foreground">{t(placeMessages["Households, work, migration, people abroad and family indicators for"])} {placeLabel}.</p>
    {more === undefined && <p className="mt-3 text-xs text-muted-foreground">{t(placeMessages["Loading NSO Census details…"])}</p>}
    {more && <CensusTopics more={more} placeLabel={placeLabel} />}
    {more === null && <p className="mt-3 text-xs text-muted-foreground">{t(placeMessages["Additional NSO census details are currently unavailable."])}</p>}
  </details>
}

export function PopulationDetails({ hdi }: { hdi: number | null }) {
  const { locale, t } = useLanguage()
  const [population, setPopulation] = useState<NsoNationalPopulation | null | undefined>(undefined)
  const [nso, setNso] = useState<NsoAreaExtra | null | undefined>(undefined)
  const requested = useRef(false)

  const load = () => {
    if (requested.current) return
    requested.current = true
    void fetchNsoNationalPopulation().then(setPopulation).catch(() => setPopulation(null))
    void fetchNsoAreaExtra().then(setNso).catch(() => setNso(null))
  }

  // Same age-ratio line the shared AgeStructurePanel shows beside the pyramid
  // on province and district pages, read straight off the national bands.
  const ageBands = population?.ageBands ?? []
  const ageMax = ageBands.reduce((max, band) => Math.max(max, band.male + band.female), 0)
  const ageLine = (() => {
    if (!population || !ageBands.length || !ageMax) return null
    const starts = ageBands.map(band => parseInt(band.band, 10))
    const total = ageBands.reduce((sum, band) => sum + band.male + band.female, 0)
    const inRange = (lo: number, hi: number) => ageBands.reduce((sum, band, i) => (starts[i] >= lo && starts[i] < hi ? sum + band.male + band.female : sum), 0)
    const child = inRange(0, 15)
    const working = inRange(15, 65)
    const elderly = inRange(65, 999)
    if (!total || !working) return null
    const pct = (n: number) => `${Math.round((n / total) * 100)}%`
    const sexRatio = population.male && population.female ? Math.round((population.female / population.male) * 100) : null
    return `${sexRatio != null ? `Sex ratio ${sexRatio} women per 100 men · ` : ''}Working-age (15–64) ${pct(working)} · Children (0–14) ${pct(child)} · 65+ ${pct(elderly)} · Dependency ${Math.round(((child + elderly) / working) * 100)} per 100 working-age`
  })()

  const splitMale = population?.male ?? CENSUS_MALE
  const splitFemale = population?.female ?? CENSUS_FEMALE
  const splitTotal = splitMale + splitFemale

  return (
    <details className="panel place-age place-age-collapsible mt-4" onToggle={event => { if (event.currentTarget.open) load() }}>
      <summary className="place-age-summary">
        <div className="panel-head">
          <div>
            <h2>{t(placeMessages["National population and wellbeing"])}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t(placeMessages["Age, sex, communities, literacy and living conditions"])}</p>
          </div>
          <span className="place-age-meta">
            <span className="muted">{t(placeMessages["Census 2021"])}</span>
            <ChevronDown size={15} className="place-age-chevron" aria-hidden="true" />
          </span>
        </div>
        <div className="district-population-split">
          <div className="district-population-split-head">
            <strong>{t(placeMessages["Population split"])}</strong>
            <span>{nf.format(splitTotal)} {t(placeMessages["people"])}</span>
          </div>
          <div className="sex-bar">
            <span style={{ width: `${(splitMale / splitTotal) * 100}%` }} className="sex-male" />
            <span style={{ width: `${(splitFemale / splitTotal) * 100}%` }} className="sex-female" />
          </div>
          <div className="sex-legend">
            <span><i className="dot sex-male" /> {t(placeMessages["Male"])} {nf.format(splitMale)} ({((splitMale / splitTotal) * 100).toFixed(1)}%)</span>
            <span><i className="dot sex-female" /> {t(placeMessages["Female"])} {nf.format(splitFemale)} ({((splitFemale / splitTotal) * 100).toFixed(1)}%)</span>
          </div>
        </div>
      </summary>
      <div className="place-age-body">
        <div className="census-tile-grid">
          <NsoStatCard label={t(placeMessages["Population"])} value="29,164,578" color="var(--text)" />
          <NsoStatCard label={t(placeMessages["Literacy age 5+"])} value="76.2%" color="var(--text)" />
          <NsoStatCard label={t(placeMessages["HDI"])} value={hdi == null ? 'N/A' : hdi.toFixed(3)} color="var(--text)">
            <span className="muted" style={{ display: 'block', marginTop: '.15rem', fontSize: 'var(--type-caption)' }}>{t(placeMessages["Population-weighted from province HDI (NHDR 2020, 2019)"])}</span>
          </NsoStatCard>
          <NsoStatCard label={t(placeMessages["Density"])} value={`${population?.density ?? 198}/km²`} color="var(--text)" />
          <NsoStatCard label={t(placeMessages["Sex ratio"])} value={population?.sexRatio?.toFixed(1) ?? '95.6'} color="var(--text)">
            <span className="muted" style={{ display: 'block', marginTop: '.15rem', fontSize: 'var(--type-caption)' }}>{t(placeMessages["Men per 100 women"])}</span>
          </NsoStatCard>
          <NsoStatCard label={t(placeMessages["Annual growth"])} value={`${population?.growthRate?.toFixed(2) ?? '0.92'}%`} color="var(--text)" />
        </div>

        <div className="place-age-body is-split mt-4">
          <div>
            {population === undefined && <p className="text-sm text-muted-foreground">{t(placeMessages["Loading official NSO population breakdown…"])}</p>}
            {population?.ageBands.length ? (
              <div className="age-pyramid" role="group" aria-label={t(placeMessages["National population by age band and gender, census 2021"])}>
                <div className="age-pyramid-head">
                  <span>{t(placeMessages["Male"])}</span><span>{t(placeMessages["Age band"])}</span><span>{t(placeMessages["Female"])}</span>
                </div>
                {population.ageBands.map(band => {
                  const total = band.male + band.female
                  const maleShare = total > 0 ? (band.male / total) * 100 : 0
                  const femaleShare = total > 0 ? (band.female / total) * 100 : 0
                  const label = band.band.replace(/\s*Yrs\.?$/i, '')
                  return (
                    <div key={band.band} className="age-pyramid-row">
                      <span className="age-pyramid-side age-pyramid-left">
                        <span className="age-pyramid-track" title={`${band.band} male: ${nf.format(band.male)} people (${maleShare.toFixed(1)}% of this age band)`}>
                          <span className="age-pyramid-bar age-male" style={{ width: `${(band.male / ageMax) * 100}%` }} />
                          <span className="age-pyramid-value">{compactCount(band.male)} <small>{maleShare.toFixed(1)}%</small></span>
                        </span>
                      </span>
                      <span className="age-pyramid-label">{label}</span>
                      <span className="age-pyramid-side">
                        <span className="age-pyramid-track" title={`${band.band} female: ${nf.format(band.female)} people (${femaleShare.toFixed(1)}% of this age band)`}>
                          <span className="age-pyramid-bar age-female" style={{ width: `${(band.female / ageMax) * 100}%` }} />
                          <span className="age-pyramid-value">{compactCount(band.female)} <small>{femaleShare.toFixed(1)}%</small></span>
                        </span>
                      </span>
                    </div>
                  )
                })}
                <div className="sex-legend">
                  <span><i className="dot sex-male" /> {t(placeMessages["Male"])}</span>
                  <span><i className="dot sex-female" /> {t(placeMessages["Female"])}</span>
                  <span>{t(placeMessages["Percentages are each gender's share within the age band."])}</span>
                </div>
              </div>
            ) : population === null ? <p className="text-sm text-muted-foreground">{t(placeMessages["The NSO population breakdown is currently unavailable."])}</p> : null}
          </div>
          <div className="place-age-side">
            {ageLine && <p className="muted" style={{ fontSize: 'var(--type-label)', margin: 0, lineHeight: 1.6 }}>{ageLine}</p>}
            {population === undefined && <p className="muted" style={{ fontSize: 'var(--type-label)', margin: 0 }}>{t(placeMessages["Loading more from Census 2021…"])}</p>}
            {nso && (nso.literacy?.total != null || nso.disabilityPct != null || nso.marital.neverMarried != null || nso.marital.married != null) && (
              <div className="census-tile-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                {nso.literacy?.total != null && (
                  <NsoStatCard label={t(placeMessages["Literacy"])} value={`${nso.literacy.total.toFixed(1)}%`} color="#0d7c5f">
                    <div style={{ display: 'grid', gap: '.3rem', marginTop: '.5rem', marginBottom: '.35rem' }}>
                      <MiniBar label={t(placeMessages["Men"])} value={nso.literacy.male} color="#2563eb" />
                      <MiniBar label={t(placeMessages["Women"])} value={nso.literacy.female} color="#db2777" />
                    </div>
                  </NsoStatCard>
                )}
                {nso.disabilityPct != null && (
                  <NsoStatCard label={t(placeMessages["Disability"])} value={`${nso.disabilityPct.toFixed(1)}%`} color="#2563eb">
                    <div style={{ marginBottom: '.35rem' }}><ShareBar value={nso.disabilityPct} color="#2563eb" /></div>
                  </NsoStatCard>
                )}
                {(nso.marital.married != null || nso.marital.neverMarried != null) && (
                  <div className="col-span-2">
                    <NsoStatCard label={t(placeMessages["Marital status"])} value={`${(nso.marital.married ?? nso.marital.neverMarried)?.toFixed(1)}%`} color="#b45309">
                      <div style={{ display: 'grid', gap: '.3rem', marginTop: '.5rem', marginBottom: '.35rem' }}>
                        {nso.marital.married != null && <div className="flex items-center gap-2">
                          <span className="w-20 shrink-0 text-type-label text-muted-foreground">{t(placeMessages["Married"])}</span>
                          <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, nso.marital.married)}%`, background: '#b45309' }} /></span>
                          <strong className="w-10 shrink-0 text-right text-type-label tabular-nums">{nso.marital.married.toFixed(1)}%</strong>
                        </div>}
                        {nso.marital.neverMarried != null && <div className="flex items-center gap-2">
                          <span className="w-20 shrink-0 text-type-label text-muted-foreground">{t(placeMessages["Never married"])}</span>
                          <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, nso.marital.neverMarried)}%`, background: '#7c3aed' }} /></span>
                          <strong className="w-10 shrink-0 text-right text-type-label tabular-nums">{nso.marital.neverMarried.toFixed(1)}%</strong>
                        </div>}
                      </div>
                    </NsoStatCard>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {nso && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginTop: '1.1rem', alignItems: 'start' }}>
            {nso.religion.length > 0 && <NsoTopChart title={t(placeMessages["Religion"])} items={nso.religion} placeLabel={t(placeMessages.Nepal)} />}
            {nso.caste.length > 0 && <NsoTopChart title={t(placeMessages["Caste / ethnicity"])} items={nso.caste} placeLabel={t(placeMessages.Nepal)} />}
            {nso.motherTongue.length > 0 && <NsoTopChart title={t(placeMessages["Mother tongue"])} items={nso.motherTongue} placeLabel={t(placeMessages.Nepal)} />}
          </div>
        )}
        {nso === null && <p className="mt-3 text-sm text-muted-foreground">{t(placeMessages["Some detailed NSO community indicators are currently unavailable."])}</p>}
        <OnDemandNsoTopics codes={{}} placeLabel={t(placeMessages.Nepal)} />
        <p className="mt-3 text-type-label text-muted-foreground">{t(placeMessages["Census indicators: National Statistics Office (NSO), 2021. HDI is a population-weighted estimate from district vulnerability records and is shown separately from the Census."])}</p>
      </div>
    </details>
  )
}
