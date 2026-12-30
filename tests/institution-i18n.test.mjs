import { expect, test } from 'bun:test'
import { INSTITUTION_ORGANOGRAMS } from '../lib/institution-organograms.ts'
import { INSTITUTION_RANKS } from '../lib/institution-ranks.ts'
import { RANK_DETAILS } from '../lib/institution-rank-details.ts'
import { institutionMessage, hasInstitutionTranslation } from '../lib/institution-locale.ts'

for (const institution of ['nepal-police','nepal-army']) {
  test(institution + ' has Nepali display coverage for every explanatory record and public chart rank', () => {
    const chart = INSTITUTION_ORGANOGRAMS[institution]
    const ranks = INSTITUTION_RANKS[institution]
    const check = (value, existing) => {
      if (!value) return
      const localized = institutionMessage(value, existing)
      expect(localized.en).toBe(value)
      expect(hasInstitutionTranslation(value, existing)).toBe(true)
      expect(/[\u0900-\u097f]/.test(localized.ne)).toBe(true)
    }
    check(chart.title, chart.nepali)
    check(chart.description)
    check(chart.oversight.title, chart.oversight.nepali)
    check(chart.oversight.relationship)
    check(chart.oversight.source.title)
    check(chart.leader.title, chart.leader.nepali)
    check(chart.leader.summary)
    check(chart.leader.source.title)
    check(chart.image.alt)
    for (const branch of chart.branches) {
      check(branch.title, branch.nepali)
      check(branch.summary)
      check(branch.source.title)
      for (const office of branch.offices) {
        check(office.title, office.nepali)
        check(office.summary)
      }
    }
    if(chart.notes) {
      check(chart.notes.title)
      check(chart.notes.body)
      check(chart.notes.source.title)
    }
    for (const group of ranks.groups) {
      check(group.title)
      for (const [english, nepali] of group.ranks) {
        check(english,nepali)
        const detail = RANK_DETAILS[institution][english]
        check(detail.meaning)
        check(detail.connection.kind)
        check(detail.connection.title)
        check(detail.connection.context)
      }
    }
    check(ranks.note)
    ranks.sources.forEach(source => check(source.title))
    expect(institutionMessage(chart.leader.holder).ne).toBe(chart.leader.holder)
  })
}
