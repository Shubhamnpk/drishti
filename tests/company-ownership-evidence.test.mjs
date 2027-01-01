import { describe, expect, test } from 'bun:test'
import { companies } from '../lib/data'
import { companyProfiles } from '../lib/companies/profiles'

describe('Dated company ownership evidence', () => {
  test('all 39 records have dated, linked ownership or statutory evidence', () => {
    expect(companies).toHaveLength(39)
    expect(Object.keys(companyProfiles)).toHaveLength(39)
    for (const company of companies) {
      const profile = companyProfiles[company.name]
      expect(profile.ownershipContext).toBeTruthy()
      expect(profile.ownershipAsOf).toMatch(/\d{4}/)
      expect(profile.ownershipSource).toBeTruthy()
      expect(profile.ownershipSourceUrl).toStartWith('https://')
      if (profile.ownershipSlices?.length) {
        expect(company.ownership).toBe(profile.ownershipSlices.map(({ label, percent }) => `${label} ${percent}%`).join('; '))
      } else {
        expect(company.ownership).toBe(profile.ownershipContext)
      }
    }
  })

  test('quantitative distributions retain published proportions; statutory institutions never invent a shareholding', () => {
    const entries = Object.entries(companyProfiles)
    expect(entries.filter(([, profile]) => profile.ownershipSlices?.length)).toHaveLength(35)
    expect(entries.filter(([, profile]) => !profile.ownershipSlices?.length).map(([name]) => name).sort()).toEqual([
      'Employees Provident Fund (Karmachari Sanchaya Kosh)',
      'Health Insurance Board (HIB)',
      'Securities Board of Nepal (SEBON)',
      'Social Security Fund (SSF)',
    ])
    for (const [name, profile] of entries) {
      if (!profile.ownershipSlices?.length) continue
      const total = profile.ownershipSlices.reduce((sum, slice) => sum + slice.percent, 0)
      expect(total).toBeCloseTo(name === 'Butwal Spinning Mill' ? 99.99 : 100, 2)
    }
    expect(companyProfiles['Butwal Spinning Mill'].ownershipSlices.map(slice => slice.percent)).toEqual([59.76, 40.23])
    expect(companyProfiles['Krishi Samagri Company'].ownershipSlices[0].percent).toBe(97.71)
    expect(companyProfiles['Herbs Production and Processing Company'].ownershipSlices[0].percent).toBe(97.61)
  })
})