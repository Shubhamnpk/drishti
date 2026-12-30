'use client'

import { localizeDigits, normalizeNepaliDigits } from '@/lib/i18n'
import { districtNameNe } from '@/lib/place-names-ne'
import { mapLabel, useMapLanguage } from '@/components/map/map-language'
import { useState } from 'react'
import { Search, ChevronDown, X, Check } from 'lucide-react'
import { highwayMetadata, matchesHighway } from '@/lib/highway-register'
import { dataGradient, dataSwatchColor, type DataFolder, type DataMetric } from './data-maps'

export type DataHighwayOption = {
  ref: string
  name: string | null
  reportTitle?: string
  mappedName?: string | null
  active: number
  events: number
}

export type DataProtectedOption = {
  name: string
  type: string
  districts: string[]
  /** boundary | park-and-buffer | historical | location (location = no polygon in the data yet) */
  coverage: string
}

type Props = {
  folders: DataFolder[]
  dataMetric: DataMetric | null
  dataMetricId: string | null
  activeVariantId: string | null
  dataRange?: { lo: number; hi: number } | null
  dataQuery: string
  onQueryChange: (value: string) => void
  folderOpen: Record<string, boolean>
  onToggleFolder: (id: string) => void
  yearForFolder: (folderId: string) => string
  onSetYear: (folderId: string, year: string) => void
  onPickMetric: (id: string) => void
  onPickVariant: (metricId: string, variantId: string) => void
  onClear: () => void
  highways?: DataHighwayOption[]
  highwaysLoading?: boolean
  selectedHighwayRef?: string | null
  onPickHighway?: (highway: DataHighwayOption) => void
  protectedAreas?: DataProtectedOption[]
  protectedLoading?: boolean
  parksOn?: boolean
  selectedParkName?: string | null
  onToggleParks?: () => void
  onPickProtected?: (area: DataProtectedOption) => void
}

