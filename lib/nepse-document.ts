/** NEPSE serves an uploaded filing through this endpoint, given its stored path. */
const NEPSE_DOCUMENT_URL = 'https://www.nepalstock.com.np/api/nots/security/fetchFiles?fileLocation='

/** The PDF viewer URL for a NEPSE document path, escaping each folder segment. */
export function nepseDocumentUrl(path: string): string {
  return NEPSE_DOCUMENT_URL + path.split('/').map(segment => encodeURIComponent(segment)).join('/')
}

/** A readable name for an attached PDF, taken from its URL. */
export function documentName(url: string): string {
  const raw = url.split('?')[0]?.split('/').pop() ?? ''
  let name = raw
  try {
    name = decodeURIComponent(raw)
  } catch {
    // Keep the raw name if it is not valid percent-encoding.
  }
  return name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Report'
}
