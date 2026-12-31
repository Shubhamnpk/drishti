import { notFound } from 'next/navigation'
import { DISTRICTS } from '@/lib/geo-constants'
import { districtLocalCensusFacts } from '@/lib/palika-census'
import DistrictProfile from './district-profile'

export default async function DistrictPage({ params }: { params: Promise<{ district: string }> }) {
  const { district } = await params
  if (!DISTRICTS.some(d => d.slug === district)) notFound()
  return <DistrictProfile key={district} census={districtLocalCensusFacts(district)} />
}
