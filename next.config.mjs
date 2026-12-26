/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.DRISHTI_BUILD_DIR ?? '.next',
  // Next's dev compression stream can accumulate `drain` listeners while
  // streaming responses, producing noisy MaxListenersExceededWarning logs.
  // Keep compression enabled for production, where the server/CDN serves users.
  compress: process.env.NODE_ENV === 'production',
  async headers() {
    return [
      {
        // Boundary data changes rarely and only on deploy: cache it for an
        // hour, then serve stale for a day while it revalidates. The service
        // worker layers stale-while-revalidate on top for instant loads.
        source: '/geo/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
      {
        // The worker itself must revalidate every load so new versions roll out.
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
      {
        source: '/screenshots/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      ...['/icon-48.png', '/icon-96.png', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-icon.png'].map(source => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      })),
    ]
  },
  async redirects() {
    return [
      { source: '/updates', destination: '/news', permanent: true },
      { source: '/updates/:id', destination: '/news/:id', permanent: true },
      { source: '/provinces/sudur-paschim', destination: '/provinces/sudurpashchim', permanent: true },
    ]
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
