import { describe, expect, test } from 'bun:test'
import { createSearchRanker, expandQuerySynonyms, normalizeSearchText, prepareSearchFields, rankPreparedFields, rankSearchFields, relatedSearchSuggestions } from '../lib/search-ranking'

describe('query relevance and fast ranker', () => {
  test('multi-word synonym expansion retains the specific subject', () => {
    const variants = expandQuerySynonyms('map of London')
    expect(variants.length).toBeGreaterThan(0)
    expect(variants.every(v => v.includes('london'))).toBe(true)
    expect(rankSearchFields('map of London', [{ text: 'National map', weight: 1.25 }, { text: 'Interactive atlas of Nepal', weight: .5 }])).toBe(0)
  })
  test('natural-language filler does not block a grounded result', () => {
    expect(rankSearchFields('show me the population of Nepal', [{ text: 'Nepal profile', weight: 1 }, { text: 'population census', weight: .5 }])).toBeGreaterThan(0)
    expect(rankSearchFields('what is NEPSE', [{ text: 'NEPSE Market', weight: 1 }])).toBeGreaterThan(0)
    expect(rankSearchFields('power map', [{ text: 'Institutional organogram', weight: 1 }])).toBeGreaterThan(0)
  })
  test('fuzzy names and exact matches keep normal ranking', () => {
    const exact = rankSearchFields('Kathmandu', [{ text: 'Kathmandu', weight: 1 }])
    const typo = rankSearchFields('Kathmadu', [{ text: 'Kathmandu', weight: 1 }])
    expect(exact).toBeGreaterThan(typo)
    expect(typo).toBeGreaterThan(0)
    expect(rankSearchFields('XYZ', [{ text: 'Kathmandu', weight: 1 }])).toBe(0)
  })
  test('Unicode Nepali search preserves letters and converts only Nepali digits', () => {
    expect(normalizeSearchText('ＮＨ१७')).toBe('nh17')
    expect(normalizeSearchText('क\u200Dाठमाडौँ')).toBe(normalizeSearchText('काठमाडौँ'))
    expect(normalizeSearchText('धनकुटा जिल्ला १२')).toBe('धनकुटा जिल्ला 12')
    expect(rankSearchFields('नेप्से', [{ text: 'NEPSE Market', weight: 1 }])).toBeGreaterThan(0)
    expect(rankSearchFields('NH१७', [{ text: 'NH17', weight: 1 }])).toBeGreaterThan(0)
    expect(rankSearchFields('धनकुटा', [{ text: 'Dhankuta', weight: 1 }, { text: 'धनकुटा', weight: 1 }]))
      .toBe(rankSearchFields('Dhankuta', [{ text: 'Dhankuta', weight: 1 }, { text: 'धनकुटा', weight: 1 }]))
    expect(rankSearchFields('nonexistentnepali', [{ text: 'धनकुटा', weight: 1 }])).toBe(0)
  })
  test('shared scorer is equivalent to the one-off scorer', () => {
    const query = normalizeSearchText('what is the population of Nepal')
    const alternatives = expandQuerySynonyms(query)
    const rank = createSearchRanker(query, alternatives)
    const fields = ['Nepal population', 'Nepal profile', 'National map', 'Census statistics', 'Kathmandu'].map(text => prepareSearchFields([{ text, weight: 1 }]))
    expect(fields.map(rank)).toEqual(fields.map(f => rankPreparedFields(query, f, alternatives)))
  })
  test('recovery suggestions come from indexed labels and relevant terms', () => {
    const labels = ['Dhankuta', 'District Administration Office Dhankuta', 'National map', 'Nepal profile', 'Kathmandu']
    const suggestions = relatedSearchSuggestions('map of Dhankuta unknown extra', labels)
    expect(suggestions).toEqual(['Dhankuta', 'District Administration Office Dhankuta'])
    expect(relatedSearchSuggestions('zzzzzzq noindexedresult', labels)).toEqual([])
  })
})
