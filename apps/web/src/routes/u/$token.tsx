import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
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
    setFiles((previous) => [...previous, ...Array.from(list)].slice(0, 10))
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
        | UploadResponse
        | { error?: string }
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

  return (
    <div className="min-h-screen bg-[#f6f2ea] px-5 py-10 text-[#191814] sm:py-16">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-full bg-[#191814] text-[11px] font-bold text-[#f6f2ea]">
            D
          </span>
          <span className="text-sm font-semibold tracking-tight">DialSite</span>
        </div>

        <div className="mt-8 rounded-[1.75rem] border border-[#191814]/10 bg-[#fffdf8] p-6 sm:p-8">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8a8270] uppercase">
            Photo upload
          </p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight">
            Send photos for your site.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5f5a4c]">
            Maya will add them to the page and mention them on your call. JPG,
            PNG, WebP or HEIC, up to 10 MB each.
          </p>

          {result ? (
            <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="font-medium text-emerald-900">
                Got {result.saved.length} photo
                {result.saved.length === 1 ? '' : 's'}. Maya is adding them now.
              </p>
              {result.saved.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-emerald-800">
                  {result.saved.map((photo) => (
                    <li key={photo.file}>{photo.caption}</li>
                  ))}
                </ul>
              )}
              {result.skipped.length > 0 && (
                <p className="mt-2 text-xs text-amber-800">
                  Skipped: {result.skipped.join('; ')}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/s/$siteId"
                  params={{ siteId: result.siteId }}
                  className="inline-flex h-10 items-center rounded-full bg-[#191814] px-4 text-sm font-medium text-[#f6f2ea]"
                >
                  See your site
                </Link>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="inline-flex h-10 items-center rounded-full border border-[#191814]/15 px-4 text-sm font-medium"
                >
                  Send more
                </button>
              </div>
            </div>
          ) : (
            <>
              <label
                htmlFor="photos"
                className="mt-7 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#191814]/20 bg-[#f6f2ea] px-6 py-10 text-center transition hover:border-[#191814]/45"
              >
                <span className="grid size-11 place-items-center rounded-full bg-white text-lg shadow-sm">
                  +
                </span>
                <span className="mt-3 text-sm font-medium">
                  Choose photos from your phone
                </span>
                <span className="mt-1 text-xs text-[#8a8270]">
                  You can pick up to 10 at once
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
                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {previews.map((url, index) => (
                    <div
                      key={url}
                      className="group relative aspect-square overflow-hidden rounded-xl bg-neutral-100"
                    >
                      <img
                        src={url}
                        alt=""
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() =>
                          setFiles((previous) =>
                            previous.filter((_, i) => i !== index),
                          )
                        }
                        className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-xs text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={files.length === 0 || uploading}
                onClick={() => void submit()}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#191814] px-6 text-sm font-medium text-[#f6f2ea] transition enabled:hover:bg-[#33312a] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {uploading ? (
                  <>
                    <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Sending…
                  </>
                ) : (
                  `Send ${files.length || ''} photo${files.length === 1 ? '' : 's'}`
                )}
              </button>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[#8a8270]">
          Need help? Call {phone}. This link works for 24 hours.
        </p>
      </div>
    </div>
  )
}
