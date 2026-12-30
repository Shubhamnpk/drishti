'use client'

import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'
import { localizeDigits } from '@/lib/i18n'
import { useMapLanguage } from '@/components/map/map-language'
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { PROVINCES, DISTRICTS, LOCAL_UNITS, type DistrictDef, type LocalUnitDef } from '@/lib/geo-constants'
import { canonDistrictKey, normName } from '@/lib/district-geo'
import { fetchWardBoundaries, type WardBoundary } from '@/lib/viewport-geography'

export type RegionPickerLocation = {
  province: string | null
  district: string | null
  palika: string | null
  ward: number | null
}

type PickerBranch = {
  province: string | null
  district: DistrictDef | null
  palika: LocalUnitDef | null
}

type Props = {
  current: RegionPickerLocation
  onProvince: (province: string) => void
  onDistrict: (district: DistrictDef) => void
  onPalika: (unit: LocalUnitDef) => void
  onWard: (unit: LocalUnitDef, ward: number) => void
  onReset: () => void
  onClose?: () => void
}

export function initialRegionPickerBranch(current: RegionPickerLocation): PickerBranch {
  const province = PROVINCES.find(p => current.province != null && normName(p.name) === normName(current.province))?.name ?? null
  const district = province && current.district
    ? DISTRICTS.find(d => d.province === province && canonDistrictKey(d.name) === canonDistrictKey(current.district!)) ?? null
    : null
  const palika = district && current.palika
    ? LOCAL_UNITS.find(u => u.district === district.name && u.province === province && (normName(u.name) === normName(current.palika!) || normName(u.slug) === normName(current.palika!))) ?? null
    : null
  return { province, district, palika }
}

