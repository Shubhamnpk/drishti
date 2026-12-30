import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import LeadershipPage from '../app/leadership/page'
import { leadershipSearchHref } from '../components/leadership-search-toolbar'
import { politicalMessage } from '../lib/political-locale'
import { translate } from '../lib/i18n'

const filter = (param, value, defaultValue) => ({ param, value, defaultValue })
const renderLeadership = async (params = {}) => {
  const page = await LeadershipPage({ searchParams: Promise.resolve(params) })
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: { replace() {}, push() {} } }, page))
}

describe('Leadership uses the same directory toolbar', () => {
  test('query changes keep only genuine filter defaults omitted and reset pagination', () => {
    const active = [
      filter('chamber', 'all', 'hor'), filter('province', 'Koshi', ''), filter('party', 'example-party', ''),
      filter('gender', 'female', 'all'), filter('sort', 'default', 'default'),
    ]
    const href = leadershipSearchHref('federal', '  Kathmandu ', active, { sort: 'votes' })
    const url = new URL(href, 'https://example.invalid')
    expect(url.pathname).toBe('/leadership')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      tier: 'federal', chamber: 'all', party: 'example-party', gender: 'female', sort: 'votes', q: 'Kathmandu', province: 'Koshi',
    })
    expect(url.searchParams.has('page')).toBe(false)
    expect(leadershipSearchHref('federal', '', [filter('chamber','hor','hor'),filter('gender','all','all'),filter('sort','default','default')])).toBe('/leadership?tier=federal')
    const provincialHref = new URL(leadershipSearchHref('provincial', 'काठमाडौँ', [filter('seat','pr','all'),filter('province','Bagmati','')]), 'https://example.invalid')
    expect(Object.fromEntries(provincialHref.searchParams)).toEqual({ tier:'provincial', seat:'pr', q:'काठमाडौँ', province:'Bagmati' })
    expect(leadershipSearchHref('local', '', [filter('office','ward-chair','all'),filter('sort','name','default')])).toBe('/leadership?tier=local&office=ward-chair&sort=name')
  })
  test('federal entry route renders one shared full-width search and all named GET controls', async () => {
    const html = await renderLeadership({ tier: 'federal', chamber: 'all', sort: 'name', page: '2' })
    expect(html).toContain('class="agencies-search-bar"')
    expect(html).toContain('id="leadership-search-form"')
    expect(html).toContain('action="/leadership"')
    expect(html).toContain('method="get"')
    expect(html).toContain('name="tier" value="federal"')
    expect(html).toContain('name="q"')
    for (const name of ['chamber','province','party','gender','sort']) {
      expect(html).toContain(`id="leadership-${name}-select"`)
      expect(html).toContain(`name="${name}" form="leadership-search-form"`)
    }
    expect(html).toContain('value="all" selected="">Both houses')
    expect(html).toContain('value="name" selected="">Name, A to Z')
    expect(html).toContain('/leadership?tier=federal&amp;chamber=all&amp;sort=name')
    expect(html).not.toContain('leader-search-field')
  })
  test('provincial and local route-specific filters remain and existing Nepali option labels translate', async () => {
    const provincial = await renderLeadership({ tier: 'provincial', seat: 'pr', province: 'Koshi' })
    expect(provincial).toContain('id="leadership-seat-select"')
    expect(provincial).toContain('value="pr" selected="">Proportional')
    expect(provincial).toContain('value="Koshi" selected="">Koshi')
    expect(provincial).not.toContain('id="leadership-chamber-select"')
    const local = await renderLeadership({ tier: 'local', office: 'executive', province: 'Koshi' })
    expect(local).toContain('id="leadership-office-select"')
    expect(local).toContain('value="executive" selected="">Mayors, deputies and chairs')
    expect(local).not.toContain('id="leadership-seat-select"')
    expect(translate(politicalMessage('Chamber'),'ne')).toBe('सदन')
    expect(translate(politicalMessage('Both houses (300)'),'ne')).toBe('दुवै सदन (३००)')
  })
})
