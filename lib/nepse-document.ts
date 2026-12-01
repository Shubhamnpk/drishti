/** NEPSE serves an uploaded filing through this endpoint, given its stored path. */
const NEPSE_DOCUMENT_URL = 'https://www.nepalstock.com.np/api/nots/security/fetchFiles?fileLocation='

/** The PDF viewer URL for a NEPSE document path, escaping each folder segment. */
export function nepseDocumentUrl(path: string): string {
  return NEPSE_DOCUMENT_URL + path.split('/').map(segment => encodeURIComponent(segment)).join('/')
}
