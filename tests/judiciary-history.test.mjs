
import { describe, expect, test } from 'bun:test'
import { JUDICIARY_HISTORY } from '../lib/judiciary-history'
import { JUDICIARY_ANNUAL, caseMetrics } from '../lib/judiciary'
describe('official historical annual judiciary data', () => {
  test('four verified earlier fiscal years with three court tiers, references and arithmetic', () => {
    expect(JUDICIARY_HISTORY.map(y=>y.bs)).toEqual(['2077/78','2078/79','2079/80','2080/81'])
    for (const y of JUDICIARY_HISTORY) {
      expect(y.rows.map(r=>r.id)).toEqual(['supreme','high','district'])
      expect(y.sourceUrl).toContain('supremecourt.gov.np/')
      expect(y.reportPages).toEqual([y.reportPage,y.reportPage+1])
      for (const row of y.rows) {
        expect(caseMetrics(row).reconciles).toBe(true)
        expect(Math.abs(caseMetrics(row).disposalShare-row.publishedDisposalShare)).toBeLessThan(.02)
        expect(y.reportPages).toContain(row.sourcePage)
      }
    }
  })
  test('preserve single printed Supreme opening discrepancy; all other cross-year balances match', () => {
    const years=[...JUDICIARY_HISTORY,{bs:'2081/82',rows:JUDICIARY_ANNUAL}]
    const diffs=[]
    for(let i=1;i<years.length;i++)for(let j=0;j<3;j++){
      const difference=years[i].rows[j].opening-years[i-1].rows[j].pending
      if(difference)diffs.push([years[i].bs,years[i].rows[j].id,difference])
    }
    expect(diffs).toEqual([['2080/81','supreme',295]])
  })
})

