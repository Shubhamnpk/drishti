import type { Company, CompanyFinancialFiling } from '@/lib/types'

type CompanyFilingSource = Pick<Company, 'name' | 'source'> & Partial<Pick<Company, 'financialFilings'>>

const mofReviewUrl = 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B8%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B5%E0%A4%9C%E0%A4%A8%E0%A4%BF%E0%A4%95%20%E0%A4%B8%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%A5%E0%A4%BE%E0%A4%A8%E0%A4%95%E0%A5%8B%20%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%95%20%E0%A4%B8%E0%A5%8D%E0%A4%A5%E0%A4%BF%E0%A4%A4%E0%A4%BF%20%E0%A4%B8%E0%A4%AE%E0%A5%80%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A9_jrzz0ip.pdf'

const ministryReview = (entity: string): CompanyFinancialFiling => ({
  title: 'Annual Status Review of Public Institutions 2083',
  period: 'FY 2081/82',
  source: `Ministry of Finance · ${entity}`,
  sourceUrl: mofReviewUrl,
  publishedAt: '2026-05-27',
  status: 'Annual report',
  note: 'The Ministry’s FY 2083 review reports FY 2081/82 accounts. Some are provisional where a final audit was not complete; the review lists each enterprise’s latest final-audit year. These are Ministry-reported figures, not necessarily audited statements.',
})

/**
 * Curated filings live in `lib/financials/records.json` together with
 * the figures they report. The Ministry of Finance review is the one generated
 * record: every entity summarised from the Ministry tables gets the same
 * consolidated document, so it is a rule rather than 30 duplicated rows.
 */
export function getCompanyFinancialFilings(company: CompanyFilingSource): CompanyFinancialFiling[] {
  const fallback = /ministry of finance|mof/i.test(company.source) ? [ministryReview(company.name)] : []
  const seen = new Set<string>()
  return [...(company.financialFilings ?? []), ...fallback]
    .filter(filing => {
      const key = `${filing.title}|${filing.period}|${filing.sourceUrl.split('#')[0]}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

export function formatCompanyUpdatedDate(date: string | null): string {
  if (!date) return 'Date not published'
  const [year, month, day] = date.split('-').map(Number)
  const monthName = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]
  return monthName ? `${monthName} ${day}, ${year}` : date
}
