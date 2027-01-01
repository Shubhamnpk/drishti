import { describe, expect, test } from 'bun:test'
import { ORG_NODES } from '../lib/organogram'
import { ORG_KIND_NE, organogramKind, organogramNodeKind } from '../lib/organogram-labels'

describe('Organogram classifications', () => {
  test('all current node types have a Nepali display label', () => {
    for (const node of Object.values(ORG_NODES)) {
      if (node.kind) expect(ORG_KIND_NE[node.kind]).toBeTruthy()
      expect(organogramNodeKind(node, 'ne')).toMatch(/[\u0900-\u097f]/)
    }
  })
  test('English labels and underlying classification stay unchanged', () => {
    for (const kind of ['State branch', 'Apex council', 'Independent oversight']) {
      expect(organogramKind(kind, 'en')).toBe(kind)
      expect(organogramKind(kind, 'ne')).not.toBe(kind)
    }
    expect(organogramKind('Unrecognized future classification', 'ne')).toBe('Unrecognized future classification')
  })
})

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
