#!/usr/bin/env node
/**
 * Copy every project photo into the repo, so project pages stop depending on
 * news CDNs and search-engine thumbnails.
 *
 *   node scripts/fetch-project-images.mjs            # report what would happen
 *   node scripts/fetch-project-images.mjs --apply    # download, convert, rewrite sources
 *   node scripts/fetch-project-images.mjs --only slug
 *
 * Three places carry a photo URL:
 *   lib/data.ts            project.image and project.gallery
 *   lib/projects/photos.ts  PROJECT_PHOTOS[projectName][].src (credited editorial set)
 *
 * Output
 *   public/images/projects/<project-slug>-<nn>.webp   1400px max edge, webp q78
 *   lib/project-images.json                           provenance per file
 *   <tmp>/project-image-sheet.png                     labelled contact sheet of the lead photos
 */

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const execFileAsync = promisify(execFile)

const ROOT = path.resolve(import.meta.dirname, '..')
const DATA_FILE = path.join(ROOT, 'lib/data.ts')
const PHOTOS_FILE = path.join(ROOT, 'lib/projects/photos.ts')
const OUT_DIR = path.join(ROOT, 'public/images/projects')
const MANIFEST = path.join(ROOT, 'lib/project-images.json')
const SHEET = path.join(os.tmpdir(), 'project-image-sheet.png')
const APPLY = process.argv.includes('--apply')
const onlyIndex = process.argv.indexOf('--only')
const ONLY = onlyIndex > 0 ? process.argv[onlyIndex + 1] : null

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const MAX_WIDTH = 1400
const QUALITY = 78

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Every image URL in `export const projects`, tagged with the project it belongs to. */
function readProjects(source) {
  const start = source.indexOf('export const projects: Project[] = [')
  if (start < 0) throw new Error('projects array not found')
  const end = source.indexOf('\n]', start)
  const block = source.slice(start, end)

  const projects = []
  let current = null
  for (const line of block.split(/\r?\n/)) {
    // Project fields sit at four spaces; contractor and document objects nest deeper.
    const name = line.match(/^ {4}"name":\s*"([^"]+)"/)?.[1]
    if (name) {
      current = { name, slug: slugify(name), image: null, gallery: [] }
      projects.push(current)
      continue
    }
    if (!current) continue
    const image = line.match(/^ {4}"image":\s*"([^"]+)"/)?.[1]
    if (image) {
      current.image = image
      continue
    }
    const bare = line.match(/^ {6}"([^"]+)",?\s*$/)
    if (bare) current.gallery.push(bare[1])
  }
  return projects
}

/** Every `'Project name': [ { src, ... } ]` map in lib/projects/photos.ts, base and legacy. */
function readPhotoSets(source) {
  const sets = []
  for (const match of source.matchAll(/'([^']+)':\s*\[/g)) {
    const name = match[1]
    const open = match.index + match[0].length
    // Find the matching bracket for this array.
    let depth = 1
    let i = open
    while (i < source.length && depth > 0) {
      if (source[i] === '[') depth++
      else if (source[i] === ']') depth--
      i++
    }
    const body = source.slice(open, i - 1)
    const srcs = [...body.matchAll(/src:\s*'([^']+)'/g)].map(m => m[1])
    if (srcs.length) sets.push({ name, srcs })
  }
  return sets
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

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

async function fetchBytes(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'image/*,*/*;q=0.8', referer: new URL(url).origin + '/' },
    redirect: 'follow',
    signal: AbortSignal.timeout(40_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const type = res.headers.get('content-type') ?? ''
  if (!type.startsWith('image/')) throw new Error(`not an image (${type || 'no type'})`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 2048) throw new Error(`too small (${buf.length} B)`)
  return buf
}

