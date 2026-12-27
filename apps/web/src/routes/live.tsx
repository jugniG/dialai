import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { LiveCall } from '#/server/voice/types'
import { env } from '#/env'

export const Route = createFileRoute('/live')({
  component: LivePage,
})

const phone = env.VITE_DEMO_PHONE_NUMBER
const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`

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
      } catch {
        // Ignore malformed frames.
      }
    }
    return () => {
      cancelled = true
      source.close()
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#11120f] text-[#f4f1e8]">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid size-7 place-items-center rounded-full bg-[#f4f1e8] text-[11px] font-bold text-[#11120f]">
            D
          </span>
          <span className="text-sm font-semibold tracking-tight">DialSite</span>
          <span className="rounded-full bg-[#f4f1e8]/10 px-2.5 py-1 text-[10px] font-medium tracking-widest text-[#c9c4b4] uppercase">
            Live control room
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-[11px] text-[#8d897a]">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#e9c46a] opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-[#e9c46a]" />
            </span>
            Read-only
          </span>
          <a
            href={telHref}
            className="inline-flex h-9 items-center rounded-full bg-[#f4f1e8] px-4 text-xs font-semibold text-[#11120f]"
          >
            Call {phone}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-[11px] tracking-[0.22em] text-[#8d897a] uppercase">
              On the line
            </p>
            <h1 className="mt-2 text-3xl font-medium tracking-tight sm:text-4xl">
              The agency, working.
            </h1>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-[#8d897a]">
            Transcripts appear after each turn. Phone numbers are masked. Maya
            never shows file names, tools or anything from the build.
          </p>
        </div>

        {!loaded && (
          <div className="mt-10 flex items-center gap-2 text-sm text-[#8d897a]">
            <span className="size-3 animate-spin rounded-full border-2 border-white/20 border-t-[#e9c46a]" />
            Connecting…
          </div>
        )}

        {loaded && calls.length === 0 && (
          <div className="mt-14 grid place-items-center rounded-3xl border border-dashed border-white/15 px-6 py-20 text-center">
            <p className="text-xs tracking-[0.2em] text-[#8d897a] uppercase">
              The phone is quiet
            </p>
            <h2 className="mt-3 text-2xl font-medium">
              No calls are happening right now.
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#8d897a]">
              Call the number and this screen will show the conversation, the
              build steps and the first-token latency as they happen.
            </p>
          </div>
        )}

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {calls.map((call) => (
            <article
              key={call.callSid}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#181a15]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span
                      className={
                        call.speaking
                          ? 'size-2 rounded-full bg-[#e9c46a]'
                          : 'size-2 rounded-full bg-[#6f9c69]'
                      }
                    />
                    {call.phoneMasked}
                  </span>
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] tracking-wider text-[#c9c4b4] uppercase">
                    {call.siteKind ?? 'scoping'}
                  </span>
                  <span className="text-[10px] tracking-wider text-[#8d897a] uppercase">
                    {call.siteStatus}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-[#8d897a]">
                  <span className="font-mono">{elapsed(call.startedAt, now)}</span>
                  <Link
                    to="/s/$siteId"
                    params={{ siteId: call.siteId }}
                    className="text-[#e9c46a] underline-offset-4 hover:underline"
                  >
                    Preview
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 text-center">
                <div className="px-3 py-3">
                  <p className="text-[10px] tracking-wider text-[#8d897a] uppercase">
                    First token
                  </p>
                  <p className="mt-1 font-mono text-sm">
                    {call.firstTokenMs === null
                      ? '—'
                      : `${call.firstTokenMs} ms`}
                  </p>
                </div>
                <div className="px-3 py-3">
                  <p className="text-[10px] tracking-wider text-[#8d897a] uppercase">
                    Building
                  </p>
                  <p className="mt-1 font-mono text-sm">
                    {call.builderRunning ? 'yes' : 'waiting'}
                  </p>
                </div>
                <div className="px-3 py-3">
                  <p className="text-[10px] tracking-wider text-[#8d897a] uppercase">
                    Texts sent
                  </p>
                  <p className="mt-1 font-mono text-sm">{call.textsSent}</p>
                </div>
              </div>

              <div className="max-h-80 space-y-3 overflow-y-auto px-5 py-4">
                {call.transcript.length === 0 && (
                  <p className="text-xs text-[#8d897a]">
                    Listening for the first turn…
                  </p>
                )}
                {call.transcript.slice(-12).map((line, index) => (
                  <div
                    key={`${line.at}-${index}`}
                    className={
                      line.role === 'caller'
                        ? 'text-[#f4f1e8]/80'
                        : 'text-[#e9c46a]'
                    }
                  >
                    <p className="text-[10px] tracking-wider text-[#8d897a] uppercase">
                      {line.role === 'caller' ? 'Caller' : 'Maya'}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed">{line.text}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-[11px] text-[#8d897a]">
          <span>One assistant on the call. One builder behind it.</span>
          <Link to="/" className="underline-offset-4 hover:underline">
            Back to DialSite
          </Link>
        </footer>
      </main>
    </div>
  )
}
