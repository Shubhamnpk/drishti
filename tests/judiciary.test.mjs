import { describe, expect, test } from 'bun:test'
import { JUDICIARY_ANNUAL, annualCarryoverDifferences, caseMetrics, summarizeCourtRows, summarizeDailyCourtRows, dailyDifference, parseDailyCourtReport } from '../lib/judiciary'
import { sortRows, nextSort } from '../lib/table-sort'
import { readFileSync } from 'node:fs'

const header = ['क्र.स.', 'अदालत', 'पेशी', 'फैसला', 'आदेश', 'स्थगित', 'स्थिति नजनाएको']
const html = (rows, date = '२०८३-०९-१४', columns = header) => `<form><input id="pesi_date" value="${date}" name="pesi_date"></form><table class="record_display" id="judge_report"><thead><tr>${columns.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`

describe('Judiciary source integrity', () => {
  test('official annual table counts and distinct clearance definitions reconcile', () => {
    const expected = [112.22, 107.96, 105.95]
    for (const [index, row] of JUDICIARY_ANNUAL.entries()) {
      const m = caseMetrics(row)
      expect(m.reconciles).toBeTrue()
      expect(m.clearanceRate.toFixed(2)).toBe(expected[index].toFixed(2))
      expect(m.disposalShare.toFixed(2)).toBe(row.publishedDisposalShare.toFixed(2))
      expect(m.clearanceRate).toBeGreaterThan(100)
    }
    expect(caseMetrics({opening:10,filed:0,disposed:1,pending:9}).clearanceRate).toBeNull()
  })
  test('aggregate figures use actual summed denominators, not averages', () => {
    const m = summarizeCourtRows(JUDICIARY_ANNUAL)
    expect(m.opening).toBe(159573)
    expect(m.filed).toBe(211816)
    expect(m.disposed).toBe(226158)
    expect(m.pending).toBe(145231)
    expect(m.reconciles).toBeTrue()
    expect(m.backlogChange).toBe(-14342)
    expect(m.clearanceRate).toBeCloseTo(226158 / 211816 * 100)
  })
  test('adjacent reported carry-over differences stay explicit without imputation', () => {
    const previous = {bs:'2079/80',ad:'2022/23',sourceUrl:'official',reportPage:13,rows:[{...JUDICIARY_ANNUAL[0],pending:27860}]}
    const next = {bs:'2080/81',ad:'2023/24',sourceUrl:'official',reportPage:17,rows:[{...JUDICIARY_ANNUAL[0],opening:28155}]}
    expect(annualCarryoverDifferences([next,previous])).toEqual([{tier:'Supreme Court',previousPeriod:'2079/80',currentPeriod:'2080/81',pending:27860,opening:28155}])
    expect(annualCarryoverDifferences([previous,{...next,bs:'2081/82'}])).toEqual([])
  })
  test('parses date, Unicode numerals and exact published statuses; preserves unaccounted counts', () => {
    const report = parseDailyCourtReport(html([['१','धनकुटा जिल्ला अदालत','६','४','०','१','१'], ['2','काठमाडौं जिल्ला अदालत','692','75','167','30','265'], ['जम्मा:', '698']]))
    expect(report.reportDateBs).toBe('2083-09-14')
    expect(report.rows[0]).toEqual({court:'धनकुटा जिल्ला अदालत',scheduled:6,judgments:4,orders:0,postponed:1,unreported:1,difference:0})
    expect(report.rows[1].difference).toBe(155)
    expect(report.rows.length).toBe(2)
    expect(report.skippedRows).toBe(0)
  })
  test('missing data is null, not zero; actual zero is preserved', () => {
    const report = parseDailyCourtReport(html([['1', 'अछाम जिल्ला अदालत', '4', '0', '&nbsp;', '१', '2']]))
    expect(report.rows[0].judgments).toBe(0)
    expect(report.rows[0].orders).toBeNull()
    expect(report.rows[0].difference).toBeNull()
    expect(dailyDifference(1,[1,2,0,0])).toBe(-2)
  })
  test('daily totals sum only published numbers, preserve explicit zero and incomplete coverage', () => {
    const rows = [
      {court:'A',scheduled:6,judgments:4,orders:0,postponed:1,unreported:1,difference:0},
      {court:'B',scheduled:10,judgments:null,orders:3,postponed:2,unreported:1,difference:null},
      {court:'C',scheduled:0,judgments:0,orders:null,postponed:0,unreported:0,difference:null},
      {court:'D',scheduled:5,judgments:1,orders:1,postponed:1,unreported:1,difference:1},
    ]
    const summary = summarizeDailyCourtRows(rows)
    expect(summary.fields.scheduled).toEqual({total:21,reported:4})
    expect(summary.fields.judgments).toEqual({total:5,reported:3})
    expect(summary.fields.orders).toEqual({total:4,reported:3})
    expect(summary.fields.postponed).toEqual({total:4,reported:4})
    expect(summary.fields.unreported).toEqual({total:3,reported:4})
    expect(summary.missingCourts).toBe(73)
    expect(summary.zeroHearings).toBe(1)
    expect(summary.missingFields).toBe(2)
    expect(summary.discrepancies).toBe(1)
    expect(summarizeDailyCourtRows([]).fields.scheduled).toEqual({total:null,reported:0})
    expect(summarizeDailyCourtRows([rows[2]]).fields.scheduled).toEqual({total:0,reported:1})
    expect(summarizeDailyCourtRows([rows[2]]).fields.orders).toEqual({total:null,reported:0})
  })
  test('daily table sorts and filters full list before ten-row pagination with technical columns opt-in', () => {
    const source = readFileSync('components/judiciary-daily.tsx','utf8')
    expect(source).toContain('rows={visibleRows}')
    expect(source).toContain('filtered.slice(currentPage * PAGE_SIZE')
    expect(source).toContain('dailyColumns.slice(0,5)')
    expect(source).toContain('Report info')
    expect(source).toContain('const PAGE_SIZE = 10')
    expect(source).toContain('Filter court outcomes')
    expect(source).toContain('Daily District Court Activity')
    expect(source).not.toContain('Daily hearings and outcomes')
    expect(source).toContain('/api/judiciary/daily?refresh=1')
  })
  test('market table sort behavior preserves true zero and places unknown court counts last in both directions', () => {
    const rows = [{court:'A',scheduled:0},{court:'B',scheduled:null},{court:'C',scheduled:10},{court:'D',scheduled:3}]
    const accessors = {court:r=>r.court,scheduled:r=>r.scheduled}
    expect(sortRows(rows,{key:'scheduled',dir:1},accessors).map(row=>row.court)).toEqual(['A','D','C','B'])
    expect(sortRows(rows,{key:'scheduled',dir:-1},accessors).map(row=>row.court)).toEqual(['C','D','A','B'])
    expect(nextSort({key:'court',dir:0},'scheduled','number')).toEqual({key:'scheduled',dir:-1})
    expect(rows.map(row=>row.court)).toEqual(['A','B','C','D'])
    for (const path of ['components/judiciary-annual.tsx','components/judiciary-daily.tsx','components/market-board.tsx']) {
      const source=readFileSync(path,'utf8')
      expect(source).toContain("from '@/components/data-table'")
      expect(source).toContain('<DataTable')
      expect(source).toContain('sortRows(')
    }
  })
  test('annual outcome share contains only mutually exclusive finalized and remaining cases', () => {
    const totals=summarizeCourtRows(JUDICIARY_ANNUAL)
    expect(totals.workload).toBe(371389)
    expect(totals.disposed+totals.pending).toBe(totals.workload)
    expect(totals.disposalShare+totals.pending/totals.workload*100).toBeCloseTo(100)
  })
  test('rejects CAPTCHA, anti-bot errors, judge-level schema, duplicate rows and missing report date', () => {
    for (const raw of ['<html>URL rejected</html>', html([], 'not-a-date'), html([], '२०८३-०९-१४', [...header,'थप']), html([['1','अछाम जिल्ला अदालत','1','0','0','0','1'],['2','अछाम जिल्ला अदालत','2','0','0','0','2']])]) expect(parseDailyCourtReport(raw)).toBeNull()
    expect(parseDailyCourtReport(html([['1','व्यक्तिगत नाम','1','0','0','0','1']]))).toBeNull()
    expect(parseDailyCourtReport(html([])).rows).toEqual([])
  })
})