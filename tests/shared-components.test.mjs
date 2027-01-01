import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { csvCell, downloadBlob } from '../lib/client-file-export'
import { downloadMeasureFile } from '../components/map/saved-measures'
import { MarketBackLink } from '../components/market/back-link'
import { FundHoldingsList } from '../components/market/fund-holdings'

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


import { loadPdfPreview } from '../components/documents/preview'
import { CompanyLogo } from '../components/companies/logo'

test('PDF preview retries a temporary or non-PDF response once, then reports persistent failures', async () => {
  const attempts = []
  let retries = 0
  const signal = new AbortController().signal
  const blob = await loadPdfPreview('/api/pdf?url=fixture', signal, async (url, options) => {
    attempts.push(options.cache)
    return attempts.length === 1 ? new Response('missing', {status:404}) : new Response('%PDF-1.7\nfixture', {headers:{'content-type':'application/pdf'}})
  }, () => retries++)
  expect(blob.type).toBe('application/pdf')
  expect(attempts).toEqual(['default','no-store'])
  expect(retries).toBe(1)
  let failures = 0
  await expect(loadPdfPreview('/api/pdf?url=fixture', signal, async () => {
    failures++
    return new Response('<html>not a document</html>')
  })).rejects.toThrow('Source did not return a PDF')
  expect(failures).toBe(2)
  let denied = 0
  await expect(loadPdfPreview('/api/pdf?url=fixture', signal, async () => {
    denied++
    return new Response('denied', {status:403})
  })).rejects.toThrow('HTTP 403')
  expect(denied).toBe(1)
  const controller = new AbortController()
  controller.abort()
  await expect(loadPdfPreview('/api/pdf?url=fixture', controller.signal, async () => {
    throw new Error('Should not fetch')
  })).rejects.toThrow()
})

test('missing company logos use a centered business icon and real images remain centered', () => {
  const fallback = renderToStaticMarkup(createElement(CompanyLogo,{alt:'Health Insurance Board (HIB)',size:34}))
  expect(fallback).toContain('items-center justify-center')
  expect(fallback).toContain('<svg')
  expect(fallback).not.toContain('>HI<')
  const actual = renderToStaticMarkup(createElement(CompanyLogo,{alt:'Nepal Telecom',src:'/logos/companies/nepal-telecom.webp'}))
  expect(actual).toContain('items-center justify-center')
  expect(actual).toContain('object-contain object-center')
})
