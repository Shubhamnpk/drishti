import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

/** Common market breadcrumb link used across quote, sector and fund pages. */
export function MarketBackLink() {
  return (
    <Link href="/market" aria-label="Back to market" style={{ display: 'inline-flex', alignItems: 'center', gap: '.3rem', color: 'inherit', textDecoration: 'none' }}><ArrowLeft size={14} /> Market</Link>
  )
}
