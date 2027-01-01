import { test, expect } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NsoTopChart } from '../components/census/top-chart'
import { birthplaceShares, censusMatches, isCensusComposition } from '../lib/census-visuals'

const link = (source, target, value) => ({ source, target, value })
const nationalBirthplace = {
  links: [
    link('nb_same_palika', 'all_native_born', 20117395),
    link('nb_other_palika', 'all_native_born', 2612713),
    link('other_district', 'all_native_born', 5690225),
    link('all_native_born', 'total', 28420333),
    link('foreign_born', 'total', 734663),
    link('not_std', 'total', 9582),
  ],
}

test('Census 2021 birthplace shares exclude the intermediate native-born subtotal', () => {
  const result = birthplaceShares(nationalBirthplace)
  expect(result.total).toBe(29164578)
  expect(result.rows.map(row => row.count)).toEqual([20117395, 5690225, 2612713, 734663, 9582])
  expect(result.rows.reduce((sum, row) => sum + row.pct, 0)).toBeCloseTo(100, 8)
  expect(result.rows[0].pct).toBeCloseTo(68.98, 2)
  expect(result.rows.some(row => row.id === 'all_native_born')).toBe(false)
})

test('does not invent an omitted or inconsistent birthplace category', () => {
  expect(birthplaceShares({ links: nationalBirthplace.links.filter(row => row.source !== 'nb_same_palika') })).toBeNull()
  expect(birthplaceShares({ links: nationalBirthplace.links.filter(row => row.source !== 'foreign_born') })).toBeNull()
  expect(birthplaceShares({ links: nationalBirthplace.links.map(row => row.source === 'not_std' ? { ...row, value: null } : row) })).toBeNull()
  expect(birthplaceShares(null)).toBeNull()
})

test('retains published zero counts and supports object node references', () => {
  const result = birthplaceShares({
    links: [
      link({ id: 'nb_same_palika' }, { id: 'all_native_born' }, 17),
      link('nb_other_palika', 'all_native_born', 0),
      link('other_district', 'all_native_born', 0),
      link('all_native_born', 'total', 17),
      link('foreign_born', 'total', '3'),
      link('not_std', 'total', 0),
    ],
  })
  expect(result.total).toBe(20)
  expect(result.rows).toHaveLength(5)
  expect(result.rows[0].pct).toBe(85)
  expect(result.rows[1].pct).toBe(15)
})

test('English and Nepali queries match local chart and category fields', () => {
  const fields = ['Population by place of birth', 'जन्मस्थानअनुसार जनसङ्ख्या', 'Migration', 'बसाइँसराइ', 'Born abroad', 'विदेशमा जन्मेका', 'age 15-19']
  expect(censusMatches('population BIRTH', fields)).toBe(true)
  expect(censusMatches('  जन्मस्थान ', fields)).toBe(true)
  expect(censusMatches('विदेशमा जन्मेका', fields)).toBe(true)
  expect(censusMatches('१५-१९', fields)).toBe(true)
  expect(censusMatches('birthplace water', fields)).toBe(false)
})


test('donut charts represent complete mutually exclusive distributions, not overlapping shares', () => {
  expect(isCensusComposition([{share:60},{share:40}])).toBe(true)
  expect(isCensusComposition([{share:0},{share:0}])).toBe(true)
  expect(isCensusComposition([{share:60},{share:0}])).toBe(false)
  expect(isCensusComposition([{share:80},{share:70}])).toBe(false)
  expect(isCensusComposition([{share:60},{share:40}], true)).toBe(false)
  expect(isCensusComposition([])).toBe(false)
})

test('compact census donuts show shares without visible household counts', () => {
  const html = renderToStaticMarkup(createElement(NsoTopChart, {
    title: 'Cooking fuel',
    items: [{label:'Wood', pct:60, count:123456}, {label:'Electricity', pct:40, count:82304}],
    countUnit:'households',
    showSummary:false,
    fullComposition:true,
  }))
  expect(html).toContain('60%')
  expect(html).toContain('40%')
  expect(html).toContain('1,23,456 households')
  const visible = html.replace(/<title>.*?<\/title>/g,'').replace(/<[^>]*>/g,'')
  expect(visible).not.toContain('households')
  expect(visible).not.toContain('1,23,456')
})
