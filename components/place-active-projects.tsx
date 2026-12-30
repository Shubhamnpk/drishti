import { LocalizedText } from '@/components/language-provider'
import { placeMessages } from '@/lib/place-locale'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { projects, slugify, projectProgressLabel } from '@/lib/data'
import { matchDistricts, projectMatchesProvince, provinceNameOfDistrict } from '@/lib/geo'
import { StatusBadge } from '@/components/shared'

type PlaceActiveProjectsProps = {
  province?: string
  district?: string
}

const PREVIEW_COUNT = 2

/**
 * Compact "active projects" strip for province and district profiles.
 * A project is linked to a place when its curated province matches, or when
 * its name/location/ministry mentions one of the place's districts.
 */
export function PlaceActiveProjects({ province, district }: PlaceActiveProjectsProps) {
  const placeLabel = district ?? province ?? 'Nepal'
  const districtProvince = district ? provinceNameOfDistrict(district) : undefined
  const projectsHref = district
    ? districtProvince
      ? `/projects?province=${encodeURIComponent(districtProvince)}&district=${encodeURIComponent(district)}#tracker`
      : `/projects?district=${encodeURIComponent(district)}#tracker`
    : province
      ? `/projects?province=${encodeURIComponent(province)}#tracker`
      : '/projects'

  const allMatching = projects.filter(project => {
    if (district) {
      return matchDistricts(`${project.name} ${project.location} ${project.ministry}`).includes(district)
    }
    if (!province) return false
    return projectMatchesProvince(project, province)
  })

  const active = allMatching
    .filter(project => project.status !== 'Completed')
    .sort((a, b) => {
      const aDirect = a.province === placeLabel ? 0 : 1
      const bDirect = b.province === placeLabel ? 0 : 1
      return aDirect - bDirect || a.name.localeCompare(b.name)
    })

  if (!active.length) return null
  const visible = active.slice(0, PREVIEW_COUNT)
  const remaining = active.length - visible.length
  const totalInPlace = allMatching.length
  const moreHref = totalInPlace > visible.length
    ? projectsHref
    : district && districtProvince
      ? `/projects?province=${encodeURIComponent(districtProvince)}#tracker`
      : '/projects#tracker'
  const gridColsClass = visible.length === 2 ? ' has-three-cards' : ''

  return (
    <section className="place-projects" aria-labelledby="place-projects-title">
      <div className="section-heading place-projects-head">
        <div>
          <h2 id="place-projects-title"><LocalizedText message={placeMessages["Active projects"]} /></h2>
          <span className="muted">
            {active.length} tracked public {active.length === 1 ? 'project' : 'projects'} linked to {placeLabel}.
          </span>
        </div>
        <Link href={projectsHref} className="text-button">
          <LocalizedText message={placeMessages["All projects"]} /> <ArrowRight size={13} />
        </Link>
      </div>

      <div className={`place-project-grid${gridColsClass}`}>
        {visible.map(project => (
          <Link key={project.name} href={`/projects/${slugify(project.name)}`} className="place-project-card">
            <img src={project.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
            <div className="place-project-body">
              <strong className="place-project-name">{project.name}</strong>
              <div className="place-project-meter">
                <div className="progress-track">
                  {project.progress != null && (
                    <span style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }} />
                  )}
                </div>
                <span>{projectProgressLabel(project)}</span>
              </div>
              <StatusBadge status={project.status} />
            </div>
          </Link>
        ))}

        <Link href={moreHref} className="place-project-card place-project-more-card">
          <span className="grid place-items-center w-[34px] h-[34px] rounded-[50%] bg-elevated text-accent [border:1px_solid_var(--border-light)]" aria-hidden="true">
            <ArrowRight size={18} />
          </span>
          <strong className="place-project-name"><LocalizedText message={placeMessages["View more"]} /></strong>
          <span className="text-text-secondary text-type-caption">
            {remaining > 0
              ? `+${remaining.toLocaleString()} more ${remaining === 1 ? 'project' : 'projects'}`
              : 'Explore all projects'}
          </span>
          <span className="inline-flex items-center gap-[.25rem] mt-[.15rem] text-accent text-type-caption font-[650]">
            {remaining > 0 ? `All ${active.length.toLocaleString()} projects` : 'Open project tracker'} <ArrowRight size={12} />
          </span>
        </Link>
      </div>
    </section>
  )
}
