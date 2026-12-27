import type { Metadata } from 'next'
import { BlogIndex } from '@/components/blog/blog-index'
import { getAllPosts } from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Nepal Public Data Guides',
  description: 'Find Nepal’s district census and crop figures, compare satellite imagery and look up the records behind national projects and Parliament bills.',
  path: '/blog',
})

export default function BlogPage() {
  const posts = getAllPosts()
  return <BlogIndex posts={posts} />
}
