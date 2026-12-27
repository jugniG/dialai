import { createFileRoute } from '@tanstack/react-router'
import { json, jsonError } from '#/server/http'
import { listOrders } from '#/server/payments/dodo'
import { getSiteById } from '#/server/sites/service'

export const Route = createFileRoute('/api/sites/$siteId/orders')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const token = new URL(request.url).searchParams.get('token') ?? ''
        const site = await getSiteById(params.siteId)
        if (!site || !token || token !== site.ownerToken) {
          return jsonError('Orders not found', 404)
        }

        const orders = await listOrders(site.id)
        return json({ site: { slug: site.slug, kind: site.kind }, orders })
      },
    },
  },
})
