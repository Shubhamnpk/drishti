import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { projects, slugify, projectProgressLabel } from '@/lib/data'
import { matchDistricts } from '@/lib/geo'
import { DISTRICTS } from '@/lib/geo-constants'
import { StatusBadge } from '@/components/shared'

const provinceOfDistrict = new Map(DISTRICTS.map(d => [d.name, d.province]))

type PlaceActiveProjectsProps = {
  province?: string
  district?: string
}

/**
 * Compact "active projects" strip for province and district profiles.
 * A project is linked to a place when its curated province matches, or when
 * its name/location/ministry mentions one of the place's districts.
 */
export function PlaceActiveProjects({ province, district }: PlaceActiveProjectsProps) {
  const placeLabel = district ?? province ?? 'Nepal'

  const active = projects
    .filter(project => project.status !== 'Completed')
    .map(project => {
      const matchedDistricts = matchDistricts(`${project.name} ${project.location} ${project.ministry}`)
      return { project, matchedDistricts }
    })
    .filter(({ project, matchedDistricts }) => {
      if (district) return matchedDistricts.includes(district)
      if (!province) return false
      return project.province === province
        || matchedDistricts.some(name => provinceOfDistrict.get(name) === province)
    })
    .sort((a, b) => {
      const aDirect = a.project.province === placeLabel ? 0 : 1
      const bDirect = b.project.province === placeLabel ? 0 : 1
      return aDirect - bDirect || a.project.name.localeCompare(b.project.name)
    })

  if (!active.length) return null

  return (
    <section className="place-projects" aria-labelledby="place-projects-title">
      <div className="section-heading place-projects-head">
        <div>
          <h2 id="place-projects-title">Active projects</h2>
          <span className="muted">
            {active.length} tracked public {active.length === 1 ? 'project' : 'projects'} linked to {placeLabel}.
          </span>
        </div>
        <Link href="/projects" className="text-button">
          All projects <ArrowRight size={13} />
        </Link>
      </div>

      <div className="place-project-grid">
        {active.map(({ project }) => (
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
      </div>
    </section>
  )
}
