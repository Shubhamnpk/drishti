export default function BillDetailLoading() {
  return (
    <div className="content-wrap" aria-busy="true" aria-label="Loading bill">
      <span className="sk" style={{ width: 130, height: 14, marginBottom: '1rem' }} />
      <div className="bill-sheet">
        <span className="sk" style={{ display: 'block', width: 220, height: 11 }} />
        <span className="sk" style={{ display: 'block', width: '75%', height: 40, margin: '1rem 0 .6rem' }} />
        <span className="sk" style={{ display: 'block', width: '50%', height: 14 }} />
        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          {[0, 1, 2, 3, 4].map(i => (
            <span key={i} className="sk" style={{ width: 110, height: 42 }} />
          ))}
        </div>
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '.8rem' }} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <span key={i} className="sk" style={{ display: 'block', width: '100%', height: 22 }} />
          ))}
        </div>
      </div>
    </div>
  )
}
