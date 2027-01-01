import type { SiteEvent } from '@dialsite/shared'
import { useEffect, useRef } from 'react'
import { cn } from '#/lib/utils'

const DOT: Record<SiteEvent['kind'], string> = {
  status: 'border-graphite',
  builder: 'border-ink bg-ink',
  tool: 'border-rule',
  upload: 'border-ink',
  payment: 'border-go bg-go',
  order: 'border-go bg-go',
  deploy: 'border-go bg-go',
  error: 'border-signal bg-signal',
  voice: 'border-rule',
}

function timeOf(at: string): string {
  return new Date(at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function EventFeed({
  events,
  empty,
  className,
}: {
  events: SiteEvent[]
  empty: string
  className?: string
}) {
  const bottom = useRef<HTMLLIElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [events.length])

  if (events.length === 0) {
    return (
      <div className={cn('flex gap-3 py-2', className)}>
        <span
          aria-hidden="true"
          className="mt-1.5 size-2 shrink-0 animate-blink rounded-full bg-signal"
        />
        <p className="text-sm leading-relaxed text-graphite">{empty}</p>
      </div>
    )
  }

  return (
    <ol className={cn('relative', className)}>
      <span
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-[3.5px] w-px bg-rule"
      />
      {events.map((event) => (
        <li
          key={event.id}
          className="relative flex animate-rise gap-3 pb-4 text-sm last:pb-0"
        >
          <span
            aria-hidden="true"
            className={cn(
              'mt-1.5 size-2 shrink-0 rounded-full border-[1.5px] bg-sheet',
              DOT[event.kind],
            )}
          />
          <div className="min-w-0">
            <p
              className={cn(
                'leading-snug break-words',
                event.kind === 'builder' ? 'text-ink' : 'text-graphite',
                event.kind === 'error' && 'text-signal',
              )}
            >
              {event.message}
            </p>
            <time
              dateTime={event.at}
              className="mt-0.5 block font-mono text-[10px] text-graphite"
            >
              {timeOf(event.at)}
            </time>
          </div>
        </li>
      ))}
      <li ref={bottom} aria-hidden="true" />
    </ol>
  )
}
