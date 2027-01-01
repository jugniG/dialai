import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Check, ImagePlus, X } from 'lucide-react'
import { Wordmark, telHref } from '#/components/brand'
import { env } from '#/env'

export const Route = createFileRoute('/u/$token')({
  component: UploadPage,
})

type UploadResponse = {
  saved: Array<{ file: string; caption: string }>
  skipped: string[]
  siteId: string
}

const phone = env.VITE_DEMO_PHONE_NUMBER
const MAX_PHOTOS = 10

function UploadPage() {
  const { token } = Route.useParams()
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<UploadResponse | null>(null)

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [files])

  function addFiles(list: FileList | null) {
    if (!list) return
    setError(null)
    setResult(null)
    setFiles((previous) =>
      [...previous, ...Array.from(list)].slice(0, MAX_PHOTOS),
    )
  }

  async function submit() {
    if (files.length === 0) return
    setUploading(true)
    setError(null)

    const form = new FormData()
    for (const file of files) form.append('photos', file, file.name)

    try {
      const response = await fetch(`/api/upload/${token}`, {
        method: 'POST',
        body: form,
      })
      const payload = (await response.json()) as
        UploadResponse | { error?: string }
      if (!response.ok) {
        setError(
          'error' in payload && payload.error
            ? payload.error
            : 'The photos could not be sent.',
        )
        return
      }
      setResult(payload as UploadResponse)
      setFiles([])
    } catch (caught) {
      console.error('[upload] request failed:', caught)
      setError('Your connection dropped. Try sending them again.')
    } finally {
      setUploading(false)
    }
  }

  const sendLabel =
    files.length === 0
      ? 'Choose photos first'
      : `Send ${files.length} photo${files.length === 1 ? '' : 's'}`

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pt-6 pb-28 sm:pt-10">
        <Wordmark name="DialSite" />

        <main className="mt-12 flex-1">
          <h1 className="text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em]">
            Send photos for your site.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-graphite">
            Maya adds them to your page and will mention them on the call.
          </p>

          {result ? (
            <section aria-live="polite" className="mt-10 animate-rise">
              <p className="flex items-center gap-2.5 text-lg font-semibold">
                <span className="grid size-6 place-items-center rounded-full bg-go text-sheet">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                Got {result.saved.length} photo
                {result.saved.length === 1 ? '' : 's'}.
              </p>

              {result.saved.length > 0 && (
                <div className="mt-6">
                  <p className="font-mono text-[11px] text-graphite">
                    What Maya sees
                  </p>
                  <ul className="mt-2 divide-y divide-rule border-y border-rule">
                    {result.saved.map((photo) => (
                      <li key={photo.file} className="py-3 text-[15px]">
                        {photo.caption}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.skipped.length > 0 && (
                <p className="mt-4 border-l-2 border-signal pl-3 text-sm text-graphite">
                  Skipped: {result.skipped.join('; ')}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/s/$siteId"
                  params={{ siteId: result.siteId }}
                  className="inline-flex h-11 items-center rounded-md bg-ink px-5 text-sm font-medium text-paper transition-colors hover:bg-ink-hover"
                >
                  See your site
                </Link>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="inline-flex h-11 items-center rounded-md px-4 text-sm font-medium ring-1 ring-rule transition-colors ring-inset hover:ring-ink"
                >
                  Send more
                </button>
              </div>
            </section>
          ) : (
            <>
              <label
                htmlFor="photos"
                className="mt-10 flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-ink/30 bg-sheet px-5 py-6 transition-colors hover:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-md bg-paper ring-1 ring-rule">
                  <ImagePlus className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">
                    {files.length === 0 ? 'Choose photos' : 'Add more photos'}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-graphite">
                    JPG, PNG, WebP or HEIC · 10 MB each · {MAX_PHOTOS} max
                  </span>
                </span>
                <input
                  id="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    addFiles(event.target.files)
                    event.target.value = ''
                  }}
                />
              </label>

              {previews.length > 0 && (
                <ul
                  aria-label="Photos ready to send"
                  className="mt-4 grid grid-cols-3 gap-2"
                >
                  {previews.map((url, index) => (
                    <li
                      key={url}
                      className="relative aspect-square animate-rise overflow-hidden rounded-md bg-sheet ring-1 ring-rule"
                    >
                      <img
                        src={url}
                        alt={files[index]?.name ?? 'Selected photo'}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${files[index]?.name ?? 'photo'}`}
                        onClick={() =>
                          setFiles((previous) =>
                            previous.filter((_, i) => i !== index),
                          )
                        }
                        className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/75 text-paper transition-colors hover:bg-ink"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-5 border-l-2 border-signal pl-3 text-sm text-ink"
                >
                  {error}
                </p>
              )}
            </>
          )}
        </main>

        <p className="mt-12 text-xs leading-relaxed text-graphite">
          This link works for 24 hours. Stuck?{' '}
          <a
            href={telHref(phone)}
            className="text-ink underline decoration-rule underline-offset-2 hover:decoration-ink"
          >
            Call {phone}
          </a>
          .
        </p>
      </div>

      {!result && (
        <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-paper/95 px-5 py-3 backdrop-blur-sm">
          <div className="mx-auto max-w-lg">
            <button
              type="button"
              disabled={files.length === 0 || uploading}
              onClick={() => void submit()}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-6 text-[15px] font-medium text-paper transition-colors enabled:hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {uploading ? (
                <>
                  <span
                    className="size-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper"
                    aria-hidden="true"
                  />
                  Sending…
                </>
              ) : (
                sendLabel
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
