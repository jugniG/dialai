import { createFileRoute } from '@tanstack/react-router'
import { recentSiteEvents, subscribeSite } from '#/server/events/bus'
import { sseResponse } from '#/server/events/sse'
import { getSiteById } from '#/server/sites/service'

export const Route = createFileRoute('/api/sites/$siteId/events')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const site = await getSiteById(params.siteId)
        if (!site) return new Response('Site not found', { status: 404 })

        return sseResponse(request, (send) => {
          for (const event of recentSiteEvents(site.id)) {
            if (event.kind !== 'voice') send(event)
          }
          return subscribeSite(site.id, (event) => {
            if (event.kind !== 'voice') send(event)
          })
        })
      },
    },
  },
})
