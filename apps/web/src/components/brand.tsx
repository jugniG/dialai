import { cn } from '#/lib/utils'

/** A dial ring with the "on air" dot at its finger stop. Kept in sync with public/favicon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('size-6 shrink-0', className)}
    >
      <circle
        cx="11"
        cy="13"
        r="7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle cx="18.5" cy="5.5" r="3.5" fill="var(--color-signal)" />
    </svg>
  )
}

export function Wordmark({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <BrandMark />
      <span className="text-[17px] font-bold tracking-[-0.02em]">{name}</span>
    </span>
  )
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}
