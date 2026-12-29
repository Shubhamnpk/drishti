import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { partyLines, type Leader } from '@/lib/leadership'

const nf = new Intl.NumberFormat('en-IN')

export function initials(name: string): string {
  const words = name.replace(/[।,]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0].slice(0, 1) + words[words.length - 1].slice(0, 1)).toUpperCase()
}

export function LeaderAvatar({ leader, size = 'md' }: { leader: Pick<Leader, 'name' | 'nameEn' | 'photo'>; size?: 'sm' | 'md' | 'lg' }) {
  if (leader.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={`leader-photo leader-photo-${size}`}
        src={leader.photo}
        alt={leader.nameEn ?? leader.name}
        loading="lazy"
        width={140}
        height={170}
      />
    )
  }
  return (
    <span className={`leader-photo leader-photo-${size} leader-photo-fallback`} aria-hidden="true">
      {initials(leader.nameEn ?? leader.name)}
    </span>
  )
}

export function LeaderCard({ leader }: { leader: Leader }) {
  const lines = partyLines(leader.party)
  return (
    <Link href={`/leadership/${leader.id}`} className="leader-card">
      <LeaderAvatar leader={leader} />
      <span className="leader-card-body">
        <span className="text-[.62rem] font-bold tracking-[.05em] uppercase text-text-tertiary">{leader.office}</span>
        <strong lang="ne">{leader.name}</strong>
        {leader.nameEn && leader.nameEn !== leader.name && <span className="text-[.74rem] text-text-secondary">{leader.nameEn}</span>}
        <span className="flex items-center gap-[.3rem] text-[.72rem] text-text-secondary mt-[.15rem]">
          <MapPin size={11} /> {leader.area}
          {leader.district && leader.district !== leader.area ? `, ${leader.district}` : ''}
        </span>
        <span className="flex flex-wrap items-center gap-[.4rem] mt-[.35rem]">
          {leader.party && (
            <span className="rep-party" title={leader.party} lang="ne">
              {lines.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </span>
          )}
          {leader.unopposed ? (
            <span className="leader-card-votes">Unopposed</span>
          ) : leader.votes != null ? (
            <span className="leader-card-votes">{nf.format(leader.votes)} votes</span>
          ) : null}
          {leader.nowMpId && <span className="text-[.66rem] font-bold tracking-[.02em] text-accent bg-accent-light [border:1px_solid_var(--accent)] rounded-full [padding:.12rem_.5rem]">Seat vacant · now MP</span>}
        </span>
      </span>
    </Link>
  )
}
