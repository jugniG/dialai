import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SiteEvent, SiteStatus } from '@dialsite/shared'
import { EventFeed } from '#/components/event-feed'
import { SiteStatusPill } from '#/components/site-status'
import { env } from '#/env'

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
const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`

function ViewerPage() {
  const { siteId } = Route.useParams()
  const [site, setSite] = useState<SiteState | null>(null)
  const [missing, setMissing] = useState(false)
  const [events, setEvents] = useState<SiteEvent[]>([])
  const [frameKey, setFrameKey] = useState(0)
  const [paidNote, setPaidNote] = useState(false)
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
      <main className="grid min-h-screen place-items-center bg-[#f6f2ea] px-6">
        <div className="max-w-sm text-center">
          <p className="text-sm tracking-[0.2em] text-neutral-500 uppercase">
            DialSite
          </p>
          <h1 className="mt-3 text-2xl font-medium">This link is not active.</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Call {phone} and we will send you a fresh one.
          </p>
          <a
            href={telHref}
            className="mt-6 inline-flex h-11 items-center rounded-full bg-[#191814] px-5 text-sm font-medium text-white"
          >
            Call {phone}
          </a>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-[#f6f2ea] text-[#191814]">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid size-7 place-items-center rounded-full bg-[#191814] text-[11px] font-bold text-[#f6f2ea]">
            D
          </span>
          <span className="text-sm font-semibold tracking-tight">DialSite</span>
          <span className="text-neutral-300">/</span>
          <span className="max-w-[12rem] truncate text-sm text-neutral-500">
            {site?.slug ?? 'your site'}
          </span>
          {site && <SiteStatusPill status={site.status} />}
        </div>
        <div className="flex items-center gap-2">
          {site && (
            <a
              href={`${site.previewUrl}?v=${frameKey}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center rounded-full border border-[#191814]/15 px-4 text-xs font-medium transition hover:border-[#191814]/40"
            >
              Open preview
            </a>
          )}
          <a
            href={telHref}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-[#191814] px-4 text-xs font-medium text-[#f6f2ea]"
          >
            Call again
          </a>
        </div>
      </header>

      {paidNote && (
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Payment received. Maya is finalizing your site and will text you the
            live link.
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-7xl gap-6 px-5 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="overflow-hidden rounded-2xl border border-[#191814]/10 bg-white shadow-[0_30px_80px_-50px_rgba(25,24,20,0.5)]">
          <div className="flex items-center gap-2 border-b border-neutral-100 bg-[#fbfaf7] px-4 py-3">
            <span className="size-2.5 rounded-full bg-[#e9c46a]" />
            <span className="size-2.5 rounded-full bg-neutral-200" />
            <span className="size-2.5 rounded-full bg-neutral-200" />
            <div className="ml-3 flex-1 truncate rounded-md bg-white px-3 py-1.5 text-[11px] text-neutral-400 ring-1 ring-neutral-200">
              {site?.previewUrl ?? 'Loading preview…'}
            </div>
            <button
              type="button"
              onClick={() => setFrameKey((key) => key + 1)}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              Refresh
            </button>
          </div>

          {site ? (
            <iframe
              key={frameKey}
              title="Your site preview"
              src={`${site.previewUrl}?v=${frameKey}`}
              className="h-[68vh] min-h-[420px] w-full bg-white lg:h-[76vh]"
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            />
          ) : (
            <div className="grid h-[68vh] min-h-[420px] place-items-center bg-white lg:h-[76vh]">
              <div className="flex items-center gap-2 text-sm text-neutral-400">
                <span className="size-3 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-800" />
                Loading your preview…
              </div>
            </div>
          )}
        </section>

        <aside className="flex min-h-0 flex-col rounded-2xl border border-[#191814]/10 bg-[#fffdf8] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight">
              What Maya is doing
            </h2>
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">
            Updates appear here as your site is built, edited and paid for.
          </p>

          <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1 lg:max-h-[63vh]">
            <EventFeed
              events={events}
              empty="Waiting for the first update. Keep talking — Maya is listening."
            />
          </div>

          <div className="mt-5 rounded-xl bg-[#f6f2ea] px-3.5 py-3 text-[11px] leading-relaxed text-[#6b6455]">
            Links are texted to your phone. Keep this tab open to watch the
            build.
          </div>
        </aside>
      </main>

      <footer className="mx-auto max-w-7xl px-5 pb-8 text-[11px] text-neutral-400 sm:px-8">
        Your prototype keeps a small banner until it is paid for and live.
      </footer>
    </div>
  )
}
