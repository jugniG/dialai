export function sseResponse(
  request: Request,
  start: (send: (data: unknown) => void) => () => void,
): Response {
  const encoder = new TextEncoder()
  let cleanup = () => {}
  let closed = false

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (data: unknown) => {
        if (closed) return
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      const ping = setInterval(() => {
        if (closed) return
        controller.enqueue(encoder.encode(': ping\n\n'))
      }, 15_000)

      const stop = start(send)
      cleanup = () => {
        clearInterval(ping)
        stop()
      }

      const abort = () => {
        if (closed) return
        closed = true
        cleanup()
        try {
          controller.close()
        } catch {
          // Client disconnected first; nothing to close.
        }
      }

      request.signal.addEventListener('abort', abort)
    },
    cancel() {
      if (closed) return
      closed = true
      cleanup()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
