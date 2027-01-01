import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BillsBoard } from '../components/bills/board'
import { billLatestUpdate, inferBillStepDate } from '../lib/parliament'
import { billActualUpdateDate, billLatestActivityDate, billRegistrationAge, sortBills, validBillDate } from '../lib/bill-sorting'

const bill = (id, registeredDate, lastUpdatedDate, extra={}) => ({
  id, registrationNo:1, registrationNoRaw:'1', title:id,
  category:'ordinary', kind:'original', status:'in_progress', originHouse:'hor',
  sessionLabel:null, registeredLabel:null, registeredDate, currentHouse:'hor',
  currentStageLabel:'Introduction', progressDone:1, progressTotal:6,
  sourceUrl:'https://digital.parliament.gov.np/bills/'+id,
  lastUpdatedDate, lastUpdatedStage:'Introduction', ...extra,
})
const recentRegistration = bill('newly-registered','2026-12-28','2026-12-28')
const recentUpdate = bill('recently-updated','2026-07-01','2026-12-29')
const olderUpdate = bill('older-update','2026-05-01','2026-12-20')
const badUpdate = bill('older-date','2026-12-25','2026-12-15')
const undated = bill('undated',null,null)
const fixtures = [recentRegistration, olderUpdate, badUpdate, recentUpdate, undated]
const ids = bills => bills.map(item=>item.id)

describe('bill chronology', () => {
  test('Latest combines actual update and new registration dates; no input mutation', () => {
    expect(ids(sortBills(fixtures))).toEqual(['recently-updated','newly-registered','older-date','older-update','undated'])
    expect(ids(fixtures)).toEqual(['newly-registered','older-update','older-date','recently-updated','undated'])
    expect(billLatestActivityDate(badUpdate)).toBe('2026-12-25')
  })
  test('Latest updated ranks dated progress over registrations without labeling fallback as an update', () => {
    expect(ids(sortBills(fixtures,'updated'))).toEqual(['recently-updated','older-update','newly-registered','older-date','undated'])
    expect(billActualUpdateDate(recentRegistration)).toBeNull()
    expect(billActualUpdateDate(badUpdate)).toBeNull()
    expect(billActualUpdateDate(recentUpdate)).toBe('2026-12-29')
    expect(billActualUpdateDate(bill('unknown-registration',null,'2026-12-29'))).toBe('2026-12-29')
  })
  test('Preserves registration, alphabetic and progress sorts', () => {
    expect(ids(sortBills(fixtures,'newest'))).toEqual(['newly-registered','older-date','recently-updated','older-update','undated'])
    expect(ids(sortBills(fixtures,'oldest'))).toEqual(['undated','older-update','recently-updated','older-date','newly-registered'])
    expect(ids(sortBills(fixtures,'title'))).toEqual(['newly-registered','older-date','older-update','recently-updated','undated'])
    const progressed = {...olderUpdate,progressDone:5}
    expect(ids(sortBills([recentUpdate,progressed],'progress'))).toEqual(['older-update','recently-updated'])
  })
  test('Rejects malformed dates and supports valid leap days', () => {
    expect(validBillDate('2024-02-29')).toBe('2024-02-29')
    for (const date of ['2026-02-30','2023-02-29','2026-13-01','2026-3-1','Invalid',null]) expect(validBillDate(date)).toBeNull()
    expect(billLatestActivityDate(bill('bad-update','2026-12-25','2026-12-32'))).toBe('2026-12-25')
  })
})

describe('registration age in Nepal', () => {
  test('NPT midnight, not UTC or device timezone, changes age', () => {
    const item = bill('npt','2026-12-29',null)
    expect(billRegistrationAge(item,new Date('2026-12-28T18:14:59Z'))).toBeNull()
    expect(billRegistrationAge(item,new Date('2026-12-28T18:15:00Z'))).toBe('Registered today')
    expect(billRegistrationAge(item,new Date('2026-12-29T18:15:00Z'))).toBe('Registered 1 day ago')
    expect(billRegistrationAge(item,new Date('2027-02-12T05:00:00Z'))).toBe('Registered 45 days ago')
  })
  test('Hides completed, invalid, missing, and future dates', () => {
    const now = new Date('2026-12-29T00:00:00Z')
    expect(billRegistrationAge({...recentRegistration,status:'completed'},now)).toBeNull()
    expect(billRegistrationAge(bill('invalid','2026-02-30',null),now)).toBeNull()
    expect(billRegistrationAge(undated,now)).toBeNull()
    expect(billRegistrationAge(bill('future','2026-12-30',null),now)).toBeNull()
  })
})

