type Provider = 'youtube' | 'facebook'
export type BlogVideo = {
  provider: Provider
  id: string
  title: string
  orientation: 'portrait' | 'landscape'
}

/** Accept a provider and video identifier, never arbitrary HTML or an iframe URL. */
export function parseBlogVideo(input: unknown): BlogVideo | undefined {
  if (!input || typeof input !== 'object') return
  const data = input as Record<string, unknown>
  const { provider, id, title } = data
  if (typeof id !== 'string' || typeof title !== 'string' || !title.trim()) return
  if (provider === 'youtube' && !/^[A-Za-z0-9_-]{11}$/.test(id)) return
  if (provider === 'facebook' && !/^\d{6,25}$/.test(id)) return
  if (provider !== 'youtube' && provider !== 'facebook') return
  return {
    provider, id, title: title.trim(),
    orientation: data.orientation === 'landscape' ? 'landscape' : 'portrait',
  }
}

export function blogVideoUrl(video: BlogVideo) {
  return video.provider === 'youtube'
    ? `https://www.youtube.com/watch?v=${video.id}`
    : `https://www.facebook.com/reel/${video.id}/`
}

export function blogVideoEmbedUrl(video: BlogVideo) {
  if (video.provider === 'youtube') return `https://www.youtube-nocookie.com/embed/${video.id}?playsinline=1`
  const params = new URLSearchParams({
    href: blogVideoUrl(video),
    show_text: 'false',
    width: video.orientation === 'portrait' ? '360' : '640',
    autoplay: 'false',
  })
  return `https://www.facebook.com/plugins/video.php?${params}`
}
