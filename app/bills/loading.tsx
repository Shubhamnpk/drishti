export default function BillsLoading() {
  return (
    <div className="content-wrap" aria-busy="true" aria-label="Loading bills">
      <div className="bills-hero" style={{ marginBottom: '1rem' }}>
        <div>
          <span className="sk" style={{ width: 180, height: 11, background: 'rgba(255,255,255,.2)' }} />
          <span className="sk" style={{ width: '70%', height: 44, margin: '.6rem 0', background: 'rgba(255,255,255,.2)' }} />
          <span className="sk" style={{ width: '55%', height: 13, background: 'rgba(255,255,255,.15)' }} />
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.2rem', flexWrap: 'wrap' }}>
            {[0, 1, 2, 3].map(i => (
              <span key={i} className="sk" style={{ width: 76, height: 38, background: 'rgba(255,255,255,.15)' }} />
            ))}
          </div>
        </div>
      </div>
      <div className="bill-grid" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <span key={i} className="sk" style={{ display: 'block', width: '100%', height: 230, borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
    </div>
  )
}
