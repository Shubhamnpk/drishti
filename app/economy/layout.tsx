import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal economy: GDP, inflation, USD/NPR rate and IMF forecasts',
  description: 'Explore Nepal economic indicators (नेपाल अर्थतन्त्र) from World Bank, IMF and NRB: GDP growth, inflation, remittances, trade, debt and USD/NPR exchange rate.',
  path: '/economy',
  keywords: [
    'Nepal economy',
    'Nepal GDP growth',
    'Nepal inflation rate',
    'USD to NPR rate today',
    'NRB forex rate',
    'IMF forecast Nepal',
    'Nepal remittance data',
    'Nepal public debt',
    'नेपाल अर्थतन्त्र',
    'महङ्गी दर',
  ],
})

export default function EconomyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <DatasetJsonLd
        name="Nepal Macroeconomic Indicators & Forecasts"
        description="World Bank indicators, IMF forecasts through 2030 and Nepal Rastra Bank USD/NPR exchange rates for Nepal."
        path="/economy"
        keywords={['Nepal economy', 'GDP', 'inflation', 'IMF forecast', 'USD NPR exchange rate', 'NRB forex', 'नेपाल अर्थतन्त्र', 'महङ्गी']}
      />
      {children}
    </>
  )
}
