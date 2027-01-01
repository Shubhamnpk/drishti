import type { Metadata } from 'next'
import { CompaniesList } from '@/components/companies/list'
import { companies } from '@/lib/data'
import { symbolForCompany } from '@/lib/companies/symbols'
import { fetchNepseCompanyFinancials, fetchNepseStocks } from '@/lib/nepse'
import { resolveCompanyFinancials, toDirectoryFinancials, type DirectoryFinancials } from '@/lib/financials'
import { pageMetadata } from '@/lib/seo'
import { DatasetJsonLd } from '@/components/seo/dataset-json-ld'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal state-owned companies and public enterprise finances',
  description: 'Browse financial results, profit and loss, revenue, operating status, annual reports and NEPSE market data for Nepal government-owned companies and statutory funds.',
  path: '/companies',
  keywords: [
    'Nepal state owned companies',
    'Nepal public enterprises',
    'Nepal SOE finances',
    'NEA profit Nepal',
    'Nepal Telecom NTC',
    'Nepal Oil Corporation NOC',
    'Nepal Airlines NAC',
    'government companies Nepal',
    'सरकारी संस्थान नेपाल',
    'सार्वजनिक संस्थान',
  ],
})

export default async function CompaniesPage() {
  const [financials, stocks] = await Promise.all([fetchNepseCompanyFinancials(), fetchNepseStocks()])
  const bySymbol = new Map(financials.map(entry => [entry.symbol.toUpperCase(), entry]))
  const trackedListings = companies.flatMap(company => {
    const symbol = symbolForCompany(company.name)
    const stock = symbol ? stocks.find(entry => entry.symbol.toUpperCase() === symbol) : undefined
    return stock ? [{ company: company.name, symbol: stock.symbol, turnover: stock.turnover ?? 0 }] : []
  }).sort((a, b) => b.turnover - a.turnover || a.company.localeCompare(b.company))
  const nepseRanks: Record<string, { rank: number; symbol: string }> = {}
  trackedListings.forEach((listing, index) => {
    nepseRanks[listing.company] = { rank: index + 1, symbol: listing.symbol }
  })

  // One resolver for every entity, live NEPSE filings included.
  const companyFinancials: Record<string, DirectoryFinancials> = Object.fromEntries(
    companies.map(company => {
      const symbol = symbolForCompany(company.name)
      const reports = symbol ? bySymbol.get(symbol)?.reports : undefined
      return [company.name, toDirectoryFinancials(resolveCompanyFinancials(company, reports))] as const
    }),
  )

  return (
    <>
      <DatasetJsonLd
        name="Nepal State-Owned Companies & Public Enterprise Financials"
        description="Annual and quarterly financial disclosures, operating status, revenue, net profit/loss and NEPSE market links for Nepal's public enterprises and statutory funds."
        path="/companies"
        keywords={['Nepal SOE', 'state owned enterprises', 'public enterprises Nepal', 'NEA', 'NTC', 'NOC', 'सरकारी संस्थान']}
      />
      <CompaniesList companyFinancials={companyFinancials} nepseRanks={nepseRanks} />
    </>
  )
}
