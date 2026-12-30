import { expect, test } from 'bun:test'
import { politicalMessage, politicalNumber, politicalPlace, partyResultSummary, partyMapCount } from '../lib/political-locale.ts'
import { translate } from '../lib/i18n.ts'

test('leadership and party presentation is Nepali without rewriting official names or filter values', () => {
  expect(translate(politicalMessage('Political parties'), 'ne')).toBe('राजनीतिक दलहरू')
  expect(translate(politicalMessage('House of Representatives (275)'), 'ne')).toBe('प्रतिनिधिसभा (२७५)')
  expect(translate(politicalMessage('House of Representatives (275)'), 'en')).toBe('House of Representatives (275)')
  expect(translate(politicalMessage('Source title without a translated field'), 'ne')).toBe('Source title without a translated field')
  expect(translate(politicalMessage('Nepali Congress', 'नेपाली कांग्रेस'), 'ne')).toBe('नेपाली कांग्रेस')
  expect(translate(politicalPlace('Dhankuta'), 'ne')).toBe('धनकुटा')
  expect(translate(politicalPlace('Thakre Ward 3', 'Dhading'), 'ne')).toBe('थाक्रे वडा ३')
  expect(translate(politicalNumber('1,234'), 'ne')).toBe('१,२३४')
})


test('Parties filters, sorting, and map details use Nepali labels for all tier choices', () => {
  for (const label of ['Every tier', 'House', 'National Assembly', 'Provincial', 'Local',
    'Most leaders', 'Name, A to Z', 'Most in the House', 'Most in the National Assembly',
    'Most provincial leaders', 'Most local leaders']) {
    expect(politicalMessage(label).en).toBe(label)
    expect(politicalMessage(label).ne).toMatch(/[\u0900-\u097F]/)
  }
  expect(partyResultSummary('3', '12', '', 'National Assembly', 'Name, A to Z').ne)
    .toBe('राष्ट्रिय सभा मा प्रतिनिधित्व भएका १२ मध्ये ३ दल तथा समूह · क्रमबद्ध: नाम (वर्णानुक्रम)')
  expect(partyResultSummary('3', '12', '', 'National Assembly', 'Name, A to Z').en)
    .toBe('3 of 12 parties and groupings with national assembly leaders · sorted by name, a to z')
  expect(partyMapCount('3', '10', 'National Assembly members', 30).ne)
    .toBe('१० मध्ये ३ राष्ट्रिय सभा सदस्य (३०%)')
  expect(politicalMessage('Coloured by each province\u2019s largest National Assembly party.').ne)
    .toMatch(/[\u0900-\u097F]/)
})
