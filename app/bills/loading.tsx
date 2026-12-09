export default function BillsLoading() {
  return (
    <div className="content-wrap" aria-busy="true" aria-label="Loading bills">
      <div className="bills-hero" style={{ marginBottom: '.75rem' }}>
        <div className="bills-hero-grid">
          <div className="bills-hero-copy">
            <span className="sk" style={{ width: 210, height: 10, background: 'rgba(255,255,255,.22)' }} />
            <span className="sk" style={{ width: '82%', height: 30, margin: '1rem 0 .5rem', background: 'rgba(255,255,255,.22)' }} />
            <span className="sk" style={{ width: '62%', height: 30, marginBottom: '.9rem', background: 'rgba(255,255,255,.22)' }} />
            <span className="sk" style={{ width: '88%', height: 11, background: 'rgba(255,255,255,.13)' }} />
            <span className="sk" style={{ width: '54%', height: 11, marginTop: '.45rem', background: 'rgba(255,255,255,.13)' }} />
            <div style={{ display: 'flex', gap: '2rem', marginTop: '1.4rem', flexWrap: 'wrap' }}>
              {[52, 62, 76, 58].map(w => (
                <div key={w} style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                  <span className="sk" style={{ width: w, height: 8, background: 'rgba(255,255,255,.13)' }} />
                  <span className="sk" style={{ width: w - 18, height: 20, background: 'rgba(255,255,255,.22)' }} />
                </div>
              ))}
            </div>
          </div>

          <div className="bills-hero-recent" aria-hidden="true">
            <span className="sk" style={{ width: 160, height: 9, background: 'rgba(255,255,255,.15)' }} />
            {[0, 1, 2].map(i => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '.35rem', marginTop: '.7rem' }}>
                <span className="sk" style={{ width: '92%', height: 11, background: 'rgba(255,255,255,.15)' }} />
                <span className="sk" style={{ width: '58%', height: 8, background: 'rgba(255,255,255,.1)' }} />
              </div>
            ))}
          </div>

          <div className="bills-hero-source" aria-hidden="true">
            <span className="sk" style={{ width: 190, height: 9, background: 'rgba(255,255,255,.13)' }} />
            <span className="sk" style={{ width: 90, height: 9, background: 'rgba(255,255,255,.13)' }} />
          </div>
        </div>
      </div>

      <div className="bills-directory">
        <div className="bills-directory-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '.45rem' }}>
            <span className="sk" style={{ width: 110, height: 9 }} />
            <span className="sk" style={{ width: 240, height: 20 }} />
          </div>
          <span className="sk" style={{ width: 84, height: 10 }} />
        </div>

        <div className="bills-status-chips" aria-hidden="true">
          {[104, 96, 92].map(w => (
            <span key={w} className="sk" style={{ width: w, height: 30, borderRadius: 20 }} />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '.5rem', marginTop: '.9rem', flexWrap: 'wrap' }} aria-hidden="true">
          <span className="sk" style={{ flex: '1 1 260px', height: 38 }} />
          {[128, 118, 110].map(w => (
            <span key={w} className="sk" style={{ width: w, height: 38 }} />
          ))}
        </div>

        <div className="bill-grid" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className="sk-card">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="sk" style={{ width: 34, height: 15 }} />
                <span className="sk" style={{ width: 74, height: 11 }} />
              </div>
              <span className="sk" style={{ width: '94%', height: 14, marginTop: '.2rem' }} />
              <span className="sk" style={{ width: '72%', height: 14 }} />
              <span className="sk" style={{ width: '86%', height: 9, marginTop: '.15rem' }} />
              <div style={{ display: 'flex', gap: 3, marginTop: '.45rem' }}>
                {Array.from({ length: 11 }, (_, s) => (
                  <span key={s} className="sk" style={{ flex: 1, height: 4, borderRadius: 3 }} />
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '.15rem' }}>
                <span className="sk" style={{ width: 70, height: 8 }} />
                <span className="sk" style={{ width: 48, height: 8 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
