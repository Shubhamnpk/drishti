#!/usr/bin/env node
/**
 * Download every company logo in `lib/data.ts` into the repo, so the site stops
 * hotlinking thirty-odd third-party hosts (Google thumbnails, news CDNs, gov CMS
 * upload paths).
 *
 *   node scripts/fetch-company-logos.mjs                  # fetch missing, convert, manifest, sheet
 *   node scripts/fetch-company-logos.mjs --apply          # also point lib/data.ts at the local files
 *   node scripts/fetch-company-logos.mjs --only slug,...  # retry a subset
 *
 * Output
 *   public/logos/companies/<slug>.webp   256px max edge, quality 90, alpha kept
 *   lib/logos.json                       provenance: source URL, bytes, dimensions, fetch date
 *   <tmp>/logo-contact-sheet.png         one labelled sheet for eyeballing every result
 *
 * Sources that cannot be reached are listed in SKIP below and keep their remote
 * URL in `lib/data.ts`. Everything else must land locally.
 */

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const run = promisify(execFile)

const ROOT = path.resolve(import.meta.dirname, '..')
const DATA_FILE = path.join(ROOT, 'lib/data.ts')
const OUT_DIR = path.join(ROOT, 'public/logos/companies')
const MANIFEST = path.join(ROOT, 'lib/logos.json')
const SHEET = path.join(os.tmpdir(), 'logo-contact-sheet.png')
const APPLY = process.argv.includes('--apply')
const onlyIndex = process.argv.indexOf('--only')
const ONLY = onlyIndex > 0 ? new Set(process.argv[onlyIndex + 1].split(',').map(s => s.trim())) : null

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

/** Hosts that refuse connections from this network. Reported, never fatal. */
const SKIP = {
  'nepal-water-supply-corporation': 'giwmscdnone.gov.np refuses TLS from this network',
  'krishi-samagri-company': 'giwmscdnone.gov.np refuses TLS from this network',
  'industrial-district-management-limited': 'giwmscdnone.gov.np refuses TLS from this network',
  'janak-education-materials-centre': 'giwmscdnone.gov.np refuses TLS from this network',
  'dairy-development-corporation': 'ddc.gov.np does not respond (connection timeout)',
}

/** A source that returns a better mark than the one in the registry (white-on-white, photos). */
const OVERRIDES = {
  // epf.org.np serves myLogo.svg as white-on-transparent, invisible on the white logo tile.
  'employees-provident-fund-karmachari-sanchaya-kosh': 'https://epf.org.np/wp-content/uploads/2025/06/EPF-Logo-Yellow-Text-01.svg',
  // Wikimedia rate-limits Special:FilePath from this network; the masthead lives on the paper's own site.
  'gorkhapatra-corporation': 'https://gorkhapatraonline.com/storage/media/311657/gp-logo-black.svg',
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Pull `{ name, logo }` out of the companyRegistry array only. */
function readCompanies(source) {
  const start = source.indexOf('const companyRegistry')
  if (start < 0) throw new Error('companyRegistry not found in lib/data.ts')
  const end = source.indexOf('\n]', start)
  const block = source.slice(start, end)

  const companies = []
  for (const chunk of block.split(/\n  \{\n/).slice(1)) {
    const name = chunk.match(/"name":\s*"([^"]+)"/)?.[1]
    const logo = chunk.match(/"logo":\s*"([^"]+)"/)?.[1]
    if (name && logo) companies.push({ name, slug: slugify(name), logo })
  }
  return companies
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/** Wikimedia answers a burst of requests with an HTML 429 page. Back off and try again. */
async function attempt(fn, tries = 3) {
  let lastError
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (i < tries - 1) await sleep(4000 * (i + 1))
    }
  }
  throw lastError
}

/** Wikipedia's Special:FilePath 429s. Ask the API for the upload.wikimedia.org thumb instead. */
async function resolveSource(url) {
  const match = url.match(/wikipedia\.org\/wiki\/Special:FilePath\/(.+)$/)
  if (!match) return url
  const title = decodeURIComponent(match[1]).replace(/_/g, ' ')
  const api =
    'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=384&titles=' +
    encodeURIComponent(`File:${title}`)
  try {
    return await attempt(async () => {
      const res = await fetch(api, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20_000) })
      if (!res.ok) throw new Error(`API HTTP ${res.status}`)
      const json = await res.json()
      const page = Object.values(json.query?.pages ?? {})[0]
      return page?.imageinfo?.[0]?.thumburl ?? page?.imageinfo?.[0]?.url ?? url
    })
  } catch {
    return url
  }
}

async function fetchBytes(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'image/*,*/*;q=0.8', referer: new URL(url).origin + '/' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const type = res.headers.get('content-type') ?? ''
  if (type.includes('json') || type.includes('html')) throw new Error(`not an image (${type})`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 512) throw new Error(`too small (${buf.length} B)`)
  return buf
}/** Node's trust store rejects a few of these chains (missing intermediate, old signature). Windows curl does not. */
async function curlBytes(url) {
  const tmp = path.join(os.tmpdir(), `logo-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`)
  await run('curl.exe', ['-sSL', '--max-time', '30', '-A', UA, '-o', tmp, url])
  const buf = await readFile(tmp)
  if (buf.length < 512) throw new Error('curl returned nothing usable')
  // A 429 or an error page still arrives with status 200 from some of these hosts.
  if (buf.subarray(0, 1).toString() === '<') throw new Error('curl got an HTML page, not an image')
  return buf
}