describe('Bills board entry point', () => {
  test('Default selects Latest; cards follow combined chronology and only valid in-progress ages appear', () => {
    const completed = bill('completed-fixture','2026-01-02','2026-01-10',{status:'completed'})
    const html = renderToStaticMarkup(createElement(BillsBoard,{bills:[...fixtures,completed]}))
    expect(html).toContain('value="latest" selected="">Latest</option>')
    expect(html).toContain('value="updated">Latest updated</option>')
    const cards = html.split('class="bill-grid"')[1]
    expect(cards.indexOf('/bills/recently-updated')).toBeLessThan(cards.indexOf('/bills/newly-registered'))
    expect(cards.indexOf('/bills/newly-registered')).toBeLessThan(cards.indexOf('/bills/older-update'))
    const segments = cards.split('<article ')
    const registeredCard = segments.find(card=>card.includes('/bills/newly-registered'))
    const updatedCard = segments.find(card=>card.includes('/bills/recently-updated'))
    const completedCard = segments.find(card=>card.includes('/bills/completed-fixture'))
    const undatedCard = segments.find(card=>card.includes('/bills/undated'))
    expect(registeredCard).toContain('Registered 28 Dec 2026')
    expect(registeredCard).not.toContain('Updated 28 Dec 2026')
    expect(updatedCard).toContain('Updated 29 Dec 2026')
    expect(completedCard).not.toMatch(/Registered (?:today|\d+ days? ago)/)
    expect(undatedCard).not.toMatch(/Registered (?:today|\d+ days? ago)/)
    expect(cards).toContain('Registration not recorded')
  })
})


describe('real Parliament out-of-order stage date regression', () => {
  const today = '2026-12-29'
  const cursor = (registered, now=today) => ({
    registered, today:now, year:Number(registered.slice(0,4)), prevMonth:Number(registered.slice(5,7))-1,
  })
  test('September then August then September does not invent 2027', () => {
    const c = cursor('2026-08-14')
    expect([[8,14],[7,14],[8,9],[8,11],[8,30]].map(([m,d])=>inferBillStepDate(c,m,d))).toEqual([
      '2026-09-14','2026-08-14','2026-09-09','2026-09-11','2026-09-30',
    ])
  })
  test('September committee then July certification is same-year, not future', () => {
    const c = cursor('2026-06-19')
    expect([[5,19],[6,4],[8,8],[6,9],[6,9]].map(([m,d])=>inferBillStepDate(c,m,d))).toEqual([
      '2026-06-19','2026-07-04','2026-09-08','2026-07-09','2026-07-09',
    ])
  })
  test('Real December-to-January rollover works only when the dates have been reached', () => {
    const c = cursor('2025-12-20')
    expect(inferBillStepDate(c,11,28)).toBe('2025-12-28')
    expect(inferBillStepDate(c,0,8)).toBe('2026-01-08')
    const future = cursor('2026-12-20')
    expect(inferBillStepDate(future,0,8)).toBeNull()
    expect(inferBillStepDate(future,11,30)).toBeNull()
    expect(inferBillStepDate(future,11,28)).toBe('2026-12-28')
  })
  test('Latest and Updated reject unsupported future dates, retaining registration', () => {
    const fixtures = [
      bill('sept-bad','2026-08-14','2027-09-30'),
      bill('jul-bad','2026-06-19','2027-07-09'),
      bill('dec-28','2026-12-22','2026-12-28'),
      bill('future-reg','2027-01-01','2027-01-01'),
    ]
    for(const sort of ['latest','updated']) expect(ids(sortBills(fixtures,sort,today))).toEqual(['dec-28','sept-bad','jul-bad','future-reg'])
    expect(billActualUpdateDate(fixtures[0],today)).toBeNull()
    expect(billLatestActivityDate(fixtures[0],today)).toBe('2026-08-14')
  })
  test('Latest reached event skips future, upcoming, and invalid dates', () => {
    const detail = {
      registeredDate:'2026-06-19',
      currentStageLabel:'Registration',
      phases:[{processes:[{steps:[
        {state:'completed',dateIso:'2026-09-08',title:'Committee discussion'},
        {state:'completed',dateIso:'2026-07-09',title:'Certification'},
        {state:'completed',dateIso:'2027-09-30',title:'Mistaken year'},
        {state:'upcoming',dateIso:'2026-12-28',title:'Not reached'},
        {state:'current',dateIso:'2026-12-32',title:'Invalid date'},
      ]}]}],
    }
    expect(billLatestUpdate(detail,today)).toEqual({dateIso:'2026-09-08',stageTitle:'Committee discussion'})
  })
})