/** Wikimedia's Special:FilePath 429s. Ask the API for the upload.wikimedia.org file instead. */
async function resolveSource(url) {
  const match = url.match(/wikimedia\.org\/wiki\/Special:FilePath\/(.+)$/)
  if (!match) return url
  const title = decodeURIComponent(match[1]).replace(/_/g, ' ')
  const api =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=1400&titles=' +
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

/** A few hosts refuse Node's TLS stack or want a different handshake. curl.exe fills the gap. */
async function curlBytes(url) {
  const tmp = path.join(os.tmpdir(), `photo-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`)
  await execFileAsync('curl.exe', ['-sSL', '--max-time', '45', '-A', UA, '-o', tmp, url])
  const buf = await readFile(tmp)
  if (buf.length < 2048) throw new Error('curl returned nothing usable')
  if (buf.subarray(0, 1).toString() === '<') throw new Error('curl got an HTML page')
  return buf
}

async function download(url) {
  const source = await resolveSource(url)
  try {
    return await attempt(() => fetchBytes(source))
  } catch (error) {
    if (!error.message.startsWith('HTTP')) throw error
    return attempt(() => curlBytes(source))
  }
}

async function convert(buf) {
  const image = sharp(buf, { failOn: 'none' }).rotate()
  const meta = await image.metadata()
  if (!meta.width) throw new Error('no readable pixels')
  const out = await image
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 6 })
    .toBuffer()
  const final = await sharp(out).metadata()
  return {
    webp: out,
    source: { width: meta.width, height: meta.height, format: meta.format ?? null },
    output: { width: final.width, height: final.height, bytes: out.length },
  }
}

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])
}

