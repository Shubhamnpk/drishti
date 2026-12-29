'use client'

import { Layers as LayersIcon, Clock3, Ruler, FolderOpen, MapPin } from 'lucide-react'
import { HYDRO_KIND_COLOR, HYDRO_KIND_LABEL, type HydroKind } from '@/lib/hydro'

export type Layers = {
  projects: boolean
  hydro: boolean
  quakes: boolean
  quakesPast: boolean
  weather: boolean
  incidents: boolean
  parks: boolean
  roads: boolean
  rain: boolean
  pm25: boolean
  rivers: boolean
  capitals: boolean
}

export type LayerCounts = {
  hydro: number
  projects: number
  quakes: number
  quakesPast: number
  incidents: number
  rain: number
  pm25: number
  rivers: number
  weather: number
  roadblocks: number
  capitals: number
}

type Props = {
  layers: Layers
  counts: LayerCounts
  parkCount: number
  anyLayerOn: boolean
  isLayersOpen: boolean
  onToggleLayers: () => void
  onToggleLayer: (key: keyof Layers) => void
  hydroKinds: HydroKind[]
  onHydroAll: () => void
  onToggleHydroKind: (kind: HydroKind) => void
  historyOpen: boolean
  historyYear: number | null
  onToggleHistory: () => void
  measureMode: string
  onMeasureToggle: () => void
  onOpenSavedAreas: () => void
  inspecting: boolean
  onInspectToggle: () => void
}

