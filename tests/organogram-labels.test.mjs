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