async function contactSheet(rows) {
  if (!rows.length) return
  const cols = 5
  const cellW = 240
  const cellH = 190
  const width = cols * cellW
  const height = Math.ceil(rows.length / cols) * cellH
  const parts = [`<rect width="${width}" height="${height}" fill="#fff"/>`]

  for (const [i, row] of rows.entries()) {
    const x = (i % cols) * cellW
    const y = Math.floor(i / cols) * cellH
    parts.push(`<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="#fff" stroke="#e5e5e5"/>`)
    if (row.png) {
      parts.push(
        `<image x="${x + 8}" y="${y + 8}" width="224" height="140" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${row.png.toString('base64')}"/>`,
      )
    } else {
      parts.push(
        `<text x="${x + cellW / 2}" y="${y + 80}" font-size="12" fill="#b00" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${escapeXml(row.status)}</text>`,
      )
    }
    parts.push(
      `<text x="${x + cellW / 2}" y="${y + 165}" font-size="9.5" fill="#333" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${escapeXml(row.label)}</text>`,
    )
  }

  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join('')}</svg>`))
    .png()
    .toFile(SHEET)
}

const dataSource = await readFile(DATA_FILE, 'utf8')
const photoSource = await readFile(PHOTOS_FILE, 'utf8')
const projects = readProjects(dataSource)
const photoSets = readPhotoSets(photoSource)

// URL -> local file, so a photo reused by two projects is stored once.
const urlToFile = new Map()
const plan = [] // { project, url, file }
const counters = new Map()

let manifest = {}
try {
  manifest = JSON.parse(await readFile(MANIFEST, 'utf8'))
} catch {
  manifest = {}
}

function nextFile(slug) {
  let count = counters.get(slug) ?? 0
  let file
  // Never reuse a name that already points at a different photo.
  do {
    count += 1
    file = `/images/projects/${slug}-${String(count).padStart(2, '0')}.webp`
  } while (manifest[file])
  counters.set(slug, count)
  return file
}

function addProjectPhotos(name, urls) {
  const slug = slugify(name)
  if (ONLY && slug !== ONLY) return
  for (const url of urls) {
    if (!url || url.startsWith('/')) continue
    if (urlToFile.has(url)) continue
    const file = nextFile(slug)
    urlToFile.set(url, file)
    plan.push({ project: name, url, file })
  }
}

for (const project of projects) {
  addProjectPhotos(project.name, [project.image, ...project.gallery])
}
for (const set of photoSets) {
  addProjectPhotos(set.name, set.srcs)
}

const hosts = {}
for (const item of plan) {
  const host = new URL(item.url).host
  hosts[host] = (hosts[host] ?? 0) + 1
}

console.log(`${projects.length} projects, ${photoSets.reduce((sum, set) => sum + set.srcs.length, 0)} credited photos`)
console.log(`${plan.length} images to store from ${Object.keys(hosts).length} hosts`)
for (const [host, count] of Object.entries(hosts).sort((a, b) => b[1] - a[1])) console.log(`  ${count}  ${host}`)

if (!plan.length) {
  console.log('\nNothing to download: every project image is already local.')
  process.exit(0)
}
if (!APPLY) {
  console.log('\nDry run. Add --apply to download and rewrite the two source files.')
  process.exit(0)
}

await mkdir(OUT_DIR, { recursive: true })

const failures = []
let stored = 0
let bytes = 0

for (const [index, item] of plan.entries()) {
  process.stdout.write(`${String(index + 1).padStart(3)}/${plan.length} ${item.project} ... `)
  if (manifest[item.file]?.source === item.url) {
    console.log('already stored')
    continue
  }
  try {
    const raw = await download(item.url)
    const result = await convert(raw)
    await writeFile(path.join(ROOT, 'public', item.file), result.webp)
    manifest[item.file] = {
      source: item.url,
      project: item.project,
      sourceWidth: result.source.width,
      sourceHeight: result.source.height,
      width: result.output.width,
      height: result.output.height,
      bytes: result.output.bytes,
      fetchedAt: new Date().toISOString().slice(0, 10),
    }
    stored += 1
    bytes += result.output.bytes
    console.log(`${(raw.length / 1024).toFixed(0)} KB -> ${(result.output.bytes / 1024).toFixed(0)} KB`)
  } catch (error) {
    console.log(`FAILED (${error.message})`)
    failures.push(item)
  }
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')

// Only a file that actually landed may replace a remote source. A failed
// download keeps its URL so the page never points at a missing image.
const storedFiles = new Set(Object.keys(manifest))

// Rewrite lib/data.ts: every stored image URL inside the projects array.
let nextData = dataSource
const dataStart = nextData.indexOf('export const projects: Project[] = [')
const dataEnd = nextData.indexOf('\n]', dataStart)
let dataBlock = nextData.slice(dataStart, dataEnd)

for (const [file, record] of Object.entries(manifest)) {
  const quoted = `"${record.source}"`
  if (!dataBlock.includes(quoted)) continue
  dataBlock = dataBlock.split(quoted).join(`"${file}"`)
}
nextData = nextData.slice(0, dataStart) + dataBlock + nextData.slice(dataEnd)
if (nextData !== dataSource) await writeFile(DATA_FILE, nextData)

// Rewrite lib/projects/photos.ts: every src that now has a local file.
let nextPhotos = photoSource
for (const [url, file] of urlToFile) {
  if (!storedFiles.has(file)) continue
  nextPhotos = nextPhotos.split(`src: '${url}'`).join(`src: '${file}'`)
}
if (nextPhotos !== photoSource) await writeFile(PHOTOS_FILE, nextPhotos)

const rows = []
for (const project of readProjects(dataSource)) {
  const candidate = project.image?.startsWith('/') ? project.image : urlToFile.get(project.image)
  const local = candidate && storedFiles.has(candidate) ? candidate : null
  let png = null
  if (local) {
    try {
      png = await sharp(path.join(ROOT, 'public', local))
        .resize({ width: 224, height: 140, fit: 'cover' })
        .png()
        .toBuffer()
    } catch {
      png = null
    }
  }
  rows.push({ label: project.name, png, status: 'no image' })
}
await contactSheet(rows)

const totalBytes = Object.values(manifest).reduce((sum, record) => sum + record.bytes, 0)
console.log(`\n${stored}/${plan.length} images stored, ${(bytes / 1024 / 1024).toFixed(2)} MB this run`)
console.log(`archive ${Object.keys(manifest).length} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB`)
console.log(`manifest ${MANIFEST} (${((await stat(MANIFEST)).size / 1024).toFixed(1)} KB)`)
console.log(`contact sheet ${SHEET}`)
if (failures.length) {
  console.log(`\nStill remote (${failures.length}):`)
  for (const failure of failures) console.log(`  ${failure.project}: ${failure.url}`)
}
