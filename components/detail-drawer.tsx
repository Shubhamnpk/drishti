'use client'

import { useMemo } from 'react'
import { Check, ExternalLink, FileText, X } from 'lucide-react'
import { formatNprText } from '@/lib/currency'
import { formatFiscalYearLabel } from '@/lib/fiscal-year'
import { formatMoney, formatPercent, parseMoney, quarterRank, resolveCompanyFinancials, withPeriodChanges, type CompanyFinancials } from '@/lib/financials'
import { StatusBadge } from './shared'
import { projectProgressLabel } from '@/lib/data'
import { CompanyLogo } from './company-logo'
import type { Company, Project } from '@/lib/types'

type DetailDrawerProps = {
  selected: Company | Project
  onClose: () => void
}

export function DetailDrawer({ selected, onClose }: DetailDrawerProps) {
  const company = 'sector' in selected ? selected : null
  const financials = useMemo(() => (company ? resolveCompanyFinancials(company) : null), [company])

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="detail-drawer" onClick={e => e.stopPropagation()}>
        <button className="drawer-close" onClick={onClose} aria-label="Close details"><X /></button>
        {company && financials ? <CompanyBody company={company} financials={financials} /> : <ProjectBody project={selected as Project} />}
      </aside>
    </div>
  )
}

function CompanyBody({ company, financials }: { company: Company; financials: CompanyFinancials }) {
  const headline = financials.headline
  const result = financials.result
  const resultAmount = result ? parseMoney(result.value) : null
  const filing = financials.latestValuedFiling
  const latestYear = financials.years[0] ?? null
  const quarterRows = withPeriodChanges((latestYear?.quarters ?? []).filter(value => value.slot === 'inflow' || value.slot === 'result'))
  const periods = [...new Set(quarterRows.map(row => row.value.period))]
    .sort((a, b) => quarterRank(b) - quarterRank(a))

  return (
    <>
      <p className="eyebrow">COMPANY PROFILE</p>
      <div style={{ display: 'flex', gap: '.75rem', alignItems: 'center', marginTop: '.35rem' }}>
        <CompanyLogo src={company.logo} alt={company.name} size={44} rounded={10} />
        <div style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', lineHeight: 1.1 }}>{company.name}</h2>
          <p className="drawer-subtitle" style={{ margin: 0 }}>{company.sector}</p>
        </div>
      </div>
      <div className="drawer-stat">
        <span>Latest reporting year</span>
        <strong>{latestYear ? `FY ${latestYear.label}` : 'Not reported'}</strong>
      </div>
      <div className="drawer-stat">
        <span>{headline?.label ?? financials.vocabulary.inflow}</span>
        <strong>{headline ? formatMoney(headline.value) : 'N/A'}</strong>
      </div>
      {company.ownership && <div className="drawer-stat"><span>Government ownership</span><strong>{company.ownership}</strong></div>}
      <div className="drawer-stat">
        <span>{result?.label ?? financials.vocabulary.result}</span>
        <strong className={resultAmount == null ? 'text-secondary' : resultAmount >= 0 ? 'positive' : 'negative'}>
          {result ? formatMoney(result.value) : 'N/A'}
        </strong>
      </div>
      <StatusBadge status={company.operatingStatus} />
      {periods.length > 0 && (
        <div className="quarter-card">
          {periods.map(period => {
            const rows = quarterRows.filter(row => row.value.period === period)
            return (
              <div key={period}>
                <span>{period}</span>
                <strong>
                  {rows.map((row, index) => {
                    const percent = row.changePercent
                    return (
                      <span key={`${row.value.slot}-${index}`} style={{ display: 'block' }}>
                        {row.value.label}: {formatMoney(row.value.value)}
                        {percent != null && (
                          <span className={percent >= 0 ? 'positive' : 'negative'} style={{ fontWeight: 400 }}>
                            {' '}({formatPercent(percent)} QoQ)
                          </span>
                        )}
                      </span>
                    )
                  })}
                </strong>
              </div>
            )
          })}
        </div>
      )}
      {filing && (
        <div className="drawer-stat">
          <span>Latest filing</span>
          <strong>{filing.period}{filing.fy ? ` · FY ${formatFiscalYearLabel(filing.fy)}` : ''}</strong>
        </div>
      )}
      <div className="drawer-source">
        <FileText size={17} />
        <div>
          <strong>Evidence attached</strong>
          <p>{formatNprText(company.note)}</p>
          <a href={company.sourceUrl} target="_blank" rel="noreferrer">View official source <ExternalLink size={14} /></a>
        </div>
      </div>
    </>
  )
}

function ProjectBody({ project }: { project: Project }) {
  return (
    <>
      <div className="drawer-visual"><img src={project.image} alt={project.name} /></div>
      {Array.from(new Set([project.image, ...(project.gallery ?? [])])).length > 1 && (
        <div style={{ display: 'flex', gap: 5, overflowX: 'auto', marginTop: '-.5rem' }}>
          {Array.from(new Set([project.image, ...(project.gallery ?? [])])).slice(1).map(src => (
            <a key={src} href={src} target="_blank" rel="noreferrer" aria-label={`Open additional photo for ${project.name}`}>
              <img src={src} alt="" className="rounded-[6px] border border-line-light" style={{ width: 74, height: 50, objectFit: 'cover', display: 'block' }} loading="lazy" />
            </a>
          ))}
        </div>
      )}
      <p className="eyebrow">PROJECT PROFILE</p>
      <h2>{project.name}</h2>
      <p className="drawer-subtitle">{project.ministry} · {project.location}</p>
      <div className="drawer-stat"><span>Approved budget</span><strong>{formatNprText(project.budget)}</strong></div>
      <div className="drawer-stat"><span>Reported spending</span><strong>{formatNprText(project.spent)}</strong></div>
      <div className="drawer-stat"><span>Physical progress</span><strong>{projectProgressLabel(project)}</strong></div>
      <div className="drawer-stat"><span>Last updated</span><strong>{project.updated}</strong></div>
      <StatusBadge status={project.status} />
      {project.completionNote && (
        <div className="drawer-source">
          <Check size={17} />
          <div>
            <strong>How it got done</strong>
            <p>{project.completionNote}</p>
          </div>
        </div>
      )}
      <h3 className="checklist-title">Implementation checklist</h3>
      <div className="checklist">
        {project.checklist.map(item => (
          <div className="check-row" key={item.label}>
            <div className={`check-icon ${item.state.toLowerCase()}`}>
              {item.state === 'Done' ? <Check size={14} /> : item.state === 'Unknown' ? '?' : '!'}
            </div>
            <div><strong>{item.label}</strong><p>{item.note}</p><small>{item.date}</small></div>
            <StatusBadge status={item.state} />
          </div>
        ))}
      </div>
      <div className="drawer-source">
        <FileText size={17} />
        <div>
          <strong>Evidence attached</strong>
          <p>Progress reported by {project.source}. Spending is shown only where the published record provides a usable figure.</p>
          <a href={project.sourceUrl} target="_blank" rel="noreferrer">View official source <ExternalLink size={14} /></a>
        </div>
      </div>
    </>
  )
}
