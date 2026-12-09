export default function BillDetailLoading() {
  return (
    <div className="content-wrap" aria-busy="true" aria-label="Loading bill">
      <span className="sk" style={{ width: 96, height: 11, marginBottom: '.8rem' }} />
      <div className="bill-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span className="sk" style={{ width: 260, height: 9 }} />
          <span className="sk" style={{ width: 92, height: 11 }} />
        </div>

        <span className="sk" style={{ display: 'block', width: '88%', height: 26, marginTop: '1.1rem' }} />
        <span className="sk" style={{ display: 'block', width: '58%', height: 26, marginTop: '.5rem' }} />
        <span className="sk" style={{ display: 'block', width: '46%', height: 10, marginTop: '.9rem' }} />

        <div style={{ display: 'flex', gap: '1.8rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          {[74, 96, 128, 78, 62].map(w => (
            <div key={w} style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
              <span className="sk" style={{ width: w, height: 8 }} />
              <span className="sk" style={{ width: Math.max(48, w - 22), height: 13 }} />
            </div>
          ))}
        </div>

        <div className="bill-sheet-grid">
          <div className="bill-sheet-main" aria-hidden="true">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem' }}>
              <span className="sk" style={{ width: 128, height: 9 }} />
              <span className="sk" style={{ width: 300, height: 20 }} />
            </div>

            {/* the channel */}
            <div style={{ display: 'flex', gap: '.9rem', marginTop: '1.3rem', alignItems: 'center' }} aria-hidden="true">
              {[3, 1, 2].map((grow, i) => (
                <span key={i} className="sk" style={{ flexGrow: grow, flexBasis: 0, height: 12, borderRadius: 99 }} />
              ))}
            </div>

            {/* folded phases */}
            <div style={{ marginTop: '1.6rem', display: 'flex', flexDirection: 'column', gap: '.9rem' }} aria-hidden="true">
              {[0, 1, 2].map(i => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.9rem', padding: '.7rem 0', borderTop: i ? '1px solid var(--border-light)' : 0 }}>
                  <span className="sk" style={{ width: 20, height: 18 }} />
                  <span className="sk" style={{ width: i === 0 ? '52%' : '41%', height: 13 }} />
                  <span style={{ flex: 1 }} />
                  <span className="sk" style={{ width: 74, height: 9 }} />
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem', marginTop: '1.8rem' }} aria-hidden="true">
              <span className="sk" style={{ width: '96%', height: 10 }} />
              <span className="sk" style={{ width: '92%', height: 10 }} />
              <span className="sk" style={{ width: '80%', height: 10 }} />
            </div>
          </div>

          <aside className="bill-side" aria-hidden="true">
            {[0, 1].map(i => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
                <span className="sk" style={{ width: 88, height: 11 }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem 1rem' }}>
                  {Array.from({ length: i === 0 ? 6 : 3 }, (_, s) => (
                    <span key={s} className="sk" style={{ width: s % 3 === 0 ? '72%' : '90%', height: 9 }} />
                  ))}
                </div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  )
}
