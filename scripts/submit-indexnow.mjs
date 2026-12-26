// Submit key URLs from the live sitemap to IndexNow (Bing, Yandex, etc.).
// Usage: bun scripts/submit-indexnow.mjs
// Optional: pass specific paths, e.g. `bun scripts/submit-indexnow.mjs /bills /market`

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://drishti.bitnepal.net').replace(/\/+$/, '')
const INDEXNOW_KEY = process.env.INDEXNOW_KEY ?? '0d8a2a8b5ac14beeb3af629ef3b9da6a'
const host = new URL(SITE_URL).host

async function loadUrls() {
  const args = process.argv.slice(2).filter(Boolean)
  if (args.length > 0) {
    return args.map(p => (p.startsWith('http') ? p : `${SITE_URL}${p.startsWith('/') ? p : `/${p}`}`))
  }

  const res = await fetch(`${SITE_URL}/sitemap.xml`)
  if (!res.ok) throw new Error(`Failed to fetch sitemap.xml: ${res.status}`)
  const xml = await res.text()
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1].trim())
  return urls
}

const urlList = Array.from(new Set(await loadUrls())).slice(0, 10000)
if (urlList.length === 0) {
  console.log('No URLs to submit.')
  process.exit(0)
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  }),
})

console.log(`IndexNow status ${res.status} — submitted ${urlList.length} URL(s) for ${host}`)
if (!res.ok && res.status !== 202) {
  console.error(await res.text().catch(() => res.statusText))
  process.exit(1)
}
