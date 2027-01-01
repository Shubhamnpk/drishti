import { describe, expect, test } from 'bun:test'
import { DISTRICTS, LOCAL_UNITS } from '../lib/geo-constants.ts'
import { localCensusFacts, districtLocalCensusFacts } from '../lib/palika-census.ts'
import { districtFacts, censusInstitutionalGap } from '../lib/district-facts.ts'
import { bundledPlaceAreas, palikaKey } from '../lib/places.ts'
import { palikaSeoTitle, palikaSeoDescription, PROVINCE_SEO } from '../lib/place-seo.ts'
import snapshot from '../lib/palika-census-2021.json'

describe('official local-level facts used by geographic profile HTML', () => {
  test('753 exact scoped NSO keys are complete and internally consistent', () => {
    expect(Object.keys(snapshot)).toHaveLength(753)
    for (const unit of LOCAL_UNITS) {
      const district = DISTRICTS.find(d => d.name === unit.district)
      const facts = localCensusFacts(district.slug, unit.slug)
      expect(facts).not.toBeNull()
      expect(facts.population).toBe(facts.male + facts.female)
      expect(facts.households).toBeGreaterThan(0)
      expect(facts.literacy).toBeGreaterThanOrEqual(0)
      expect(facts.literacy).toBeLessThanOrEqual(100)
    }
    expect(localCensusFacts('ilam', 'birtamod')).toBeNull()
  })

  test('all district aggregates remain distinct from local-level totals', () => {
    let totalResidents = 0
    let totalLocalResidents = 0
    for (const district of DISTRICTS) {
      const rows = Object.values(districtLocalCensusFacts(district.slug))
      expect(rows.length).toBe(LOCAL_UNITS.filter(u => u.district === district.name).length)
      const sum = rows.reduce((a, r) => ({ population: a.population + r.population, households: a.households + r.households }), { population: 0, households: 0 })
      const facts = districtFacts(district.name)
      const gap = censusInstitutionalGap(facts, sum)
      expect(gap.population).toBeGreaterThanOrEqual(0)
      expect(gap.households).toBeGreaterThanOrEqual(0)
      totalResidents += facts.population
      totalLocalResidents += sum.population
    }
    expect(totalResidents).toBe(29164578)
    expect(totalLocalResidents).toBeLessThan(totalResidents)
  })

  test('Birtamod priority profile gets verified data, area and concrete snippet', () => {
    const district = DISTRICTS.find(d => d.slug === 'jhapa')
    const palika = LOCAL_UNITS.find(u => u.district === district.name && u.slug === 'birtamod')
    expect(localCensusFacts('jhapa', 'birtamod')).toEqual({ population: 116192, households: 29852, male: 56105, female: 60087, literacy: 87.1 })
    expect(bundledPlaceAreas().palikas[palikaKey(district.name, palika.slug)].areaSqKm).toBe(78)
    expect(palikaSeoTitle(district, palika)).toContain('Birtamod Municipality, Jhapa: Population, Map')
    expect(palikaSeoDescription(district, palika)).toContain('116,192 people, 29,852 households')
    expect(PROVINCE_SEO.gandaki).toContain('Capital: Pokhara.')
  })

  test('municipal metadata never promotes legacy post-office matches as present-day codes', () => {
    for (const unit of LOCAL_UNITS) {
      const district = DISTRICTS.find(d => d.name === unit.district)
      expect(palikaSeoTitle(district, unit)).not.toMatch(/postal code/i)
      expect(palikaSeoDescription(district, unit)).not.toMatch(/postal code/i)
    }
  })

  test('bundled area map covers all canonical local units before client fetch', () => {
    const areas = bundledPlaceAreas()
    for (const unit of LOCAL_UNITS) {
      const row = areas.palikas[palikaKey(unit.district, unit.slug)]
      expect(row?.areaSqKm).toBeGreaterThan(0)
      expect(typeof row?.lat).toBe('number')
      expect(typeof row?.lon).toBe('number')
    }
  })
})
