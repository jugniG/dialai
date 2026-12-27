import { createFileRoute } from '@tanstack/react-router'
import { getSiteById } from '#/server/sites/service'
import { json, jsonError } from '#/server/http'

export const Route = createFileRoute('/api/sites/$siteId/state')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const site = await getSiteById(params.siteId)
        if (!site) return jsonError('Site not found', 404)
        return json({
          id: site.id,
          slug: site.slug,
          kind: site.kind,
          status: site.status,
          previewUrl: `/api/preview/${site.id}/`,
          createdAt: site.createdAt.toISOString(),
        })
      },
    },
  },
})
