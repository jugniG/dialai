import type { SiteEvent } from '@dialsite/shared'
import { useEffect, useRef } from 'react'
import { cn } from '#/lib/utils'

const TONE: Record<SiteEvent['kind'], string> = {
  status: 'bg-neutral-400',
  builder: 'bg-neutral-900',
  tool: 'bg-neutral-300',
  upload: 'bg-violet-500',
  payment: 'bg-sky-500',
  order: 'bg-emerald-500',
  deploy: 'bg-emerald-600',
  error: 'bg-red-500',
  voice: 'bg-neutral-300',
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
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [events.length])

  if (events.length === 0) {
    return (
      <p className={cn('px-1 py-6 text-sm text-neutral-500', className)}>
        {empty}
      </p>
    )
  }

  return (
    <ol className={cn('space-y-4', className)}>
      {events.map((event) => (
        <li key={event.id} className="flex gap-3 text-sm">
          <span
            className={cn(
              'mt-1.5 size-1.5 shrink-0 rounded-full',
              TONE[event.kind],
            )}
          />
          <div className="min-w-0">
            <p
              className={cn(
                'leading-snug',
                event.kind === 'builder'
                  ? 'font-medium text-neutral-900'
                  : 'text-neutral-600',
                event.kind === 'error' && 'text-red-700',
              )}
            >
              {event.message}
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              {timeOf(event.at)}
            </p>
          </div>
        </li>
      ))}
      <div ref={bottom} />
    </ol>
  )
}
