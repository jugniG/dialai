import { createFileRoute } from '@tanstack/react-router'
import { authenticateBuilder } from '#/server/bridge/internal-auth'
import { json, jsonError } from '#/server/http'
import { deploySite } from '#/server/projects/deploy'

export const Route = createFileRoute('/api/internal/builder/deploy')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateBuilder(request)
        if (auth instanceof Response) return auth

        try {
          const result = await deploySite(auth.siteId)
          return json({ ok: true, ...result })
        } catch (error) {
          console.error('[builder] deploy failed:', error)
          return jsonError(
            error instanceof Error ? error.message : 'Could not deploy',
            409,
          )
        }
      },
    },
  },
})
