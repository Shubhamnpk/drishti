'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  HardHat,
  Home,
  Landmark,
  Mail,
  MapPin,
  Network,
  Phone,
  Scale,
  Shield,
  ShieldCheck,
  Stethoscope,
  X,
  Zap,
} from 'lucide-react'
import type { AgencyCategory, AgencyLevel, GovernmentAgency } from '@/lib/government-agencies'
import { findDistrict, findProvinceByName } from '@/lib/places'

type AgencyDetailModalProps = {
  agency: GovernmentAgency | null
  onClose: () => void
}

export const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  ministry: <Landmark size={19} />,
  constitutional: <Shield size={19} />,
  administration: <Building2 size={19} />,
  security: <ShieldCheck size={19} />,
  judiciary: <Scale size={19} />,
  revenue: <Banknote size={19} />,
  health: <Stethoscope size={19} />,
  infrastructure: <HardHat size={19} />,
  local_government: <Home size={19} />,
  utility: <Zap size={19} />,
}

export const LEVEL_LABELS: Record<AgencyLevel, string> = {
  federal: 'Federal',
  provincial: 'Provincial',
  district: 'District',
  palika: 'Local Unit',
}

export function getCategoryAccent(_category: AgencyCategory | string) {
  return {
    bg: 'var(--ag-bg, var(--accent-light))',
    color: 'var(--ag-c, var(--accent))',
    border: 'var(--ag-b, var(--accent))',
  }
}

