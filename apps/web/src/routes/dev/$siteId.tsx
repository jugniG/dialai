import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

export const Route = createFileRoute('/dev/$siteId')({
  component: DevPage,
})

type Activity = {
  running: boolean
  waiting: number
  lastToolCalls: Array<{ tool: string; title: string; status: string }>
  lastMessage: string | null
}

function DevPage() {
  const { siteId } = Route.useParams()
  const [message, setMessage] = useState('')
  const [interrupt, setInterrupt] = useState(false)
  const [sending, setSending] = useState(false)
  const [activity, setActivity] = useState<Activity | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (!message.trim()) return
    setSending(true)
    setError(null)
    try {
      const response = await fetch(`/api/dev/${siteId}/tell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, interrupt }),
      })
      const payload = (await response.json()) as Activity | { error?: string }
      if (!response.ok) {
        setError(
          'error' in payload && payload.error
            ? payload.error
            : 'The builder did not accept that.',
        )
        return
      }
      setActivity(payload as Activity)
      setMessage('')
    } catch (caught) {
      console.error('[dev] tell failed:', caught)
      setError('The request failed. Is OpenCode running?')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 px-5 py-10 text-neutral-100 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
              Builder console · local only
            </p>
            <h1 className="mt-1 font-mono text-sm text-neutral-300">{siteId}</h1>
          </div>
          <Link
            to="/s/$siteId"
            params={{ siteId }}
            className="text-xs text-neutral-400 underline-offset-4 hover:underline"
          >
            Open viewer
          </Link>
        </header>

        <div className="mt-8 rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <label
            htmlFor="message"
            className="text-xs tracking-wide text-neutral-400 uppercase"
          >
            Note to the builder
          </label>
          <textarea
            id="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            placeholder="Add a dark chocolate cake to the menu at $28. Use the uploaded photo."
            className="mt-2 w-full resize-y rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono text-sm text-neutral-100 outline-none focus:border-neutral-500"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-neutral-400">
              <input
                type="checkbox"
                checked={interrupt}
                onChange={(event) => setInterrupt(event.target.checked)}
                className="size-3.5 accent-amber-400"
              />
              Interrupt current work
            </label>
            <button
              type="button"
              onClick={() => void send()}
              disabled={sending || !message.trim()}
              className="inline-flex h-9 items-center rounded-full bg-neutral-100 px-4 text-xs font-semibold text-neutral-950 disabled:opacity-40"
            >
              {sending ? 'Sending…' : 'Send to builder'}
            </button>
          </div>
          {error && (
            <p className="mt-3 rounded-lg bg-red-950 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}
        </div>

        {activity && (
          <div className="mt-5 rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
            <p className="text-xs tracking-wide text-neutral-400 uppercase">
              Builder
            </p>
            <pre className="mt-2 overflow-x-auto text-xs leading-relaxed text-neutral-300">
              {JSON.stringify(activity, null, 2)}
            </pre>
          </div>
        )}

        <p className="mt-6 text-xs leading-relaxed text-neutral-500">
          This page is disabled when NODE_ENV is production. The voice call is
          the product; this console exists to test the builder without phoning
          in.
        </p>
      </div>
    </div>
  )
}