import { billSummaryGroups, billSummaryParts, billSummaryStatements } from '../lib/parliament'

test('dense official summaries become readable without changing their words or references', () => {
  const original = 'The main purpose is to update ministry names (Preamble, Page 1). This bill amends the National Inclusive Commission Act (Section 6), the Indigenous Nationalities Commission Act (Section 7), and the Muslim Commission Act (Section 12) (Explanatory Note). It shall come into force upon authentication (Section 1, Subsection 2, Page 1).'
  const statements = billSummaryStatements([original])
  expect(statements).toHaveLength(3)
  expect(statements.join(' ')).toBe(original)
  expect(billSummaryParts(statements[1]).filter(part => part.reference).map(part => part.text)).toEqual(['(Section 6)', '(Section 7)', '(Section 12)', '(Explanatory Note)'])
  for (const statement of statements) expect(billSummaryParts(statement).map(part => part.text).join('')).toBe(statement)
})

test('existing paragraphs, uncited prose, nested section references and Nepali punctuation remain intact', () => {
  expect(billSummaryStatements(['', 'Uncited prose. Another sentence.', 'A proposal (Section 3(1), Page 8). The draft continues.', 'यो विधेयक हो (दफा १)। अर्को विवरण (दफा २)।'])).toEqual(['Uncited prose. Another sentence.', 'A proposal (Section 3(1), Page 8).', 'The draft continues.', 'यो विधेयक हो (दफा १)।', 'अर्को विवरण (दफा २)।'])
  expect(billSummaryParts('A proposal (Section 3(1), Page 8).')).toEqual([{text: 'A proposal ', reference: false}, {text: '(Section 3(1), Page 8)', reference: true}, {text: '.', reference: false}])
  expect(billSummaryParts('A term (ordinary aside).')).toEqual([{text: 'A term (ordinary aside).', reference: false}])
  expect(billSummaryParts('यो विधेयक हो (दफा १)।').filter(part => part.reference)).toEqual([{text:'(दफा १)', reference:true}])
  expect(billSummaryStatements([])).toEqual([])
})


test('groups the supplied order of purpose, amendments, fiscal note and commencement without losing content', () => {
  const statements = ['The name of this bill is Example (Section 1).', 'The main purpose is to update ministry names (Preamble).', 'This bill amends a law (Section 2).', 'It amends another law (Section 3).', 'No additional liability (Financial Note).', 'This Act shall come into force upon authentication (Section 1, Subsection 2).']
  const groups = billSummaryGroups(statements)
  expect(groups.map(group => group.kind)).toEqual(['purpose','provisions','financial','commencement'])
  expect(groups.map(group => group.statements.length)).toEqual([2,2,1,1])
  expect(groups.flatMap(group => group.statements)).toEqual(statements)
  expect(billSummaryGroups([statements[0],statements[5],statements[2]]).flatMap(group => group.statements)).toEqual([statements[0],statements[5],statements[2]])
})
