import { createFileRoute } from '@tanstack/react-router'
import { json } from '#/server/http'
import { activeLiveCalls } from '#/server/voice/registry'

export const Route = createFileRoute('/api/live/state')({
  server: {
    handlers: {
      GET: async () => json({ calls: activeLiveCalls() }),
    },
  },
})
