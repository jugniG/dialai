import { createFileRoute } from '@tanstack/react-router'
import { tellBuilderInput } from '@dialsite/shared'
import { env } from '#/env'
import { builderActivity, tellBuilder } from '#/server/bridge/service'
import { json, jsonError, readJson } from '#/server/http'
import { getSiteById } from '#/server/sites/service'

export const Route = createFileRoute('/api/dev/$siteId/tell')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (env.NODE_ENV === 'production') {
          return jsonError('Not found', 404)
        }

        const site = await getSiteById(params.siteId)
        if (!site) return jsonError('Site not found', 404)

        const body = await readJson(request)
        const parsed = tellBuilderInput.safeParse(body)
        if (!parsed.success) return jsonError('Expected a message', 422)

        await tellBuilder(
          site.id,
          parsed.data.message,
          parsed.data.interrupt ?? false,
        )
        const activity = await builderActivity(site.id)
        return json(activity)
      },
    },
  },
})
