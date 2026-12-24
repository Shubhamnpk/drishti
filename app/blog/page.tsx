import type { Metadata } from 'next'
import { BlogIndex } from '@/components/blog/blog-index'
import { getAllPosts } from '@/lib/blog'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'Blog · Field notes & guides',
  description: 'Plain-English guides on Drishti, how to read Nepal public data, NEPSE market tools, local census profiles, and honest engineering notes.',
  path: '/blog',
})

export default function BlogPage() {
  const posts = getAllPosts()
  return <BlogIndex posts={posts} />
}
