import { Suspense } from 'react'
import { AgenciesDirectory } from '@/components/agencies-directory'

export default function AgenciesPage() {
  return (
    <main id="main-content">
      <Suspense
        fallback={
          <div className="content-wrap agencies-page" style={{ paddingTop: '1.5rem' }}>
            <div className="sk" style={{ width: 180, height: 14, marginBottom: '.75rem' }} />
            <div className="sk" style={{ width: 'min(380px, 85%)', height: 40, marginBottom: '1.35rem' }} />
            <div className="sk" style={{ width: 'min(420px, 100%)', height: 38, borderRadius: 11, marginBottom: '.9rem' }} />
            <div className="sk" style={{ height: 92, borderRadius: 16, marginBottom: '1.2rem' }} />
            <div className="agencies-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="sk" style={{ height: 138, borderRadius: 15 }} />
              ))}
            </div>
          </div>
        }
      >
        <AgenciesDirectory />
      </Suspense>
    </main>
  )
}
