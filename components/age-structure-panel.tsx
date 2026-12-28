'use client'

import { ChevronDown } from 'lucide-react'
import type { DistrictVulnerability } from '@/lib/bipad'
import type { NsoAreaExtra } from '@/lib/nso-census'
import { NsoTopChart } from '@/components/nso-top-chart'
import { formatNpr } from '@/lib/currency'

const nf = new Intl.NumberFormat('en-IN')

export type AgeBandRow = {
  band: string
  male: number
  female: number
}

type Props = {
  male: number
  female: number
  censusYear?: string | number | null
  ageBands: AgeBandRow[]
  ariaLabel?: string
  /** Census 2021 vulnerability aggregates (HDI, life expectancy, amenities).
   *  Undefined means "not requested yet": nothing renders until the caller
   *  supplies data, which it should fetch only from `onExpand`. */
  vulnerability?: DistrictVulnerability | null
  /** Official NSO Census 2021 detail (identity top groups, marital status,
   *  disability, literacy). Same contract as `vulnerability`: undefined means
   *  not requested yet, fetched by the caller only from `onExpand`. */
  nso?: NsoAreaExtra | null
  /** Place name used in the NSO chart modal and its downloads. */
  placeLabel?: string
  /** Optional on-demand topic explorer for the selected province or district. */
  topicDetails?: React.ReactNode
  /** Called every time the collapsed pyramid is opened; the caller fetches
   *  `vulnerability` on first call and ignores repeats. */
  onExpand?: () => void
}

const pc = (v: number | null | undefined) => (v == null ? null : `${Math.round(v * 10) / 10}%`)

