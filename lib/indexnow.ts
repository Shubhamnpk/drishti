import { SITE_URL } from '@/lib/site'

/**
 * Public IndexNow key served at `/{key}.txt` for instant Bing/Yandex indexing.
 * Override with INDEXNOW_KEY in env if you rotate the key (and rename the file in `public/`).
 */
export const INDEXNOW_KEY = process.env.INDEXNOW_KEY ?? '0d8a2a8b5ac14beeb3af629ef3b9da6a'
export const INDEXNOW_KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`

export type IndexNowResult = {
  ok: boolean
  status: number
  submitted: number
  error?: string
}

/**
 * Notify IndexNow (Bing, Yandex, Seznam, Naver) that URLs were added or updated.
 * Pass absolute URLs or site-relative paths like `/bills/123`.
 */
export async function submitIndexNow(pathsOrUrls: string[]): Promise<IndexNowResult> {
  const host = new URL(SITE_URL).host
  const urlList = Array.from(
    new Set(
      pathsOrUrls
        .map(item => item.trim())
        .filter(Boolean)
        .map(item => (item.startsWith('http://') || item.startsWith('https://') ? item : `${SITE_URL}${item.startsWith('/') ? item : `/${item}`}`)),
    ),
  ).slice(0, 10000)

  if (urlList.length === 0) {
    return { ok: true, status: 204, submitted: 0 }
  }

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
    })
    return {
      ok: res.ok || res.status === 202,
      status: res.status,
      submitted: urlList.length,
      ...(!res.ok && res.status !== 202 ? { error: await res.text().catch(() => res.statusText) } : {}),
    }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      submitted: 0,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
