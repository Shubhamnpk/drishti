import { describe, expect, test } from 'bun:test'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CURRENT_NEPAL_MAP, HISTORICAL_NEPAL_MAPS, HISTORICAL_NEPAL_FLAGS } from '../lib/nepal-map-images'
import { CurrencyDenominationGallery } from '../components/nepal/details'
import { NPR_BANKNOTES } from '../lib/currency'
import { GalleryLightbox } from '../components/gallery-lightbox'
import { DocumentPreview, isLocalArchiveImagePath } from '../components/documents/preview'
import { NepalCurrentMapImage, NepalHistoricalMapGallery, NepalHistoricalFlagGallery } from '../components/nepal/map-gallery'

const entries = [CURRENT_NEPAL_MAP, ...HISTORICAL_NEPAL_MAPS, ...HISTORICAL_NEPAL_FLAGS]
describe('Nepal archival maps and flags', () => {
  test('verified local assets have concise year slugs, compact previews and attribution', () => {
    expect(HISTORICAL_NEPAL_MAPS.map(item => item.year)).toEqual(['1819', '1907', '1952', '1971'])
    expect(HISTORICAL_NEPAL_FLAGS.map(item => item.year)).toEqual(['1928', '1939'])
    for (const item of entries) {
      expect(isLocalArchiveImagePath(item.src)).toBe(true)
      expect(item.src).toEndWith(item.year + '.webp')
      expect(item.preview).toEndWith(item.year + '-preview.webp')
      expect(item.sourceUrl).toStartWith('https://commons.wikimedia.org/wiki/File:')
      expect(item.licenseUrl).toStartWith('https://creativecommons.org/')
      expect(item.alt.en.length).toBeGreaterThan(20)
      expect(item.alt.ne).toMatch(/\p{Script=Devanagari}/u)
      expect(item.credit.length).toBeGreaterThan(0)
      const filePath = join(process.cwd(), 'public', item.src)
      const previewPath = join(process.cwd(), 'public', item.preview)
      for (const asset of [filePath, previewPath]) {
        const data = readFileSync(asset)
        expect(data.subarray(0, 4).toString()).toBe('RIFF')
        expect(data.subarray(8, 12).toString()).toBe('WEBP')
      }
      expect(statSync(previewPath).size).toBeLessThan(statSync(filePath).size)
    }
  })
  test('both galleries render local lazy-loaded images and license/source links', () => {
    const gallery = renderToStaticMarkup(createElement("div", null,
      createElement(NepalCurrentMapImage, {onOpen(){}}), createElement(NepalHistoricalMapGallery, {onOpen(){}}), createElement(NepalHistoricalFlagGallery, {onOpen(){}}),
    ))
    expect(gallery).toContain('Nepal through historical maps')
    expect(gallery).toContain('Historical flags')
    expect(gallery).toContain('not an exact chronology of official adoptions')
    expect(gallery.match(/loading="lazy"/g)?.length).toBe(entries.length)
    for (const item of entries) {
      expect(gallery).toContain(item.preview)
      expect(gallery).toContain(item.sourceUrl.replaceAll('&','&amp;'))
      expect(gallery).toContain(item.licenseUrl)
    }
  })
  test('shared project lightbox displays full archive image with attribution', () => {
    const item = HISTORICAL_NEPAL_FLAGS[0]
    const markup = renderToStaticMarkup(createElement(GalleryLightbox, { images: [{src:item.src, preview:item.preview, caption:item.title.en, alt:item.alt.en, sourceUrl:item.sourceUrl, license:item.license, licenseUrl:item.licenseUrl}], activeIndex:0, onIndexChange(){}, onClose(){}, title:item.title.en, kicker:'Archive' }))
    expect(markup).toContain('class="gallery-lightbox"')
    expect(markup).toContain('src="' + item.src + '"')
    expect(markup).not.toContain(item.preview)
    expect(markup).toContain(item.licenseUrl)
    expect(markup).toContain(item.sourceUrl)
    expect(markup).not.toContain('/api/pdf?url=')
    const project = readFileSync('components/projects/gallery.tsx','utf8')
    const overview = readFileSync('components/nepal/details.tsx','utf8')
    const gallery = readFileSync('components/nepal/map-gallery.tsx','utf8')
    expect(project).toContain('<GalleryLightbox')
    expect(overview).toContain('<GalleryLightbox')
    expect(overview).toContain('src:"/images/flag-nepal.svg"')
    expect(gallery).toContain('onOpen({ src: map.src')
    expect(gallery).not.toContain('useDocViewer')
  })
  test('local viewer handles only year-based archive image paths without broadening the proxy', () => {
    for (const path of [
      'https://example.com/images/historical-maps/map-1819.webp',
      '//example.com/images/historical-maps/map-1819.webp',
      '/images/historical-maps/../other.webp',
      '/images/historical-flags/map-1928.webp',
      '/images/historical-maps/map-1819.webp?next=1',
      '/images/logo.svg',
    ]) expect(isLocalArchiveImagePath(path)).toBe(false)
    const local = renderToStaticMarkup(createElement(DocumentPreview, { open: true, onClose() {}, title: '1928 Flag', url: HISTORICAL_NEPAL_FLAGS[0].src }))
    expect(local).toContain('src="/images/historical-flags/flag-1928.webp"')
    expect(local).not.toContain('/api/pdf?url=')
    const remote = renderToStaticMarkup(createElement(DocumentPreview, { open: true, onClose() {}, title: 'Remote image', url: 'https://example.gov.np/image.jpg' }))
    expect(remote).toContain('src="/api/pdf?url=https%3A%2F%2Fexample.gov.np%2Fimage.jpg"')
  })
})

test('currency quick facts show all seven issued banknotes with local credited specimen assets', () => {
  expect([...NPR_BANKNOTES]).toEqual([5, 10, 20, 50, 100, 500, 1000])
  const gallery = renderToStaticMarkup(createElement(CurrencyDenominationGallery, { onOpen() {} }))
  expect(gallery).toContain('Official specimen examples from 2018')
  expect(gallery).toContain('Nepal Rastra Bank')
  expect(gallery).toContain('Regular coins')
  for (const value of NPR_BANKNOTES) {
    const file = '/images/national-symbols/npr-' + value + '.webp'
    expect(gallery).toContain(file)
    const asset = readFileSync(join(process.cwd(), 'public', file))
    expect(asset.subarray(8, 12).toString()).toBe('WEBP')
    expect(asset.length).toBeLessThan(100000)
  }
  const volleyball = readFileSync(join(process.cwd(), 'public', 'images/national-symbols/volleyball.webp'))
  expect(volleyball.subarray(8, 12).toString()).toBe('WEBP')
  const overview = readFileSync('components/nepal/details.tsx', 'utf8')
  expect(overview).toContain('22 May 2017')
  expect(overview).toContain('Bhupendra Shrestha')
})
