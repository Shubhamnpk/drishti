import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { paginateProjects, PROJECT_PAGE_SIZE } from '../lib/projects/pagination'

describe('four-card project catalog pages', () => {
  const rows = Array.from({length: 10}, (_, index) => index + 1)
  test('slices sorted matches into four items and keeps the final partial page', () => {
    expect(PROJECT_PAGE_SIZE).toBe(4)
    expect(paginateProjects(rows, 1)).toEqual({page:1,totalPages:3,visible:[1,2,3,4],start:1,end:4})
    expect(paginateProjects(rows, 2)).toEqual({page:2,totalPages:3,visible:[5,6,7,8],start:5,end:8})
    expect(paginateProjects(rows, 3)).toEqual({page:3,totalPages:3,visible:[9,10],start:9,end:10})
  })
  test('clamps after filtering and handles empty or invalid pages', () => {
    expect(paginateProjects(rows.slice(0, 2), 3)).toEqual({page:1,totalPages:1,visible:[1,2],start:1,end:2})
    expect(paginateProjects([], 99)).toEqual({page:1,totalPages:1,visible:[],start:0,end:0})
    expect(paginateProjects(rows, 0).page).toBe(1)
    expect(paginateProjects(rows, NaN).page).toBe(1)
    expect(paginateProjects(rows, 9).page).toBe(3)
  })
  test('catalog slices filtered results and resets every active filter or sort', () => {
    const page = readFileSync(new URL('../app/projects/page.tsx', import.meta.url), 'utf8')
    expect(page).toContain('paginateProjects(filtered, page)')
    expect(page).toContain('visibleProjects.map(p => (')
    expect(page).not.toContain('filtered.map(p => (')
    expect(page).toContain('setQuery(value); setPage(1)')
    expect(page).toContain('setCatFilter(value as typeof catFilter); setPage(1)')
    expect(page).toContain('setSort(value as typeof sort); setPage(1)')
    expect(page).toContain('setStatusFilter(f); setPage(1)')
    expect(page).toContain('setDistrictFilter(value); setPage(1)')
    expect(page).toMatch(/const selectProvince = \(p: string\) => \{\s+setPage\(1\)/)
  })
})

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProjectRecords } from '../components/projects/records'
import ProjectDetailPage from '../app/projects/[slug]/page'
import { projects, slugify } from '../lib/data'

const markup = (kind, labels) => renderToStaticMarkup(createElement(ProjectRecords, {
  kind,
  items: labels.map(label => createElement('span', { key: label }, label)),
}))
const escapeHtml = text => renderToStaticMarkup(createElement('span', null, text)).slice(6, -7)

describe('project details compact records', () => {
  test('show just three records in their supplied order and offer a clear accessible expansion', () => {
    const html = markup('updates', ['alpha', 'beta', 'gamma', 'delta', 'epsilon'])
    expect(html).toContain('alpha')
    expect(html.indexOf('alpha')).toBeLessThan(html.indexOf('beta'))
    expect(html.indexOf('beta')).toBeLessThan(html.indexOf('gamma'))
    expect(html).not.toContain('delta')
    expect(html).not.toContain('epsilon')
    expect(html).toContain('Show all 5 updates')
    expect(html).toContain('aria-expanded="false"')
    const id = html.match(/<div id="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(html).toContain(`aria-controls="${id}"`)
  })

  test('contractors share the cutoff, with no unnecessary action when three or fewer exist', () => {
    const html = markup('contractors', ['one', 'two', 'three', 'four'])
    expect(html).toContain('Show all 4 contractors')
    expect(html).not.toContain('>four<')
    for (const count of [0, 1, 2, 3]) {
      const visible = markup('contractors', ['one', 'two', 'three'].slice(0, count))
      expect(visible).not.toContain('Show all')
      expect(visible).not.toContain('<button')
    }
  })

  test('Fast Track preview keeps current records, heading, management, and centered timeline geometry', async () => {
    const record = projects.find(p => p.name === 'Kathmandu-Terai/Madhes Expressway')
    expect(record).toBeTruthy()
    const html = renderToStaticMarkup(await ProjectDetailPage({ params: Promise.resolve({ slug: slugify(record.name) }) }))
    expect(html).toContain('>Updates &amp; timeline<')
    expect(html).toContain('>Management &amp; contractors<')
    expect(html).not.toContain('>UPDATES &amp; TIMELINE<')
    expect(html).not.toContain('>ACCOUNTABILITY<')
    expect(html).toContain(escapeHtml(record.management.agency))
    expect(html).toContain(`Show all ${record.updates.length} updates`)
    expect(html).toContain(`Show all ${record.contractors.length} contractors`)
    for (const item of record.updates.slice(0, 3)) expect(html).toContain(escapeHtml(item.title))
    for (const item of record.updates.slice(3)) expect(html).not.toContain('>' + escapeHtml(item.title) + '<')
    for (const item of record.contractors.slice(0, 3)) expect(html).toContain(escapeHtml(item.name))
    for (const item of record.contractors.slice(3)) expect(html).not.toContain('>' + escapeHtml(item.name) + '<')
    expect((html.match(/before:left-\[13px\]/g) ?? []).length).toBe(3)
    expect(html).toContain('before:w-[2px]')
    expect(html).toContain('size-7 shrink-0')
    expect(html).toContain('last:before:hidden')
  })
})
