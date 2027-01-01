import { test, expect } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { companies } from '../lib/data'
import { companyShortName, companySearchNames } from '../lib/companies/messages'
import { companyDescriptions } from '../lib/companies/descriptions'
import { resolveCompanyFinancials } from '../lib/financials'
import { DocumentProvider } from '../components/documents/provider'
import { CompanyMarketProvider, CompanyInfoSection, CompanyMarketLink, MarketSection, FilingsSection } from '../components/companies/market'

test('all companies have useful bilingual information without live data', () => {
  expect(Object.keys(companyDescriptions)).toHaveLength(companies.length)
  for (const company of companies) {
    const about = companyDescriptions[company.name]
    expect(about.en.length).toBeGreaterThan(25)
    expect(about.ne).toMatch(/[\u0900-\u097f]/)
    const html = renderToStaticMarkup(createElement(CompanyMarketProvider, { company }, createElement(CompanyInfoSection, { company })))
    expect(html).toContain(about.en.replaceAll("'", '&#x27;'))
    expect(html).not.toContain('Unlisted on NEPSE')
  }
})
test('unmatched/pending market section and shortcuts are omitted without hiding filings', () => {
  const company = companies.find(c => c.name === 'Civil Aviation Authority of Nepal')
  const market = {stock:null, reports:null, profile:null, history:null, rank:null, indexLine:null, loading:true, notListed:false, financials:resolveCompanyFinancials(company,null)}
  expect(renderToStaticMarkup(createElement(MarketSection,{market}))).toBe('')
  expect(renderToStaticMarkup(createElement(MarketSection,{market:{...market,loading:false,notListed:true}}))).toBe('')
  expect(renderToStaticMarkup(createElement(CompanyMarketProvider,{company}, createElement(CompanyMarketLink)))).toBe('')
  const html = renderToStaticMarkup(createElement(DocumentProvider, {}, createElement(CompanyMarketProvider,{company}, createElement(FilingsSection,{company}))))
  expect(html).toContain('FINANCIAL RECORDS')
  expect(html).not.toContain('Annual results and filings')
})
test('directory names stay short, unique and searchable by the original name', () => {
  const names = companies.map(company => companyShortName(company.name))
  expect(new Set(names).size).toBe(companies.length)
  for (const company of companies) {
    expect(companyShortName(company.name).length).toBeLessThanOrEqual(company.name.length)
    expect(companySearchNames(company.name)).toContain(company.name)
    expect(companySearchNames(company.name)).toContain(companyShortName(company.name))
  }
  expect(companyShortName('Nepal Water Supply Corporation')).toBe('Nepal Water Supply')
  expect(companyShortName('Securities Board of Nepal (SEBON)')).toBe('SEBON')
  expect(companySearchNames('Nepal Electricity Authority')).toContain('NEA')
})
