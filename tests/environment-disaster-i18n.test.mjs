import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import EnvironmentPage from '../app/environment/page'
import DisastersPage from '../app/disasters/page'
import { ClimatePanel } from '../components/climate-panel'
import { HazardFeed } from '../components/hazard-feed'
import { environmentMessages, environmentMessage, weatherMessage } from '../lib/environment-messages'
import { translate } from '../lib/i18n'

describe('environment and disaster localization',()=>{
  test('feature copy has identical message placeholders and intentional official-name fallback',()=>{
    const fields=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort()
    for(const message of Object.values(environmentMessages)){
      expect(message.en.trim()).not.toBe('')
      expect(message.ne.trim()).not.toBe('')
      expect(fields(message.ne)).toEqual(fields(message.en))
    }
    expect(weatherMessage('Partly Cloudy').ne).toBe('आंशिक बदली')
    expect(weatherMessage('Official station condition with specific qualifier').ne).toBe('Official station condition with specific qualifier')
    expect(environmentMessage('Official source incident title').ne).toBe('Official source incident title')
    expect(translate(environmentMessages['Load {count} more'],'ne',{count:'२०'})).toBe('थप २० लोड गर्नुहोस्')
  })
  test('default SSR preserves weather dashboard, NAP and source links',()=>{
    const html=renderToStaticMarkup(createElement(EnvironmentPage))
    expect(html).toContain('Kathmandu is')
    expect(html).toContain('Other places')
    expect(html).toContain('Latest incidents')
    expect(html).toContain('Recent Earthquakes')
    expect(html).toContain('/disasters')
    const climate=renderToStaticMarkup(createElement(ClimatePanel,{picker:true}))
    expect(climate).toContain('How hot and how wet by the end of the century')
    expect(climate).toContain('1981–2100')
    expect(climate).toContain('RCP4.5')
  })
  test('disaster entry point retains tabs, emergency and map routes',()=>{
    const html=renderToStaticMarkup(createElement(DisastersPage))
    for(const label of ['Disaster Monitor','Hazard Map','Overview','Incidents','Roads &amp; Alerts','Earthquakes','Relief','DRR Budget'])expect(html).toContain(label)
    expect(html).toContain('href="tel:1234"')
    expect(html).toContain('href="/map?layer=earthquakes&amp;view=2d"')
  })
  test('hazard feed retains original BIPAD titles',()=>{
    const html=renderToStaticMarkup(createElement(HazardFeed,{incidents:[{id:5,title:'Official BIPAD title',titleNe:'आधिकारिक अभिलेख'}],alerts:[]}))
    expect(html).toContain('Official BIPAD title')
  })
})
