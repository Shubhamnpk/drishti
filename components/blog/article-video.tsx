'use client'

import { useState } from 'react'
import { Play, ExternalLink } from 'lucide-react'
import { ContentText } from '@/components/content-language'
import { blogVideoUrl, blogVideoEmbedUrl, type BlogVideo } from '@/lib/blog-video'

/** No external network request until a reader chooses to open the player. */
export function ArticleVideo({ video }: { video: BlogVideo }) {
  const [loaded, setLoaded] = useState(false)
  const providerName = video.provider === 'youtube' ? 'YouTube' : 'Facebook'
  return (
    <section id="related-video" aria-labelledby="related-video-title" className="mt-9 scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-bg-elevated p-5 sm:p-6">
      <h2 id="related-video-title" className="font-[family-name:var(--font-editorial-serif)] text-type-title-lg font-medium text-text">
        <ContentText label="Watch the related episode" />
      </h2>
      <p className="mt-2 text-type-copy font-semibold text-text" lang="en">{video.title}</p>
      <p className="mt-2 text-type-support leading-relaxed text-text-secondary">
        <ContentText label="The video is optional. Read the full explanation and sources above without loading an external player." />
      </p>
      {loaded && (
        <div className={`mx-auto mt-4 overflow-hidden rounded-xl bg-black ${video.orientation === 'portrait' ? 'aspect-[9/16] max-w-[340px]' : 'aspect-video w-full'}`}>
          <iframe title={video.title} src={blogVideoEmbedUrl(video)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
            className="size-full border-0" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-expanded={loaded} onClick={() => setLoaded(value => !value)}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-type-support font-bold text-white">
          <Play className="size-4" aria-hidden="true" />
          <ContentText label={loaded ? 'Close video player' : 'Load video player'} />
        </button>
        <a href={blogVideoUrl(video)} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-type-support font-semibold text-text hover:border-accent">
          <ContentText label={video.provider === 'youtube' ? 'Open on YouTube' : 'Open on Facebook'} /><ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
      <p className="mt-2 text-type-caption text-text-tertiary"><ContentText label="The player is provided by" /> {providerName}.</p>
    </section>
  )
}
