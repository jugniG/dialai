import type { SiteStatus } from '@dialsite/shared'
import { cn } from '#/lib/utils'

const LABELS: Record<SiteStatus, string> = {
  new: 'Not started',
  prototype: 'Prototype',
  paid: 'Paid, finishing',
  live: 'Live',
}

const DOT: Record<SiteStatus, string> = {
  new: 'border-graphite',
  prototype: 'border-signal',
  paid: 'border-ink bg-ink',
  live: 'border-go bg-go',
}

export function SiteStatusPill({
  status,
  className,
}: {
  status: SiteStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 font-mono text-[11px] whitespace-nowrap text-ink ring-1 ring-rule ring-inset',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 rounded-full border-[1.5px]', DOT[status])}
      />
      {LABELS[status]}
    </span>
  )
}
