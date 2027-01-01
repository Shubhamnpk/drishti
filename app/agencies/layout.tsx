import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal government agencies directory (सरकारी कार्यालयहरू)',
  description:
    'Search Nepal government agencies: federal ministries, constitutional bodies, provincial ministries, 77 district offices (DAO, DPO, courts, land revenue) and 753 local governments.',
  path: '/agencies',
  keywords: [
    'Nepal government agencies',
    'Nepal ministries list',
    'DAO office Nepal',
    'DPO Nepal',
    'CDO office Nepal',
    'Nepal government directory',
    'सरकारी कार्यालय नेपाल',
    'जिल्ला प्रशासन कार्यालय',
  ],
})

export default function AgenciesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DatasetJsonLd
        name="Nepal Government Agencies & Public Offices Directory"
        description="Directory of federal ministries, constitutional bodies, provincial offices, 77 district administration offices (DAO/DPO) and 753 municipal governments in Nepal."
        path="/agencies"
        keywords={['Nepal government agencies', 'सरकारी कार्यालय', 'DAO Nepal', 'CDO office', 'जिल्ला प्रशासन कार्यालय', 'Nepal ministries']}
      />
      {children}
    </>
  )
}
