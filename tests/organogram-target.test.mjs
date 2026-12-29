import { describe, expect, test } from 'bun:test'
import { resolveOrganogramTarget, initialOrganogramExpansion } from '../lib/organogram-target'
import { DEFAULT_EXPANDED, ORG_VIEWS } from '../lib/organogram'

describe('Organogram deep link', () => {
  test('only accepts a single explicitly supported target', () => {
    expect(resolveOrganogramTarget('judiciary')).toBe('judiciary')
    for (const bad of [undefined, '', 'president', 'Judiciary', ['judiciary'], ['judiciary','other']]) expect(resolveOrganogramTarget(bad)).toBeNull()
  })
  test('opens the real judiciary court ancestry without mutating default expansion', () => {
    const tree = ORG_VIEWS.branch.tree
    const defaults = [...DEFAULT_EXPANDED.branch]
    const normal = initialOrganogramExpansion(tree, defaults, null)
    expect([...normal]).toEqual(defaults)
    const expanded = initialOrganogramExpansion(tree, defaults, 'judiciary')
    for (const id of ['constitution','judiciary','supreme-court','high-courts']) expect(expanded.has(id)).toBeTrue()
    expect(expanded.has('provincial-high-courts')).toBeFalse()
    expect(expanded.has('special-courts')).toBeFalse()
    expect([...normal]).toEqual(defaults)
    expect(DEFAULT_EXPANDED.branch).toEqual(defaults)
  })
})