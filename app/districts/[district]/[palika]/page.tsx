import { notFound } from 'next/navigation'
import { DISTRICTS, LOCAL_UNITS } from '@/lib/geo-constants'
import { districtLocalCensusFacts } from '@/lib/palika-census'
import PalikaProfile from './palika-profile'

export default async function PalikaPage({ params }: { params: Promise<{ district: string; palika: string }> }) {
  const { district, palika } = await params
  const parent = DISTRICTS.find(d => d.slug === district)
  if (!parent || !LOCAL_UNITS.some(u => u.slug === palika && u.district === parent.name)) notFound()
  return <PalikaProfile key={`${district}/${palika}`} districtCensus={districtLocalCensusFacts(district)} />
}
