import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import MapLayout from '../app/map/layout'

const css = postcss.parse(readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8'))
const rule = selector => {
  const rules = []
  css.walkRules(r => { if (r.selector === selector) rules.push(r) })
  return rules
}
const decl = (r, prop) => r?.nodes.filter(n => n.type === 'decl' && n.prop === prop).at(-1)?.value
const root = 'html:is([data-atlas-viewport="true"], :has(.app-shell > .atlas-page))'

describe('isolated atlas viewport', () => {
  test('locks only atlas routes and sizes the map to the dynamic viewport', () => {
    expect(decl(rule(root)[0], 'overflow')).toBe('hidden')
    expect(decl(rule(root)[0], 'overscroll-behavior')).toBe('none')
    expect(decl(rule(root + ' body')[0], 'position')).toBe('fixed')
    expect(decl(rule(root + ' .app-shell')[0], 'min-height')).toBe('0')
    expect(decl(rule(root + ' .app-shell')[0], 'height')).toBe('100dvh')
    const page = rule('.atlas-page')[0]
    expect(decl(page, 'width')).toBe('100%')
    expect(decl(page, 'height')).toBe('100dvh')
    expect(decl(page, 'overscroll-behavior')).toBe('none')
    expect(decl(page, 'touch-action')).toBeUndefined()
  })
  test('Data Maps remains a scroll surface without native overscroll chaining', () => {
    const panel = rule('.atlas-inspector-body')[0]
    expect(decl(panel, 'overflow-y')).toBe('auto')
    expect(decl(panel, 'overscroll-behavior')).toBe('none')
    expect(decl(panel, 'touch-action')).toBeUndefined()
    const legend = rule('.atlas-legend-dock .legend-items').find(r => decl(r, 'overflow-y') === 'auto')
    expect(decl(legend, 'overscroll-behavior')).toBe('none')
  })
  test('map layout adds no wrapper around the existing atlas root', () => {
    expect(renderToStaticMarkup(createElement(MapLayout, { children: createElement('main', { className: 'atlas-page' }, 'map') }))).toBe('<main class="atlas-page">map</main>')
  })
})