async function download(url) {
  const source = await resolveSource(url)
  const attempts = [
    [source, fetchBytes],
    [source, curlBytes],
  ]
  let lastError
  for (const [target, strategy] of attempts) {
    try {
      return await attempt(() => strategy(target))
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

async function convert(buf) {
  const image = sharp(buf, { failOn: 'none' }).rotate()
  const meta = await image.metadata()
  const out = await image
    .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90, effort: 5 })
    .toBuffer()
  const final = await sharp(out).metadata()
  return {
    webp: out,
    source: { width: meta.width ?? null, height: meta.height ?? null, format: meta.format ?? null },
    output: { width: final.width, height: final.height, bytes: out.length },
  }
}

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])
}

async function contactSheet(rows) {
  const cols = 7
  const cell = 168
  const width = cols * cell
  const height = Math.ceil(rows.length / cols) * cell
  const parts = [`<rect width="${width}" height="${height}" fill="#fff"/>`]

  for (const [i, row] of rows.entries()) {
    const x = (i % cols) * cell
    const y = Math.floor(i / cols) * cell
    const label = escapeXml(row.label)
    parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#fff" stroke="#e5e5e5"/>`)
    if (row.png) {
      parts.push(
        `<image x="${x + 40}" y="${y + 16}" width="88" height="88" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${row.png.toString('base64')}"/>`,
      )
    } else {
      parts.push(
        `<text x="${x + cell / 2}" y="${y + 66}" font-size="11" fill="#b00" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${escapeXml(row.status)}</text>`,
      )
    }
    parts.push(
      `<text x="${x + cell / 2}" y="${y + 126}" font-size="9.5" fill="#333" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${label}</text>`,
    )
  }

  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join('')}</svg>`))
    .png()
    .toFile(SHEET)
}

const source = await readFile(DATA_FILE, 'utf8')
const companies = readCompanies(source)
await mkdir(OUT_DIR, { recursive: true })

let manifest = {}
try {
  manifest = JSON.parse(await readFile(MANIFEST, 'utf8'))
} catch {
  manifest = {}
}

const failures = []
const skipped = []
let downloaded = 0
let downloadedBytes = 0

for (const [index, company] of companies.entries()) {
  const tag = `${String(index + 1).padStart(2)}/${companies.length} ${company.name}`
  if (ONLY && !ONLY.has(company.slug)) continue
  const override = OVERRIDES[company.slug]
  const target = override ?? company.logo
  const overridePending = Boolean(override && manifest[company.slug]?.source !== override)
  if (company.logo.startsWith('/') && !overridePending) {
    console.log(`${tag} ... already local`)
    continue
  }
  if (SKIP[company.slug]) {
    skipped.push({ name: company.name, reason: SKIP[company.slug], url: company.logo })
    console.log(`${tag} ... skipped (${SKIP[company.slug]})`)
    continue
  }

  process.stdout.write(`${tag} ... `)
  try {
    const raw = await download(target)
    const result = await convert(raw)
    const file = `/logos/companies/${company.slug}.webp`
    await writeFile(path.join(ROOT, 'public', file), result.webp)
    manifest[company.slug] = {
      file,
      source: target,
      sourceFormat: result.source.format,
      sourceWidth: result.source.width,
      sourceHeight: result.source.height,
      width: result.output.width,
      height: result.output.height,
      bytes: result.output.bytes,
      fetchedAt: new Date().toISOString().slice(0, 10),
    }
    downloaded += 1
    downloadedBytes += result.output.bytes
    console.log(`ok ${(result.output.bytes / 1024).toFixed(1)} KB`)
  } catch (error) {
    failures.push({ name: company.name, url: target, reason: error.message })
    console.log(`FAILED (${error.message})`)
  }
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')

if (APPLY) {
  let next = source
  for (const company of companies) {
    const record = manifest[company.slug]
    if (!record || company.logo.startsWith('/')) continue
    const from = `"logo": "${company.logo}"`
    if (!next.includes(from)) {
      console.log(`warn: could not find the logo field for ${company.name}`)
      continue
    }
    next = next.replace(from, `"logo": "${record.file}"`)
  }
  if (next !== source) await writeFile(DATA_FILE, next)
}

const rows = []
for (const company of companies) {
  const record = manifest[company.slug]
  let png = null
  if (record) {
    try {
      png = await sharp(path.join(ROOT, 'public', record.file))
        .resize({ width: 88, height: 88, fit: 'inside' })
        .png()
        .toBuffer()
    } catch {
      png = null
    }
  }
  rows.push({ label: company.name, png, status: SKIP[company.slug] ? 'no source' : 'failed' })
}
await contactSheet(rows)

const stored = Object.keys(manifest).length
const totalBytes = Object.values(manifest).reduce((sum, record) => sum + record.bytes, 0)
console.log(`\n${stored}/${companies.length} logos stored locally`)
console.log(`total ${(totalBytes / 1024).toFixed(1)} KB, average ${(totalBytes / Math.max(1, stored) / 1024).toFixed(1)} KB`)
if (downloaded) console.log(`this run: ${downloaded} new (${(downloadedBytes / 1024).toFixed(1)} KB)`)
console.log(`manifest ${MANIFEST} (${((await stat(MANIFEST)).size / 1024).toFixed(1)} KB)`)
console.log(`contact sheet ${SHEET}`)
if (failures.length) {
  console.log(`\nStill failing (${failures.length}):`)
  for (const failure of failures) console.log(`  ${failure.name}: ${failure.reason} <- ${failure.url}`)
}
if (skipped.length) {
  console.log(`\nSkipped, no reachable source (${skipped.length}):`)
  for (const skip of skipped) console.log(`  ${skip.name}: ${skip.reason}`)
}
if (!APPLY) console.log('\nRun again with --apply to point lib/data.ts at the local files.')
