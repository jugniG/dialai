import { createFileRoute } from '@tanstack/react-router'
import { sseResponse } from '#/server/events/sse'
import { activeLiveCalls, subscribeLive } from '#/server/voice/registry'

export const Route = createFileRoute('/api/live/events')({
  server: {
    handlers: {
      GET: async ({ request }) =>
        sseResponse(request, (send) => {
          send({ calls: activeLiveCalls() })
          return subscribeLive((calls) => send({ calls }))
        }),
    },
  },
})
