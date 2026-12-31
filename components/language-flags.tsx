type FlagProps = { size?: number; className?: string }

export function NepalFlag({ size = 18, className }: FlagProps) {
  // Public-domain vector drawn according to the constitutional construction.
  // Source: https://commons.wikimedia.org/wiki/File:Flag_of_Nepal.svg
  return (
    <img src="/images/flag-nepal.svg" width={size} height={size} alt="" aria-hidden="true"
      className={className} style={{ objectFit: 'contain', flexShrink: 0 }} />
  )
}

export function UkFlag({ size = 18, className }: FlagProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect width="24" height="24" rx="2" fill="#012169" />
      <path d="M0 0 24 24M24 0 0 24" stroke="#fff" strokeWidth="5" />
      <path d="M0 0 24 24M24 0 0 24" stroke="#C8102E" strokeWidth="2" />
      <path d="M12 0v24M0 12h24" stroke="#fff" strokeWidth="7" />
      <path d="M12 0v24M0 12h24" stroke="#C8102E" strokeWidth="4" />
      <rect width="24" height="24" rx="2" fill="none" stroke="#00000022" strokeWidth="1" />
    </svg>
  )
}

export function LanguageBadge({ code }: { code: 'ne' | 'en' }) {
  return code === 'ne' ? <NepalFlag size={16} /> : <UkFlag size={16} />
}