export function MapLayerBar({
  layers,
  counts,
  parkCount,
  anyLayerOn,
  isLayersOpen,
  onToggleLayers,
  onToggleLayer,
  hydroKinds,
  onHydroAll,
  onToggleHydroKind,
  historyOpen,
  historyYear,
  onToggleHistory,
  measureMode,
  onMeasureToggle,
  onOpenSavedAreas, inspecting, onInspectToggle,
}: Props) {
  return (
    <div className="atlas-layer-bar-wrap">
      <div className="atlas-layer-bar">
        <button type="button" onClick={onToggleLayers} className={`atlas-toolbtn${isLayersOpen ? ' is-on' : ''}`} aria-pressed={isLayersOpen} aria-expanded={isLayersOpen} title="Layers" aria-label="Layers">
          <LayersIcon size={16} />
          <span className="atlas-layers-label" aria-hidden="true">Layers</span>
          {anyLayerOn && <span className="absolute top-[5px] right-[5px] w-[6px] h-[6px] rounded-[50%] bg-accent pointer-events-none" aria-hidden="true" />}
        </button>
        <span className="w-[1px] h-[20px] bg-border [margin:0_3px] shrink-0" aria-hidden="true" />
        <button type="button" onClick={onToggleHistory} className={`atlas-toolbtn${historyOpen ? ' is-history-on' : ''}`} aria-pressed={historyOpen} title={historyOpen ? (historyYear != null ? `Satellite imagery from ${historyYear}. Click to close` : 'Timeline open on live imagery. Drag it to travel back') : 'See this same place in earlier years, 2014 to 2026'} aria-label="Satellite history">
          <Clock3 size={16} />
        </button>
        <button type="button" onClick={onMeasureToggle} className={`atlas-toolbtn${measureMode !== 'off' ? ' is-measure-on' : ''}`} aria-pressed={measureMode !== 'off'} title={measureMode === 'off' ? 'Measure distance or area' : 'Stop measuring'} aria-label="Measure">
          <Ruler size={16} />
        </button>
        <button type="button" onClick={onInspectToggle} className={`atlas-toolbtn${inspecting ? " is-on" : ""}`} aria-label="Inspect coordinates" title="Click any location to inspect its coordinates" aria-pressed={inspecting}><MapPin size={16} /></button>
        <button type="button" onClick={onOpenSavedAreas} className="atlas-toolbtn" aria-label="Saved areas" title="View and organize saved areas">
          <FolderOpen size={16} />
        </button>
      </div>
      {isLayersOpen && (
        <div className="atlas-layers-panel" role="group" aria-label="Map layers">
          {/* The compact phone toolbar collapses its secondary buttons. Keep every map tool reachable here. */}
          <div className="mb-2 hidden grid-cols-2 gap-1.5 border-b border-border-light pb-2 max-sm:grid [@media(max-height:480px)_and_(pointer:coarse)]:grid" aria-label="Map tools">
            <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg border border-border-light bg-elevated px-2 text-left text-xs font-semibold" aria-pressed={inspecting} onClick={() => { onInspectToggle(); onToggleLayers() }}><MapPin size={16} className="shrink-0 text-accent"/> Inspect coordinates</button>
            <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg border border-border-light bg-elevated px-2 text-left text-xs font-semibold" onClick={() => { onOpenSavedAreas(); onToggleLayers() }}><FolderOpen size={16} className="shrink-0 text-accent"/> Map collection</button>
            <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg border border-border-light bg-elevated px-2 text-left text-xs font-semibold" aria-pressed={measureMode !== 'off'} onClick={() => { onMeasureToggle(); onToggleLayers() }}><Ruler size={16} className="shrink-0 text-accent"/> Measure</button>
            <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg border border-border-light bg-elevated px-2 text-left text-xs font-semibold" aria-pressed={historyOpen} onClick={() => { onToggleHistory(); onToggleLayers() }}><Clock3 size={16} className="shrink-0 text-accent"/> Satellite history</button>
          </div>

          <div className="text-[.6rem] font-extrabold tracking-[.07em] uppercase text-text-tertiary [padding:0_.1rem_.45rem]">Layers</div>
          <div className="flex flex-wrap gap-[5px]">
            {([
              { key: 'hydro', label: 'Hydro', color: '#16a34a', count: counts.hydro },
              { key: 'projects', label: 'Projects', color: '#0d7c5f', count: counts.projects },
              { key: 'quakes', label: 'Earthquake', color: '#f59e0b', count: counts.quakes },
              { key: 'quakesPast', label: 'History', color: '#b45309', count: counts.quakesPast },
              { key: 'incidents', label: 'Incidents', color: '#7c3aed', count: counts.incidents },
              { key: 'rain', label: 'Rain 24 h', color: '#0ea5e9', count: counts.rain },
              { key: 'pm25', label: 'Air PM2.5', color: '#7e22ce', count: counts.pm25 },
              { key: 'rivers', label: 'Rivers', color: '#dc2626', count: counts.rivers },
              { key: 'weather', label: 'Weather', color: '#2563eb', count: counts.weather },
              { key: 'roads', label: 'Roads', color: '#b45309', count: counts.roadblocks },
              { key: 'parks', label: 'Protected', color: '#0f766e', count: parkCount },
              { key: 'capitals', label: 'Capitals', color: '#475569', count: counts.capitals },
            ] as { key: keyof Layers; label: string; color: string; count: number | null }[]).map(({ key, label, color, count }) => {
              const active = layers[key]
              return (
                <button
                  key={key}
                  onClick={() => onToggleLayer(key)}
                  className={`atlas-layer-chip ${active ? 'active' : 'inactive'}`}
                  style={{ borderColor: active ? color : 'transparent' }}
                  title={`${label}${count != null && count > 0 ? ` (${count})` : ''} · Click to toggle on/off`}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: color,
                      flexShrink: 0,
                      boxShadow: active ? `0 0 6px ${color}` : 'none',
                    }}
                  />
                  <span>{label}</span>
                  {count != null && count > 0 && (
                    <span
                      style={{
                        fontSize: '.62rem',
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: 99,
                        background: active ? `${color}25` : 'var(--bg-sunken)',
                        color: active ? color : 'var(--text-tertiary)',
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {layers.hydro && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 3px', borderRadius: 99, background: 'var(--bg-sunken)', border: '1px solid var(--border-light)', marginLeft: 2 }}>
              {(['all', 'operation', 'generation', 'survey'] as const).map(k => {
                const active = k === 'all' ? hydroKinds.length === 3 : hydroKinds.includes(k)
                return (
                  <button
                    key={k}
                    onClick={(e) => { e.stopPropagation(); if (k === 'all') onHydroAll(); else onToggleHydroKind(k) }}
                    aria-pressed={active}
                    style={{
                      fontSize: '.58rem',
                      fontWeight: active ? 800 : 500,
                      padding: '2px 6px',
                      borderRadius: 99,
                      cursor: 'pointer',
                      border: 'none',
                      background: active ? (k === 'all' ? 'var(--accent)' : HYDRO_KIND_COLOR[k]) : 'transparent',
                      color: active ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.15s ease',
                    }}
                    title={k === 'all' ? 'Show all hydropower plants' : `${HYDRO_KIND_LABEL[k]} hydro, click to toggle`}
                  >
                    {k === 'all' ? 'All' : k === 'operation' ? 'Op' : k === 'generation' ? 'Gen' : 'Surv'}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
