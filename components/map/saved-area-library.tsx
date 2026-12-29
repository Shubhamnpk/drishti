'use client'

import { useEffect, useRef, useState, type ReactNode, type RefObject, type CSSProperties } from 'react'
import { Check, Download, FolderOpen, MapPin, Pencil, Search, Trash2, X, Waves, Mountain, Signpost, Route, SquareDashed } from 'lucide-react'
import { downloadMeasureAreas, type SavedMeasureArea } from '@/components/map/saved-measures'
import { downloadMapCollection, downloadSavedMapPoint, filterSavedMapPoints, formatMapPoint, type SavedMapPoint } from '@/components/map/saved-points'
import { formatAreaIn, type AreaUnitKey } from '@/lib/area-units'
import { cn } from '@/lib/utils'
import { collectionCategory, matchesCollectionType, type CollectionGeometry, type CollectionType } from './saved-collection-kind'
import { collectionSelection, toggleVisibleSelection, selectionKey } from './collection-selection'

export type SavedAreaSort = 'recent' | 'name' | 'largest'
export type SavedAreaExportFormat = 'geojson' | 'report' | 'image'

type Props = {
  areas: SavedMeasureArea[]
  visibleAreas: SavedMeasureArea[]
  search: string
  searchRef: RefObject<HTMLInputElement | null>
  sort: SavedAreaSort
  selectedId: string | null
  editingId: string | null
  editingName: string
  deletingId: string | null
  error: string
  onClose: () => void
  onSearch: (value: string) => void
  onClearSearch: () => void
  onSort: (value: SavedAreaSort) => void
  onOpen: (area: SavedMeasureArea) => void
  onExportArea: (area: SavedMeasureArea, format: SavedAreaExportFormat) => Promise<void>
  canExportAreaImage: boolean
  onStartRename: (area: SavedMeasureArea) => void
  onRenameChange: (value: string) => void
  onSaveRename: (id: string) => void
  onCancelRename: () => void
  onRequestDelete: (id: string) => void
  renderDeleteConfirmation: (area: SavedMeasureArea) => ReactNode
  formatDistance: (metres: number) => string
  points?: SavedMapPoint[]
  visiblePoints?: SavedMapPoint[]
  selectedPointId?: string | null
  onOpenPoint?: (point: SavedMapPoint) => void
  onRenamePoint?: (id: string, name: string) => void | boolean
  onDeletePoint?: (id: string) => void | boolean
  onBulkDelete?: (areaIds: string[], pointIds: string[]) => boolean
}

