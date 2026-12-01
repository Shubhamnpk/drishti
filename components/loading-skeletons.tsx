import type { CSSProperties } from 'react'

/**
 * Route-level loading shells. Each one mirrors the page it stands in for, so a
 * navigation paints the shape of the page immediately while the server streams
 * the real content. All blocks use the shared `.sk` shimmer.
 */

function Bar({ w, h = 12, style }: { w: number | string; h?: number; style?: CSSProperties }) {
  return <span className="sk" style={{ width: w, height: h, borderRadius: h >= 24 ? 12 : 6, ...style }} />
}

export function StockDetailSkeleton() {
  return (
    <div className="content-wrap sk-page" role="status" aria-busy="true" aria-label="Loading stock details">
      <Bar w={132} h={12} />

      <div className="stock-hero panel">
        <div>
          <div className="sk-row">
            <Bar w={88} h={20} />
            <Bar w={76} h={20} />
            <Bar w={98} h={20} />
          </div>
          <div className="sk-row" style={{ marginTop: '.6rem' }}>
            <Bar w={126} h={34} />
            <Bar w={48} h={13} />
          </div>
          <Bar w={228} h={13} style={{ marginTop: '.55rem' }} />
          <div className="stock-day-grid" style={{ marginTop: '1rem' }}>
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index}>
                <Bar w={44} h={9} />
                <Bar w={72} h={15} style={{ marginTop: '.4rem' }} />
              </div>
            ))}
          </div>
        </div>
        <div className="stock-hero-price">
          <Bar w={104} h={9} />
          <Bar w={148} h={32} style={{ marginTop: '.45rem' }} />
          <Bar w={104} h={13} style={{ marginTop: '.4rem' }} />
          <Bar w={82} h={9} style={{ marginTop: '.4rem' }} />
        </div>
      </div>

      <div className="stock-chart-grid">
        <div className="panel stock-price-panel">
          <div className="panel-head">
            <div>
              <Bar w={88} h={9} />
              <Bar w={176} h={19} style={{ marginTop: '.45rem' }} />
            </div>
            <div className="sk-row">
              {Array.from({ length: 5 }).map((_, index) => (
                <Bar key={index} w={36} h={20} />
              ))}
            </div>
          </div>
          <Bar w="100%" h={225} style={{ marginTop: '.9rem', borderRadius: 10 }} />
        </div>

        <div className="panel">
          <Bar w={108} h={9} />
          <div className="sk-stack" style={{ marginTop: '.75rem' }}>
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="sk-row" style={{ justifyContent: 'space-between' }}>
                <Bar w={86} h={10} />
                <Bar w={64} h={10} />
              </div>
            ))}
          </div>
          <div className="sk-stack" style={{ marginTop: '1.1rem' }}>
            <Bar w="100%" h={9} />
            <Bar w="100%" h={9} />
            <Bar w="64%" h={9} />
          </div>
        </div>
      </div>

      <div className="lower-grid">
        {Array.from({ length: 2 }).map((_, panel) => (
          <div key={panel} className="panel">
            <Bar w={78} h={9} />
            <Bar w={panel ? 180 : 150} h={19} style={{ marginTop: '.45rem' }} />
            <div className="sk-stack" style={{ marginTop: '.9rem' }}>
              {Array.from({ length: 6 }).map((_, row) => (
                <div key={row} className="sk-row" style={{ justifyContent: 'space-between' }}>
                  <Bar w={62} h={10} />
                  <Bar w="46%" h={8} />
                  <Bar w={46} h={10} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <Bar w={96} h={9} />
            <Bar w={210} h={19} style={{ marginTop: '.45rem' }} />
            <Bar w={280} h={10} style={{ marginTop: '.5rem' }} />
          </div>
          <div className="sk-row">
            {Array.from({ length: 4 }).map((_, index) => (
              <Bar key={index} w={74} h={24} />
            ))}
          </div>
        </div>
        <div className="sk-table" style={{ marginTop: '1rem' }}>
          <div className="sk-table-row sk-table-head">
            {Array.from({ length: 5 }).map((_, index) => (
              <Bar key={index} w={index === 0 ? 54 : 64} h={9} />
            ))}
          </div>
          {Array.from({ length: 6 }).map((_, row) => (
            <div key={row} className="sk-table-row">
              {Array.from({ length: 5 }).map((_, cell) => (
                <Bar key={cell} w={cell === 0 ? '58%' : '72%'} h={11} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function FloorSheetSkeleton() {
  return (
    <div className="content-wrap sk-page" role="status" aria-busy="true" aria-label="Loading floor sheet">
      <Bar w={110} h={12} />

      <div className="panel">
        <Bar w={196} h={26} />
        <Bar w="58%" h={11} style={{ marginTop: '.55rem' }} />
      </div>

      <div className="sk-row">
        {Array.from({ length: 4 }).map((_, index) => (
          <Bar key={index} w={index === 3 ? 92 : 158} h={34} />
        ))}
      </div>

      <div className="panel">
        <div className="sk-table-row sk-table-head">
          {Array.from({ length: 5 }).map((_, index) => (
            <Bar key={index} w={index === 0 ? 46 : 60} h={9} />
          ))}
        </div>
        <div className="sk-table">
          {Array.from({ length: 12 }).map((_, row) => (
            <div key={row} className="sk-table-row">
              {Array.from({ length: 5 }).map((_, cell) => (
                <Bar key={cell} w={cell === 0 ? '62%' : '74%'} h={11} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function BrokerDetailSkeleton() {
  return (
    <div className="content-wrap sk-page" role="status" aria-busy="true" aria-label="Loading broker details">
      <Bar w={124} h={12} />

      <div className="panel">
        <div className="sk-row">
          <Bar w={74} h={20} />
          <Bar w={92} h={20} />
        </div>
        <Bar w={264} h={30} style={{ marginTop: '.65rem' }} />
        <Bar w={190} h={12} style={{ marginTop: '.55rem' }} />
        <div className="sk-grid-4" style={{ marginTop: '1rem' }}>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index}>
              <Bar w={52} h={9} />
              <Bar w="78%" h={17} style={{ marginTop: '.4rem' }} />
            </div>
          ))}
        </div>
      </div>

      <div className="lower-grid">
        {Array.from({ length: 2 }).map((_, panel) => (
          <div key={panel} className="panel">
            <Bar w={70} h={9} />
            <Bar w={150} h={18} style={{ marginTop: '.45rem' }} />
            <div className="sk-stack" style={{ marginTop: '.85rem' }}>
              {Array.from({ length: 6 }).map((_, row) => (
                <div key={row} className="sk-row" style={{ justifyContent: 'space-between' }}>
                  <Bar w={96} h={10} />
                  <Bar w="34%" h={8} />
                  <Bar w={58} h={10} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <Bar w={140} h={18} />
        <div className="sk-table" style={{ marginTop: '.85rem' }}>
          <div className="sk-table-row sk-table-head">
            {Array.from({ length: 5 }).map((_, index) => (
              <Bar key={index} w={index === 0 ? 42 : 58} h={9} />
            ))}
          </div>
          {Array.from({ length: 6 }).map((_, row) => (
            <div key={row} className="sk-table-row">
              {Array.from({ length: 5 }).map((_, cell) => (
                <Bar key={cell} w={cell === 0 ? '56%' : '70%'} h={11} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function MarketBoardSkeleton() {
  return (
    <div className="content-wrap sk-page" role="status" aria-busy="true" aria-label="Loading market board">
      <div className="sk-row" style={{ justifyContent: 'space-between' }}>
        <div>
          <Bar w={92} h={9} />
          <Bar w={224} h={30} style={{ marginTop: '.5rem' }} />
          <Bar w={300} h={11} style={{ marginTop: '.55rem' }} />
        </div>
        <Bar w={128} h={34} />
      </div>

      <div className="sk-grid-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel">
            <Bar w={64} h={9} />
            <Bar w="62%" h={24} style={{ marginTop: '.5rem' }} />
            <Bar w="44%" h={10} style={{ marginTop: '.45rem' }} />
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <Bar w={86} h={9} />
            <Bar w={168} h={19} style={{ marginTop: '.45rem' }} />
          </div>
          <Bar w={110} h={24} />
        </div>
        <div className="sk-table" style={{ marginTop: '.9rem' }}>
          <div className="sk-table-row sk-table-head">
            {Array.from({ length: 5 }).map((_, index) => (
              <Bar key={index} w={index === 0 ? 48 : 62} h={9} />
            ))}
          </div>
          {Array.from({ length: 10 }).map((_, row) => (
            <div key={row} className="sk-table-row">
              {Array.from({ length: 5 }).map((_, cell) => (
                <Bar key={cell} w={cell === 0 ? '60%' : '74%'} h={11} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
