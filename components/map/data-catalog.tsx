'use client'

import { Search, ChevronDown, ChevronRight, X, Check } from 'lucide-react'
import type { DataFolder, DataMetric } from './data-maps'

type Props = {
  folders: DataFolder[]
  dataMetric: DataMetric | null
  dataMetricId: string | null
  activeVariantId: string | null
  dataQuery: string
  onQueryChange: (value: string) => void
  folderOpen: Record<string, boolean>
  onToggleFolder: (id: string) => void
  yearForFolder: (folderId: string) => string
  onSetYear: (folderId: string, year: string) => void
  onPickMetric: (id: string) => void
  onPickVariant: (metricId: string, variantId: string) => void
  onClear: () => void
}

export function DataCatalogPanel({
  folders: allFolders,
  dataMetric,
  dataMetricId,
  activeVariantId,
  dataQuery,
  onQueryChange,
  folderOpen,
  onToggleFolder,
  yearForFolder,
  onSetYear,
  onPickMetric,
  onPickVariant,
  onClear,
}: Props) {
  const activeFolder = dataMetric ? allFolders.find(folder => folder.metrics.includes(dataMetric)) ?? null : null
  const activeVariant = dataMetric?.variants?.find(v => v.id === activeVariantId)
    ?? dataMetric?.variants?.find(v => v.id === dataMetric.defaultVariant)
    ?? dataMetric?.variants?.[0]
  const activeYears = dataMetric?.years ?? activeFolder?.years ?? []
  const activeFolderYear = activeFolder ? yearForFolder(activeFolder.id) : ''
  const activeYear = activeYears.includes(activeFolderYear) ? activeFolderYear : (activeYears.at(-1) ?? activeFolderYear)

  return (
    <div className="panel" style={{ padding: '.8rem', margin: 0 }}>
      <span style={{ fontSize: '.56rem', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }} className="text-tertiary">
        Data maps · shade the map
      </span>
      {dataMetric && activeFolder && (
        <div style={{
          marginTop: '.5rem', padding: '.6rem .65rem', borderRadius: 10,
          border: '1px solid var(--accent)', background: 'var(--accent-light, rgba(13,124,95,.1))',
          display: 'grid', gap: 6,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '.54rem', fontWeight: 800, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--accent)' }}>
              Now shading
            </span>
            <span className="muted" style={{ fontSize: '.56rem', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeFolder.title} · {activeFolder.id.startsWith('police') ? `FY ${activeYear}` : activeYear} · {dataMetric.level === 'province' ? 'by province' : 'by district'}
            </span>
            <button type="button" onClick={onClear} className="atlas-data-clear" aria-label={`Clear ${dataMetric.label} map`} title={`Clear ${dataMetric.label} map`}>
              <X size={11} /> Clear
            </button>
          </div>
          <strong style={{ fontSize: '.78rem', color: 'var(--text)', lineHeight: 1.25 }}>
            {dataMetric.label}{activeVariant ? ` · ${activeVariant.label}` : ''}
          </strong>
          <span className="muted" style={{ fontSize: '.58rem' }}>{activeVariant?.unit ?? dataMetric.unit}</span>
          {dataMetric.variants?.length ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              {dataMetric.variants.map(v => {
                const active = activeVariant?.id === v.id
                return (
                  <button key={v.id} type="button" onClick={() => onPickVariant(dataMetric.id, v.id)}
                    className={`atlas-data-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}>
                    {v.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      )}
      <div style={{ position: 'relative', marginTop: '.5rem' }}>
        <Search size={13} className="text-tertiary" style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
        <input value={dataQuery} onChange={e => onQueryChange(e.target.value)} placeholder="Search datasets, e.g. literacy, suicide, HDI"
          aria-label="Search datasets"
          onKeyDown={e => { if (e.key === 'Escape') onQueryChange('') }}
          className="atlas-data-search"
          style={{ width: '100%', boxSizing: 'border-box', padding: dataQuery ? '.48rem 2rem .48rem 1.7rem' : '.48rem .6rem .48rem 1.7rem', fontSize: '.68rem', fontWeight: 600, color: 'var(--text)', background: 'var(--bg-sunken, #f5f5f4)', border: '1px solid var(--border-light, #e7e5e4)', borderRadius: 8, outline: 'none', caretColor: 'var(--accent)' }} />
        {dataQuery && (
          <button type="button" onClick={() => onQueryChange('')} aria-label="Clear search" title="Clear search (Esc)"
            className="atlas-data-clear"
            style={{ position: 'absolute', right: 5, top: '50%', transform: 'translateY(-50%)', minHeight: 24, padding: '2px 7px' }}>
            <X size={11} />
          </button>
        )}
      </div>
      <div style={{ marginTop: '.45rem', display: 'flex', flexDirection: 'column', gap: '.15rem' }}>
        {(() => {
          const q = dataQuery.trim().toLowerCase()
          const folders = allFolders.map(folder => ({
            folder,
            metrics: q ? folder.metrics.filter(m => `${m.label} ${m.unit} ${m.keywords ?? ''} ${m.variants?.map(v => v.label).join(' ') ?? ''} ${folder.title} ${folder.years.join(' ')}`.toLowerCase().includes(q)) : folder.metrics,
          })).filter(x => x.metrics.length > 0)
          if (!folders.length) return (
            <div style={{ display: 'grid', gap: 6, justifyItems: 'start', margin: '.2rem 0' }}>
              <p className="muted" style={{ fontSize: '.66rem', margin: 0 }}>No dataset matches “{dataQuery}”.</p>
              <button type="button" className="atlas-data-chip" onClick={() => onQueryChange('')}>Clear search</button>
            </div>
          )
          const total = folders.reduce((n, x) => n + x.metrics.length, 0)
          return (<>
            {q && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '.15rem 0 .1rem' }}>
                <p className="muted" style={{ fontSize: '.6rem', fontWeight: 700, margin: 0, flex: 1 }}>{total} dataset{total === 1 ? '' : 's'} found</p>
                <button type="button" className="atlas-data-clear" onClick={() => onQueryChange('')} aria-label="Clear search">Clear</button>
              </div>
            )}
            {folders.map(({ folder, metrics }) => {
              const hasActiveMetric = Boolean(dataMetric && folder.metrics.includes(dataMetric))
              const open = q ? true : (folderOpen[folder.id] ?? hasActiveMetric)
              const years = hasActiveMetric && dataMetric?.years ? dataMetric.years : folder.years
              return (
                <div key={folder.id}>
                  <button type="button" onClick={q ? undefined : () => onToggleFolder(folder.id)}
                    className="atlas-data-folder"
                    aria-expanded={open}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: '.4rem .45rem', border: 'none', background: 'transparent', cursor: q ? 'default' : 'pointer', textAlign: 'left' }}>
                    {open ? <ChevronDown size={13} className="text-tertiary" style={{ flexShrink: 0 }} /> : <ChevronRight size={13} className="text-tertiary" style={{ flexShrink: 0 }} />}
                    <span style={{ fontSize: '.74rem', fontWeight: 800, color: 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folder.title}</span>
                    <span style={{ fontSize: '.55rem', fontWeight: 800, padding: '1px 6px', borderRadius: 99, background: 'var(--bg-sunken)', color: 'var(--text-tertiary)', flexShrink: 0 }}>{metrics.length}</span>
                  </button>
                  {open && (
                    <p className="muted" style={{ fontSize: '.6rem', lineHeight: 1.45, margin: '0 .45rem .3rem 1.6rem' }}>{folder.sub}</p>
                  )}
                  {open && years.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: '1.15rem', paddingBottom: '.3rem', flexWrap: 'wrap' }}>
                      <span className="muted" style={{ fontSize: '.55rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Year</span>
                      {years.map(y => {
                        const activeYear = yearForFolder(folder.id) === y
                        return (
                          <button key={y} type="button" onClick={() => onSetYear(folder.id, y)}
                            className={`atlas-data-chip${activeYear ? ' is-active' : ''}`}
                            aria-pressed={activeYear}
                            title={`Show ${folder.title} data for ${y}`}>
                            {folder.id.startsWith('police') ? `FY ${y}` : y}
                          </button>
                        )
                      })}
                    </div>
                  )}
                  {open && (folder.sources?.length || folder.sourceHref) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.3rem .6rem', margin: '0 .45rem .3rem 1.6rem' }}>
                      {(folder.sources ?? (folder.sourceHref ? [{ href: folder.sourceHref, label: folder.sourceLabel ?? 'Open source ↗' }] : [])).map(s => (
                        <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="atlas-data-link" style={{ display: 'inline-block', fontSize: '.56rem', color: 'var(--accent)' }}>
                          Source: {s.label}
                        </a>
                      ))}
                    </div>
                  )}
                  {open && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: '.7rem' }}>
                      {metrics.map(m => {
                        const active = dataMetricId === m.id
                        return (
                          <button key={m.id} type="button" onClick={() => onPickMetric(m.id)}
                            className={`atlas-data-metric${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            title={active ? `Turn off ${m.label}` : `Shade by ${m.label} (${yearForFolder(folder.id)})`}>
                            <span style={{
                              width: 16, height: 16, borderRadius: 99, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              background: active ? 'var(--accent)' : 'transparent',
                              border: active ? '1px solid var(--accent)' : '1.5px solid var(--text-tertiary)', color: '#fff',
                            }}>
                              {active && <Check size={10} strokeWidth={3.5} />}
                            </span>
                            <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 1 }}>
                              <span style={{ fontSize: '.7rem', fontWeight: active ? 800 : 600, color: 'var(--text)', lineHeight: 1.2 }}>{m.label}</span>
                              {m.variants?.length ? (
                                <span className="muted" style={{ fontSize: '.55rem', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {m.variants.map(v => v.label).join(' · ')}
                                </span>
                              ) : null}
                            </span>
                            {m.level === 'province' && <span style={{ fontSize: '.52rem', fontWeight: 800, padding: '1px 5px', borderRadius: 99, background: 'var(--bg-sunken)', color: 'var(--text-tertiary)', flexShrink: 0 }}>province</span>}
                            <span className="muted" style={{ fontSize: '.56rem', lineHeight: 1.25, textAlign: 'right', flexShrink: 0, maxWidth: '38%' }}>{m.unit}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </>)
        })()}
      </div>
      <p className="muted" style={{ fontSize: '.58rem', margin: '.45rem 0 0', lineHeight: 1.5 }}>
        Census and wellbeing shade districts; police datasets shade provinces. Click a shaded area for its card.
      </p>
    </div>
  )
}
