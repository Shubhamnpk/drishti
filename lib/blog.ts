import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { parseBlogVideo, type BlogVideo } from './blog-video'

const POSTS_DIR = path.join(process.cwd(), 'content', 'blog')

export type RelatedRoute = {
  href: string
  label: string
  desc: string
}

export type BlogPostMeta = {
  slug: string
  title: string
  subtitle?: string
  excerpt: string
  date: string
  updated?: string
  author: string
  authorRole?: string
  category: string
  /** Existing articles remain guides/notes unless explicitly classified as editorial stories. */
  kind: 'story' | 'guide'
  editorialOrder?: number
  tags: string[]
  coverImage?: string
  coverAlt?: string
  coverCaption?: string
  featured?: boolean
  readingMinutes: number
  wordCount: number
  relatedRoutes: RelatedRoute[]
}

export type BlogPost = BlogPostMeta & {
  content: string
  video?: BlogVideo
  interactive?: 'paddy-comparison'
  exercise?: { question: string; answer: string }
}

function estimateReadingTime(markdown: string): { words: number; minutes: number } {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const words = plain ? plain.split(' ').length : 0
  const minutes = Math.max(1, Math.round(words / 215))
  return { words, minutes }
}

function parsePostFile(fileName: string): BlogPost {
  const slug = fileName.replace(/\.mdx?$/, '')
  const fullPath = path.join(POSTS_DIR, fileName)
  const raw = fs.readFileSync(fullPath, 'utf8')
  const { data, content } = matter(raw)
  const { words, minutes } = estimateReadingTime(content)

  return {
    slug,
    title: String(data.title ?? slug),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    excerpt: String(data.excerpt ?? ''),
    date: String(data.date ?? ''),
    updated: data.updated ? String(data.updated) : undefined,
    author: String(data.author ?? 'Drishti Maintainers'),
    authorRole: data.authorRole ? String(data.authorRole) : undefined,
    category: String(data.category ?? 'Guide'),
    kind: data.kind === 'story' ? 'story' : 'guide',
    editorialOrder: Number.isSafeInteger(data.editorialOrder) && data.editorialOrder > 0 ? data.editorialOrder : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    coverImage: data.coverImage ? String(data.coverImage) : undefined,
    coverAlt: data.coverAlt ? String(data.coverAlt) : undefined,
    coverCaption: data.coverCaption ? String(data.coverCaption) : undefined,
    featured: Boolean(data.featured),
    readingMinutes: minutes,
    wordCount: words,
    relatedRoutes: Array.isArray(data.relatedRoutes)
      ? data.relatedRoutes
          .filter((item: unknown): item is RelatedRoute => Boolean(item && typeof item === 'object' && 'href' in item && 'label' in item))
          .map((item: RelatedRoute) => ({
            href: String(item.href),
            label: String(item.label),
            desc: String(item.desc ?? ''),
          }))
      : [],
    content,
    video: parseBlogVideo(data.video),
    interactive: data.interactive === 'paddy-comparison' ? data.interactive : undefined,
    exercise: typeof data.exercise?.question === 'string' && typeof data.exercise?.answer === 'string'
      ? { question: data.exercise.question, answer: data.exercise.answer }
      : undefined,
  }
}

export function getAllPosts(): BlogPostMeta[] {
  if (!fs.existsSync(POSTS_DIR)) return []
  const files = fs.readdirSync(POSTS_DIR).filter(file => /\.mdx?$/.test(file))
  const posts = files.map(parsePostFile).map(({ content: _content, video: _video, interactive: _interactive, exercise: _exercise, ...meta }) => meta)
  return posts.sort((a, b) => b.date.localeCompare(a.date) || (a.editorialOrder ?? Infinity) - (b.editorialOrder ?? Infinity) || a.slug.localeCompare(b.slug))
}

export function getAllSlugs(): string[] {
  if (!fs.existsSync(POSTS_DIR)) return []
  return fs
    .readdirSync(POSTS_DIR)
    .filter(file => /\.mdx?$/.test(file))
    .map(file => file.replace(/\.mdx?$/, ''))
}

export function getPostBySlug(slug: string): BlogPost | null {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, '')
  const mdPath = path.join(POSTS_DIR, `${safeSlug}.md`)
  if (!fs.existsSync(mdPath)) return null
  return parsePostFile(`${safeSlug}.md`)
}

export function getRelatedPosts(currentSlug: string, limit = 3): BlogPostMeta[] {
  const all = getAllPosts()
  const current = all.find(p => p.slug === currentSlug)
  const candidates = all.filter(p => p.slug !== currentSlug)
  if (!current) return candidates.slice(0, limit)

  const currentTags = new Set(current.tags.map(t => t.toLowerCase()))
  return candidates
    .map(post => {
      let score = post.category === current.category ? 2 : 0
      for (const tag of post.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 1
      }
      return { post, score }
    })
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date) || a.post.title.localeCompare(b.post.title))
    .slice(0, limit)
    .map(entry => entry.post)
}

export function formatPostDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