export function AgencyDetailModal({ agency, onClose }: AgencyDetailModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    setCopiedKey(null)
    if (!agency) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [agency, onClose])

  if (!agency) return null

  const provSlug = agency.province ? findProvinceByName(agency.province)?.slug : undefined
  const distSlug = agency.district ? findDistrict(agency.district)?.slug : undefined
  const palikaSlug = agency.palika ? agency.palika.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined

  const isValidUrl = Boolean(
    agency.website && (agency.website.startsWith('http://') || agency.website.startsWith('https://'))
  )
  const isHotline = Boolean(agency.phone && /^\d{3,4}$/.test(agency.phone.trim()))

  const copyValue = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => {
        setCopiedKey(current => (current === key ? null : current))
      }, 1800)
    } catch {
      // Clipboard unavailable
    }
  }

  const handleCopySummary = () => {
    const lines = [
      agency.name,
      agency.nameNe && agency.nameNe !== agency.name ? agency.nameNe : null,
      `Level: ${LEVEL_LABELS[agency.level] ?? agency.level} · ${agency.categoryLabel}`,
      `Address: ${agency.address}`,
      agency.phone ? `Phone: ${agency.phone}` : null,
      agency.email ? `Email: ${agency.email}` : null,
      isValidUrl ? `Website: ${agency.website}` : null,
    ].filter(Boolean)
    copyValue('summary', lines.join('\n'))
  }

  const crumbs = ['Nepal', agency.province ? `${agency.province} Province` : null, agency.district, agency.palika].filter(
    Boolean
  )

  return (
    <div
      className="drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="agency-drawer-title"
    >
      <aside
        className="detail-drawer agency-drawer"
        data-ag-cat={agency.category}
        onClick={e => e.stopPropagation()}
      >
        {/* Sticky Top Bar */}
        <div className="agency-drawer-topbar">
          <div className="agency-drawer-crumbs" aria-label="Jurisdiction">
            {crumbs.map((part, idx) => (
              <span key={`${part}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem' }}>
                {idx > 0 && <span style={{ opacity: 0.45 }}>/</span>}
                <span style={idx === crumbs.length - 1 ? { color: 'var(--text)', fontWeight: 650 } : undefined}>
                  {part}
                </span>
              </span>
            ))}
          </div>

          <div className="agency-drawer-top-actions">
            <button
              type="button"
              className="agency-drawer-iconbtn"
              onClick={handleCopySummary}
              title="Copy office details"
            >
              {copiedKey === 'summary' ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedKey === 'summary' ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className="agency-drawer-iconbtn"
              onClick={onClose}
              aria-label="Close details"
              style={{ width: 30, padding: 0 }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="agency-drawer-body">
          {/* Identity Block */}
          <div style={{ display: 'flex', gap: '.9rem', alignItems: 'flex-start' }}>
            <div
              className="agency-card-icon"
              style={{ width: 54, height: 54, borderRadius: 14, boxShadow: 'var(--shadow-sm)' }}
            >
              {CATEGORY_ICONS[agency.category] ?? <Building2 size={24} />}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="agency-card-kicker" style={{ marginBottom: '.35rem' }}>
                <span>
                  {LEVEL_LABELS[agency.level] ?? agency.level}
                  {agency.acronym ? ` · ${agency.acronym}` : ''}
                  {` · ${agency.categoryLabel}`}
                </span>
              </div>

              <h2 id="agency-drawer-title" className="agency-drawer-title">
                {agency.name}
              </h2>
              {agency.nameNe && agency.nameNe !== agency.name && (
                <p style={{ margin: '.28rem 0 0', fontSize: '.85rem', color: 'var(--text-secondary)' }}>
                  {agency.nameNe}
                </p>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          {(agency.phone || isValidUrl || agency.email || agency.mapUrl) && (
            <div className="agency-drawer-actions">
              {agency.phone && (
                <a href={`tel:${agency.phone}`} className="agency-drawer-action is-primary">
                  <Phone size={13} />
                  {isHotline ? `Hotline ${agency.phone}` : `Call ${agency.phone}`}
                </a>
              )}
              {isValidUrl && (
                <a href={agency.website} target="_blank" rel="noreferrer" className="agency-drawer-action">
                  <Globe size={13} /> Official website <ExternalLink size={11} />
                </a>
              )}
              {agency.email && (
                <a href={`mailto:${agency.email}`} className="agency-drawer-action">
                  <Mail size={13} /> Email
                </a>
              )}
              {agency.mapUrl && (
                <a href={agency.mapUrl} target="_blank" rel="noreferrer" className="agency-drawer-action">
                  <MapPin size={13} /> Open map <ExternalLink size={11} />
                </a>
              )}
            </div>
          )}

          {/* Citizen Services */}
          {agency.services && agency.services.length > 0 && (
            <div className="agency-drawer-card">
              <h4 className="agency-drawer-section-label">
                <CheckCircle2 size={13} style={{ color: 'var(--ag-c, var(--accent))' }} /> Services for citizens
              </h4>
              <div className="agency-drawer-services">
                {agency.services.map(svc => (
                  <div key={svc} className="agency-drawer-service">
                    <span className="agency-drawer-service-dot" />
                    <span>{svc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h4 className="agency-drawer-section-label">About &amp; mandate</h4>
            <p style={{ margin: 0, fontSize: '.8rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {agency.description}
            </p>
          </div>

          {/* Contact & Location Details */}
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '.95rem' }}>
            <h4 className="agency-drawer-section-label">Location &amp; contact</h4>

            <div>
              <div className="agency-drawer-kv">
                <span className="agency-drawer-kv-left">
                  <MapPin size={14} />
                  <span>{agency.address}</span>
                </span>
                <button
                  type="button"
                  className="agency-drawer-copy"
                  onClick={() => copyValue('address', agency.address)}
                >
                  {copiedKey === 'address' ? <Check size={11} /> : <Copy size={11} />}
                  {copiedKey === 'address' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {agency.phone && (
                <div className="agency-drawer-kv">
                  <span className="agency-drawer-kv-left">
                    <Phone size={14} />
                    <span>{agency.phone}</span>
                  </span>
                  <button
                    type="button"
                    className="agency-drawer-copy"
                    onClick={() => copyValue('phone', agency.phone!)}
                  >
                    {copiedKey === 'phone' ? <Check size={11} /> : <Copy size={11} />}
                    {copiedKey === 'phone' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}

              {agency.email && (
                <div className="agency-drawer-kv">
                  <span className="agency-drawer-kv-left">
                    <Mail size={14} />
                    <span>{agency.email}</span>
                  </span>
                  <button
                    type="button"
                    className="agency-drawer-copy"
                    onClick={() => copyValue('email', agency.email!)}
                  >
                    {copiedKey === 'email' ? <Check size={11} /> : <Copy size={11} />}
                    {copiedKey === 'email' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            {(distSlug || provSlug || (agency.palika && distSlug && palikaSlug) || agency.level === 'federal' || agency.level === 'provincial') && (
              <div className="agency-drawer-links">
                {distSlug && (
                  <Link href={`/districts/${distSlug}`} onClick={onClose} className="agency-drawer-link-pill">
                    {agency.district} District <ArrowRight size={11} />
                  </Link>
                )}
                {provSlug && (
                  <Link href={`/provinces/${provSlug}`} onClick={onClose} className="agency-drawer-link-pill">
                    {agency.province} Province <ArrowRight size={11} />
                  </Link>
                )}
                {agency.palika && distSlug && palikaSlug && (
                  <Link
                    href={`/districts/${distSlug}/${palikaSlug}`}
                    onClick={onClose}
                    className="agency-drawer-link-pill"
                  >
                    {agency.palika} Local Unit <ArrowRight size={11} />
                  </Link>
                )}
                {(agency.level === 'federal' || agency.level === 'provincial') && (
                  <Link href="/leadership/organogram" onClick={onClose} className="agency-drawer-link-pill">
                    <Network size={11} /> State Organogram <ArrowRight size={11} />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}
