'use client'

import { ChevronDown } from 'lucide-react'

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
}

/**
 * Shared Age & population structure panel for province and district profiles.
 * The age pyramid is collapsed by default and toggles open when clicking the
 * top header or population split progress bar.
 */
export function AgeStructurePanel({ male, female, censusYear, ageBands, ariaLabel }: Props) {
  const sexTotal = male + female
  const ageMax = ageBands.reduce((max, band) => Math.max(max, band.male + band.female), 0)
  const hasPyramid = ageBands.length > 0 && ageMax > 0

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
    <details className="panel place-age place-age-collapsible">
      <summary className="place-age-summary" title="Click to expand or collapse age pyramid">
        {headerAndSplit(true)}
      </summary>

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
    </details>
  )
}
