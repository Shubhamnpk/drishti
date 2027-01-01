'use client'

import { cn } from '@/lib/utils'
import type { NepseBroker } from '@/lib/nepse'

function brokerInitials(broker: NepseBroker): string {
  const words = broker.memberName.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).filter(Boolean)
  const initials = words.slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return initials || `#${broker.memberCode}`
}

export function BrokerAvatar({ broker, className }: { broker: NepseBroker; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-lg border border-border-light bg-muted font-bold tracking-tight text-primary',
        className,
      )}
    >
      <span>{brokerInitials(broker)}</span>
      {broker.imageUrl && (
        <img
          src={broker.imageUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full bg-card object-contain p-0.5"
          onError={event => { event.currentTarget.style.visibility = 'hidden' }}
        />
      )}
    </span>
  )
}
