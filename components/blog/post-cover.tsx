type PostCoverProps = {
  coverImage?: string
  coverAlt?: string
  title: string
  category: string
  size?: 'thumb' | 'card' | 'hero'
  eager?: boolean
  contain?: boolean
  className?: string
}

/**
 * Cover block for a post. Real covers render as photos; posts without one get a
 * quiet typographic cover (ledger rules, category in italic serif) so the
 * layout never collapses or looks unfinished.
 */
export function PostCover({ coverImage, coverAlt, title, category, size = 'card', eager = false, contain = false, className = '' }: PostCoverProps) {
  if (coverImage) {
    return (
      <div className={`relative overflow-hidden bg-sunken ${className}`}>
        <img
          src={coverImage}
          alt={coverAlt ?? title}
          loading={eager ? 'eager' : 'lazy'}
          className={`size-full ${contain ? "object-contain object-center" : "object-cover object-top"} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
        />
      </div>
    )
  }

  const wordSize = size === 'hero' ? 'text-6xl sm:text-7xl' : size === 'card' ? 'text-4xl' : 'text-2xl'
  const labelSize = size === 'hero' ? 'text-sm' : 'text-type-caption'
  // A small deterministic palette so photo-less covers still feel designed.
  const palette: [string, string][] = [
    ['#0d7c5f', '#14957a'],
    ['#1d6f8e', '#2a9db8'],
    ['#9a6418', '#c98a2d'],
    ['#6d4a9e', '#8b6cc4'],
    ['#b4552d', '#d97b45'],
  ]
  const hash = [...category].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  const [from, to] = palette[hash % palette.length]
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      role="img"
      aria-label={`Cover for ${title}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(255,255,255,0.13) 28px)',
        }}
      />
      <div aria-hidden="true" className="relative px-4 text-center">
        <span className={`block font-[family-name:var(--font-editorial-serif)] italic leading-none text-white ${wordSize}`}>
          {title.trim().charAt(0) || 'D'}
        </span>
        <span className={`mt-2 block font-bold uppercase tracking-[0.2em] text-white/85 ${labelSize}`}>
          {category}
        </span>
      </div>
    </div>
  )
}
