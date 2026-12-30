import { describe, expect, test } from 'bun:test'
import { ORG_NODES } from '../lib/organogram'
import { localizeOrgRecord } from '../lib/organogram-records-ne'

describe('Nepali organogram records', () => {
  test('translations preserve every record identity and source references', () => {
    let summaries=0, titles=0, kinds=0, kindTotal=0
    for(const node of Object.values(ORG_NODES)) {
      expect(localizeOrgRecord(node,'en')).toBe(node)
      const localized=localizeOrgRecord(node,'ne')
      expect(localized.id).toBe(node.id)
      expect(localized.branch).toBe(node.branch)
      expect(localized.tier).toBe(node.tier)
      expect(localized.website).toBe(node.website)
      expect(localized.links?.map(x=>x.href)).toEqual(node.links?.map(x=>x.href))
      expect(localized.holders?.map(x=>x.href)).toEqual(node.holders?.map(x=>x.href))
      expect(localized.duties?.length).toBe(node.duties?.length)
      expect(localized.stats?.length).toBe(node.stats?.length)
      if(localized.summary!==node.summary)summaries++
      if(localized.title!==node.title)titles++
      if(node.kind){kindTotal++;if(localized.kind!==node.kind)kinds++}
    }
    expect(summaries).toBe(Object.keys(ORG_NODES).length)
    expect(titles).toBe(Object.keys(ORG_NODES).length)
    expect(kinds).toBe(kindTotal)
  })
  test('major constitutional records have Nepali summaries, duties and labels', () => {
    for(const id of ['constitution','state-people','executive','legislature','judiciary','president','pm','constitutional-council','supreme-court','district-courts','local-government','provincial-government','comm-women','ciaa','district-assembly']) {
      const n=ORG_NODES[id], l=localizeOrgRecord(n,'ne')
      expect(l.title).toMatch(/[\u0900-\u097f]/)
      expect(l.summary).toMatch(/[\u0900-\u097f]/)
      expect(l.summary).not.toBe(n.summary)
      if(n.duties)expect(l.duties.every(x=>/[\u0900-\u097f]/.test(x))).toBe(true)
    }
  })
  test('an updated factual summary or duty does not reuse a stale translation', () => {
    const old=ORG_NODES.president
    const changed={...old,summary:'Updated source facts',duties:['A changed duty',...old.duties.slice(1)]}
    const translated=localizeOrgRecord(changed,'ne')
    expect(translated.summary).toBe(changed.summary)
    expect(translated.duties[0]).toBe('A changed duty')
    expect(translated.duties[1]).not.toBe(changed.duties[1])
  })
  test('changed department facts remain in their source language and unchanged title is Nepali', () => {
    const node=ORG_NODES['ministry-finance-department-of-revenue-investigation']
    expect(localizeOrgRecord({...node,summary:'New legislation changed the department'},'ne').summary).toBe('New legislation changed the department')
    expect(localizeOrgRecord(node,'ne').title).toBe('राजस्व अनुसन्धान विभाग')
    expect(localizeOrgRecord(node,'ne').tagline).toBe('DRI · खारेजी प्रस्तावित')
  })
  test('generated province and ministry texts retain changed record parameters', () => {
    const province=ORG_NODES['province-koshi']
    const changed={...province,summary:province.summary.replace('93-member','94-member').replace('Hikmat Kumar Karki','New Officeholder')}
    const translated=localizeOrgRecord(changed,'ne')
    expect(translated.title).toBe('कोशी प्रदेश')
    expect(translated.summary).toContain('९४')
    expect(translated.summary).toContain('New Officeholder')
    const n=ORG_NODES['ministry-finance']
    expect(localizeOrgRecord({...n,summary:n.summary.replace('Dr. Swarnim Wagle','New Leader')},'ne').summary).toContain('New Leader')
  })
})