const iconButton = 'grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary transition-colors hover:bg-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40'
const actionButton = 'inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-border-light bg-elevated px-2.5 text-[.72rem] font-semibold text-text-secondary transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const collectionVisuals = {
  water: { Icon: Waves, label: 'Water', color: 'bg-sky-500/10 text-sky-600 dark:text-sky-300' },
  hill: { Icon: Mountain, label: 'Hill', color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  junction: { Icon: Signpost, label: 'Junction', color: 'bg-violet-500/10 text-violet-600 dark:text-violet-300' },
  line: { Icon: Route, label: 'Line', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-300' },
  area: { Icon: SquareDashed, label: 'Area', color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
  point: { Icon: MapPin, label: 'Location', color: 'bg-sunken text-text-secondary' },
}
function CollectionItemIcon({ name, geometry }: { name: string; geometry: CollectionGeometry }) {
  const { Icon, label, color } = collectionVisuals[collectionCategory(name, geometry)]
  return <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg', color)} title={label} aria-label={label}><Icon size={19} aria-hidden /></span>
}
function CollectionCategoryBadge({ name, geometry }: { name: string; geometry: CollectionGeometry }) {
  const category = collectionCategory(name, geometry)
  if (category === geometry) return null
  const { label, color } = collectionVisuals[category]
  return <span className={cn('shrink-0 rounded-full px-1.5 py-0.5 text-[.6rem] font-semibold', color)}>{label}</span>
}
type PointExportFormat = 'geojson' | 'image'

/** Point rows share the collection controls without converting or rewriting polygon records. */
function SavedPointRows({ points, selectedPointId, onOpenPoint, onRenamePoint, onDeletePoint, renderExport, renderSelection, selecting }: {
  points: SavedMapPoint[]
  selectedPointId?: string | null
  onOpenPoint?: (point: SavedMapPoint) => void
  onRenamePoint?: (id: string, name: string) => void | boolean
  onDeletePoint?: (id: string) => void | boolean
  renderExport: (point: SavedMapPoint) => ReactNode
  renderSelection: (point: SavedMapPoint) => ReactNode
  selecting: boolean
}) {
  const [editingPointId, setEditingPointId] = useState<string | null>(null)
  const [pointName, setPointName] = useState('')
  const [deletingPointId, setDeletingPointId] = useState<string | null>(null)
  return points.map(point => {
    const current = point.id === selectedPointId
    const context = [point.place, point.district, point.province].filter((part, i, all) => part && all.indexOf(part) === i).join(' · ')
    return (
      <article key={point.id} className="flex items-center justify-between gap-3 border-b border-border-light py-3 last:border-b-0 max-sm:flex-wrap">
        <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:basis-full">
          {renderSelection(point)}<CollectionItemIcon name={point.name} geometry="point" />
          <div className="min-w-0 flex-1">
            {editingPointId === point.id ? (
              <form className="flex min-w-0 items-center gap-1" onSubmit={event => {
                event.preventDefault()
                if (pointName.trim() && onRenamePoint?.(point.id, pointName.trim()) !== false) setEditingPointId(null)
              }}>
                <input autoFocus value={pointName} onChange={event => setPointName(event.target.value)} maxLength={80} aria-label="Location name" className="min-h-8 w-full min-w-0 rounded-md border border-border bg-elevated px-2 text-xs outline-none focus:border-accent" />
                <button type="submit" disabled={!pointName.trim()} aria-label="Save location name" title="Save name" className={cn(iconButton, 'text-accent')}><Check size={15} /></button>
                <button type="button" onClick={() => setEditingPointId(null)} aria-label="Cancel rename" title="Cancel" className={iconButton}><X size={15} /></button>
              </form>
            ) : <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <h3 className="max-w-full truncate text-[.85rem] font-semibold" title={point.name}>{point.name}</h3>
              <span className="shrink-0 rounded-full bg-sunken px-1.5 py-0.5 text-[.6rem] font-semibold text-text-secondary">Point</span><CollectionCategoryBadge name={point.name} geometry="point" />
              {current && <span className="shrink-0 rounded-full bg-accent-light px-1.5 py-0.5 text-[.6rem] font-semibold text-accent">On map</span>}
            </div>}
            <p className="mt-0.5 font-mono text-[.72rem] font-medium tabular-nums text-text-secondary">{formatMapPoint(point)}</p>
            {context && <p className="mt-0.5 truncate text-[.65rem] text-text-tertiary" title={context}>{context}</p>}
            <p className="mt-0.5 text-[.65rem] text-text-tertiary">Saved {new Date(point.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1 max-sm:ml-auto">
          {!selecting && (deletingPointId === point.id ? <>
            <span className="text-[.67rem] font-semibold text-text-secondary">Delete location?</span>
            <button type="button" className={cn(iconButton, 'text-danger')} onClick={() => { if (onDeletePoint?.(point.id) !== false) setDeletingPointId(null) }} aria-label={'Confirm delete ' + point.name} title="Delete"><Trash2 size={16} /></button>
            <button type="button" className={iconButton} onClick={() => setDeletingPointId(null)} aria-label="Cancel delete" title="Cancel"><X size={16} /></button>
          </> : <>
            {onOpenPoint && <button type="button" onClick={() => onOpenPoint(point)} className={actionButton} aria-label={'Open ' + point.name + ' on map'}><MapPin size={13} /> Open</button>}
            {renderExport(point)}
            {onRenamePoint && <button type="button" onClick={() => { setEditingPointId(point.id); setPointName(point.name); setDeletingPointId(null) }} className={iconButton} aria-label={'Rename ' + point.name} title="Rename"><Pencil size={15} /></button>}
            {onDeletePoint && <button type="button" onClick={() => { setDeletingPointId(point.id); setEditingPointId(null) }} className={cn(iconButton, 'hover:text-danger')} aria-label={'Delete ' + point.name} title="Delete location"><Trash2 size={16} /></button>}
          </>)}
        </div>
      </article>
    )
  })
}


export function SavedAreaExportOptions({ area, canExportImage, onSelect, style }: {
  area: SavedMeasureArea
  canExportImage: boolean
  onSelect: (format: SavedAreaExportFormat) => void
  style?: CSSProperties
}) {

  return <div id={'saved-area-export-' + area.id} className="atlas-measure-export-menu" style={style} role="group" aria-label={'Export formats for ' + area.name}>
    <button type="button" onClick={() => onSelect('geojson')}>{area.kind === 'line' ? 'GeoJSON line' : 'GeoJSON polygon'}</button>
    <button type="button" onClick={() => onSelect('report')}>Measurement and elevation (JSON)</button>
    <button type="button" disabled={!canExportImage} title={!canExportImage ? 'PNG export requires MapLibre' : undefined} onClick={() => onSelect('image')}>{area.kind === 'line' ? 'Line map (PNG)' : 'Area map (PNG)'}{!canExportImage ? ' (requires WebGL2)' : ''}</button>
  </div>
}

export function SavedPointExportOptions({ point, onSelect, style }: {
  point: SavedMapPoint; onSelect: (format: PointExportFormat) => void; style?: CSSProperties
}) {
  return <div id={'saved-area-export-point-' + point.id} className="atlas-measure-export-menu" style={style} role="group" aria-label={'Export formats for ' + point.name}>
    <button type="button" onClick={() => onSelect('image')}>Location map (PNG)</button>
    <button type="button" onClick={() => onSelect('geojson')}>GeoJSON point</button>
  </div>
}

/** Collection UI only; the map owns storage, selection, and measurement state. */
export function SavedAreaLibrary({
  areas, visibleAreas, search, searchRef, sort, selectedId, editingId, editingName,
  deletingId, error, onClose, onSearch, onClearSearch, onSort, onOpen,
  onStartRename, onRenameChange, onSaveRename, onCancelRename, onRequestDelete, onExportArea, canExportAreaImage,
  renderDeleteConfirmation, formatDistance, points = [], visiblePoints, selectedPointId, onOpenPoint, onRenamePoint, onDeletePoint, onBulkDelete,
}: Props) {
  const [exportAreaId, setExportAreaId] = useState<string | null>(null)
  const [exportMenuPosition, setExportMenuPosition] = useState<CSSProperties>({})
  const exportMenuTrigger = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (!exportAreaId) return
    const dismiss = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      if (!exportMenuTrigger.current?.contains(target) && !target.closest('[id^="saved-area-export-"]')) setExportAreaId(null)
    }
    const esc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setExportAreaId(null)
      exportMenuTrigger.current?.focus()
    }
    const move = () => setExportAreaId(null)
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', esc, true)
    window.addEventListener('resize', move)
    window.addEventListener('scroll', move, true)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', esc, true)
      window.removeEventListener('resize', move)
      window.removeEventListener('scroll', move, true)
    }
  }, [exportAreaId])
  const [exportingId, setExportingId] = useState<string | null>(null)
  const [exportError, setExportError] = useState('')
  const exportArea = async (area: SavedMeasureArea, format: SavedAreaExportFormat) => {
    if (exportingId || (format === 'image' && !canExportAreaImage)) return
    setExportAreaId(null)
    setExportingId(area.id)
    setExportError('')
    try {
      await onExportArea(area, format)
    } catch {
      setExportError(format === 'image' ? 'Could not create the map image. Check the basemap and try again.' : 'Could not download the saved area. Try again.')
    } finally {
      setExportingId(null)
    }
  }
  const [collectionType, setCollectionType] = useState<CollectionType>('all')
  const toggleExport = (id: string, trigger: HTMLButtonElement) => {
    const rect = trigger.getBoundingClientRect()
    exportMenuTrigger.current = trigger
    setExportMenuPosition({
      position: 'fixed', zIndex: 1310, right: 'auto',
      left: Math.max(8, Math.min(rect.right - 206, window.innerWidth - 214)),
      ...(rect.bottom + 128 <= window.innerHeight ? { top: rect.bottom + 4 } : { top: 'auto', bottom: window.innerHeight - rect.top + 4 }),
    })
    setExportAreaId(current => current === id ? null : id)
    setExportError('')
  }
  const exportPoint = async (point: SavedMapPoint, format: PointExportFormat) => {
    if (exportingId) return
    setExportAreaId(null)
    setExportingId('point:' + point.id)
    setExportError('')
    try {
      if (format === 'geojson') downloadSavedMapPoint(point)
      else {
        const { downloadCoordinateImage } = await import('./coordinate-export')
        await downloadCoordinateImage(point)
      }
    } catch {
      setExportError(format === 'image' ? 'Could not create the location image. Check imagery availability and try again.' : 'Could not download the location.')
    } finally { setExportingId(null) }
  }
  const filteredAreas = visibleAreas.filter(area => matchesCollectionType(area.name, area.kind === 'line' ? 'line' : 'area', collectionType))
  const matchingPoints = (visiblePoints ?? filterSavedMapPoints(points, search, sort)).filter(point => matchesCollectionType(point.name, 'point', collectionType))
  const lineCount = areas.filter(area => area.kind === 'line').length
  const areaCount = areas.length - lineCount
  const total = areas.length + points.length
  const shown = filteredAreas.length + matchingPoints.length
  const [selecting, setSelecting] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const selectAllRef = useRef<HTMLInputElement>(null)
  const visibleKeys = [...filteredAreas.map(area => selectionKey('area', area.id)), ...matchingPoints.map(point => selectionKey('point', point.id))]
  const { selectedAreas, selectedPoints } = collectionSelection(areas, points, selectedKeys)
  const selectedCount = selectedAreas.length + selectedPoints.length
  const visibleSelectedCount = visibleKeys.filter(key => selectedKeys.has(key)).length
  const hiddenCount = selectedCount - visibleSelectedCount
  const allVisibleSelected = visibleKeys.length > 0 && visibleSelectedCount === visibleKeys.length
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = visibleSelectedCount > 0 && !allVisibleSelected
  }, [visibleSelectedCount, allVisibleSelected, selecting])
  const toggleSelection = (key: string) => {
    setConfirmBulkDelete(false)
    setSelectedKeys(old => { const next = new Set(old); if (next.has(key)) next.delete(key); else next.add(key); return next })
  }
  const selectionCheckbox = (key: string, name: string) => selecting ?
    <input type="checkbox" className="size-4 shrink-0 accent-accent" aria-label={'Select ' + name} checked={selectedKeys.has(key)} onChange={() => toggleSelection(key)} /> : null
  const finishSelection = () => {
    setSelecting(false); setSelectedKeys(new Set()); setConfirmBulkDelete(false)
  }
  const confirmDelete = () => {
    if (!selectedCount || !onBulkDelete) return
    if (onBulkDelete(selectedAreas.map(area => area.id), selectedPoints.map(point => point.id))) {
      setSelectedKeys(new Set()); setConfirmBulkDelete(false)
    }
  }
  return (
    <div className="atlas-saved-library-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="atlas-saved-library atlas-map-collection" role="dialog" aria-modal="true" aria-labelledby="atlas-saved-library-title">
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5 pb-3 max-sm:px-3.5">
          <div className="min-w-0">
            <p className="mb-1 text-[.64rem] font-bold tracking-[.09em] uppercase text-text-tertiary">Your map collection</p>
            <h2 id="atlas-saved-library-title" className="m-0 font-[family-name:var(--font-serif)] text-[1.5rem] leading-tight font-medium tracking-[-.035em]">Saved measurements &amp; locations</h2>
            <p className="mt-1 text-xs text-text-secondary" role="status">
              {areaCount === 1 ? '1 area' : areaCount + ' areas'}{lineCount > 0 && ' | ' + lineCount + (lineCount === 1 ? ' line' : ' lines')} · {points.length === 1 ? '1 location' : points.length + ' locations'}
              {(search.trim() || collectionType !== 'all') && ' · ' + shown + ' shown'}
            </p>
          </div>
          <button type="button" className={iconButton} onClick={onClose} aria-label="Close map collection" title="Close"><X size={19} /></button>
        </header>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border-light px-5 pb-3 max-sm:px-3.5">
          <label className="flex min-h-9 min-w-0 flex-1 basis-40 items-center gap-2 rounded-lg border border-border-light bg-elevated px-2.5 text-text-tertiary focus-within:border-accent">
            <Search size={16} aria-hidden="true" className="shrink-0" />
            <input ref={searchRef} autoFocus value={search} onChange={event => onSearch(event.target.value)} className="w-full min-w-0 bg-transparent text-xs text-text outline-none" placeholder="Find an area or location" aria-label="Find an area or location" />
            {search && <button type="button" onClick={onClearSearch} aria-label="Clear search" className="grid size-6 shrink-0 place-items-center rounded text-text-tertiary hover:text-text"><X size={14} /></button>}
          </label>
          <select aria-label="Filter collection type" value={collectionType} onChange={event => setCollectionType(event.target.value as CollectionType)} className="min-h-9 rounded-lg border border-border-light bg-elevated px-2.5 text-xs text-text-secondary outline-none focus:border-accent">
            <option value="all">All types</option><option value="area">Areas</option><option value="line">Lines</option><option value="point">Locations</option>
            <option value="water">Water features</option><option value="hill">Hills</option><option value="junction">Junctions</option>
          </select>
          <select aria-label="Sort map collection" title="Sort map collection" value={sort} onChange={event => onSort(event.target.value as SavedAreaSort)} className="min-h-9 rounded-lg border border-border-light bg-elevated px-2.5 text-xs text-text-secondary outline-none focus:border-accent">
            <option value="recent">Most recent</option>
            <option value="name">Name</option>
            <option value="largest">Largest areas</option>
          </select>
          {total > 0 && <button type="button" className={cn(actionButton, 'min-h-9')} onClick={() => points.length ? downloadMapCollection(areas, points) : downloadMeasureAreas(areas)} aria-label="Export all GeoJSON" title="Export all GeoJSON"><Download size={14} /> <span>Export all</span></button>}
        </div>

        {total > 0 && <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border-light px-5 py-2 max-sm:px-3.5">
          {!selecting ? <button type="button" className={actionButton} onClick={() => { setSelecting(true); setExportAreaId(null) }}>Select items</button> : <>
            <label className="inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold text-text-secondary">
              <input ref={selectAllRef} type="checkbox" checked={allVisibleSelected} disabled={!visibleKeys.length} onChange={() => { setSelectedKeys(old => toggleVisibleSelection(old, visibleKeys)); setConfirmBulkDelete(false) }} className="size-4 accent-accent" aria-label="Select all visible items" /> Select all
            </label>
            <span className="text-xs font-semibold text-text" role="status">{selectedCount} selected{hiddenCount > 0 ? ' (' + hiddenCount + ' hidden by filters)' : ''}</span>
            <button type="button" className={cn(actionButton, 'disabled:opacity-40')} disabled={!selectedCount || Boolean(exportingId)} onClick={() => downloadMapCollection(selectedAreas, selectedPoints, 'drishti-selected-map-collection.geojson')}><Download size={13} /> Export selected</button>
            <button type="button" className={cn(actionButton, 'text-danger disabled:opacity-40')} disabled={!selectedCount || !onBulkDelete} onClick={() => setConfirmBulkDelete(true)}><Trash2 size={13} /> Delete selected</button>
            <button type="button" className={actionButton} onClick={finishSelection}>Cancel</button>
          </>}
        </div>}
        {confirmBulkDelete && selectedCount > 0 && <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-danger/30 bg-danger/5 px-5 py-2 text-xs max-sm:px-3.5" role="group" aria-label="Confirm bulk deletion">
          <span className="flex-1 font-semibold">Delete {selectedCount} selected item{selectedCount === 1 ? '' : 's'} from this device?{hiddenCount > 0 ? ' Includes ' + hiddenCount + ' hidden by filters.' : ''}</span>
          <button type="button" className="rounded-lg bg-danger px-3 py-2 font-semibold text-white" onClick={confirmDelete}>Confirm delete</button>
          <button type="button" className={actionButton} onClick={() => setConfirmBulkDelete(false)}>Keep items</button>
        </div>}
        {(error || exportError) && <div className="atlas-measure-save-status is-error px-5 pt-2 max-sm:px-3.5" role="alert">{error || exportError}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1 max-sm:px-3.5">
          {filteredAreas.length > 0 && matchingPoints.length > 0 && <h3 className="pt-3 text-[.65rem] font-bold uppercase tracking-wider text-text-tertiary">Measurements</h3>}
          {filteredAreas.map(area => {
            const current = area.id === selectedId
            return (
              <article key={area.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light py-3 last:border-b-0 max-sm:flex-wrap">
                <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:basis-full">
                  {selectionCheckbox(selectionKey('area', area.id), area.name)}<CollectionItemIcon name={area.name} geometry={area.kind === 'line' ? 'line' : 'area'} />
                  <div className="min-w-0 flex-1">
                    {editingId === area.id ? (
                      <form className="flex min-w-0 items-center gap-1" onSubmit={event => { event.preventDefault(); onSaveRename(area.id) }}>
                        <input autoFocus value={editingName} onChange={event => onRenameChange(event.target.value)} maxLength={80} aria-label="Area name" className="min-h-8 w-full min-w-0 rounded-md border border-border bg-elevated px-2 text-xs outline-none focus:border-accent" />
                        <button type="submit" disabled={!editingName.trim()} aria-label="Save name" title="Save name" className={cn(iconButton, 'text-accent')}><Check size={15} /></button>
                        <button type="button" onClick={onCancelRename} aria-label="Cancel rename" title="Cancel" className={iconButton}><X size={15} /></button>
                      </form>
                    ) : (
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <h3 className="max-w-full truncate text-[.85rem] font-semibold" title={area.name}>{area.name}</h3><span className="shrink-0 rounded-full bg-sunken px-1.5 py-0.5 text-[.6rem] font-semibold text-text-secondary">{area.kind === 'line' ? 'Line' : 'Area'}</span><CollectionCategoryBadge name={area.name} geometry={area.kind === 'line' ? 'line' : 'area'} />
                        {current && <span className="shrink-0 rounded-full bg-accent-light px-1.5 py-0.5 text-[.6rem] font-semibold text-accent">On map</span>}
                      </div>
                    )}
                    <p className="mt-0.5 text-[.72rem] font-medium tabular-nums text-text-secondary">
                      {area.kind === 'line' ? formatDistance(area.perimeterM) + ' distance' : <> {formatAreaIn(area.unit as AreaUnitKey, area.areaM2)} <span aria-hidden="true" className="px-0.5 text-text-tertiary">·</span> {formatDistance(area.perimeterM)} boundary </> }
                    </p>
                    <p className="mt-0.5 text-[.65rem] text-text-tertiary">Saved {new Date(area.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1 max-sm:ml-auto">
                  {!selecting && (deletingId === area.id ? renderDeleteConfirmation(area) : (
                    <>
                      <button type="button" onClick={() => onOpen(area)} className={actionButton} aria-label={'Open ' + area.name + ' on map'}><MapPin size={13} /> Open</button>
                      <button type="button" disabled={Boolean(exportingId)} onClick={event => {
                        toggleExport(area.id, event.currentTarget)
                      }} className={iconButton} aria-label={'Export ' + area.name} title="Export area" aria-expanded={exportAreaId === area.id} aria-controls={exportAreaId === area.id ? 'saved-area-export-' + area.id : undefined}><Download size={16} /></button>
                      <button type="button" onClick={() => onStartRename(area)} className={iconButton} aria-label={'Rename ' + area.name} title="Rename"><Pencil size={15} /></button>
                      <button type="button" onClick={() => onRequestDelete(area.id)} className={cn(iconButton, 'hover:text-danger')} aria-label={'Delete ' + area.name} title="Delete area"><Trash2 size={15} /></button>
                    </>
                  ))}
                </div>
                {exportAreaId === area.id && deletingId !== area.id && (
                  <SavedAreaExportOptions area={area} canExportImage={canExportAreaImage} style={exportMenuPosition} onSelect={format => void exportArea(area, format)} />
                )}
                {exportingId === area.id && <p className="basis-full text-xs text-text-secondary" role="status">Preparing download...</p>}
              </article>
            )
          })}
          {matchingPoints.length > 0 && filteredAreas.length > 0 && <h3 className="pt-3 text-[.65rem] font-bold uppercase tracking-wider text-text-tertiary">Saved locations</h3>}
          <SavedPointRows selecting={selecting} renderSelection={point => selectionCheckbox(selectionKey('point', point.id), point.name)} points={matchingPoints} selectedPointId={selectedPointId} onOpenPoint={onOpenPoint} onRenamePoint={onRenamePoint} onDeletePoint={onDeletePoint} renderExport={point => <>
            <button type="button" disabled={Boolean(exportingId)} onClick={event => toggleExport('point:' + point.id, event.currentTarget)} className={iconButton} aria-label={'Export ' + point.name} title="Export location" aria-expanded={exportAreaId === 'point:' + point.id} aria-controls={exportAreaId === 'point:' + point.id ? 'saved-area-export-point-' + point.id : undefined}><Download size={16} /></button>
            {exportAreaId === 'point:' + point.id && <SavedPointExportOptions point={point} style={exportMenuPosition} onSelect={format => void exportPoint(point, format)} />}
            {exportingId === 'point:' + point.id && <span className="text-xs text-text-secondary" role="status">Preparing download...</span>}
          </>} />
          {total === 0 && <div className="grid min-h-48 content-center justify-items-center gap-2 px-4 text-center"><FolderOpen size={27} className="text-text-tertiary" /><strong className="text-sm" >Nothing saved yet</strong><p className="max-w-64 text-xs leading-relaxed text-text-secondary">Measure a line or enclosed area, or select a point, then choose Save to keep it here.</p></div>}
          {total > 0 && shown === 0 && <div className="grid min-h-40 content-center justify-items-center gap-2 text-center"><Search size={24} className="text-text-tertiary" /><strong className="text-sm">No matching areas or locations</strong><button type="button" className={actionButton} onClick={() => { onClearSearch(); setCollectionType('all') }}>Clear filters</button></div>}
        </div>
        <footer className="shrink-0 border-t border-border-light px-5 py-3 text-[.68rem] leading-relaxed text-text-secondary max-sm:px-3.5">Saved on this device. Export GeoJSON, a measurement and elevation report, or a map image from an individual measurement.</footer>
      </section>
    </div>
  )
}
