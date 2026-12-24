import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeStringify from 'rehype-stringify'

export type TocHeading = {
  id: string
  text: string
  level: 2 | 3
}

export type RenderedMarkdown = {
  html: string
  toc: TocHeading[]
}

function stripHtmlTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function extractToc(html: string): TocHeading[] {
  const headings: TocHeading[] = []
  const re = /<h([23])\s+[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g
  let match: RegExpExecArray | null
  while ((match = re.exec(html)) !== null) {
    const level = Number(match[1]) as 2 | 3
    const id = match[2]
    const text = stripHtmlTags(match[3]).replace(/#$/, '').trim()
    if (id && text) {
      headings.push({ id, text, level })
    }
  }
  return headings
}

const CALLOUT_LABELS: Record<string, string> = {
  NOTE: 'Note',
  TIP: 'Quick tip',
  WARNING: 'Worth checking',
  IMPORTANT: 'Key point',
}

/**
 * Turn GitHub-style blockquote alerts (`> [!TIP]\n> ...`) into styled
 * editorial callout boxes without needing MDX or arbitrary raw HTML.
 */
function transformCallouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!(NOTE|TIP|WARNING|IMPORTANT)\](?:\s*<br\s*\/?>|\s+)([\s\S]*?)<\/blockquote>/g,
    (_, kind: string, rest: string) => {
      const slug = kind.toLowerCase()
      const label = CALLOUT_LABELS[kind] ?? kind
      return `<aside class="blog-callout blog-callout--${slug}" role="note"><p class="blog-callout-label">${label}</p><p>${rest}</aside>`
    },
  )
}

/** Wrap tables in a horizontal scroll container for mobile screens. */
function wrapTables(html: string): string {
  return html.replace(/<table>/g, '<div class="blog-table-wrap"><table>').replace(/<\/table>/g, '</table></div>')
}

/** Add safe target/rel attributes to external links. */
function hardenExternalLinks(html: string): string {
  return html.replace(
    /<a\s+href="(https?:\/\/[^"]+)"([^>]*)>/g,
    (full, href: string, rest: string) => {
      if (href.startsWith('https://drishti.bitnepal.net')) return full
      if (/rel=/.test(rest)) return full
      return `<a href="${href}"${rest} target="_blank" rel="noopener noreferrer">`
    },
  )
}

export async function renderMarkdown(source: string): Promise<RenderedMarkdown> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: 'append',
      properties: {
        className: ['blog-heading-anchor'],
        ariaLabel: 'Copy link to section',
      },
      content: {
        type: 'text',
        value: '#',
      },
    })
    .use(rehypeStringify)
    .process(source)

  let html = String(file)
  html = transformCallouts(html)
  html = wrapTables(html)
  html = hardenExternalLinks(html)

  const toc = extractToc(html)
  return { html, toc }
}
