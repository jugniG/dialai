import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowUpRight, PhoneCall } from 'lucide-react'
import type { LiveCall } from '#/server/voice/types'
import { BrandMark, telHref } from '#/components/brand'
import { env } from '#/env'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/live')({
  component: LivePage,
})

const phone = env.VITE_DEMO_PHONE_NUMBER
const callHref = telHref(phone)

function elapsed(startedAt: string, now: number): string {
  const seconds = Math.max(
    0,
    Math.floor((now - new Date(startedAt).getTime()) / 1000),
  )
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

function LivePage() {
  const [calls, setCalls] = useState<LiveCall[]>([])
  const [loaded, setLoaded] = useState(false)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1_000)
    return () => clearInterval(clock)
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/live/state', { cache: 'no-store' })
      .then((response) => response.json())
      .then((payload: { calls: LiveCall[] }) => {
        if (!cancelled) setCalls(payload.calls)
      })
      .catch((error) => console.error('[live] state failed:', error))
      .finally(() => {
        if (!cancelled) setLoaded(true)
      })

    const source = new EventSource('/api/live/events')
    source.onmessage = (message) => {
      try {
        const payload = JSON.parse(message.data) as { calls: LiveCall[] }
        setCalls(payload.calls)
        setLoaded(true)
      } catch (error) {
        console.error('[live] malformed frame:', error)
      }
    }
    return () => {
      cancelled = true
      source.close()
    }
  }, [])

  return (
    <div className="dark min-h-dvh bg-night text-chalk">
      <header className="border-b border-chalk/10">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark className="size-5 text-chalk" />
            <span className="text-sm font-bold tracking-tight">DialSite</span>
            <span className="text-chalk/25" aria-hidden="true">
              /
            </span>
            <span className="text-sm text-ash">Control room</span>
          </Link>
          <a
            href={callHref}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-chalk px-3.5 font-mono text-xs whitespace-nowrap text-night transition-colors hover:bg-chalk/85"
          >
            <PhoneCall className="size-3.5" aria-hidden="true" />
            {phone}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pt-12 pb-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs text-ash">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  calls.length > 0 ? 'animate-blink bg-flare' : 'bg-ash/50',
                )}
              />
              {calls.length === 1
                ? '1 call on the line'
                : `${calls.length} calls on the line`}
            </p>
            <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
              The agency, working.
            </h1>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ash">
            Read-only. Transcripts update after each turn and phone numbers show
            only the last four digits.
          </p>
        </div>

        {!loaded && (
          <div
            aria-label="Connecting"
            className="mt-10 grid gap-5 lg:grid-cols-2"
          >
            {[0, 1].map((panel) => (
              <div
                key={panel}
                className="h-72 animate-pulse rounded-lg bg-night-raised ring-1 ring-chalk/10"
              />
            ))}
          </div>
        )}

        {loaded && calls.length === 0 && (
          <div className="mt-10 rounded-lg px-6 py-16 ring-1 ring-chalk/10 sm:px-10">
            <p className="max-w-md text-2xl font-semibold tracking-tight">
              The phone is quiet.
            </p>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ash">
              Call the number and this screen shows the conversation,
              first-token latency, the build and every text sent, as it happens.
            </p>
            <a
              href={callHref}
              className="mt-8 inline-block text-[clamp(2rem,5vw,3.5rem)] leading-none font-bold whitespace-nowrap tabular-nums decoration-flare decoration-2 underline-offset-8 stretch-condensed hover:underline"
            >
              {phone}
            </a>
          </div>
        )}

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {calls.map((call) => (
            <CallPanel key={call.callSid} call={call} now={now} />
          ))}
        </div>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-chalk/10 pt-5 font-mono text-[11px] text-ash">
          <span>One assistant on the call. One builder behind it.</span>
          <Link to="/" className="transition-colors hover:text-chalk">
            dialsite home
          </Link>
        </footer>
      </main>
    </div>
  )
}

function CallPanel({ call, now }: { call: LiveCall; now: number }) {
  const metrics = [
    {
      label: 'First token',
      reading: call.firstTokenMs === null ? '–' : `${call.firstTokenMs} ms`,
    },
    { label: 'Builder', reading: call.builderRunning ? 'working' : 'idle' },
    { label: 'Texts sent', reading: String(call.textsSent) },
  ]

  return (
    <article className="flex animate-rise flex-col overflow-hidden rounded-lg bg-night-raised ring-1 ring-chalk/10">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-label={call.speaking ? 'Maya is speaking' : 'Listening'}
            className={cn(
              'size-2 shrink-0 rounded-full',
              call.speaking ? 'animate-blink bg-flare' : 'bg-go',
            )}
          />
          <span className="font-mono text-sm">{call.phoneMasked}</span>
          <span className="truncate text-sm text-ash">
            {call.siteSlug || 'new site'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-sm tabular-nums">
            {elapsed(call.startedAt, now)}
          </span>
          <Link
            to="/s/$siteId"
            params={{ siteId: call.siteId }}
            className="inline-flex items-center gap-1 text-xs text-ash transition-colors hover:text-chalk"
          >
            Viewer
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-3 border-y border-chalk/10">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="border-r border-chalk/10 px-5 py-3 last:border-r-0"
          >
            <dt className="text-[11px] text-ash">{metric.label}</dt>
            <dd className="mt-0.5 font-mono text-sm tabular-nums">
              {metric.reading}
            </dd>
          </div>
        ))}
      </dl>

      <p className="flex gap-4 px-5 pt-3 font-mono text-[11px] text-ash">
        <span>{call.siteKind ?? 'scoping'}</span>
        <span>{call.siteStatus}</span>
      </p>

      <ol className="max-h-80 space-y-2.5 overflow-y-auto px-5 pt-3 pb-5">
        {call.transcript.length === 0 && (
          <li className="text-sm text-ash">Listening for the first turn…</li>
        )}
        {call.transcript.slice(-12).map((line, index) => (
          <li
            key={`${line.at}-${index}`}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 text-sm leading-relaxed"
          >
            <span
              className={cn(
                'pt-0.5 font-mono text-[11px]',
                line.role === 'caller' ? 'text-ash' : 'text-flare',
              )}
            >
              {line.role === 'caller' ? 'caller' : 'maya'}
            </span>
            <span
              className={
                line.role === 'caller' ? 'text-chalk/75' : 'text-chalk'
              }
            >
              {line.text}
            </span>
          </li>
        ))}
      </ol>
    </article>
  )
}
