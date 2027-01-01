import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronUp, ExternalLink, PhoneCall, RotateCw } from 'lucide-react'
import type { SiteEvent, SiteStatus } from '@dialsite/shared'
import { BrandMark, telHref } from '#/components/brand'
import { EventFeed } from '#/components/event-feed'
import { SiteStatusPill } from '#/components/site-status'
import { env } from '#/env'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/s/$siteId')({
  component: ViewerPage,
})

type SiteState = {
  id: string
  slug: string
  kind: 'landing' | 'webapp' | null
  status: SiteStatus
  previewUrl: string
  createdAt: string
}

const phone = env.VITE_DEMO_PHONE_NUMBER
const callHref = telHref(phone)
const feedEmpty =
  'Waiting for the first update. Keep talking, Maya is listening.'

function ViewerPage() {
  const { siteId } = Route.useParams()
  const [site, setSite] = useState<SiteState | null>(null)
  const [missing, setMissing] = useState(false)
  const [events, setEvents] = useState<SiteEvent[]>([])
  const [frameKey, setFrameKey] = useState(0)
  const [paidNote, setPaidNote] = useState(false)
  const [feedOpen, setFeedOpen] = useState(false)
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadSite = useCallback(async () => {
    try {
      const response = await fetch(`/api/sites/${siteId}/state`, {
        cache: 'no-store',
      })
      if (response.status === 404) {
        setMissing(true)
        return
      }
      if (!response.ok) throw new Error(`state returned ${response.status}`)
      setSite((await response.json()) as SiteState)
    } catch (error) {
      console.error('[viewer] could not load the site:', error)
    }
  }, [siteId])

  useEffect(() => {
    void loadSite()
    setPaidNote(new URLSearchParams(window.location.search).has('paid'))
  }, [loadSite])

  useEffect(() => {
    const source = new EventSource(`/api/sites/${siteId}/events`)

    source.onmessage = (message) => {
      let event: SiteEvent
      try {
        event = JSON.parse(message.data) as SiteEvent
      } catch {
        return
      }

      setEvents((previous) =>
        previous.some((entry) => entry.id === event.id)
          ? previous
          : [...previous, event].slice(-120),
      )

      if (
        ['builder', 'upload', 'payment', 'order', 'deploy', 'error'].includes(
          event.kind,
        )
      ) {
        if (refreshTimer.current) clearTimeout(refreshTimer.current)
        refreshTimer.current = setTimeout(() => {
          setFrameKey((key) => key + 1)
          void loadSite()
        }, 2_000)
      }

      if (event.kind === 'payment' || event.kind === 'deploy') {
        void loadSite()
      }
    }

    source.onerror = () => {
      // EventSource reconnects on its own; the server replays recent events.
    }

    return () => {
      source.close()
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
    }
  }, [siteId, loadSite])

  if (missing) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-6 text-ink">
        <div className="max-w-sm">
          <BrandMark className="size-8" />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">
            This link isn’t active any more.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-graphite">
            Call {phone} and Maya will text you a fresh one.
          </p>
          <a
            href={callHref}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-ink-hover"
          >
            <PhoneCall className="size-4" aria-hidden="true" />
            Call {phone}
          </a>
        </div>
      </main>
    )
  }

  const latest = events.at(-1)
  const frameSrc = site ? `${site.previewUrl}?v=${frameKey}` : null

  return (
    <div className="flex h-dvh flex-col bg-paper text-ink">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-rule px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark className="size-5" />
          <span className="hidden text-sm font-bold tracking-tight sm:inline">
            DialSite
          </span>
          <span className="hidden text-rule sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate text-sm">{site?.slug ?? 'Your site'}</span>
          {site && <SiteStatusPill status={site.status} />}
        </div>
        <a
          href={callHref}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-ink px-3.5 text-[13px] font-medium whitespace-nowrap text-paper transition-colors hover:bg-ink-hover"
        >
          <PhoneCall className="size-3.5" aria-hidden="true" />
          Call Maya
        </a>
      </header>

      {paidNote && (
        <p className="flex shrink-0 items-center gap-2 border-b border-rule bg-sheet px-4 py-2.5 text-sm sm:px-6">
          <span className="size-2 rounded-full bg-go" aria-hidden="true" />
          Payment received. Maya is finishing your site and will text you the
          live link.
        </p>
      )}

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section
          aria-label="Site preview"
          className="flex min-h-0 flex-col pb-14 lg:pb-0"
        >
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-rule px-4 sm:px-6">
            <p className="min-w-0 flex-1 truncate font-mono text-[11px] text-graphite">
              {site?.previewUrl ?? 'Loading preview…'}
            </p>
            <button
              type="button"
              onClick={() => setFrameKey((key) => key + 1)}
              disabled={!site}
              className="inline-flex size-8 items-center justify-center rounded-md text-graphite transition-colors hover:bg-sheet hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Reload preview"
            >
              <RotateCw className="size-3.5" aria-hidden="true" />
            </button>
            {frameSrc && (
              <a
                href={frameSrc}
                target="_blank"
                rel="noreferrer"
                className="inline-flex size-8 items-center justify-center rounded-md text-graphite transition-colors hover:bg-sheet hover:text-ink"
                aria-label="Open preview in a new tab"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          {frameSrc ? (
            <iframe
              key={frameKey}
              title="Your site preview"
              src={frameSrc}
              className="min-h-0 w-full flex-1 bg-white"
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            />
          ) : (
            <div className="grid flex-1 place-items-center bg-sheet">
              <div className="w-64 space-y-3" aria-label="Loading preview">
                <div className="h-3 w-2/3 animate-pulse rounded-sm bg-rule" />
                <div className="h-24 animate-pulse rounded-sm bg-rule/70" />
                <div className="h-3 w-1/2 animate-pulse rounded-sm bg-rule" />
              </div>
            </div>
          )}
        </section>

        <aside
          aria-label="What Maya is doing"
          className={cn(
            'fixed inset-x-0 bottom-0 z-20 flex flex-col border-t border-rule bg-sheet shadow-[0_-16px_40px_-28px_rgb(27_26_23/0.4)] lg:static lg:z-auto lg:border-t-0 lg:border-l lg:shadow-none',
            feedOpen ? 'max-h-[60dvh]' : 'max-h-14',
            'lg:max-h-none',
          )}
        >
          <button
            type="button"
            onClick={() => setFeedOpen((open) => !open)}
            aria-expanded={feedOpen}
            className="flex h-14 shrink-0 items-center gap-3 px-4 text-left lg:pointer-events-none lg:px-5"
          >
            <span
              className="size-2 shrink-0 animate-blink rounded-full bg-signal"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                What Maya is doing
              </span>
              <span className="block truncate text-xs text-graphite lg:hidden">
                {latest?.message ?? 'Listening for your first request'}
              </span>
            </span>
            <ChevronUp
              className={cn(
                'size-4 text-graphite transition-transform duration-200 ease-out-quart lg:hidden',
                feedOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          <div
            className={cn(
              'min-h-0 flex-1 overflow-y-auto px-4 pb-5 lg:block lg:px-5',
              feedOpen ? 'block' : 'hidden',
            )}
          >
            <EventFeed events={events} empty={feedEmpty} />
            <p className="mt-8 border-t border-rule pt-4 text-xs leading-relaxed text-graphite">
              Links arrive by text. The small banner on your site stays until
              it’s paid for and live.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
