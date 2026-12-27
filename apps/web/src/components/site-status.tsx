import type { SiteStatus } from '@dialsite/shared'
import { cn } from '#/lib/utils'

const LABELS: Record<SiteStatus, string> = {
  new: 'Not started',
  prototype: 'Prototype',
  paid: 'Paid',
  live: 'Live',
}

const STYLES: Record<SiteStatus, string> = {
  new: 'bg-neutral-100 text-neutral-600 ring-neutral-200',
  prototype: 'bg-amber-50 text-amber-800 ring-amber-200',
  paid: 'bg-sky-50 text-sky-800 ring-sky-200',
  live: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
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
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        STYLES[status],
        className,
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          status === 'live'
            ? 'bg-emerald-500'
            : status === 'prototype'
              ? 'bg-amber-500'
              : status === 'paid'
                ? 'bg-sky-500'
                : 'bg-neutral-400',
        )}
      />
      {LABELS[status]}
    </span>
  )
}
