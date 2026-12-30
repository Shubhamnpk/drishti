import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import AgenciesPage from '../app/agencies/page'
import { GovernmentUpdatesFeed } from '../components/government-updates-feed'
import { SearchFilterBar } from '../components/search-filter-bar'

const recent = {
  id: 'fixture-update', title: 'Infrastructure project notice', content: 'Road construction update.',
  status: 'published', authorId: 'fixture', author: { department: 'Road Department' },
  createdAt: '2026-12-29T00:00:00Z', updatedAt: '2026-12-29T00:00:00Z',
  likes: [], dislikes: [], comments: [], tags: ['Infrastructure'], attachments: [],
}

function renderAgencies() {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: { push() {} } },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams() }, createElement(AgenciesPage))))
}

function renderNews() {
  return renderToStaticMarkup(createElement(GovernmentUpdatesFeed, {
    initial: { items: [recent], nextCursor: 'cursor-fixture' }, initiallyUnavailable: false,
  }))
}

describe('agency and government news search toolbar', () => {
  test('agencies retains the directory layout while news uses its own feed toolbar', () => {
    const agency = renderAgencies()
    const news = renderNews()
    expect(agency).toContain('aria-label="Search and filter"')
    expect(agency.match(/class="agencies-search-bar"/g)).toHaveLength(1)
    expect(agency).toContain('class="agencies-inline-select max-w-full"')
    expect(agency.indexOf('agencies-search-bar')).toBeLessThan(agency.indexOf('agencies-inline-select'))
    expect(news).toContain('class="gov-feed-tools"')
    expect(news).toContain('class="gov-search"')
    expect(news.match(/class="gov-department-filter"/g)).toHaveLength(3)
    expect(news).toContain('class="gov-feed-sort"')
    expect(news.indexOf('gov-feed-heading')).toBeLessThan(news.indexOf('gov-feed-sort'))
    expect(news).not.toContain('agencies-search-bar')
    expect(news).not.toContain('agencies-inline-select')
    for (const id of ['agency-province-select', 'agency-district-select', 'agency-sector-select']) {
      expect(agency).toContain(`id="${id}"`)
    }
    for (const id of ['gov-department-select', 'gov-topic-select', 'gov-date-select', 'gov-sort']) {
      expect(news.match(new RegExp(`id="${id}"`, 'g'))).toHaveLength(1)
    }
    expect(agency).not.toContain('type="submit"')
    expect(news).toContain('<form class="gov-search">')
    expect(news).toContain('type="submit"')
  })
  test('news keeps source values, sort choices, remote submit, refresh and load more', () => {
    const news = renderNews()
    expect(news).toContain('Road Department')
    expect(news).toContain('Infrastructure')
    for (const text of ['All departments', 'All topics', 'Any time', 'Past 7 days', 'Past 30 days', 'Newest first', 'Oldest first', 'Most liked', 'Title A–Z', 'Refresh', 'Load more']) {
      expect(news).toContain(text)
    }
    expect(news).toContain('href="/news/fixture-update"')
    expect(news).toContain('Infrastructure project notice')
    expect(news).toContain('gov-feed-tools')
  })
  test('default shared layout used on other pages is unchanged', () => {
    const html = renderToStaticMarkup(createElement(SearchFilterBar, {
      query: '', onQueryChange() {}, placeholder: 'Find record',
      filters: [{ id: 'fixture', label: 'Status', value: 'all', options: [{ value: 'all', label: 'All' }], onChange() {} }],
    }))
    expect(html).toContain('class="search-filter-bar"')
    expect(html).toContain('class="search-filter-input"')
    expect(html).toContain('class="search-filter-select"')
    expect(html).not.toContain('agencies-search-bar')
  })
})