export function wardsForPicker(features: WardBoundary[], palikaSlug: string): number[] {
  return [...new Set(features
    .filter(f => f.properties?.palika === palikaSlug && (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon'))
    .map(f => Number(f.properties?.ward))
    .filter(n => Number.isInteger(n) && n > 0))].sort((a, b) => a - b)
}

function Row({
  label, detail, current, onClick, leaf = false,
}: { label: string; detail?: string; current?: boolean; onClick: () => void; leaf?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? 'location' : undefined}
      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent hover:bg-sunken"
      style={{ minHeight: 36, color: current ? 'var(--accent)' : 'var(--text)', background: current ? 'var(--accent-light)' : undefined, fontWeight: current ? 700 : 500 }}
    >
      <span className="min-w-0">
        <span className="block leading-snug">{label}</span>
        {detail && <span className="mt-0.5 block text-type-caption font-normal leading-snug text-tertiary">{detail}</span>}
      </span>
      {current ? <Check size={15} className="shrink-0" aria-hidden /> : !leaf ? <ChevronRight size={14} className="shrink-0 text-tertiary" aria-hidden /> : null}
    </button>
  )
}

const UNIT_LABELS: Record<LocalUnitDef['kind'], string> = {
  metropolitan: 'Metropolitan city',
  sub_metropolitan: 'Sub-metropolitan city',
  municipality: 'Municipality',
  rural_municipality: 'Rural municipality',
}

export function RegionPlacePicker({ current, onProvince, onDistrict, onPalika, onWard, onReset, onClose }: Props) {
  const { mapT, mapDisplay, locale, t } = useMapLanguage()
  const provinceText = (name: string) => locale === 'ne' ? provinceNameNe(name) ?? name : name
  const districtText = (name: string) => locale === 'ne' ? districtNameNe(name) ?? name : name
  const palikaText = (district: string, name: string) => locale === 'ne' ? palikaNameNe(district, name) ?? name : name
  // The dropdown is mounted on open. Freeze its active branch while a camera
  // animation is settling so the user's next click never changes list midway.
  const menuRef = useRef<HTMLDivElement>(null)
  const [branch, setBranch] = useState<PickerBranch>(() => initialRegionPickerBranch(current))
  const [wardShard, setWardShard] = useState<{ districtSlug: string; features: WardBoundary[] } | null>(null)
  const [failedDistrict, setFailedDistrict] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const districtSlug = branch.palika ? branch.district?.slug ?? null : null

  useEffect(() => {
    if (!districtSlug) return
    let active = true
    setFailedDistrict(null)
    fetchWardBoundaries(districtSlug)
      .then(features => { if (active) setWardShard({ districtSlug, features }) })
      .catch(() => { if (active) setFailedDistrict(districtSlug) })
    return () => { active = false }
  }, [districtSlug, retry])

  // A new level must start at its Back header, not the old scroll offset.
  useEffect(() => { if (menuRef.current) menuRef.current.scrollTop = 0 }, [branch.province, branch.district?.slug, branch.palika?.slug])

  const currentBranch = initialRegionPickerBranch(current)
  const activeProvince = currentBranch.province
  const activeDistrict = currentBranch.district?.slug
  const activePalika = currentBranch.palika?.slug
  const districtOptions = branch.province ? DISTRICTS.filter(d => d.province === branch.province) : []
  const palikaOptions = branch.district
    ? LOCAL_UNITS.filter(u => u.province === branch.province && u.district === branch.district!.name).sort((a, b) => a.name.localeCompare(b.name))
    : []
  const wardOptions = branch.palika && wardShard?.districtSlug === districtSlug
    ? wardsForPicker(wardShard.features, branch.palika.slug)
    : null
  const title = mapT(branch.palika ? 'Wards' : branch.district ? 'Palikas' : branch.province ? 'Districts' : 'Provinces')
  const back = () => setBranch(b => b.palika ? { ...b, palika: null } : b.district ? { ...b, district: null, palika: null } : { province: null, district: null, palika: null })
  const backLabel = mapT(branch.palika ? 'Palikas' : branch.district ? 'Districts' : 'Provinces')

  return (
    <div
      ref={menuRef}
      id="atlas-region-menu"
      className="atlas-float atlas-region-menu"
      role="region"
      aria-label={mapT("Select jurisdiction")}
      style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, width: 300, maxHeight: 'min(430px, 65dvh)', overflowY: 'auto', padding: '.7rem', zIndex: 900 }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-type-caption font-extrabold uppercase tracking-wide text-tertiary">{mapT("Navigate to a place")}</span>
        <div className="flex shrink-0 items-center gap-3">
          {activeProvince && <button type="button" className="text-xs font-semibold text-accent" onClick={onReset}>{mapT("Reset")}</button>}
          {onClose && <button type="button" className="text-xs font-semibold text-accent" onClick={onClose}>{mapT("Done")}</button>}
        </div>
      </div>

      {branch.province ? (
        <div className="mb-2 border-b pb-2" style={{ borderColor: 'var(--border-light)' }}>
          <button type="button" onClick={back} className="mb-1.5 flex items-center gap-1 rounded-md text-xs font-semibold text-accent" aria-label={t({ en: 'Back to {place}', ne: '{place} मा फर्कनुहोस्' }, { place: backLabel.toLowerCase() })}>
            <ChevronLeft size={15} aria-hidden /> {backLabel}
          </button>
          <div className="flex flex-wrap items-center gap-1 text-type-caption font-medium leading-snug text-secondary" aria-label={mapT("Active jurisdiction path")}>
            <button type="button" className="hover:underline" onClick={() => setBranch({ province: null, district: null, palika: null })}>{mapT("Nepal")}</button>
            <ChevronRight size={11} aria-hidden />
            {branch.district ? <button type="button" className="hover:underline" onClick={() => setBranch(b => ({ ...b, district: null, palika: null }))}>{provinceText(branch.province)}</button> : <strong className="text-text">{provinceText(branch.province)}</strong>}
            {branch.district && <>
              <ChevronRight size={11} aria-hidden />
              {branch.palika ? <button type="button" className="hover:underline" onClick={() => setBranch(b => ({ ...b, palika: null }))}>{districtText(branch.district.name)}</button> : <strong className="text-text">{districtText(branch.district.name)}</strong>}
            </>}
            {branch.palika && <><ChevronRight size={11} aria-hidden /><strong className="text-text">{palikaText(branch.palika.district, branch.palika.name)}</strong></>}
          </div>
        </div>
      ) : (
        <div className="mb-2 border-b pb-2" style={{ borderColor: 'var(--border-light)' }}>
          <Row label={mapT("All Nepal (Overview)")} current={!activeProvince} leaf onClick={onReset} />
        </div>
      )}

      <h3 className="mb-1 px-2.5 text-type-caption font-bold uppercase tracking-wide text-tertiary">{title}</h3>
      <div className="flex flex-col gap-0.5" aria-label={t({ en: '{title} to navigate', ne: 'जानको लागि {title}' }, { title })}>
        {!branch.province && PROVINCES.map(p => (
          <Row key={p.slug} label={provinceText(p.name) + ' ' + mapT('Province')} detail={t({ en: '{count} districts', ne: '{count} जिल्ला' }, { count: localizeDigits(DISTRICTS.filter(d => d.province === p.name).length, locale) })} current={activeProvince === p.name}
            onClick={() => { setBranch({ province: p.name, district: null, palika: null }); onProvince(p.name) }} />
        ))}
        {branch.province && !branch.district && districtOptions.map(d => (
          <Row key={d.slug} label={districtText(d.name)} current={activeProvince === branch.province && activeDistrict === d.slug}
            onClick={() => { setBranch({ province: d.province, district: d, palika: null }); onDistrict(d) }} />
        ))}
        {branch.district && !branch.palika && palikaOptions.map(u => (
          <Row key={u.slug} label={palikaText(u.district, u.name)} detail={mapDisplay(UNIT_LABELS[u.kind])} current={activeDistrict === branch.district?.slug && activePalika === u.slug}
            onClick={() => { setBranch(b => ({ ...b, palika: u })); onPalika(u) }} />
        ))}
        {branch.palika && wardOptions?.map(ward => (
          <Row key={ward} label={mapT('Ward') + ' ' + localizeDigits(ward, locale)} leaf current={activeDistrict === branch.district?.slug && activePalika === branch.palika?.slug && current.ward === ward}
            onClick={() => { onWard(branch.palika!, ward); onClose?.() }} />
        ))}
      </div>
      {branch.palika && wardOptions === null && failedDistrict !== districtSlug && <p role="status" className="px-2.5 py-3 text-xs text-tertiary">{mapT("Loading ward boundaries...")}</p>}
      {branch.palika && failedDistrict === districtSlug && <div role="status" className="px-2.5 py-3 text-xs text-tertiary">{mapT("Ward boundaries could not be loaded.")} <button type="button" className="font-semibold text-accent" onClick={() => { setFailedDistrict(null); setRetry(n => n + 1) }}>{mapT("Retry")}</button></div>}
      {branch.palika && wardOptions?.length === 0 && <p role="status" className="px-2.5 py-3 text-xs text-tertiary">{mapT("No mapped ward boundaries available for this palika.")}</p>}
    </div>
  )
}