export function NsoStatCard({ label, value, color, children }: { label: string; value: string; color: string; children?: React.ReactNode }) {
  return (
    <div style={{ padding: '.55rem .7rem' }} className="bg-sunken rounded-[8px]">
      <span style={{ fontSize: '.58rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
      <strong style={{ display: 'block', fontSize: '1.05rem', marginTop: '.1rem', color }}>{value}</strong>
      {children}
    </div>
  )
}

export function ShareBar({ value, color }: { value: number; color: string }) {
  return (
    <span style={{ display: 'block', height: 6, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden', marginTop: '.45rem' }}>
      <span style={{ display: 'block', height: '100%', width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </span>
  )
}

export function MiniBar({ label, value, color }: { label: string; value: number | null; color: string }) {
  if (value == null) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '3.25rem minmax(0, 1fr) 2.75rem', alignItems: 'center', gap: '.4rem', fontSize: '.62rem' }}>
      <span className="muted" style={{ whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{ height: 6, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
        <span style={{ display: 'block', height: '100%', width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
      </span>
      <strong style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{pc(value)}</strong>
    </div>
  )
}

/**
 * Shared Age & population structure panel for province and district profiles.
 * The age pyramid is collapsed by default and toggles open when clicking the
 * top header or population split progress bar.
 */
export function AgeStructurePanel({ male, female, censusYear, ageBands, ariaLabel, vulnerability, nso, placeLabel, topicDetails, onExpand }: Props) {
  const sexTotal = male + female
  const ageMax = ageBands.reduce((max, band) => Math.max(max, band.male + band.female), 0)
  const hasPyramid = ageBands.length > 0 && ageMax > 0

  // Headline age ratios read straight off the bands (sex balance from the
  // split totals above). No extra data needed.
  const ageLine = (() => {
    if (!hasPyramid) return null
    const starts = ageBands.map(b => parseInt(b.band, 10))
    const total = ageBands.reduce((s, b) => s + b.male + b.female, 0)
    const inRange = (lo: number, hi: number) => ageBands.reduce((s, b, i) => (starts[i] >= lo && starts[i] < hi ? s + b.male + b.female : s), 0)
    const child = inRange(0, 15)
    const working = inRange(15, 65)
    const elderly = inRange(65, 999)
    if (!total || !working) return null
    const pct = (n: number) => `${Math.round((n / total) * 100)}%`
    const sexRatio = male > 0 ? Math.round((female / male) * 100) : null
    return `${sexRatio != null ? `Sex ratio ${sexRatio} women per 100 men · ` : ''}Working-age (15–64) ${pct(working)} · Children (0–14) ${pct(child)} · 65+ ${pct(elderly)} · Dependency ${Math.round(((child + elderly) / working) * 100)} per 100 working-age`
  })()
  const hasSide = Boolean(ageLine || onExpand || vulnerability || nso)

  if (sexTotal <= 0 && !hasPyramid) return null

  const headerAndSplit = (interactive: boolean) => (
    <>
      <div className="panel-head">
        <h3>Age &amp; population structure</h3>
        <span className="place-age-meta">
          {censusYear != null && censusYear !== '' && <span className="muted">Census {censusYear}</span>}
          {interactive && <ChevronDown size={15} className="place-age-chevron" aria-hidden="true" />}
        </span>
      </div>

      {sexTotal > 0 && (
        <div className="district-population-split">
          <div className="district-population-split-head">
            <strong>Population split</strong>
            <span>{nf.format(sexTotal)} people</span>
          </div>
          <div className="sex-bar">
            <span style={{ width: `${(male / sexTotal) * 100}%` }} className="sex-male" />
            <span style={{ width: `${(female / sexTotal) * 100}%` }} className="sex-female" />
          </div>
          <div className="sex-legend">
            <span><i className="dot sex-male" /> Male {nf.format(male)} ({((male / sexTotal) * 100).toFixed(1)}%)</span>
            <span><i className="dot sex-female" /> Female {nf.format(female)} ({((female / sexTotal) * 100).toFixed(1)}%)</span>
          </div>
        </div>
      )}
    </>
  )

  if (!hasPyramid) {
    return <section className="panel place-age">{headerAndSplit(false)}</section>
  }

  return (
    <details
      className="panel place-age place-age-collapsible"
      onToggle={e => { if (e.currentTarget.open) onExpand?.() }}
    >
      <summary className="place-age-summary" title="Click to expand or collapse age pyramid">
        {headerAndSplit(true)}
      </summary>

      <div className={`place-age-body${hasSide ? ' is-split' : ''}`}>
      <div
        className="age-pyramid"
        role="group"
        aria-label={ariaLabel ?? `Population by age band and gender, census ${censusYear ?? 'unknown'}`}
      >
        <div className="age-pyramid-head">
          <span>Male</span><span>Age band</span><span>Female</span>
        </div>
        {ageBands.map(band => {
          const total = band.male + band.female
          const maleShare = total > 0 ? (band.male / total) * 100 : 0
          const femaleShare = total > 0 ? (band.female / total) * 100 : 0
          return (
            <div key={band.band} className="age-pyramid-row">
              <span className="age-pyramid-side age-pyramid-left">
                <span
                  className="age-pyramid-track"
                  title={`${band.band} male: ${nf.format(band.male)} people (${maleShare.toFixed(1)}% of this age band)`}
                >
                  <span className="age-pyramid-bar age-male" style={{ width: `${(band.male / ageMax) * 100}%` }} />
                  <span className="age-pyramid-value">{nf.format(band.male)} <small>{maleShare.toFixed(1)}%</small></span>
                </span>
              </span>
              <span className="age-pyramid-label">{band.band}</span>
              <span className="age-pyramid-side">
                <span
                  className="age-pyramid-track"
                  title={`${band.band} female: ${nf.format(band.female)} people (${femaleShare.toFixed(1)}% of this age band)`}
                >
                  <span className="age-pyramid-bar age-female" style={{ width: `${(band.female / ageMax) * 100}%` }} />
                  <span className="age-pyramid-value">{nf.format(band.female)} <small>{femaleShare.toFixed(1)}%</small></span>
                </span>
              </span>
            </div>
          )
        })}
        <div className="sex-legend">
          <span><i className="dot sex-male" /> Male</span>
          <span><i className="dot sex-female" /> Female</span>
          <span>Percentages are each gender&apos;s share within the age band.</span>
        </div>
      </div>

      <div className="place-age-side">
      {ageLine && (
        <p className="muted" style={{ fontSize: '.72rem', margin: 0, lineHeight: 1.6 }}>{ageLine}</p>
      )}

      {onExpand && (vulnerability === undefined || nso === undefined) && (
        <p className="muted" style={{ fontSize: '.72rem', margin: 0 }}>Loading more from Census 2021…</p>
      )}
      {vulnerability && (
        <div>
          <div style={{ fontSize: '.62rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
            More from Census {vulnerability.censusYear} · BIPAD
          </div>
          <div className="census-tile-grid" style={{ marginTop: '.4rem' }}>
            {[
              ['HDI · province', vulnerability.hdi != null ? vulnerability.hdi.toFixed(3) : 'N/A', '#0d7c5f'],
              ['Life expectancy · province', vulnerability.lifeExpectancy != null ? `${vulnerability.lifeExpectancy.toFixed(1)} yrs` : 'N/A', '#2563eb'],
              ['Income per person · province', vulnerability.percapita != null ? formatNpr(Math.round(vulnerability.percapita)) : 'N/A', '#b45309'],
              ['Internet households', vulnerability.internetPct != null ? `${Math.round(vulnerability.internetPct)}%` : 'N/A', '#0891b2'],
              ['Tap water', vulnerability.tapWaterPct != null ? `${Math.round(vulnerability.tapWaterPct)}%` : 'N/A', '#0284c7'],
              ['Flush toilet', vulnerability.flushToiletPct != null ? `${Math.round(vulnerability.flushToiletPct)}%` : 'N/A', '#059669'],
            ].map(([label, val, c]) => (
              <div key={label as string} style={{ padding: '.55rem .7rem' }} className="bg-sunken rounded-[8px]">
                <span style={{ fontSize: '.58rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">{label}</span>
                <strong style={{ display: 'block', fontSize: '1.05rem', marginTop: '.1rem', color: c as string }}>{val}</strong>
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: '.68rem', margin: '.5rem 0 0' }}>
            HDI, life expectancy and income are province-level values (Nepal Human Development Report 2020, 2019 figures) that BIPAD repeats on every palika row, not district measurements. Internet, tap water and flush toilet are district aggregates of {vulnerability.units} local-unit rows. Income is per person per year.
          </p>
        </div>
      )}

      </div>
      </div>

      {nso && (
        <div style={{ marginTop: '1.1rem' }}>
          <div style={{ fontSize: '.62rem', letterSpacing: '.07em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
            More from Census 2021 · NSO
          </div>
          {(nso.literacy?.total != null || nso.disabilityPct != null || nso.marital.neverMarried != null || nso.marital.married != null) && (
            <div className="census-tile-grid" style={{ marginTop: '.4rem' }}>
              {nso.literacy?.total != null && (
                <NsoStatCard label="Literacy" value={pc(nso.literacy.total) ?? 'N/A'} color="#0d7c5f">
                  <div style={{ display: 'grid', gap: '.3rem', marginTop: '.5rem' }}>
                    <MiniBar label="Men" value={nso.literacy.male} color="#2563eb" />
                    <MiniBar label="Women" value={nso.literacy.female} color="#db2777" />
                  </div>
                </NsoStatCard>
              )}
              {nso.disabilityPct != null && (
                <NsoStatCard label="Disability" value={pc(nso.disabilityPct) ?? 'N/A'} color="#2563eb">
                  <ShareBar value={nso.disabilityPct} color="#2563eb" />
                </NsoStatCard>
              )}
              {nso.marital.neverMarried != null && (
                <NsoStatCard label="Never married" value={pc(nso.marital.neverMarried) ?? 'N/A'} color="#7c3aed">
                  <ShareBar value={nso.marital.neverMarried} color="#7c3aed" />
                </NsoStatCard>
              )}
              {nso.marital.married != null && (
                <NsoStatCard label="Married" value={pc(nso.marital.married) ?? 'N/A'} color="#b45309">
                  <ShareBar value={nso.marital.married} color="#b45309" />
                </NsoStatCard>
              )}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginTop: '.7rem' }}>
            <NsoTopChart title="Religion" items={nso.religion} placeLabel={placeLabel} showCount />
            <NsoTopChart title="Caste / ethnicity" items={nso.caste} placeLabel={placeLabel} showCount />
            <NsoTopChart title="Mother tongue" items={nso.motherTongue} placeLabel={placeLabel} showCount />
          </div>
          <p className="muted" style={{ fontSize: '.68rem', margin: '.55rem 0 0' }}>
            Official NSO Census 2021 figures. The chart preview shows the top five groups. Hover (or tap) a slice or its list row for the count behind the share, and click a chart to open every published group with downloads.
          </p>
        </div>
      )}
      {topicDetails}
    </details>
  )
}
