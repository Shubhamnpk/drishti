import assert from 'node:assert/strict'
import { DEFAULT_EXPANDED, ORG_NODES, ORG_VIEWS, PROTOCOL, PROVINCE_TOTAL_SEATS, type OrgTree } from '../lib/organogram'

// Run with bun scripts/check-organogram.ts. This tests the data, not live officeholders.
const reachable = new Set<string>()
function index(view: keyof typeof ORG_VIEWS) {
  const parents = new Map<string, string | null>()
  function walk(tree: OrgTree[], parent: string | null) {
    for (const { id, children } of tree) {
      assert(!parents.has(id), view + ' repeats ' + id)
      const node = ORG_NODES[id]
      assert(node?.title && node.summary, 'Missing details for ' + id)
      parents.set(id, parent)
      reachable.add(id)
      if (children) walk(children, id)
    }
  }
  walk(ORG_VIEWS[view].tree, null)
  for (const id of DEFAULT_EXPANDED[view]) assert(parents.has(id), 'Missing default node ' + id)
  assert(DEFAULT_EXPANDED[view].includes('federal-executive'))
  for (const [i, office] of ['president', 'vice-president', 'pm'].entries()) {
    assert.equal(parents.get(office), 'federal-executive')
    assert.equal(PROTOCOL[office]?.order, i + 1)
  }
  assert.equal(parents.get('foreign-employment-tribunal'), 'special-courts')
  assert.equal(parents.get('comm-women'), 'national-commissions')
  assert.equal([...parents.keys()].filter(id => ORG_NODES[id].title === 'National Women Commission').length, 1)
  for (const [id, parent] of parents) {
    let ancestor = parent
    while (ancestor) {
      if (['judiciary', 'legislature'].includes(ORG_NODES[id].branch)) {
        assert(ORG_NODES[ancestor].branch !== 'executive', id + ' placed under ' + ancestor)
      }
      ancestor = parents.get(ancestor) ?? null
    }
  }
  assert.equal(parents.get('council-of-ministers'), 'pm')
  assert.equal(parents.get('ministry-opmcm'), 'council-of-ministers')
  const portfolios = [...parents].filter(([, parent]) => parent === 'council-of-ministers')
  assert.equal(portfolios.length, 18)
  for (const [id] of portfolios) {
    const children = [...parents].filter(([, parent]) => parent === id).map(([child]) => ORG_NODES[child])
    assert(children.some(child => child.kind === 'Division'), 'Missing divisions for ' + id)
    assert(!children.some(child => child.kind === 'Policy area'))
    for (const child of children.filter(c => c.kind === 'Division')) {
      assert(child.titleNe && child.links?.length, 'Missing division details ' + child.id)
    }
    assert.equal(new Set(children.map(child => child.title)).size, children.length, 'Duplicate in ' + id)
    assert(ORG_NODES[id].links?.some(link => link.label === 'Ministry reference' && link.href.startsWith('https://')))
  }
  assert.equal(parents.get('province-police'), 'ministry-home-nepal-police-headquarters')
  assert.equal(parents.get('hor'), 'parliament')
  assert.equal(parents.get('na'), 'parliament')
  assert.equal(parents.get('constitutional-bench'), 'supreme-court')
  assert.equal([...parents.keys()].filter(id => id.startsWith('high-court-')).length, 7)
  assert.equal([...parents.values()].filter(id => id === 'national-commissions').length, 7)
  console.log(view, parents.size, 'unique nodes')
  return parents
}

const branch = index('branch')
const tier = index('tier')
assert.equal(branch.get('chief-attorney'), 'attorney-general')
assert.equal(branch.get('judicial-service-commission'), 'judiciary')
assert.equal(branch.get('judicial-committee'), 'judiciary')
assert.equal(tier.get('judicial-committee'), 'local-government')
assert.equal(tier.get('dcc'), 'district-assembly')
assert.equal(ORG_NODES['district-government'].rank, undefined)
assert.equal(ORG_NODES['local-government'].rank, 3)
assert.equal(PROVINCE_TOTAL_SEATS, 550)
for (const office of ['governor', 'chief-minister', 'provincial-assembly']) {
  assert.equal(ORG_NODES[office].holders?.length, 7, office)
}
for (const [id, parent] of tier) {
  if (parent !== 'seven-provinces') continue
  const offices = [...tier].filter(([, p]) => p === id).map(([office]) => office)
  assert(offices.length > 1 && offices.every(office => branch.get(office) === id))
  assert.equal(ORG_NODES[id].links?.filter(link => link.href.startsWith('https://')).length, 4, id)
}
assert.deepEqual(Object.keys(ORG_NODES).filter(id => !reachable.has(id)), [])
console.log(reachable.size, 'distinct nodes reachable across both views')
