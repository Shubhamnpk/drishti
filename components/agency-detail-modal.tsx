'use client'

import { useLanguage } from '@/components/language-provider'
import { agencyLevelMessage, agencyCategoryMessage } from '@/lib/i18n-agencies'

import { useEffect, useState } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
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
  const {t,locale}=useLanguage()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    setCopiedKey(null)
  }, [agency])

  useEscapeScrollLock(Boolean(agency), onClose)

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
      `Level: ${t(agencyLevelMessage(agency.level))} · ${agency.categoryLabel}`,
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
        <div className="sticky top-0 z-[5] flex items-center justify-between gap-[.75rem] [padding:.9rem_1.4rem] [background:color-mix(in_srgb,_var(--bg-elevated)_92%,_transparent)] [backdrop-filter:blur(10px)] [border-bottom:1px_solid_var(--border-light)]">
          <div className="flex items-center flex-wrap gap-[.25rem] min-w-0 text-type-caption text-text-tertiary font-[550]" aria-label="Jurisdiction">
            {crumbs.map((part, idx) => (
              <span key={`${part}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem' }}>
                {idx > 0 && <span style={{ opacity: 0.45 }}>/</span>}
                <span style={idx === crumbs.length - 1 ? { color: 'var(--text)', fontWeight: 650 } : undefined}>
                  {part}
                </span>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-[.4rem] shrink-0">
            <button
              type="button"
              className="agency-drawer-iconbtn"
              onClick={handleCopySummary}
              title={t({en:'Copy office details',ne:'कार्यालयको विवरण प्रतिलिपि गर्नुहोस्'})}
            >
              {copiedKey === 'summary' ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedKey === 'summary' ? t({en:'Copied',ne:'प्रतिलिपि गरियो'}) : t({en:'Copy',ne:'प्रतिलिपि गर्नुहोस्'})}</span>
            </button>
            <button
              type="button"
              className="agency-drawer-iconbtn"
              onClick={onClose}
              aria-label={t({en:'Close details',ne:'विवरण बन्द गर्नुहोस्'})}
              style={{ width: 30, padding: 0 }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="[padding:1.5rem_1.4rem_2.2rem] flex flex-col gap-[1.25rem]">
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
                  {t(agencyLevelMessage(agency.level))}
                  {agency.acronym ? ` · ${agency.acronym}` : ''}
                  {` · ${t(agencyCategoryMessage(agency.category))}`}
                </span>
              </div>

              <h2 id="agency-drawer-title" className="agency-drawer-title">
                {locale==='ne' ? agency.nameNe||agency.name : agency.name}
              </h2>
              {agency.nameNe && agency.nameNe !== agency.name && (
                <p style={{ margin: '.28rem 0 0', fontSize: 'var(--type-support)', color: 'var(--text-secondary)' }}>
                  {locale==='ne' ? agency.name : agency.nameNe}
                </p>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          {(agency.phone || isValidUrl || agency.email || agency.mapUrl) && (
            <div className="flex flex-wrap gap-[.45rem]">
              {agency.phone && (
                <a href={`tel:${agency.phone}`} className="agency-drawer-action is-primary">
                  <Phone size={13} />
                  {isHotline ? `Hotline ${agency.phone}` : `Call ${agency.phone}`}
                </a>
              )}
              {isValidUrl && (
                <a href={agency.website} target="_blank" rel="noreferrer" className="agency-drawer-action">
                  <Globe size={13} /> {t({en:"Official website",ne:"आधिकारिक वेबसाइट"})} <ExternalLink size={11} />
                </a>
              )}
              {agency.email && (
                <a href={`mailto:${agency.email}`} className="agency-drawer-action">
                  <Mail size={13} /> Email
                </a>
              )}
              {agency.mapUrl && (
                <a href={agency.mapUrl} target="_blank" rel="noreferrer" className="agency-drawer-action">
                  <MapPin size={13} /> {t({en:"Open map",ne:"नक्सा खोल्नुहोस्"})} <ExternalLink size={11} />
                </a>
              )}
            </div>
          )}

          {/* Citizen Services */}
          {agency.services && agency.services.length > 0 && (
            <div className="[padding:1rem_1.05rem] rounded-[13px] bg-sunken [border:1px_solid_var(--border-light)]">
              <h4 className="agency-drawer-section-label">
                <CheckCircle2 size={13} style={{ color: 'var(--ag-c, var(--accent))' }} /> Services for citizens
              </h4>
              <div className="grid grid-cols-[repeat(auto-fit,_minmax(190px,_1fr))] gap-[.45rem]">
                {agency.services.map(svc => (
                  <div key={svc} className="flex items-start gap-[.45rem] text-type-label leading-[1.4] text-text">
                    <span className="w-[5px] h-[5px] rounded-[50%] mt-[6px] shrink-0 [background:var(--ag-c,_var(--accent))]" />
                    <span>{svc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h4 className="agency-drawer-section-label">{t({en:"About & mandate",ne:"परिचय र कार्यादेश"})}</h4>
            <p style={{ margin: 0, fontSize: 'var(--type-support)', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {agency.description}
            </p>
          </div>

          {/* Contact & Location Details */}
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '.95rem' }}>
            <h4 className="agency-drawer-section-label">{t({en:"Location & contact",ne:"स्थान र सम्पर्क"})}</h4>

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
              <div className="flex flex-wrap gap-[.45rem] mt-[.65rem]">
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
                    <Network size={11} /> {t({en:"State Organogram",ne:"राज्यको संगठन संरचना"})} <ArrowRight size={11} />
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
