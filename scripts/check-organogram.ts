import { FEDERAL_AGENCIES, generateProvincialAgencies } from '../lib/government-agencies'
import { PROVINCES } from '../lib/geo-constants'
import assert from 'node:assert/strict'
import { DEFAULT_EXPANDED, ORG_NODES, ORG_VIEWS, PROTOCOL, PROVINCE_TOTAL_SEATS, type OrgTree } from '../lib/organogram'

// Review these placements against ministry charts before updating the baseline.
const divisionCounts = {
  opmcm: 9, finance: 9, defence: 3, home: 6, foreign: 15, law: 6, energy: 5,
  agriculture: 7, communication: 3, culture: 4, education: 4, health: 4,
  industry: 4, infra: 11, land: 6, science: 3, women: 3, youth: 3,
}
const placements: Record<string, string[]> = {
  'ministry-education': ['Department of Education', 'National Sports Council', 'Sports and School Education Division'],
  'ministry-science': ['Nepal Academy of Science and Technology'],
  'ministry-youth': ['National Youth Council', 'National Employment Promotion Programme'],
  'ministry-women': ['Social Security Fund'],
  'ministry-health': ['Department of Food Technology and Quality Control', 'Health Emergency and Disaster Management Unit'],
  'ministry-agriculture': ['Department of Forests', 'Animal Health and Livestock Services Division'],
  'ministry-agriculture-department-of-agriculture': ['Seed Quality Control Centre', 'National Plant Quarantine and Biosecurity Centre'],
  'ministry-youth-department-of-labour-and-occupational-safety': ['Occupational Safety and Health Centre'],
  'ministry-education-department-of-education': ['Education Development and Coordination Units'],
  'ministry-land': ['Office of the Registrar of Cooperatives', 'Land Problem Settlement Committee'],
  'ministry-infra': ['Department of Local Infrastructure Development', 'Department of Water Supply and Sewerage Management'],
  'ministry-communication': ['Department of Printing', 'Department of Postal Services', 'Department of Information and Broadcasting'],
  'local-offices': ['Employment Service Centre'],
}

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
    assert.equal(parents.get(office), office === 'vice-president' ? 'president' : 'federal-executive')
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
  assert.equal(parents.get('army-hq'), 'ministry-defence-nepali-army-sub-1')
  assert.equal(parents.get('army-divisions'), 'army-hq')
  for (const [key, expected] of Object.entries({
    finance: 40, agriculture: 38, home: 19, energy: 17, land: 23, defence: 8,
    communication: 10, industry: 19, infra: 36, youth: 13, education: 20,
    health: 12, culture: 12, science: 15, women: 15, law: 10, foreign: 36, opmcm: 25,
  })) {
    const ministry = 'ministry-' + key
    const divisions = [...parents].filter(([id, parent]) => parent === ministry && ORG_NODES[id].kind === 'Division')
    let total = 0
    for (const [division] of divisions) {
      const sections = [...parents].filter(([, parent]) => parent === division)
      assert(sections.length > 0, 'Missing sections for ' + division)
      total += sections.length
      for (const [id] of sections) {
        const node = ORG_NODES[id]
        assert.equal(node.kind, 'Section')
        assert(node.titleNe && node.links?.some(link => link.label.includes('chart')), id)
        if (ministry === 'ministry-agriculture') assert.equal(node.tagline, 'Proposed structure')
      }
    }
    assert.equal(total, expected, ministry)
  }
  const dri = ORG_NODES['ministry-finance-department-of-revenue-investigation']
  assert.equal(parents.get(dri.id), 'ministry-finance')
  assert.equal(dri.kind, 'Department')
  assert.match(dri.tagline ?? '', /Abolition proposed/)
  assert(dri.links?.some(link => link.href.startsWith('https://digital.parliament.gov.np/bills/')))
  for (const [key, count] of Object.entries(divisionCounts)) {
    const actual = [...parents].filter(([id, parent]) => parent === 'ministry-' + key && ORG_NODES[id].kind === 'Division')
    assert.equal(actual.length, count, key)
  }
  for (const [expected, names] of Object.entries(placements)) {
    for (const name of names) {
      const matches = [...parents].filter(([id]) => ORG_NODES[id].title === name)
      assert.deepEqual(matches.map(([, parent]) => parent), [expected], name)
    }
  }
  const departmentNames = [...parents].filter(([id, parent]) =>
    parent?.startsWith('ministry-') && ORG_NODES[id].kind === 'Department' && ORG_NODES[parent].kind === 'Ministry'
  ).map(([id]) => ORG_NODES[id].title)
  assert.equal(new Set(departmentNames).size, departmentNames.length, 'Repeated federal department')
  assert.equal(parents.get('province-services'), 'provincial-ministry')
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

function checkDirectory(parent: string, agencies: typeof FEDERAL_AGENCIES, suffix = '', suffixNe = '') {
  const offices = agencies.filter(a => a.category === 'ministry')
  const nodes = [...tier].filter(([, p]) => p === parent).map(([id]) => ORG_NODES[id])
  assert(nodes.length > 0, parent)
  assert.equal(new Set(offices.map(a => a.id)).size, nodes.length, parent)
  assert.deepEqual(
    offices.map(a => [a.name, a.nameNe]).sort(),
    nodes.map(n => [n.title + suffix, n.titleNe + suffixNe]).sort(),
    parent,
  )
}
checkDirectory('council-of-ministers', FEDERAL_AGENCIES)
for (const { slug, name } of PROVINCES) {
  checkDirectory('province-' + slug, generateProvincialAgencies(name), ', ' + name + ' Province', ', ' + name + ' प्रदेश')
}
