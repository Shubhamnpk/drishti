import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { csvCell, downloadBlob } from '../lib/client-file-export'
import { downloadMeasureFile } from '../components/map/saved-measures'
import { MarketBackLink } from '../components/market-back-link'
import { FundHoldingsList } from '../components/fund-holdings-list'

describe('shared file exports', () => {
  test('CSV retains numbers, comma, quote, and multiline fields', () => {
    expect(csvCell(42)).toBe('42')
    expect(csvCell('ordinary')).toBe('ordinary')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('he said "yes"')).toBe('"he said ""yes"""')
    expect(csvCell('a\nb')).toBe('"a\nb"')
    expect(csvCell('a\rb')).toBe('"a\rb"')
  })
  test('saved measurement keeps its public download helper alias', () => {
    expect(downloadMeasureFile).toBe(downloadBlob)
  })
  test('download clicks an anchor, uses the filename, and schedules object URL cleanup', () => {
    const documentBefore = Object.getOwnPropertyDescriptor(globalThis, 'document')
    const windowBefore = Object.getOwnPropertyDescriptor(globalThis, 'window')
    const createBefore = URL.createObjectURL
    const revokeBefore = URL.revokeObjectURL
    const calls = []
    const anchor = { href: '', download: '', click() { calls.push(['click', this.href, this.download]) } }
    const data = new Blob(['example'])
    try {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement(tag) { calls.push(['tag', tag]); return anchor } } })
      Object.defineProperty(globalThis, 'window', { configurable: true, value: { setTimeout(fn, delay) { calls.push(['timer', delay]); fn() } } })
      URL.createObjectURL = blob => { expect(blob).toBe(data); return 'blob:test' }
      URL.revokeObjectURL = url => calls.push(['revoke', url])
      downloadBlob(data, 'test.csv')
      expect(calls).toEqual([['tag', 'a'], ['click', 'blob:test', 'test.csv'], ['timer', 1000], ['revoke', 'blob:test']])
    } finally {
      if (documentBefore) Object.defineProperty(globalThis, 'document', documentBefore)
      else delete globalThis.document
      if (windowBefore) Object.defineProperty(globalThis, 'window', windowBefore)
      else delete globalThis.window
      URL.createObjectURL = createBefore
      URL.revokeObjectURL = revokeBefore
    }
  })
})

describe('shared market presentation', () => {
  test('back link retains the market href and accessible label', () => {
    const html = renderToStaticMarkup(createElement(MarketBackLink))
    expect(html).toContain('href="/market"')
    expect(html).toContain('aria-label="Back to market"')
    expect(html).toContain('Market</a>')
  })
  test('holdings uses caller total, not just displayed subset', () => {
    const html = renderToStaticMarkup(createElement(FundHoldingsList, {
      holdings: [{ symbol: 'NABIL', marketValue: 100 }, { symbol: 'OTHER', marketValue: null }],
      totalMarketValue: 400, emptyMessage: 'No holdings', rowPadding: '.35rem .1rem',
    }))
    expect(html).toContain('href="/market/NABIL"')
    expect(html).toContain('25.0%')
    expect(html).toContain('0.0%')
    expect(html).toContain('padding:.35rem .1rem')
    expect(html).not.toContain('No holdings')
  })
  test('no disclosed holdings retains the caller message', () => {
    const html = renderToStaticMarkup(createElement(FundHoldingsList, {
      holdings: [], totalMarketValue: 0, emptyMessage: 'This scheme has not published its portfolio holdings.',
    }))
    expect(html).toContain('This scheme has not published its portfolio holdings.')
    expect(html).not.toContain('href=')
  })
})
