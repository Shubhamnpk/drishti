/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // Boundary shards change rarely; a week of browser/CDN cache (with ETag
        // revalidation as backstop) stops every /map visit revalidating them.
        source: '/geo/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/updates', destination: '/news', permanent: true },
      { source: '/updates/:id', destination: '/news/:id', permanent: true },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
