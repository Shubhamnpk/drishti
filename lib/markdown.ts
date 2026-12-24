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

const CALLOUT_STYLES: Record<string, { label: string; wrap: string; heading: string }> = {
  NOTE: {
    label: 'Note',
    wrap: 'border-accent/30 bg-accent-light/55 dark:bg-accent-light/30',
    heading: 'text-accent',
  },
  TIP: {
    label: 'Quick tip',
    wrap: 'border-accent/35 bg-accent-light/60 dark:bg-accent-light/35',
    heading: 'text-accent',
  },
  WARNING: {
    label: 'Worth checking',
    wrap: 'border-warning/35 bg-warning-light/70 dark:bg-warning-light/25',
    heading: 'text-warning',
  },
  IMPORTANT: {
    label: 'Key point',
    wrap: 'border-danger/30 bg-danger-light/60 dark:bg-danger-light/25',
    heading: 'text-danger',
  },
}

/**
 * Turn GitHub-style blockquote alerts (`> [!TIP]\n> ...`) into clean
 * Tailwind-styled editorial callout boxes without custom CSS.
 */
function transformCallouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!(NOTE|TIP|WARNING|IMPORTANT)\](?:\s*<br\s*\/?>|\s+)([\s\S]*?)<\/blockquote>/g,
    (_, kind: string, rest: string) => {
      const style = CALLOUT_STYLES[kind] ?? CALLOUT_STYLES.NOTE
      return `<aside role="note" class="my-7 rounded-xl border px-5 py-4 font-sans text-[0.9rem] leading-relaxed text-text-secondary ${style.wrap}"><p class="!m-0 !mb-1.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] ${style.heading}">${style.label}</p><p class="!m-0">${rest}</aside>`
    },
  )
}

/** Wrap tables in a crisp horizontal scroll shell using Tailwind utilities. */
function wrapTables(html: string): string {
  return html
    .replace(
      /<table>/g,
      '<div class="my-7 overflow-x-auto rounded-xl border border-border bg-bg-elevated"><table class="w-full border-collapse font-sans text-[0.84rem] leading-relaxed">',
    )
    .replace(/<\/table>/g, '</table></div>')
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

/** Turn `==key phrase==` into a subtle emerald highlight, ignoring code blocks. */
function transformHighlights(html: string): string {
  const parts = html.split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>)/g)
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part
      return part.replace(
        /==([^=\n]+)==/g,
        '<mark class="rounded-[5px] bg-accent-light px-1.5 py-0.5 text-text">$1</mark>',
      )
    })
    .join('')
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
        className: [
          'ml-2 font-sans text-[0.75em] font-medium text-text-tertiary opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:text-accent no-underline',
        ],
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
  html = html.replace(/<h([23])\s+id="/g, '<h$1 class="group" id="')
  html = transformCallouts(html)
  html = transformHighlights(html)
  html = wrapTables(html)
  html = hardenExternalLinks(html)

  const toc = extractToc(html)
  return { html, toc }
}
