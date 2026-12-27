import { createFileRoute } from '@tanstack/react-router'
import { tellVoiceInput } from '@dialsite/shared'
import { authenticateBuilder } from '#/server/bridge/internal-auth'
import { recordBuilderSpoke } from '#/server/bridge/service'
import { publishSiteEvent } from '#/server/events/bus'
import { json, jsonError } from '#/server/http'

export const Route = createFileRoute('/api/internal/builder/tell-voice')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateBuilder(request)
        if (auth instanceof Response) return auth

        const parsed = tellVoiceInput.safeParse(auth.body)
        if (!parsed.success) {
          return jsonError('Expected one sentence under 200 characters.', 422)
        }

        recordBuilderSpoke(auth.siteId, parsed.data.message)
        publishSiteEvent({
          siteId: auth.siteId,
          kind: 'builder',
          message: parsed.data.message,
        })
        return json({ ok: true })
      },
    },
  },
})
