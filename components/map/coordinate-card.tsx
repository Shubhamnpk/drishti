'use client'

import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'
import { formatLocaleNumber } from '@/lib/i18n'
import { useMapLanguage } from '@/components/map/map-language'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, Compass, Copy, FolderOpen, Link2, MapPin, Mountain, X } from 'lucide-react'
import { formatMapPoint, type MapPointDetails } from '@/components/map/saved-points'
import { cn } from '@/lib/utils'
import { drawCoordinatePreview, PREVIEW_WIDTH, PREVIEW_HEIGHT } from '@/components/map/coordinate-preview'

type Props = {
  point: MapPointDetails
  name: string
  onNameChange: (name: string) => void
  onSave: () => void
  onShare: () => void
  onClose: () => void
  onOpenCollection?: () => void
  saved?: boolean
  status?: string
  error?: string
  loading?: boolean
}

const iconButton = 'grid size-9 flex-none place-items-center rounded-lg text-text-secondary hover:bg-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-accent'
const actionButton = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border-light px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-accent transition-colors hover:border-accent hover:text-accent'

function CoordinatePreview({ lat, lng }: { lat: number; lng: number }) {
  const { mapT } = useMapLanguage()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const controller = new AbortController()
    let mounted = true
    const timeout = window.setTimeout(() => {
      controller.abort()
      if (mounted) setState('unavailable')
    }, 8000)
    void drawCoordinatePreview(canvas, lat, lng, controller.signal).then(() => {
      if (mounted && !controller.signal.aborted) setState('ready')
    }).catch(() => {
      if (mounted) setState('unavailable')
    }).finally(() => window.clearTimeout(timeout))
    return () => {
      mounted = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [lat, lng])

  return (
    <figure aria-label={mapT("Satellite preview of the selected location")} className="m-0 mb-2">
      <div className="relative aspect-[300/134] overflow-hidden rounded-lg border border-border-light bg-sunken">
        <canvas ref={canvasRef} width={PREVIEW_WIDTH} height={PREVIEW_HEIGHT} role="img" aria-label={mapT("Satellite imagery surrounding the selected coordinate")} aria-hidden={state !== 'ready'} className={cn('block h-full w-full', state !== 'ready' && 'invisible')} />
        {state === 'ready' ? (
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent shadow-[0_1px_5px_#000a] after:absolute after:inset-1 after:rounded-full after:bg-white" />
        ) : (
          <div aria-live="polite" className="absolute inset-0 grid place-items-center text-center text-xs text-text-secondary">{state === 'loading' ? mapT("Loading satellite preview…") : mapT("Satellite preview unavailable")}</div>
        )}
      </div>
      <figcaption className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-type-caption leading-tight text-text-tertiary">
        <span>{mapT("Satellite view · selected point")}</span><span>Imagery © Esri, Maxar</span>
      </figcaption>
    </figure>
  )
}

export function CoordinateCard({ point, name, onNameChange, onSave, onShare, onClose, onOpenCollection, saved, status, error, loading }: Props) {
  const { mapT, mapDisplay, locale } = useMapLanguage()
  const [copyStatus, setCopyStatus] = useState('')
  const [naming, setNaming] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const bookmarkRef = useRef<HTMLButtonElement>(null)
  const { lat, lng, place, district, province, elevationM } = point
  const placeText = locale === 'ne' && place && district ? palikaNameNe(district, place) ?? place : place
  const districtText = locale === 'ne' && district ? districtNameNe(district) ?? district : district
  const provinceText = locale === 'ne' && province ? provinceNameNe(province) ?? province : province
  const location = [placeText, districtText, provinceText].filter((part, i, all) => part && all.indexOf(part) === i).join(' · ')
  useEffect(() => { setCopyStatus(''); setNaming(false) }, [lat, lng])
  // Keep the form open on a storage error; only the parent's successful saved
  // state dismisses it. Reopening the bookmark preserves the draft name.
  useEffect(() => {
    if (saved) setNaming(false)
    else if (naming) nameInputRef.current?.focus()
  }, [saved, naming])
  const dismissNaming = () => {
    setNaming(false)
    bookmarkRef.current?.focus()
  }
  const copyCoordinates = async () => {
    try {
      await navigator.clipboard.writeText(formatMapPoint(point))
      setCopyStatus('Coordinates copied')
    } catch {
      setCopyStatus('Could not copy automatically. Select the coordinates to copy them.')
    }
  }
  return (
    <aside aria-labelledby="atlas-coordinate-card-title" className="atlas-coordinate-card fixed top-16 right-3.5 z-[670] max-h-[calc(100dvh-6rem)] w-[310px] max-w-[calc(100vw-28px)] overflow-y-auto rounded-[14px] border border-border-light bg-elevated p-3 text-text shadow-[var(--shadow-lg)] max-sm:top-[107px] max-sm:left-2 max-sm:right-2 max-sm:w-auto max-sm:max-w-none max-sm:max-h-[min(52dvh,calc(100dvh-130px))]">
      <header className="mb-3">
        <div className="flex items-start gap-1.5">
          <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-xl bg-accent-light text-accent"><MapPin size={18} /></span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="m-0 truncate text-type-caption font-bold uppercase tracking-[.08em] text-text-tertiary">{mapT("Selected location")}</p>
            <h2 id="atlas-coordinate-card-title" className="m-0 truncate text-type-copy font-bold leading-tight" title={location || mapT('Pinned coordinates')}>{placeText || districtText || provinceText || mapT('Pinned coordinates')}</h2>
          </div>
          <div className="flex flex-none items-center" role="group" aria-label={mapT("Location actions")}>
            <button type="button" className={iconButton} onClick={onShare} title={mapT("Share link")} aria-label={mapT("Share link")}><Link2 size={17} /></button>
            <button ref={bookmarkRef} type="button" className={cn(iconButton, (naming || saved) && 'bg-accent-light text-accent')} onClick={() => { if (naming) dismissNaming(); else setNaming(true) }} disabled={saved} title={saved ? mapT("Saved location") : mapT("Save location")} aria-label={saved ? mapT("Saved location") : mapT("Save location")} aria-expanded={!saved && naming} aria-controls={!saved && naming ? 'atlas-coordinate-save-form' : undefined}>{saved ? <Check size={17} /> : <Bookmark size={17} />}</button>
            <button type="button" className={iconButton} onClick={onClose} title={mapT("Close location")} aria-label={mapT("Close location")}><X size={18} /></button>
          </div>
        </div>
        {location && <p className="m-0 mt-1.5 break-words text-type-caption leading-snug text-text-secondary">{location}</p>}
      </header>
      <CoordinatePreview key={lat + ', ' + lng} lat={lat} lng={lng} />
      <div className="relative overflow-hidden rounded-xl border border-border-light bg-sunken p-3">
        <Compass aria-hidden="true" size={80} className="pointer-events-none absolute -right-3 -bottom-6 opacity-[.07]" strokeWidth={1} />
        <dl className="relative m-0 grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <dt className="text-type-caption font-semibold uppercase tracking-wider text-text-tertiary">{mapT("Latitude")}</dt>
            <dd className="m-0 select-text font-mono text-sm font-bold tabular-nums">{Math.abs(lat).toFixed(6)}°{lat < 0 ? ' S' : ' N'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-type-caption font-semibold uppercase tracking-wider text-text-tertiary">{mapT("Longitude")}</dt>
            <dd className="m-0 select-text font-mono text-sm font-bold tabular-nums">{Math.abs(lng).toFixed(6)}°{lng < 0 ? ' W' : ' E'}</dd>
          </div>
        </dl>
        <button type="button" onClick={() => void copyCoordinates()} className="relative mt-2 inline-flex items-center gap-1.5 rounded text-type-caption font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"><Copy size={12} /> {mapT("Copy coordinates")}</button>
      </div>
      <div className="mt-2 flex min-h-8 items-center gap-2 rounded-lg px-1 text-type-label text-text-secondary" aria-live="polite">
        <Mountain size={15} aria-hidden="true" className="flex-none text-text-tertiary" />
        {elevationM != null ? <span>{mapT("Elevation")} <strong className="font-semibold text-text">{locale === 'ne' ? formatLocaleNumber(Math.round(elevationM), locale) : Math.round(elevationM).toLocaleString()} m</strong> {mapT("above sea level")}</span>
          : loading ? <span>{mapT("Looking up location details…")}</span> : <span>{mapT("Elevation unavailable")}</span>}
      </div>
      {naming && !saved && (
        <form id="atlas-coordinate-save-form" className="mt-2 grid gap-2 border-t border-border-light pt-3" onSubmit={event => { event.preventDefault(); onSave() }} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismissNaming() } }}>
          <label className="grid gap-1 text-type-caption font-semibold text-text-secondary">
            {mapT("Name in your collection")}
            <input ref={nameInputRef} value={name} onChange={event => onNameChange(event.target.value)} placeholder={placeText || mapT('My pinned location')} maxLength={80} className="min-h-9 w-full rounded-lg border border-border-light bg-sunken px-2.5 text-xs text-text outline-none focus:border-accent" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="submit" className={cn(actionButton, 'bg-accent text-white hover:border-accent hover:text-white')}><Bookmark size={14} /> {mapT("Save location")}</button>
            <button type="button" className={actionButton} onClick={dismissNaming}>{mapT("Cancel")}</button>
          </div>
        </form>
      )}
      <div className="mt-2 grid gap-1">
        {onOpenCollection && <button type="button" onClick={onOpenCollection} className="justify-self-center inline-flex items-center gap-1.5 rounded px-1 py-1 text-type-label font-semibold text-text-secondary hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"><FolderOpen size={14} /> {mapT("Your map collection")}</button>}
        {error && <p role="alert" className="m-0 text-type-label text-danger">{mapDisplay(error)}</p>}
        {(status || copyStatus) && <p role="status" className="m-0 text-type-label text-text-secondary">{mapDisplay(status || copyStatus)}</p>}
      </div>
    </aside>
  )
}
