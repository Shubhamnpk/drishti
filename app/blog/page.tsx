import type { Metadata } from 'next'
import { BlogIndex } from '@/components/blog/blog-index'
import { getAllPosts } from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal, Explained: Stories and Public Data Guides',
  description: 'Discover Nepal through illustrated stories about its geography, government, laws and people, plus practical guides to official public data.',
  path: '/blog',
})

export default function BlogPage() {
  const posts = getAllPosts()
  return <BlogIndex posts={posts} />
}
