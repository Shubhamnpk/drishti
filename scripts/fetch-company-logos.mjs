#!/usr/bin/env node
/**
 * Download every company logo in `lib/data.ts` into the repo, so the site stops
 * hotlinking thirty-odd third-party hosts (Google thumbnails, news CDNs, gov CMS
 * upload paths).
 *
 *   node scripts/fetch-company-logos.mjs            # fetch + convert + manifest + contact sheet
 *   node scripts/fetch-company-logos.mjs --apply    # also rewrite the logo fields in lib/data.ts
 *
 * Output
 *   public/logos/companies/<slug>.webp   256px max edge, quality 90, alpha kept
 *   lib/logos.json                       provenance: source URL, bytes, dimensions, fetch date
 *   <tmp>/logo-contact-sheet.png         one labelled sheet for eyeballing every result
 *
 * A failed download is never fatal. The company keeps its remote URL and the run
 * prints it at the end, so a broken source is visible instead of silent.
 */

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const DATA_FILE = path.join(ROOT, 'lib/data.ts')
const OUT_DIR = path.join(ROOT, 'public/logos/companies')
const MANIFEST = path.join(ROOT, 'lib/logos.json')
const SHEET = path.join(os.tmpdir(), 'logo-contact-sheet.png')
const APPLY = process.argv.includes('--apply')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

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

async function download(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'image/*,*/*;q=0.8', referer: new URL(url).origin + '/' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 512) throw new Error(`too small (${buf.length} B)`)
  return buf
}

async function convert(buf) {
  // `failOn` stays off so a slightly corrupt file still lands as a usable logo.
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

async function contactSheet(entries) {
  const cols = 7
  const cell = 168
  const rows = Math.ceil(entries.length / cols)
  const parts = []

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    const x = (i % cols) * cell
    const y = Math.floor(i / cols) * cell
    const label = escapeXml(entry.label)
    parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#fff" stroke="#e5e5e5"/>`)
    if (entry.png) {
      parts.push(
        `<image x="${x + 40}" y="${y + 18}" width="88" height="88" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${entry.png.toString('base64')}"/>`,
      )
    } else {
      parts.push(`<text x="${x + cell / 2}" y="${y + 70}" font-size="12" fill="#c00" text-anchor="middle">FAILED</text>`)
    }
    parts.push(
      `<text x="${x + cell / 2}" y="${y + 128}" font-size="10" fill="#333" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${label}</text>`,
    )
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}">${parts.join('')}</svg>`
  await sharp(Buffer.from(svg)).png().toFile(SHEET)
}

const source = await readFile(DATA_FILE, 'utf8')
const companies = readCompanies(source)
await mkdir(OUT_DIR, { recursive: true })

const manifest = {}
const entries = []
const failures = []
let total = 0

for (const [index, company] of companies.entries()) {
  process.stdout.write(`${String(index + 1).padStart(2)}/${companies.length} ${company.name} ... `)
  try {
    if (company.logo.startsWith('/')) throw new Error('already local')
    const raw = await download(company.logo)
    const result = await convert(raw)
    const file = `/logos/companies/${company.slug}.webp`
    await writeFile(path.join(ROOT, 'public', file), result.webp)
    manifest[company.slug] = {
      file,
      source: company.logo,
      sourceFormat: result.source.format,
      sourceWidth: result.source.width,
      sourceHeight: result.source.height,
      width: result.output.width,
      height: result.output.height,
      bytes: result.output.bytes,
      fetchedAt: new Date().toISOString().slice(0, 10),
    }
    total += result.output.bytes
    const thumb = await sharp(result.webp).resize({ width: 88, height: 88, fit: 'inside' }).png().toBuffer()
    entries.push({ label: company.name, png: thumb })
    console.log(`ok ${(result.output.bytes / 1024).toFixed(1)} KB`)
  } catch (error) {
    failures.push({ name: company.name, url: company.logo, reason: error.message })
    entries.push({ label: company.name })
    console.log(`FAILED (${error.message})`)
  }
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
await contactSheet(entries)

if (APPLY) {
  let next = source
  for (const company of companies) {
    const record = manifest[company.slug]
    if (!record) continue
    const from = `"logo": "${company.logo}"`
    const to = `"logo": "${record.file}"`
    if (!next.includes(from)) {
      console.log(`warn: could not find logo field for ${company.name}`)
      continue
    }
    next = next.replace(from, to)
  }
  await writeFile(DATA_FILE, next)
}

const manifestSize = (await stat(MANIFEST)).size
console.log(`\n${Object.keys(manifest).length}/${companies.length} logos stored`)
console.log(`total ${(total / 1024).toFixed(1)} KB, average ${(total / Math.max(1, Object.keys(manifest).length) / 1024).toFixed(1)} KB`)
console.log(`manifest ${MANIFEST} (${(manifestSize / 1024).toFixed(1)} KB)`)
console.log(`contact sheet ${SHEET}`)
if (failures.length) {
  console.log(`\nNeeds a better source (${failures.length}):`)
  for (const failure of failures) console.log(`  ${failure.name}: ${failure.reason} <- ${failure.url}`)
}
if (!APPLY) console.log('\nRun again with --apply to point lib/data.ts at the local files.')
