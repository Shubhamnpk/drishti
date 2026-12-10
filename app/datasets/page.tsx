'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Search, Database, ExternalLink, Building2, FolderKanban, Globe2, Filter, ArrowRight } from 'lucide-react'
import { searchDatasets } from '@/lib/opendatanepal'
import { fetchDataNepalDatasets, fetchDataNepalIndicators, fetchDataNepalPlaces } from '@/lib/datanepal'
import type { DataNepalDataset } from '@/lib/datanepal'
import type { CkanDataset } from '@/lib/types'

/** Snapshots and live feeds this site itself maintains, behind its pages. */
const SITE_DATASETS: { name: string; source: string; refresh: string; href: string; usedOn: string }[] = [
  { name: 'Elected representatives: House, provincial assemblies, local units and ward committees', source: 'Election Commission of Nepal result feed', refresh: 'Snapshot per election', href: '/leadership', usedOn: 'Leadership, Nepal, district, province and palika pages' },
  { name: 'House proportional members 2082', source: 'Federal Parliament member registry', refresh: 'Snapshot', href: '/leadership?tier=federal', usedOn: 'Leadership directory and Nepal page tallies' },
  { name: 'National Assembly members (current staggered terms)', source: 'National Assembly member registry', refresh: 'Snapshot', href: '/leadership?tier=federal&chamber=na', usedOn: 'Leadership directory and Nepal page tallies' },
  { name: 'Provincial proportional members 2079', source: 'Published assembly lists, checked against ECN party votes', refresh: 'Snapshot', href: '/leadership?tier=provincial', usedOn: 'Leadership directory and province pages' },
  { name: 'Council of Ministers roster', source: 'Office of the Prime Minister and Council of Ministers', refresh: 'Checked 9 Dec 2026', href: '/nepal', usedOn: 'Nepal page' },
  { name: 'Economy indicators and forecasts', source: 'World Bank and IMF', refresh: 'Live, daily cache', href: '/economy', usedOn: 'Economy and Nepal pages' },
  { name: 'Exchange rates (USD/NPR)', source: 'Nepal Rastra Bank', refresh: 'Live, hourly cache', href: '/economy', usedOn: 'Currency figures across the site' },
  { name: 'NEPSE prices, indices, sector map and history', source: 'yonepse mirror of NEPSE data', refresh: 'Live, 5 min to hourly cache', href: '/market', usedOn: 'Market and company pages' },
  { name: 'Development projects', source: 'World Bank Projects API and Project Nepal dataset', refresh: 'Live, daily cache', href: '/projects', usedOn: 'Projects and Nepal pages' },
  { name: 'Disasters, incidents, weather, rivers and earthquakes', source: 'BIPAD, DHM, Open-Meteo and USGS', refresh: 'Live, hourly to twice daily', href: '/environment', usedOn: 'Environment, disasters and place pages' },
  { name: 'Province and district boundaries (GeoJSON)', source: 'COD-AB boundaries via OCHA HDX', refresh: 'Static snapshot in public/geo', href: '/nepal', usedOn: 'Maps on the Nepal, province and national map pages' },
  { name: 'Bills before the federal parliament', source: 'Federal Parliament digital portal', refresh: 'Live, hourly cache', href: '/bills', usedOn: 'Bills tracker' },
]