export function DataCatalogPanel({
  folders: allFolders,
  dataMetric,
  dataMetricId,
  activeVariantId,
  dataRange,
  dataQuery,
  onQueryChange,
  folderOpen,
  onToggleFolder,
  yearForFolder,
  onSetYear,
  onPickMetric,
  onPickVariant,
  onClear,
  highways = [],
  highwaysLoading = false,
  selectedHighwayRef = null,
  onPickHighway,
  protectedAreas = [],
  protectedLoading = false,
  parksOn = false,
  selectedParkName = null,
  onToggleParks,
  onPickProtected,
}: Props) {
  const { mapT, mapDisplay, locale, t } = useMapLanguage()
  const displayCount = (n: number) => localizeDigits(n, locale)
  const [sourcesOpen, setSourcesOpen] = useState<Record<string, boolean>>({})
  const activeFolder = dataMetric ? allFolders.find(folder => folder.metrics.includes(dataMetric)) ?? null : null
  const activeVariant = dataMetric?.variants?.find(v => v.id === activeVariantId)
    ?? dataMetric?.variants?.find(v => v.id === dataMetric.defaultVariant)
    ?? dataMetric?.variants?.[0]
  const activeYears = activeVariant?.years ?? dataMetric?.years ?? activeFolder?.years ?? []
  const activeFolderYear = activeFolder ? yearForFolder(activeFolder.id) : ''
  const activeYear = activeYears.includes(activeFolderYear) ? activeFolderYear : (activeYears.at(-1) ?? activeFolderYear)
  const yearLabel = (folder: DataFolder, year: string) => (folder.fy ? `${locale === 'ne' ? 'आ.व.' : 'FY'} ${localizeDigits(year, locale)}` : localizeDigits(year, locale))
  const activeFormat = activeVariant?.format ?? dataMetric?.format
  const activeUnit = activeVariant?.unit ?? dataMetric?.unit ?? ''
  const activeLevel = mapT(dataMetric?.level === 'province' ? '7 provinces' : '77 districts')
  const polarityHint = dataMetric?.polarity === 'good'
    ? mapT('higher is better')
    : dataMetric?.polarity === 'bad'
      ? mapT('lower is better')
      : ''
  const query = normalizeNepaliDigits(dataQuery).normalize('NFC').trim().toLowerCase()
  const visibleHighways = highways.filter(highway =>
    !query || matchesHighway(query, highway.ref, highway.reportTitle, highway.mappedName ?? highway.name) || (!highwayMetadata(query) && `${highway.ref} ${highway.name ?? ''}`.toLowerCase().replace(/[–—-]/g, ' ').includes(query.replace(/[–—-]/g, ' '))),
  )
  const visibleProtected = protectedAreas.filter(area =>
    !query || `${area.name} ${area.type} ${mapLabel(area.type, 'ne')} ${area.districts.join(' ')} ${area.districts.map(d => districtNameNe(d) ?? '').join(' ')}`.normalize('NFC').toLowerCase().includes(query),
  )
  const totalDatasets = allFolders.reduce((n, folder) => n + folder.metrics.length, 0)

  return (
    <div className="grid gap-[.65rem]">
      {dataMetric && activeFolder && (
        <div className="atlas-data-now">
          <div className="flex items-center gap-[.4rem]">
            <span className="inline-flex items-center gap-[5px] flex-1 min-w-0 text-type-micro font-extrabold tracking-[.07em] uppercase text-text">
              <span className="w-[6px] h-[6px] rounded-[50%] bg-accent shrink-0" aria-hidden />
              {mapT("Shading now")}
            </span>
            <button type="button" onClick={onClear} className="atlas-data-clear" aria-label={`Clear ${dataMetric.label} map`} title={`Clear ${dataMetric.label} map`}>
              <X size={11} aria-hidden /> {mapT("Clear")}
            </button>
          </div>
          <strong className="text-type-support font-extrabold leading-[1.3] text-text">
            {mapDisplay(dataMetric.label)}{activeVariant ? ' · ' + mapDisplay(activeVariant.label) : ''}
          </strong>
          <p className="m-0 text-type-caption leading-[1.5] text-text-secondary">
            {mapDisplay(activeFolder.title)} · {yearLabel(activeFolder, activeYear)} · {activeLevel}
            <br />
            {mapT("Unit:")} {mapDisplay(activeUnit)}
          </p>
          {dataMetric.variants?.length ? (
            <div className="flex items-center gap-[4px] flex-wrap" role="group" aria-label={`${dataMetric.label} variants`}>
              {dataMetric.variants.map(v => {
                const active = activeVariant?.id === v.id
                return (
                  <button key={v.id} type="button" onClick={() => onPickVariant(dataMetric.id, v.id)}
                    className={`atlas-data-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    title={v.unit ? `${mapDisplay(v.label)} (${mapDisplay(v.unit)})` : mapDisplay(v.label)}>
                    {mapDisplay(v.label)}
                  </button>
                )
              })}
            </div>
          ) : null}
          <div className="grid gap-[4px]" title={polarityHint ? `Scale: ${polarityHint}` : mapT("Map colour scale")}>
            <div className="w-full h-[7px] rounded-[99px]" style={{ background: dataGradient(dataMetric) }} aria-hidden />
            <div className="atlas-data-scale-row">
              <span>{dataRange && activeFormat ? activeFormat(dataRange.lo) : mapT("Auto scale")}</span>
              {polarityHint && <span className="font-semibold text-center">{polarityHint}</span>}
              <span>{dataRange && activeFormat ? activeFormat(dataRange.hi) : ''}</span>
            </div>
          </div>
        </div>
      )}

      <div className="relative flex items-center">
        <Search size={14} className="absolute left-[10px] pointer-events-none text-text-secondary" aria-hidden />
        <input value={dataQuery}
          onChange={e => onQueryChange(e.target.value)}
          placeholder={mapT("Search datasets, highways or parks: literacy, NH03, Chitwan")}
          aria-label={mapT("Search datasets, highways or protected areas")}
          autoComplete="off"
          spellCheck={false}
          onKeyDown={e => {
            if (e.key === 'Escape' && dataQuery) {
              e.stopPropagation()
              onQueryChange('')
            }
          }}
          className="atlas-data-search" />
        {dataQuery && (
          <button type="button" onClick={() => onQueryChange('')} aria-label={mapT("Clear search")} title={mapT("Clear search (Esc)")}
            className="atlas-data-search-clear">
            <X size={13} aria-hidden />
          </button>
        )}
      </div>

      <div className="grid gap-[2px]">
        {(() => {
          const lists = allFolders.map(folder => ({
            folder,
            metrics: query
              ? folder.metrics.filter(m => normalizeNepaliDigits(`${m.label} ${m.unit} ${m.keywords ?? ''} ${m.variants?.map(v => v.label).join(' ') ?? ''} ${folder.title} ${folder.years.join(' ')} ${mapLabel(m.label, 'ne')} ${mapLabel(m.unit, 'ne')} ${mapLabel(folder.title, 'ne')} ${m.variants?.map(v => mapLabel(v.label, 'ne')).join(' ') ?? ''}`).normalize('NFC').toLowerCase().includes(query))
              : folder.metrics,
          })).filter(x => x.metrics.length > 0)
          // The active category jumps to the top of the list so the current
          // shade is the first thing seen when the drawer opens again.
          const folders = activeFolder
            ? [...lists].sort((a, b) => (a.folder.id === activeFolder.id ? -1 : b.folder.id === activeFolder.id ? 1 : 0))
            : lists

          if (!folders.length && !visibleHighways.length && !highwaysLoading && !visibleProtected.length && !protectedLoading) return (
            <div className="atlas-data-empty">
              <p>{mapT("No dataset, highway or protected area matches “")}{dataQuery.trim()}{mapT("”. Try a broader word such as literacy, income, paddy, NH03 or Chitwan.")}</p>
              <button type="button" className="atlas-data-chip" onClick={() => onQueryChange('')}>{mapT("Clear search")}</button>
            </div>
          )

          const total = folders.reduce((n, x) => n + x.metrics.length, 0)
          const highwaysBlock = (highways.length > 0 || highwaysLoading) && (
            <div className="atlas-data-group">
              <button type="button"
                onClick={query ? undefined : () => onToggleFolder('highways')}
                className={`atlas-data-folder${query ? ' is-static' : ''}${selectedHighwayRef ? ' is-active' : ''}`}
                aria-expanded={query ? true : (folderOpen.highways ?? false)}
                aria-controls="atlas-data-folder-highways"
                tabIndex={query ? -1 : undefined}>
                <ChevronDown size={14} className={`atlas-data-chevron${query || folderOpen.highways ? ' is-open' : ''}`} aria-hidden />
                <span className="atlas-data-folder-title">{mapT("Highways")}</span>
                <span className="atlas-data-count">{highwaysLoading && highways.length === 0 ? '…' : visibleHighways.length}</span>
              </button>
              {(query || folderOpen.highways) && (
                <div className="atlas-data-folder-body" id="atlas-data-folder-highways">
                  <p className="atlas-data-folder-sub">{mapT("Select a route to highlight it on the map. Live blockage counts come from BIPAD.")}</p>
                  {highwaysLoading && highways.length === 0 ? (
                    <p className="atlas-data-folder-sub">{mapT("Loading the road register…")}</p>
                  ) : visibleHighways.length ? (
                    <div className="atlas-data-metrics">
                      {visibleHighways.map(highway => {
                        const active = selectedHighwayRef === highway.ref
                        return (
                          <button key={highway.ref} type="button" onClick={() => onPickHighway?.(highway)}
                            className={`atlas-data-metric${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            title={active ? `Selected ${highway.ref}` : `Highlight ${highway.name ?? highway.ref}`}>
                            <span className={`atlas-data-key is-${highway.active > 0 ? 'bad' : 'neutral'}`} aria-hidden>
                              {active && <Check size={10} strokeWidth={3.5} />}
                            </span>
                            <span className="atlas-data-metric-copy">
                              <span className="atlas-data-metric-label">{highway.name ?? `Highway ${highway.ref}`}</span>
                              <span className="atlas-data-metric-hint">{highway.ref} · {displayCount(highway.events)} {mapT("recent log entries")}</span>
                            </span>
                            <span className="atlas-data-metric-side">
                              <span className="atlas-data-badge">{mapT("Route")}</span>
                              <span className="atlas-data-metric-unit">{highway.active > 0 ? `${displayCount(highway.active)} ${locale === 'ne' ? mapT('Live') : 'live'}` : highway.events > 0 ? mapT("No active report") : highwaysLoading ? mapT("Loading reports") : mapT("No reports")}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="atlas-data-folder-sub">{mapT("No highway matches “")}{dataQuery.trim()}”.</p>
                  )}
                </div>
              )}
            </div>
          )
          const protectedBlock = (protectedAreas.length > 0 || protectedLoading) && (
            <div className="atlas-data-group">
              <button type="button"
                onClick={query ? undefined : () => onToggleFolder('protected')}
                className={`atlas-data-folder${query ? ' is-static' : ''}${selectedParkName ? ' is-active' : ''}`}
                aria-expanded={query ? true : (folderOpen.protected ?? false)}
                aria-controls="atlas-data-folder-protected"
                tabIndex={query ? -1 : undefined}>
                <ChevronDown size={14} className={`atlas-data-chevron${query || folderOpen.protected ? ' is-open' : ''}`} aria-hidden />
                <span className="atlas-data-folder-title">{mapT("Protected areas")}</span>
                <span className="atlas-data-count">{protectedLoading && protectedAreas.length === 0 ? '…' : visibleProtected.length}</span>
              </button>
              {(query || folderOpen.protected) && (
                <div className="atlas-data-folder-body" id="atlas-data-folder-protected">
                  <p className="atlas-data-folder-sub">{mapT("National parks, conservation areas, a wildlife reserve and a hunting reserve. Turn the layer on to draw them, or select an area to see its details.")}</p>
                  <div className="atlas-data-metrics" style={{ marginBottom: '.4rem' }}>
                    <button type="button" onClick={() => onToggleParks?.()}
                      className={`atlas-data-metric${parksOn ? ' is-active' : ''}`}
                      aria-pressed={parksOn}
                      title={parksOn ? mapT("Hide protected areas on the map") : mapT("Show protected areas on the map")}>
                      <span className={`atlas-data-key is-${parksOn ? 'good' : 'neutral'}`} aria-hidden>
                        {parksOn && <Check size={10} strokeWidth={3.5} />}
                      </span>
                      <span className="atlas-data-metric-copy">
                        <span className="atlas-data-metric-label">{mapT("Show layer on map")}</span>
                        <span className="atlas-data-metric-hint">{displayCount(protectedAreas.length)} {mapT("protected areas in Nepal")}</span>
                      </span>
                      <span className="atlas-data-metric-side">
                        <span className="atlas-data-badge">{mapT("Layer")}</span>
                        <span className="atlas-data-metric-unit">{parksOn ? mapT("On") : mapT("Off")}</span>
                      </span>
                    </button>
                  </div>
                  {protectedLoading && protectedAreas.length === 0 ? (
                    <p className="atlas-data-folder-sub">{mapT("Loading protected areas…")}</p>
                  ) : visibleProtected.length ? (
                    <div className="atlas-data-metrics">
                      {visibleProtected.map(area => {
                        const active = selectedParkName === area.name
                        return (
                          <button key={area.name} type="button" onClick={() => onPickProtected?.(area)}
                            className={`atlas-data-metric${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            title={active ? `${area.name} is open on the map` : `See ${area.name} on the map`}>
                            <span className="atlas-data-key is-good" aria-hidden>
                              {active && <Check size={10} strokeWidth={3.5} />}
                            </span>
                            <span className="atlas-data-metric-copy">
                              <span className="atlas-data-metric-label">{area.name}</span>
                              <span className="atlas-data-metric-hint">{mapDisplay(area.type)} · {area.districts.map(d => locale === 'ne' ? districtNameNe(d) ?? d : d).join(', ')}</span>
                            </span>
                            <span className="atlas-data-metric-side">
                              {area.coverage === 'location' && <span className="atlas-data-badge">{mapT("Location")}</span>}
                              {area.coverage === 'historical' && <span className="atlas-data-badge">{mapT("Historical")}</span>}
                              {area.coverage === 'park-and-buffer' && <span className="atlas-data-badge">{mapT("+ Buffer")}</span>}
                              <span className="atlas-data-metric-unit">{area.type === 'National Park' ? mapT("Park") : area.type === 'Conservation Area' ? mapT("Conservation") : area.type.split(' ')[0]}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="atlas-data-folder-sub">{mapT("No protected area matches “")}{dataQuery.trim()}”.</p>
                  )}
                </div>
              )}
            </div>
          )
          const highwaysFirst = Boolean(selectedHighwayRef && !activeFolder)
          const protectedFirst = Boolean(selectedParkName && !activeFolder && !selectedHighwayRef)
          return (<>
            {query && (
              <div className="flex items-center gap-[.5rem] [padding:.1rem_.2rem]">
                <p className="m-0 flex-1 text-type-caption font-bold text-text-secondary" aria-live="polite">
                  {t({ en: '{count} {noun} found', ne: '{count} नतिजा भेटियो' }, { count: displayCount(total + visibleHighways.length + visibleProtected.length), noun: total + visibleHighways.length + visibleProtected.length === 1 ? 'result' : 'results' })}
                </p>
                <button type="button" className="atlas-data-clear" onClick={() => onQueryChange('')} aria-label={mapT("Clear search")}>{mapT("Clear")}</button>
              </div>
            )}
            {highwaysFirst && highwaysBlock}
            {protectedFirst && protectedBlock}
            {folders.map(({ folder, metrics }) => {
              const hasActiveMetric = Boolean(dataMetric && folder.metrics.includes(dataMetric))
              const open = query ? true : (folderOpen[folder.id] ?? false)
              const years = hasActiveMetric ? activeYears : folder.years
              const shownYear = hasActiveMetric ? activeYear : yearForFolder(folder.id)
              const bodyId = `atlas-data-folder-${folder.id}`
              const sources = folder.sources ?? (folder.sourceHref ? [{ href: folder.sourceHref, label: folder.sourceLabel ?? 'Open source ↗' }] : [])
              const showSources = sourcesOpen[folder.id] ?? false
              return (
                <div key={folder.id} className="atlas-data-group">
                  <button type="button"
                    onClick={query ? undefined : () => onToggleFolder(folder.id)}
                    className={`atlas-data-folder${query ? ' is-static' : ''}${hasActiveMetric ? ' is-active' : ''}`}
                    aria-expanded={open}
                    aria-controls={bodyId}
                    tabIndex={query ? -1 : undefined}>
                    <ChevronDown size={14} className={`atlas-data-chevron${open ? ' is-open' : ''}`} aria-hidden />
                    <span className="atlas-data-folder-title">{mapDisplay(folder.title)}</span>
                    <span className="atlas-data-count">{displayCount(metrics.length)}</span>
                  </button>
                  {open && (
                    <div className="atlas-data-folder-body" id={bodyId}>
                      <p className="atlas-data-folder-sub">{mapDisplay(folder.sub)}</p>
                      {years.length > 1 && (
                        <div className="flex items-center gap-[4px] flex-wrap [margin:0_.35rem_0_1.55rem]">
                          <span className="text-type-micro font-extrabold tracking-[.06em] uppercase text-text-secondary mr-[2px]">{mapT("Year")}</span>
                          {years.length > 3 ? (
                            <select
                              aria-label={`${folder.title} data year`}
                              value={shownYear}
                              onChange={event => onSetYear(folder.id, event.target.value)}
                              className="min-h-8 cursor-pointer rounded-lg border border-border bg-bg-elevated px-2 py-1 text-xs font-semibold text-text focus-visible:outline-2 focus-visible:outline-accent"
                            >
                              {years.map(year => <option key={year} value={year}>{yearLabel(folder, year)}</option>)}
                            </select>
                          ) : years.map(y => {
                            const active = shownYear === y
                            return (
                              <button key={y} type="button" onClick={() => onSetYear(folder.id, y)}
                                className={`atlas-data-chip${active ? ' is-active' : ''}`}
                                aria-pressed={active}
                                title={`Show ${folder.title} data for ${yearLabel(folder, y)}`}>
                                {yearLabel(folder, y)}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {sources.length > 0 && (
                        <div className="flex flex-wrap items-center [gap:.25rem_.65rem] [margin:0_.35rem_0_1.55rem]">
                          <button type="button"
                            className="atlas-data-sources-toggle"
                            aria-expanded={showSources}
                            onClick={() => setSourcesOpen(cur => ({ ...cur, [folder.id]: !cur[folder.id] }))}>
                            {showSources ? mapT("Hide sources") : `${mapT('Sources')} (${displayCount(sources.length)})`}
                            <ChevronDown size={12} className={`atlas-data-chevron${showSources ? ' is-open' : ''}`} aria-hidden />
                          </button>
                          {showSources && sources.map(s => (
                            <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="atlas-data-link">
                              {s.label}
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="atlas-data-metrics">
                        {metrics.map(m => {
                          const active = dataMetricId === m.id
                          return (
                            <button key={m.id} type="button" onClick={() => onPickMetric(m.id)}
                              className={`atlas-data-metric${active ? ' is-active' : ''}`}
                              aria-pressed={active}
                              title={active ? `Turn off ${m.label}` : `Shade by ${m.label} (${yearLabel(folder, yearForFolder(folder.id))})`}>
                              <span className={`atlas-data-key is-${m.polarity}`} style={{ background: dataSwatchColor(m) }} aria-hidden>
                                {active && <Check size={10} strokeWidth={3.5} />}
                              </span>
                              <span className="atlas-data-metric-copy">
                                <span className="atlas-data-metric-label">{mapDisplay(m.label)}</span>
                                {m.variants?.length ? (
                                  <span className="atlas-data-metric-hint">
                                    {m.variants.map(v => mapDisplay(v.label)).join(' · ')}
                                  </span>
                                ) : null}
                              </span>
                              <span className="atlas-data-metric-side">
                                {m.level === 'province' && <span className="atlas-data-badge">{mapT("Province")}</span>}
                                <span className="atlas-data-metric-unit">{mapDisplay(m.unit)}</span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            {!highwaysFirst && highwaysBlock}
            {!protectedFirst && protectedBlock}
          </>)
        })()}
      </div>

      <p className="m-0 pt-[.65rem] [border-top:1px_solid_var(--border-light)] text-type-caption leading-[1.55] text-text-secondary">
        {displayCount(allFolders.length)} {mapT("folders ·")} {displayCount(totalDatasets)} {mapT("datasets")}{highways.length ? ` · ${highways.length} highways` : ''}{protectedAreas.length ? ` · ${protectedAreas.length} protected areas` : ''}{mapT(". District datasets shade all 77 districts, province datasets the 7 provinces. Click a shaded area, highway or protected area to focus the map.")}
      </p>
    </div>
  )
}
