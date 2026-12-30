import { describe, expect, test } from 'bun:test'
import { translate, normalizeNepaliDigits } from '../lib/i18n'
import { billsMessages, billsMessage, billAgeMessage, billDateMessage } from '../lib/bills-messages'
import { judiciaryMessages, judiciaryMessage } from '../lib/judiciary-messages'
import { procurementMessages, procurementMessage, procurementNumberMessage, procurementStatusMessage } from '../lib/procurement-messages'
describe('tracker localization dictionaries',()=>{
  test('same substitutions in both languages, with visible localized copy',()=>{
    const fields=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort()
    for(const dict of [billsMessages,judiciaryMessages,procurementMessages])for(const message of Object.values(dict)){
      expect(message.en.trim()).not.toBe('')
      expect(message.ne.trim()).not.toBe('')
      expect(fields(message.ne)).toEqual(fields(message.en))
    }
  })
  test('known legal, judicial and tender display labels translate; unknown official records remain unchanged',()=>{
    expect(billsMessage('House of Representatives').ne).toBe('प्रतिनिधि सभा')
    expect(judiciaryMessage('High Courts').ne).toBe('उच्च अदालतहरू')
    expect(procurementStatusMessage('PUBLISHED').ne).toBe('प्रकाशित')
    for(const lookup of [billsMessage,judiciaryMessage,procurementMessage]){
      expect(lookup('Official record title').ne).toBe('Official record title')
    }
  })
  test('date, registration age and exact source count formatting',()=>{
    expect(billDateMessage('2026-12-28')).toEqual({en:'28 Dec 2026',ne:'२८/१२/२०२६'})
    expect(billDateMessage('2026-09-03')).toEqual({en:'3 Sep 2026',ne:'०३/०९/२०२६'})
    expect(billAgeMessage('Registered 7 days ago').ne).toBe('७ दिनअघि दर्ता')
    expect(translate(billsMessages['{count} of {total} bills'],'ne',{count:'४८',total:'४८'})).toBe('४८ मध्ये ४८ विधेयक')
    expect(normalizeNepaliDigits(procurementNumberMessage(5035).ne).replace(/,/g,'')).toBe('5035')
  })
})
