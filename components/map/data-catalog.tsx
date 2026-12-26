'use client'

import { useState } from 'react'
import { Search, ChevronDown, X, Check } from 'lucide-react'
import { dataGradient, dataSwatchColor, type DataFolder, type DataMetric } from './data-maps'

export type DataHighwayOption = {
  ref: string
  name: string | null
  active: number
  events: number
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
}: Props) {
  const [sourcesOpen, setSourcesOpen] = useState<Record<string, boolean>>({})
  const activeFolder = dataMetric ? allFolders.find(folder => folder.metrics.includes(dataMetric)) ?? null : null
  const activeVariant = dataMetric?.variants?.find(v => v.id === activeVariantId)
    ?? dataMetric?.variants?.find(v => v.id === dataMetric.defaultVariant)
    ?? dataMetric?.variants?.[0]
  const activeYears = dataMetric?.years ?? activeFolder?.years ?? []
  const activeFolderYear = activeFolder ? yearForFolder(activeFolder.id) : ''
  const activeYear = activeYears.includes(activeFolderYear) ? activeFolderYear : (activeYears.at(-1) ?? activeFolderYear)
  const yearLabel = (folder: DataFolder, year: string) => (folder.fy ? `FY ${year}` : year)
  const activeFormat = activeVariant?.format ?? dataMetric?.format
  const activeUnit = activeVariant?.unit ?? dataMetric?.unit ?? ''
  const activeLevel = dataMetric?.level === 'province' ? '7 provinces' : '77 districts'
  const polarityHint = dataMetric?.polarity === 'good'
    ? 'higher is better'
    : dataMetric?.polarity === 'bad'
      ? 'lower is better'
      : ''
  const query = dataQuery.trim().toLowerCase()
  const visibleHighways = highways.filter(highway =>
    !query || `${highway.ref} ${highway.name ?? ''}`.toLowerCase().replace(/[–—-]/g, ' ').includes(query.replace(/[–—-]/g, ' ')),
  )
  const totalDatasets = allFolders.reduce((n, folder) => n + folder.metrics.length, 0)

  return (
    <div className="atlas-data">
      {dataMetric && activeFolder && (
        <div className="atlas-data-now">
          <div className="atlas-data-now-head">
            <span className="atlas-data-now-status">
              <span className="atlas-data-now-dot" aria-hidden />
              Shading now
            </span>
            <button type="button" onClick={onClear} className="atlas-data-clear" aria-label={`Clear ${dataMetric.label} map`} title={`Clear ${dataMetric.label} map`}>
              <X size={11} aria-hidden /> Clear
            </button>
          </div>
          <strong className="atlas-data-now-title">
            {dataMetric.label}{activeVariant ? ` · ${activeVariant.label}` : ''}
          </strong>
          <p className="atlas-data-now-meta">
            {activeFolder.title} · {yearLabel(activeFolder, activeYear)} · {activeLevel}
            <br />
            Unit: {activeUnit}
          </p>
          {dataMetric.variants?.length ? (
            <div className="atlas-data-chips" role="group" aria-label={`${dataMetric.label} variants`}>
              {dataMetric.variants.map(v => {
                const active = activeVariant?.id === v.id
                return (
                  <button key={v.id} type="button" onClick={() => onPickVariant(dataMetric.id, v.id)}
                    className={`atlas-data-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    title={v.unit ? `${v.label} (${v.unit})` : v.label}>
                    {v.label}
                  </button>
                )
              })}
            </div>
          ) : null}
          <div className="atlas-data-scale" title={polarityHint ? `Scale: ${polarityHint}` : 'Map colour scale'}>
            <div className="atlas-data-ramp" style={{ background: dataGradient(dataMetric) }} aria-hidden />
            <div className="atlas-data-scale-row">
              <span>{dataRange && activeFormat ? activeFormat(dataRange.lo) : 'Auto scale'}</span>
              {polarityHint && <span className="atlas-data-scale-hint">{polarityHint}</span>}
              <span>{dataRange && activeFormat ? activeFormat(dataRange.hi) : ''}</span>
            </div>
          </div>
        </div>
      )}

      <div className="atlas-data-search-wrap">
        <Search size={14} className="atlas-data-search-icon" aria-hidden />
        <input value={dataQuery}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="Search datasets or highways: literacy, NH03, paddy"
          aria-label="Search datasets or highways"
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
          <button type="button" onClick={() => onQueryChange('')} aria-label="Clear search" title="Clear search (Esc)"
            className="atlas-data-search-clear">
            <X size={13} aria-hidden />
          </button>
        )}
      </div>

      <div className="atlas-data-list">
        {(() => {
          const lists = allFolders.map(folder => ({
            folder,
            metrics: query
              ? folder.metrics.filter(m => `${m.label} ${m.unit} ${m.keywords ?? ''} ${m.variants?.map(v => v.label).join(' ') ?? ''} ${folder.title} ${folder.years.join(' ')}`.toLowerCase().includes(query))
              : folder.metrics,
          })).filter(x => x.metrics.length > 0)
          // The active category jumps to the top of the list so the current
          // shade is the first thing seen when the drawer opens again.
          const folders = activeFolder
            ? [...lists].sort((a, b) => (a.folder.id === activeFolder.id ? -1 : b.folder.id === activeFolder.id ? 1 : 0))
            : lists

          if (!folders.length && !visibleHighways.length && !highwaysLoading) return (
            <div className="atlas-data-empty">
              <p>No dataset or highway matches “{dataQuery.trim()}”. Try a broader word such as literacy, income, paddy or NH03.</p>
              <button type="button" className="atlas-data-chip" onClick={() => onQueryChange('')}>Clear search</button>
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
                <span className="atlas-data-folder-title">Highways</span>
                <span className="atlas-data-count">{highwaysLoading && highways.length === 0 ? '…' : visibleHighways.length}</span>
              </button>
              {(query || folderOpen.highways) && (
                <div className="atlas-data-folder-body" id="atlas-data-folder-highways">
                  <p className="atlas-data-folder-sub">Select a route to highlight it on the map. Live blockage counts come from BIPAD.</p>
                  {highwaysLoading && highways.length === 0 ? (
                    <p className="atlas-data-folder-sub">Loading the road register…</p>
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
                              <span className="atlas-data-metric-hint">{highway.ref} · {highway.events} recent log entries</span>
                            </span>
                            <span className="atlas-data-metric-side">
                              <span className="atlas-data-badge">Route</span>
                              <span className="atlas-data-metric-unit">{highway.active > 0 ? `${highway.active} live` : 'clear'}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="atlas-data-folder-sub">No highway matches “{dataQuery.trim()}”.</p>
                  )}
                </div>
              )}
            </div>
          )
          const highwaysFirst = Boolean(selectedHighwayRef && !activeFolder)
          return (<>
            {query && (
              <div className="atlas-data-result-row">
                <p className="atlas-data-result-count" aria-live="polite">
                  {total + visibleHighways.length} result{total + visibleHighways.length === 1 ? '' : 's'} found
                </p>
                <button type="button" className="atlas-data-clear" onClick={() => onQueryChange('')} aria-label="Clear search">Clear</button>
              </div>
            )}
            {highwaysFirst && highwaysBlock}
            {folders.map(({ folder, metrics }) => {
              const hasActiveMetric = Boolean(dataMetric && folder.metrics.includes(dataMetric))
              const open = query ? true : (folderOpen[folder.id] ?? false)
              const years = hasActiveMetric && dataMetric?.years ? dataMetric.years : folder.years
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
                    <span className="atlas-data-folder-title">{folder.title}</span>
                    <span className="atlas-data-count">{metrics.length}</span>
                  </button>
                  {open && (
                    <div className="atlas-data-folder-body" id={bodyId}>
                      <p className="atlas-data-folder-sub">{folder.sub}</p>
                      {years.length > 1 && (
                        <div className="atlas-data-years">
                          <span className="atlas-data-years-label">Year</span>
                          {years.map(y => {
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
                        <div className="atlas-data-sources">
                          <button type="button"
                            className="atlas-data-sources-toggle"
                            aria-expanded={showSources}
                            onClick={() => setSourcesOpen(cur => ({ ...cur, [folder.id]: !cur[folder.id] }))}>
                            {showSources ? 'Hide sources' : `Sources (${sources.length})`}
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
                                <span className="atlas-data-metric-label">{m.label}</span>
                                {m.variants?.length ? (
                                  <span className="atlas-data-metric-hint">
                                    {m.variants.map(v => v.label).join(' · ')}
                                  </span>
                                ) : null}
                              </span>
                              <span className="atlas-data-metric-side">
                                {m.level === 'province' && <span className="atlas-data-badge">Province</span>}
                                <span className="atlas-data-metric-unit">{m.unit}</span>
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
          </>)
        })()}
      </div>

      <p className="atlas-data-foot">
        {allFolders.length} folders · {totalDatasets} datasets{highways.length ? ` · ${highways.length} highways` : ''}. District datasets shade all 77 districts, province datasets the 7 provinces. Click a shaded area or highway to focus the map.
      </p>
    </div>
  )
}
