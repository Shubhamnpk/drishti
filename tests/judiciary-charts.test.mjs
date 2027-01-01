import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JudiciaryHistoryCharts, JudiciaryDispositionBar, judiciaryChartCsv } from '../components/judiciary/charts'
import { JUDICIARY_LATEST, summarizeCourtRows } from '../lib/judiciary'
import { JUDICIARY_HISTORY } from '../lib/judiciary-history'

const periods=[...JUDICIARY_HISTORY.map(item=>({...item,reportEndPage:item.reportPages[1]})),JUDICIARY_LATEST]
const scope='Supreme Court'
const history=periods.map(period=>({period,totals:summarizeCourtRows(period.rows.filter(row=>row.id==='supreme'))}))
describe('interactive judiciary history charts',()=>{
  test('five fiscal periods, same count scale and accessible figure targets',()=>{
    const html=renderToStaticMarkup(createElement(JudiciaryHistoryCharts,{history,tierLabel:scope}))
    expect(html).toContain('Pending at start (bars) and at year-end (line)')
    expect(html).toContain('New cases filed vs finalized')
    expect(html).toContain('Analyze Cases still pending at year-end')
    expect(html).toContain('Analyze New cases filed vs finalized')
    expect((html.match(/role="button"/g)||[]).length).toBe(10)
    expect((html.match(/tabindex="0"/g)||[]).length).toBe(10)
    expect(html).toContain('FY 2080/81: Pending at start 28,155, Pending at year-end 25,481')
    expect(html).toContain('FY 2081/82: Newly filed 13,866, Finalized 15,561')
  })
  test('hero segments are independently focusable with accurate counts',()=>{
    const html=renderToStaticMarkup(createElement(JudiciaryDispositionBar,{counts:history.at(-1).totals,period:'2081/82'}))
    expect(html).toContain('Finalized: 15,561 cases (39.55%)')
    expect(html).toContain('Left pending: 23,786 cases (60.45%)')
    expect((html.match(/<button/g)||[]).length).toBe(2)
  })
  test('CSV uses exact fiscal-year data, scope and individual PDF sources',()=>{
    const csv=judiciaryChartCsv(history,scope)
    expect(csv.split('\r\n').length).toBe(6)
    expect(csv).toContain('fiscal_year_bs,fiscal_year_ad,court_scope,pending_start,new_cases_filed,finalized,pending_end')
    expect(csv).toContain('2080/81,2023/24,Supreme Court,28155,11641,14315,25481')
    expect(csv).toContain('2081/82,2024/25,Supreme Court,25481,13866,15561,23786')
    for(const item of history) expect(csv).toContain(item.period.sourceUrl)
  })
})
import { chartTooltipPosition } from '../components/chart-tooltip'
import { ChartAnalysisDialog, ChartAnalysisExport, ChartAnalysisSplit } from '../components/chart-analysis-dialog'
import { EconomyModal } from '../components/economy-modal'
import { ChartModal } from '../components/census/top-chart'
import { Scale } from 'lucide-react'

describe('shared chart analysis UI',()=>{
  test('reusable tooltip follows anchor and flips at viewport edge',()=>{
    expect(chartTooltipPosition({x:100,y:100},180,80,800,600)).toEqual({left:114,top:114})
    expect(chartTooltipPosition({x:760,y:570},180,80,800,600)).toEqual({left:566,top:476})
    expect(chartTooltipPosition({x:10,y:10},350,250,320,240)).toEqual({left:8,top:8})
  })
  test('original population modal uses the same split and share controls',()=>{
    const html=renderToStaticMarkup(createElement(ChartModal,{title:'Population groups',placeLabel:'Nepal',countUnit:'people',segments:[{label:'Group A',pct:60,count:60,color:'#0d7c5f'},{label:'Group B',pct:40,count:40,color:'#547da9'}],initialIndex:0,onClose(){},chartKind:'bars'}))
    expect(html).toContain('data-chart-analysis-split')
    expect(html).toContain('aria-label="Share and export"')
    expect(html).toContain('Population groups')
    expect(html).toContain('Census 2021')
    expect(html).toContain('<table')
  })
  test('original Economy retains time range, chart-type, data-view and share controls',()=>{
    const html=renderToStaticMarkup(createElement(EconomyModal,{modal:{label:'Indicator',value:'42',unit:'cases',data:[{year:'2024',value:42}],color:'#0d7c5f',icon:Scale,sourceName:'Test source',sourceUrl:'https://example.com'},imfSource:null,onClose(){}}))
    expect(html).toContain('aria-label="Time range"')
    expect(html).toContain('aria-label="Chart type"')
    expect(html).toContain('aria-label="Data view"')
    expect(html).toContain('aria-label="Share and export"')
    expect(html).toContain('Test source')
  })
})