const CATEGORIES = [
  { id: 'all', label: 'All Data', icon: Database },
  { id: 'companies', label: 'Companies & Industry', icon: Building2 },
  { id: 'projects', label: 'Projects & Aid', icon: FolderKanban },
  { id: 'economy', label: 'Economy & Finance', icon: Globe2 },
]

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<CkanDataset[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [error, setError] = useState<string | null>(null)
  const [dn, setDn] = useState<{ datasets: DataNepalDataset[]; indicators: number; places: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchDataNepalDatasets(), fetchDataNepalIndicators(), fetchDataNepalPlaces()])
      .then(([datasets, indicators, places]) => {
        if (!cancelled) setDn({ datasets, indicators: indicators.length, places: places.length })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    const loadDatasets = async () => {
      try {
        setLoading(true)
        setError(null)
        
        let query = searchQuery || 'nepal'
        if (selectedCategory === 'companies') query = 'industry company registration'
        if (selectedCategory === 'projects') query = 'project aid hydropower'
        if (selectedCategory === 'economy') query = 'GDP budget trade inflation'
        
        const results = await searchDatasets(query, 20)
        setDatasets(results)
      } catch (err) {
        console.error('Failed to load datasets:', err)
        setError('Failed to load datasets from Open Data Nepal')
      } finally {
        setLoading(false)
      }
    }
    
    loadDatasets()
  }, [searchQuery, selectedCategory])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // Search is triggered by useEffect when searchQuery changes
  }

  return (
    <div className="content-wrap">
      <section className="full-panel panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">OPEN DATA NEPAL</p>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 500, letterSpacing: '-.04em', margin: '.3rem 0 .4rem', lineHeight: 1.05 }}>Nepal open data catalog</h1>
          </div>
          <span className="muted" style={{ fontSize: '.68rem' }}>
            {loading ? 'Loading...' : `${datasets.length} datasets found`}
          </span>
        </div>
        <p className="section-intro">
          Search Nepal&apos;s open data portal for government, economy, health, education, agriculture, environment and infrastructure datasets. Records are published by public agencies and partner organizations; availability and formats vary by dataset. Many files are downloadable as CSV, and some datasets support the DataStore API. Below the catalogue we also list the datasets this site itself maintains, the snapshots and live feeds behind the leadership, economy, market, map and project pages.
        </p>

        <div style={{ display: 'flex', gap: '.75rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '.75rem' }}>
          <form onSubmit={handleSearch} style={{ flex: 1, maxWidth: '400px' }}>
            <label className="search" style={{ display: 'block' }}>
              <Search size={16} />
              <input
                aria-label="Search datasets"
                placeholder="Search datasets..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </label>
          </form>
        </div>

        <div className="quarter-tabs" style={{ marginTop: '.6rem' }}>
          {CATEGORIES.map(cat => {
            const Icon = cat.icon
            return (
              <button
                key={cat.id}
                className={selectedCategory === cat.id ? 'selected' : ''}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <Icon size={14} /> {cat.label}
              </button>
            )
          })}
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <p className="muted">Loading datasets from Open Data Nepal...</p>
          </div>
        ) : error ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <p className="muted text-danger">{error}</p>
            <button 
              className="outline-button" 
              onClick={() => window.location.reload()}
              style={{ marginTop: '1rem' }}
            >
              Retry
            </button>
          </div>
        ) : datasets.length === 0 ? (
          <p className="muted" style={{ marginTop: '1.5rem' }}>No datasets found for this search.</p>
        ) : (
          <div className="data-table">
            {datasets.map(dataset => (
              <a
                key={dataset.name}
                className="data-row"
                href={`https://opendatanepal.com/dataset/${dataset.name}`}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="entity">
                  <div className="entity-icon" style={{ backgroundColor: 'rgba(37, 99, 235, 0.1)', color: 'rgb(37, 99, 235)' }}>
                    <Database size={18} />
                  </div>
                  <div>
                    <strong>{dataset.title}</strong>
                    <span>{dataset.organization?.title || 'Unknown'} · {dataset.resources?.length || 0} resources</span>
                  </div>
                </div>
                <div>
                  <small>Format</small>
                  <strong>
                    {[...new Set(dataset.resources?.map(r => r.format))].join(', ') || 'N/A'}
                  </strong>
                </div>
                <div>
                  <small>Tags</small>
                  <strong>{dataset.tags?.slice(0, 3).map(t => t.name).join(', ') || 'N/A'}</strong>
                </div>
                <div>
                  <small>Modified</small>
                  <strong>
                    {dataset.metadata_modified ? new Date(dataset.metadata_modified).toLocaleDateString() : 'N/A'}
                  </strong>
                </div>
                <ExternalLink size={14} className="text-tertiary" />
              </a>
            ))}
          </div>
        )}

        {dn && dn.datasets.length > 0 && (
          <div className="bg-sunken border border-line-light rounded-md" style={{ marginTop: '1.5rem', padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
              <Database size={15} className="text-primary" />
              <h3 style={{ fontSize: '.9rem', fontWeight: 600, margin: 0 }}>DataNepal open registry</h3>
              <span className="text-tertiary bg-card border border-line-light rounded-[20px]" style={{ fontSize: '.64rem', padding: '.15rem .5rem' }}>
                {dn.datasets.length} datasets · {dn.indicators} indicators · {dn.places} places
              </span>
              <a href="https://datanepal.org/datasets/" target="_blank" rel="noreferrer" className="text-button" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '.25rem' }}>
                Open registry <ExternalLink size={14} />
              </a>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.3rem', marginTop: '.75rem' }}>
              {dn.datasets.slice(0, 6).map((d, i) => (
                <div key={d.dataset_id ?? i} className="bg-card border border-line-light rounded-[8px]" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.74rem', padding: '.5rem .65rem' }}>
                  <span className="bg-primary-50 text-primary rounded-[6px]" style={{ width: 20, height: 20, display: 'grid', placeItems: 'center', fontSize: '.62rem', fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                  <strong style={{ fontWeight: 600 }}>{String(d.title ?? d.dataset_id ?? 'Untitled dataset')}</strong>
                  {d.dataset_id && <span className="text-tertiary" style={{ marginLeft: 'auto', fontSize: '.62rem', fontFamily: 'monospace' }}>{d.dataset_id}</span>}
                </div>
              ))}
            </div>
            <p className="text-tertiary" style={{ fontSize: '.66rem', lineHeight: 1.5, margin: '.6rem 0 0' }}>
              Census 2021, ECN mirrors and WDI series repackaged as static JSON, no key, refreshed from primary sources. Powers the province, district and palika hierarchy, census figures and place joins across the site.
            </p>
          </div>
        )}

        <div className="bg-card border border-line-light rounded-md" style={{ marginTop: '1.5rem', padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }}>
            <Database size={15} className="text-primary" />
            <h3 style={{ fontSize: '.9rem', fontWeight: 600, margin: 0 }}>Datasets behind this site</h3>
            <span className="text-tertiary bg-sunken border border-line-light rounded-[20px]" style={{ fontSize: '.64rem', padding: '.15rem .5rem' }}>
              {SITE_DATASETS.length} maintained datasets
            </span>
          </div>
          <p className="text-secondary" style={{ fontSize: '.75rem', lineHeight: 1.6, margin: '.5rem 0 0' }}>
            Snapshots and live feeds maintained by the fetcher scripts in <code>scripts/</code> and the server clients in <code>lib/</code>. Election snapshots are verified before writing: counts must match declared seats, and proportional allocations are recomputed from ECN party votes. Unverified values are never shown.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem', marginTop: '.75rem' }}>
            {SITE_DATASETS.map(d => (
              <div key={d.name} className="bg-sunken border border-line-light rounded-[8px]" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.75rem', flexWrap: 'wrap', fontSize: '.74rem', padding: '.5rem .65rem' }}>
                <div>
                  <strong style={{ fontWeight: 600 }}>{d.name}</strong>
                  <span className="text-tertiary" style={{ display: 'block', fontSize: '.66rem' }}>{d.source} · {d.refresh}</span>
                </div>
                <Link href={d.href} className="text-button" style={{ display: 'inline-flex', alignItems: 'center', gap: '.25rem', fontSize: '.7rem', fontWeight: 650, whiteSpace: 'nowrap' }}>
                  {d.usedOn} <ArrowRight size={12} />
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card border border-line-light rounded-md" style={{ marginTop: '1.5rem', padding: '1rem' }}>
          <h3 style={{ fontSize: '.9rem', fontWeight: 600, marginBottom: '.5rem' }}>About Open Data Nepal</h3>          <p className="text-secondary" style={{ fontSize: '.75rem', lineHeight: 1.6, margin: 0 }}>
            Open Data Nepal hosts datasets from many publishing organizations. Most are available in CSV format, some queryable via the DataStore API. Data covers industry registrations, foreign direct investment, hydropower projects, government budgets, and more.
          </p>
          <a
            href="https://opendatanepal.com"
            target="_blank"
            rel="noreferrer"
            className="text-button"
            style={{ marginTop: '.75rem', display: 'inline-flex', alignItems: 'center', gap: '.25rem' }}
          >
            Visit Open Data Nepal <ExternalLink size={14} />
          </a>
        </div>
      </section>
    </div>
  )
}
